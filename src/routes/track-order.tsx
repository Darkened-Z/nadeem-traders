import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MessageCircle,
  PackageCheck,
  Search,
  Truck,
} from "lucide-react";
import { trackOrderLookup, type TrackedOrderResult } from "../lib/actions";
import { DEFAULT_STORE_SETTINGS, sanitizeWhatsappNumber } from "../lib/store-settings";
import { breadcrumbJsonLd, pageMeta } from "../lib/structured-data";
import { StoreLayout, useStoreData, useStoreSettings } from "../components/store-layout";

export const Route = createFileRoute("/track-order")({
  validateSearch: (search: Record<string, unknown>): { id?: number } => {
    const id = Number.parseInt(String(search.id ?? "").replace(/^#/, ""), 10);
    return Number.isInteger(id) && id > 0 ? { id } : {};
  },
  head: () => ({
    meta: [
      ...pageMeta(
        "Track Your Order | Nadeem Traders",
        "Check live delivery status and PostEx courier tracking for your Nadeem Traders Cash on Delivery order using Order # and phone or email.",
      ),
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: TrackOrderPage,
});

const FLOW_STEPS = [
  { key: "Pending", label: "Order Placed", icon: Clock },
  { key: "Confirmed", label: "Confirmed", icon: CheckCircle2 },
  { key: "Processing", label: "Packing", icon: PackageCheck },
  { key: "Shipped", label: "Dispatched", icon: Truck },
  { key: "Delivered", label: "Delivered", icon: CheckCircle2 },
] as const;

function statusIndex(status: string): number {
  const idx = FLOW_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function statusPillClass(status: string): string {
  switch (status) {
    case "Delivered":
      return "bg-[#CDFEE1] text-[#0C5132]";
    case "Shipped":
      return "bg-[#1A1A1A] text-white";
    case "Confirmed":
    case "Processing":
      return "bg-[#E0F0FF] text-[#00527C]";
    case "Cancelled":
      return "bg-[#FEE8EB] text-[#8E0B21]";
    case "Returned":
      return "bg-[#FFEDD5] text-[#9A3412]";
    default:
      return "bg-[#FFEB78] text-[#4F4700]";
  }
}

function TrackOrderPage() {
  const { id: initialId } = Route.useSearch();
  const { categories, products, currentUser } = useStoreData();
  const settings = useStoreSettings();

  const [orderId, setOrderId] = useState(initialId ? String(initialId) : "");
  const [contact, setContact] = useState<string>(currentUser?.phone_number || currentUser?.email || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrderResult | null>(null);

  useEffect(() => {
    if (initialId) setOrderId(String(initialId));
  }, [initialId]);

  useEffect(() => {
    const known = currentUser?.phone_number || currentUser?.email;
    if (known) setContact((c) => c || known);
  }, [currentUser?.phone_number, currentUser?.email]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const order = await trackOrderLookup({ data: { orderId, contact } });
      setResult(order);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Could not find matching order.");
    } finally {
      setLoading(false);
    }
  };

  const phone = sanitizeWhatsappNumber(settings?.whatsapp_number ?? DEFAULT_STORE_SETTINGS.whatsapp_number);
  const currentIdx = result ? statusIndex(result.status) : 0;
  const isTerminalIssue = result?.status === "Cancelled" || result?.status === "Returned";
  const postexUrl =
    result?.tracking_number && result.courier.toLowerCase().includes("postex")
      ? `https://postex.pk/tracking?cn=${encodeURIComponent(result.tracking_number)}`
      : null;

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Track Order", path: "/track-order" },
            ]),
          ),
        }}
      />

      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">Live Parcel Status</span>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-5xl">Track Your Order</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Enter your Order number (from SMS or confirmation email) along with the phone number or email you used at
          checkout.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-7 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Order Number
              <input
                type="text"
                required
                placeholder="e.g. 12 or #12"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="mt-1.5 w-full border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-foreground"
              />
            </label>
            <label className="block text-sm font-medium">
              Phone Number or Email
              <input
                type="text"
                required
                placeholder="03XX XXXXXXX or email"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="mt-1.5 w-full border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-foreground"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-foreground px-6 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? "Checking..." : "Track Order"}
            </button>
            {currentUser && (
              <Link to="/dashboard" className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Signed in? View all my orders →
              </Link>
            )}
          </div>
        </form>

        {result && (
          <div className="mt-8 space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Placed{" "}
                  {new Date(result.created_at).toLocaleDateString("en-PK", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-semibold">Order #{result.id}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(result.status)}`}>
                  {result.status}
                </span>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                  {result.payment_status} · {result.payment_method}
                </span>
              </div>
            </div>

            {isTerminalIssue ? (
              <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground">
                This order is currently marked <strong>{result.status}</strong>. Reach out on WhatsApp if you need
                assistance or want to reorder.
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {FLOW_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const reached = idx <= currentIdx;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={`grid h-9 w-9 place-items-center rounded-full border text-xs transition-colors ${
                          reached
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className={`mt-1.5 text-[11px] leading-tight ${reached ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid gap-4 rounded-lg border border-border bg-muted/30 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">Dispatch &amp; Courier</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{result.courier}</p>
                <p className="mt-0.5 font-mono text-foreground">
                  CN / Tracking: {result.tracking_number || "Pending dispatch"}
                </p>
                {postexUrl && (
                  <a
                    href={postexUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2"
                  >
                    Open Live PostEx Tracking <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">Deliver To</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{result.customer_first_name}</p>
                {result.shipping_area && <p className="mt-0.5 text-muted-foreground">{result.shipping_area}</p>}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Items ({result.items.length})
              </h3>
              <ul className="mt-2 divide-y divide-border border-y border-border text-sm">
                {result.items.map((it) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <strong className="font-semibold">{it.quantity}&times;</strong> {it.product_name}
                    </span>
                    <span className="font-medium tabular-nums">
                      Rs. {(it.price * it.quantity).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-muted-foreground">
                  {result.coupon_code && result.discount_amount > 0 && (
                    <span>
                      Coupon {result.coupon_code}: −Rs. {result.discount_amount.toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="text-base font-bold">
                  Total ({result.payment_status === "Paid" ? "Paid" : "COD"}):{" "}
                  <span className="text-primary">Rs. {result.total_amount.toLocaleString()}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Need to change delivery instructions or urgent update?</p>
              <a
                href={`https://wa.me/${phone}?text=${encodeURIComponent(
                  `Assalam o Alaikum! Order #${result.id} ke baare mein maloomat chahiye.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#25D366] px-4 py-2 text-xs font-semibold text-[#0B3D1F] hover:opacity-90"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Ask on WhatsApp
              </a>
            </div>
          </div>
        )}
      </section>
    </StoreLayout>
  );
}
