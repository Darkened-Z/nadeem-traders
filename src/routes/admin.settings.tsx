import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Settings, Phone, Truck, ShieldCheck, Mail, MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminGetSettings, adminPostexPickupAddresses, adminPostexStatus, adminSaveSettings } from "../lib/admin";
import { DEFAULT_STORE_SETTINGS, parseCityRates, type CityRate } from "../lib/store-settings";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, Card, Field, PageHeader, errorMessage, inputClass } from "../components/admin-ui";
import { TempHeroCard } from "../components/admin-temp-hero-card";

export const Route = createFileRoute("/admin/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useAdminQuery(["settings"], () => adminGetSettings());
  const { data: postexStatus } = useAdminQuery(["postex-status"], () => adminPostexStatus());
  const [form, setForm] = useState<Record<string, string>>(DEFAULT_STORE_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [pickupList, setPickupList] = useState<Array<{ addressCode: string; address: string; cityName: string; storeName?: string; phone?: string }>>([]);
  const [loadingPickups, setLoadingPickups] = useState(false);

  const loadPickups = async () => {
    setLoadingPickups(true);
    try {
      const list = await adminPostexPickupAddresses();
      setPickupList(list);
      if (list.length === 0) toast.info("No pickup addresses returned from PostEx.");
      else toast.success(`Loaded ${list.length} PostEx pickup address(es)`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingPickups(false);
    }
  };

  useEffect(() => {
    if (settings) {
      setForm((prev) => ({ ...prev, ...settings }));
    }
  }, [settings]);

  const update = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const [cityRows, setCityRows] = useState<{ city: string; fee: string; days: string }[]>([]);
  useEffect(() => {
    if (settings) {
      setCityRows(
        parseCityRates((settings as Record<string, string>).city_delivery_rates).map((r) => ({
          city: r.city,
          fee: String(r.fee),
          days: r.days,
        })),
      );
    }
  }, [settings]);
  const setCities = (rows: { city: string; fee: string; days: string }[]) => {
    setCityRows(rows);
    const clean: CityRate[] = rows
      .filter((r) => r.city.trim())
      .map((r) => ({ city: r.city.trim(), fee: Number(r.fee) || 0, days: r.days.trim() }));
    update("city_delivery_rates", JSON.stringify(clean));
  };
  const editCity = (i: number, key: "city" | "fee" | "days", val: string) =>
    setCities(cityRows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveSettings({ data: form });
      toast.success("Store settings updated and published!");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading && !settings) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }

  return (
    <form onSubmit={handleSave}>
      <PageHeader
        title="Store Settings"
        actions={
          <Button type="submit" variant="primary" loading={saving}>
            <Save className="h-4 w-4" /> Save Settings
          </Button>
        }
      />

      <div className="space-y-6">
        {/* WhatsApp & Customer Communication */}
        <Card title="WhatsApp & Live Inquiry Configuration">
          <div className="space-y-4">
            <Field
              label="WhatsApp Business Number (Primary)"
              help="Enter international digits without '+' or spaces (e.g. 923001234567). Powers the floating WhatsApp chat and all 'Rate Poochein' mandi quote buttons across the storefront."
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#166534]">
                  wa.me/
                </span>
                <input
                  type="text"
                  required
                  placeholder="923001234567"
                  value={form.whatsapp_number ?? ""}
                  onChange={(e) => update("whatsapp_number", e.target.value.replace(/[^\d]/g, ""))}
                  className={`${inputClass} pl-16 font-mono text-xs`}
                />
              </div>
            </Field>

            <Field
              label="Top Announcement Bar Text"
              help="Displayed prominently at the very top of the website on both mobile and desktop."
            >
              <input
                type="text"
                required
                placeholder="100% Purity Guaranteed · Apka Trusted Stop · Fast Doorstep Delivery via PostEx Courier"
                value={form.announcement_text ?? ""}
                onChange={(e) => update("announcement_text", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </Card>

        {/* PostEx Courier & Delivery Fees */}
        <Card title="PostEx Courier & Delivery Fees">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Standard Cash on Delivery (COD) Fee (PKR)"
              help="Default shipping fee charged for orders via PostEx Courier."
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#8A8A8A]">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="250"
                  value={form.delivery_fee ?? "250"}
                  onChange={(e) => update("delivery_fee", e.target.value)}
                  className={`${inputClass} pl-9 font-semibold text-xs`}
                />
              </div>
            </Field>

            <Field
              label="Free Delivery Minimum Order (PKR)"
              help="Orders above this amount qualify for free shipping. Enter 0 to disable."
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#8A8A8A]">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="3000"
                  value={form.free_delivery_threshold ?? "3000"}
                  onChange={(e) => update("free_delivery_threshold", e.target.value)}
                  className={`${inputClass} pl-9 font-semibold text-xs`}
                />
              </div>
            </Field>
          </div>

          <div className="mt-6 border-t border-black/[0.06] pt-5">
            <div className="mb-1 text-sm font-semibold text-[#1A1A1A]">Delivery fee by city</div>
            <p className="mb-3 text-xs text-[#616161]">
              Customers pick their city at checkout. Listed cities use their own fee; any other city uses the standard fee
              above. Free delivery minimum still applies. Each city listed here also gets its own delivery page on the website
              for Google.
            </p>
            {cityRows.length > 0 && (
              <div className="space-y-2">
                <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#8A8A8A] sm:grid">
                  <span className="col-span-5">City</span>
                  <span className="col-span-3">Fee (Rs.)</span>
                  <span className="col-span-3">Delivery time</span>
                </div>
                {cityRows.map((r, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      placeholder="Lahore"
                      value={r.city}
                      onChange={(e) => editCity(i, "city", e.target.value)}
                      className={`${inputClass} col-span-12 sm:col-span-5`}
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="250"
                      value={r.fee}
                      onChange={(e) => editCity(i, "fee", e.target.value)}
                      className={`${inputClass} col-span-5 sm:col-span-3`}
                    />
                    <input
                      type="text"
                      placeholder="2-3 days"
                      value={r.days}
                      onChange={(e) => editCity(i, "days", e.target.value)}
                      className={`${inputClass} col-span-5 sm:col-span-3`}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${r.city || "city"}`}
                      onClick={() => setCities(cityRows.filter((_, idx) => idx !== i))}
                      className="col-span-2 flex items-center justify-center rounded-lg text-[#8A8A8A] hover:bg-red-50 hover:text-red-600 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button
              type="button"
              className="mt-3"
              onClick={() => setCities([...cityRows, { city: "", fee: form.delivery_fee ?? "250", days: "" }])}
            >
              <Plus className="h-4 w-4" /> Add city
            </Button>
          </div>
        </Card>

        {/* Store Profile & Contact Details */}
        <Card title="Store Contact & Location Details">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer Support Phone">
                <input
                  type="text"
                  placeholder="+92 300 1234567"
                  value={form.store_phone ?? ""}
                  onChange={(e) => update("store_phone", e.target.value)}
                  className={inputClass}
                />
              </Field>

              <Field label="Support Email Address">
                <input
                  type="email"
                  placeholder="info@nadeemtraders.pk"
                  value={form.store_email ?? ""}
                  onChange={(e) => update("store_email", e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Physical Store / Trading Location">
              <input
                type="text"
                placeholder="Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad, Punjab"
                value={form.store_address ?? ""}
                onChange={(e) => update("store_address", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </Card>

        <TempHeroCard form={form} update={update} />

        {/* Entity & Social Profiles for SEO / GEO sameAs Schema */}
        <Card title="Google Business & Social Profiles (SEO / GEO)">
          <p className="mb-4 text-xs text-[#6B6B6B]">
            Add your real official profile URLs. They are automatically emitted as <code className="font-mono">sameAs</code> links in
            Organization schema and <code className="font-mono">/llms.txt</code> to help Google &amp; AI assistants verify your brand.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Google Business Profile URL">
              <input
                type="url"
                placeholder="https://maps.google.com/..."
                value={form.google_business_url ?? ""}
                onChange={(e) => update("google_business_url", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Facebook Page URL">
              <input
                type="url"
                placeholder="https://www.facebook.com/..."
                value={form.social_facebook ?? ""}
                onChange={(e) => update("social_facebook", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Instagram Profile URL">
              <input
                type="url"
                placeholder="https://www.instagram.com/..."
                value={form.social_instagram ?? ""}
                onChange={(e) => update("social_instagram", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="YouTube Channel URL">
              <input
                type="url"
                placeholder="https://www.youtube.com/..."
                value={form.social_youtube ?? ""}
                onChange={(e) => update("social_youtube", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </Card>

        {/* PostEx Automated COD Booking */}
        <Card title="PostEx Automated COD Booking">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6B6B]">
              <span>
                API Token (<code className="font-mono">POSTEX_API_TOKEN</code> from <code className="font-mono">merchant.postex.pk</code> → Settings → API):
              </span>
              {postexStatus?.configured ? (
                <Badge tone="success">Connected</Badge>
              ) : (
                <Badge tone="draft">Not configured in env</Badge>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 items-end">
              <Field label="Default Pickup Address Code">
                <input
                  type="text"
                  placeholder="e.g. 002 (from PostEx)"
                  value={form.postex_pickup_address_code ?? ""}
                  onChange={(e) => update("postex_pickup_address_code", e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <div>
                <Button
                  type="button"
                  onClick={loadPickups}
                  loading={loadingPickups}
                  disabled={!postexStatus?.configured}
                >
                  Load Pickup Addresses from PostEx
                </Button>
              </div>
            </div>
            {pickupList.length > 0 && (
              <div className="space-y-1.5 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#616161]">
                  Click an address to select its code:
                </p>
                {pickupList.map((p) => (
                  <button
                    key={p.addressCode}
                    type="button"
                    onClick={() => {
                      update("postex_pickup_address_code", p.addressCode);
                      toast.success(`Selected pickup address ${p.addressCode}`);
                    }}
                    className={`flex w-full items-start justify-between gap-3 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                      form.postex_pickup_address_code === p.addressCode
                        ? "border-[#166534] bg-[#F0FDF4]"
                        : "border-[#E3E3E3] bg-white hover:bg-[#F5F5F5]"
                    }`}
                  >
                    <span>
                      <strong className="font-mono text-[#1A1A1A]">{p.addressCode}</strong> — {p.address} ({p.cityName})
                      {p.storeName ? ` · ${p.storeName}` : ""}
                      {p.phone ? ` · ${p.phone}` : ""}
                    </span>
                    {form.postex_pickup_address_code === p.addressCode && (
                      <span className="shrink-0 font-semibold text-[#166534]">Selected</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="submit" variant="primary" loading={saving} className="px-6 py-2.5">
            <Save className="h-4 w-4" /> Save Store Settings
          </Button>
        </div>
      </div>
    </form>
  );
}
