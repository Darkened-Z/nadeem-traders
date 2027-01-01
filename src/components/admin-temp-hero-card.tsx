import { useRef, useState, type ChangeEvent } from "react";
import { CalendarClock, Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { isTempHeroActive } from "../lib/store-settings";
import { optimizeImageFile } from "./admin-image-upload";
import { Button, Card, Field, inputClass } from "./admin-ui";

const PRESET_DAYS = [1, 3, 7, 14, 30];

function remainingText(expiresAt?: string): string | null {
  const raw = (expiresAt ?? "").trim();
  if (!raw) return null;
  const ms = Date.parse(raw) - Date.now();
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return "Expired";
  const hours = Math.ceil(ms / 3_600_000);
  if (hours < 24) return `${hours}h left`;
  const days = Math.floor(hours / 24);
  const remH = hours % 24;
  return remH > 0 ? `${days}d ${remH}h left` : `${days}d left`;
}

export function TempHeroCard({
  form,
  update,
}: {
  form: Record<string, string>;
  update: (key: string, val: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [daysInput, setDaysInput] = useState("7");

  const img = (form.temp_hero_image ?? "").trim();
  const expiresAt = (form.temp_hero_expires_at ?? "").trim();
  const active = isTempHeroActive({ temp_hero_image: img, temp_hero_expires_at: expiresAt });
  const rem = remainingText(expiresAt);

  const applyDays = (days: number) => {
    const safe = Math.min(365, Math.max(1, Math.round(days)));
    setDaysInput(String(safe));
    const until = new Date(Date.now() + safe * 86_400_000).toISOString();
    update("temp_hero_expires_at", until);
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }
    setOptimizing(true);
    try {
      const { dataUrl, sizeKb } = await optimizeImageFile(file, 1400, 0.8);
      if (dataUrl.length > 600_000) {
        const retry = await optimizeImageFile(file, 1100, 0.72);
        update("temp_hero_image", retry.dataUrl);
        toast.success(`Banner ready (${retry.sizeKb} KB WebP). Click Save/Publish to make it live.`);
      } else {
        update("temp_hero_image", dataUrl);
        toast.success(`Banner ready (${sizeKb} KB WebP). Click Save/Publish to make it live.`);
      }
      if (!expiresAt || !isTempHeroActive({ temp_hero_image: "x", temp_hero_expires_at: expiresAt })) {
        applyDays(Number(daysInput) || 7);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process image");
    } finally {
      setOptimizing(false);
    }
  };

  const clearTempHero = () => {
    update("temp_hero_image", "");
    update("temp_hero_expires_at", "");
    update("temp_hero_label", "");
  };

  const statusPill = !img
    ? { label: "Not set", cls: "bg-[#F4F4F5] text-[#616161]" }
    : active
      ? { label: rem ? `Active · ${rem}` : "Active · No expiry", cls: "bg-[#EDF7F1] text-[#0B4A36]" }
      : { label: "Expired (default slides showing)", cls: "bg-[#FEF2F2] text-[#991B1B]" };

  const formattedExpiry =
    expiresAt && Number.isFinite(Date.parse(expiresAt))
      ? new Date(expiresAt).toLocaleString("en-PK", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

  return (
    <Card
      title="Temporary Hero Image (X Days)"
      action={
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPill.cls}`}>
          <CalendarClock className="h-3 w-3" /> {statusPill.label}
        </span>
      }
    >
      <p className="mb-4 text-xs leading-relaxed text-[#616161]">
        Upload a temporary campaign image (e.g. Eid, Ramadan, New Year 15% OFF) to replace the homepage hero slider for a
        set number of days. When the timer ends, the homepage automatically switches back to your normal slides.
      </p>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#D4D4D8] bg-[#FAFAFA]">
            {img ? (
              <img src={img} alt="Temporary hero preview" className="h-full w-full object-cover" />
            ) : (
              <div className="px-4 text-center text-xs text-[#8A8A8A]">
                <UploadCloud className="mx-auto mb-1.5 h-6 w-6 text-[#A1A1AA]" />
                Recommended: 1400×900 or 16:9 landscape
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            <Button
              type="button"
              variant="secondary"
              loading={optimizing}
              onClick={() => fileRef.current?.click()}
              className="py-1.5 text-xs"
            >
              {optimizing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" />
              )}
              {img ? "Change Image" : "Upload Image"}
            </Button>
            {img && (
              <Button type="button" variant="secondary" onClick={clearTempHero} className="py-1.5 text-xs text-[#B91C1C]">
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <Field label="Or paste image URL">
            <input
              type="text"
              placeholder="https://... or upload above"
              value={img.startsWith("data:") ? "" : img}
              onChange={(e) => update("temp_hero_image", e.target.value)}
              className={inputClass}
            />
            {img.startsWith("data:") && (
              <p className="mt-1 text-[11px] text-[#0B4A36]">
                Uploaded WebP image stored ({Math.round((img.length * 3) / 4 / 1024)} KB). Click Save/Publish to apply.
              </p>
            )}
          </Field>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#303030]">Show for how many days?</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => applyDays(d)}
                  className="rounded-lg bg-[#F4F4F5] px-2.5 py-1 text-xs font-semibold text-[#303030] transition hover:bg-[#0B4A36] hover:text-white"
                >
                  {d}d
                </button>
              ))}
              <div className="flex items-center gap-1.5 pl-1">
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={daysInput}
                  onChange={(e) => setDaysInput(e.target.value)}
                  className={`${inputClass} w-20 py-1 text-xs`}
                  aria-label="Custom number of days"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => applyDays(Number(daysInput) || 7)}
                  className="py-1 text-xs"
                >
                  Set
                </Button>
              </div>
            </div>
            {formattedExpiry && (
              <p className="text-[11px] text-[#616161]">
                Expires automatically on <strong>{formattedExpiry}</strong> (PKT).
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Optional Badge Label">
              <input
                type="text"
                placeholder="e.g. New Year · 15% OFF"
                value={form.temp_hero_label ?? ""}
                onChange={(e) => update("temp_hero_label", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Click Link">
              <input
                type="text"
                placeholder="/shop"
                value={form.temp_hero_href ?? "/shop"}
                onChange={(e) => update("temp_hero_href", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </div>
    </Card>
  );
}
