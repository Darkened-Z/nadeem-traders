const POSTEX_BASE = "https://api.postex.pk/services/integration/api/order";

export function isPostexConfigured(): boolean {
  return Boolean(process.env.POSTEX_API_TOKEN?.trim());
}

function getToken(): string {
  const token = process.env.POSTEX_API_TOKEN?.trim();
  if (!token) {
    throw new Error(
      "POSTEX_API_TOKEN is not configured. Copy your API token from merchant.postex.pk (Settings → API) and add it to .env.local / Vercel Environment Variables.",
    );
  }
  return token;
}

export function normalizePkPhone(raw?: string | null): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.startsWith("92") && digits.length >= 12) return `0${digits.slice(2, 12)}`;
  if (digits.startsWith("0") && digits.length >= 11) return digits.slice(0, 11);
  if (digits.length === 10 && digits.startsWith("3")) return `0${digits}`;
  return digits;
}

export type PostexPickupAddress = {
  addressCode: string;
  address: string;
  cityName: string;
  phone?: string;
  contactPersonName?: string;
  storeName?: string;
};

export type PostexTrackingResult = {
  trackingNumber: string;
  transactionStatus: string;
  cityName?: string;
  customerName?: string;
  history: Array<{ date: string; status: string; location?: string }>;
};

async function postexFetch(path: string, init: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${POSTEX_BASE}${path}`, {
    ...init,
    headers: {
      token,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  return res;
}

async function parseJsonOrThrow(res: Response, fallback: string): Promise<Record<string, unknown> | null> {
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    if (!res.ok) throw new Error(`${fallback} (HTTP ${res.status}): ${text.slice(0, 160)}`);
    throw new Error(`${fallback}: invalid JSON response`);
  }
  const statusCode = json?.statusCode;
  if (!res.ok || (statusCode != null && Number(statusCode) >= 400)) {
    const msg = typeof json?.statusMessage === "string" ? json.statusMessage : typeof json?.message === "string" ? json.message : null;
    throw new Error(msg || `${fallback} (HTTP ${res.status})`);
  }
  return json;
}

let cachedCities: { list: string[]; fetchedAt: number } | null = null;

export async function getPostexOperationalCities(): Promise<string[]> {
  if (cachedCities && Date.now() - cachedCities.fetchedAt < 6 * 3_600_000) return cachedCities.list;
  const res = await postexFetch("/v2/get-operational-city");
  const json = await parseJsonOrThrow(res, "Failed to load PostEx cities");
  const rows = Array.isArray(json?.dist) ? (json.dist as Array<Record<string, unknown>>) : [];
  const list = rows
    .filter((r) => r?.isDeliveryCity === undefined || r?.isDeliveryCity === true || r?.isDeliveryCity === "true")
    .map((r) => String(r?.operationalCityName ?? r?.cityName ?? "").trim())
    .filter(Boolean);
  cachedCities = { list, fetchedAt: Date.now() };
  return list;
}

export async function getPostexPickupAddresses(): Promise<PostexPickupAddress[]> {
  const res = await postexFetch("/v1/get-merchant-address");
  const json = await parseJsonOrThrow(res, "Failed to load PostEx pickup addresses");
  const rows = Array.isArray(json?.dist) ? (json.dist as Array<Record<string, unknown>>) : [];
  return rows.map((r) => ({
    addressCode: String(r?.addressCode ?? r?.pickupAddressCode ?? "").trim(),
    address: String(r?.address ?? "").trim(),
    cityName: String(r?.cityName ?? "").trim(),
    phone: r?.phone1 ? String(r.phone1) : r?.phone ? String(r.phone) : undefined,
    contactPersonName: r?.contactPersonName ? String(r.contactPersonName) : undefined,
    storeName: r?.storeName ? String(r.storeName) : r?.businessName ? String(r.businessName) : undefined,
  })).filter((r) => Boolean(r.addressCode));
}

export function resolveCityName(input: string, validCities: string[]): string {
  const raw = input.trim();
  if (!raw) throw new Error("Destination city is required to book on PostEx.");
  const lower = raw.toLowerCase();
  const exact = validCities.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  const partial = validCities.find((c) => lower.includes(c.toLowerCase()) || c.toLowerCase().includes(lower));
  return partial ?? raw;
}

export async function createPostexOrder(params: {
  orderRefNumber: string;
  invoicePayment: number;
  orderDetail: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  cityName: string;
  items: number;
  pickupAddressCode?: string;
  transactionNotes?: string;
}): Promise<{ trackingNumber: string; statusMessage: string }> {
  const phone = normalizePkPhone(params.customerPhone);
  if (phone.length < 10) {
    throw new Error(`Invalid customer phone number "${params.customerPhone}". PostEx requires 03xxxxxxxxx format.`);
  }

  let cityName = params.cityName.trim();
  try {
    const cities = await getPostexOperationalCities();
    if (cities.length > 0) cityName = resolveCityName(cityName, cities);
  } catch {
    // Fall back to user-provided city if the city list lookup fails transiently
  }

  const payload: Record<string, unknown> = {
    orderRefNumber: params.orderRefNumber,
    invoicePayment: Math.max(0, Math.round(params.invoicePayment)),
    orderDetail: params.orderDetail.slice(0, 500),
    customerName: params.customerName.trim().slice(0, 120),
    customerPhone: phone,
    deliveryAddress: params.deliveryAddress.trim().slice(0, 400),
    cityName,
    invoiceDivision: 1,
    items: Math.max(1, Math.round(params.items)),
    orderType: "Normal",
  };
  if (params.pickupAddressCode?.trim()) payload.pickupAddressCode = params.pickupAddressCode.trim();
  if (params.transactionNotes?.trim()) payload.transactionNotes = params.transactionNotes.trim().slice(0, 300);

  const res = await postexFetch("/v3/create-order", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res, "PostEx booking failed");
  const dist = (json?.dist && typeof json.dist === "object" ? json.dist : null) as Record<string, unknown> | null;
  const trackingNumber = String(dist?.trackingNumber ?? "").trim();
  if (!trackingNumber) throw new Error("PostEx did not return a tracking number.");
  return {
    trackingNumber,
    statusMessage: String(json?.statusMessage ?? "ORDER HAS BEEN CREATED"),
  };
}

export async function trackPostexOrder(trackingNumber: string): Promise<PostexTrackingResult> {
  const cn = trackingNumber.trim();
  if (!cn) throw new Error("Tracking number (CN) is required.");
  const res = await postexFetch(`/v1/track-order/${encodeURIComponent(cn)}`);
  const json = await parseJsonOrThrow(res, "Failed to track PostEx shipment");
  const d = (json?.dist && typeof json.dist === "object" ? json.dist : {}) as Record<string, unknown>;
  const rawHist = Array.isArray(d.transactionStatusHistory)
    ? (d.transactionStatusHistory as Array<Record<string, unknown>>)
    : [];
  return {
    trackingNumber: String(d?.trackingNumber ?? cn),
    transactionStatus: String(d?.transactionStatus ?? "Unknown"),
    cityName: d?.cityName ? String(d.cityName) : undefined,
    customerName: d?.customerName ? String(d.customerName) : undefined,
    history: rawHist.map((h) => ({
      date: String(h?.updatedAt ?? h?.date ?? ""),
      status: String(h?.transactionStatusMessage ?? h?.status ?? ""),
      location: h?.cityName ? String(h.cityName) : undefined,
    })),
  };
}

export async function getPostexInvoicesPdf(trackingNumbers: string[]): Promise<{ pdfBase64: string; filename: string; count: number }> {
  const cns = [...new Set(trackingNumbers.map((t) => String(t ?? "").trim()).filter(Boolean))];
  if (cns.length === 0) throw new Error("At least one tracking number (CN) is required.");
  const res = await postexFetch(`/v1/get-invoice?trackingNumbers=${encodeURIComponent(cns.join(","))}`);
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    try {
      const errJson = JSON.parse(errText) as Record<string, unknown>;
      const msg = typeof errJson?.statusMessage === "string" ? errJson.statusMessage : typeof errJson?.message === "string" ? errJson.message : null;
      if (msg) throw new Error(msg);
    } catch (e) {
      if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
    }
    throw new Error(`Failed to fetch PostEx airway bill (HTTP ${res.status}): ${errText.slice(0, 140)}`);
  }
  const contentType = res.headers.get("content-type") ?? "";
  const filename = cns.length === 1 ? `postex-${cns[0]}.pdf` : `postex-batch-${cns.length}-labels.pdf`;
  if (contentType.includes("application/json")) {
    const json = await res.json();
    const b64 = String(json?.dist?.invoice ?? json?.dist ?? "");
    if (!b64) throw new Error(json?.statusMessage || "PostEx returned an empty airway bill.");
    return { pdfBase64: b64, filename, count: cns.length };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return { pdfBase64: buf.toString("base64"), filename, count: cns.length };
}

export async function getPostexInvoicePdf(trackingNumber: string): Promise<{ pdfBase64: string; filename: string }> {
  const { pdfBase64, filename } = await getPostexInvoicesPdf([trackingNumber]);
  return { pdfBase64, filename };
}
