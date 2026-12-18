import { Globe } from "lucide-react";

export function CharCount({ value, idealMax, hardMax }: { value: string; idealMax: number; hardMax?: number }) {
  const len = value.trim().length;
  const max = hardMax ?? idealMax;
  const tone =
    len === 0
      ? "text-[#8A8A8A]"
      : len > max
        ? "font-semibold text-[#C72C1E]"
        : len > idealMax - 5
          ? "font-semibold text-[#B45309]"
          : "text-[#166534]";
  return (
    <span className={`text-[11px] tabular-nums ${tone}`}>
      {len} / {idealMax} chars
    </span>
  );
}

export function SerpPreview({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}) {
  const shownTitle = title.trim() || "Page Title | Nadeem Traders";
  const shownDesc =
    description.trim() || "Meta description preview will appear here once you fill in product or SEO details.";
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const breadcrumb = cleanPath
    .split("/")
    .filter(Boolean)
    .join(" › ");

  return (
    <div className="rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#616161]">
        <Globe className="h-3.5 w-3.5" /> Live Google Search Snippet Preview
      </div>
      <div className="rounded-lg bg-white p-3.5 ring-1 ring-black/[0.06]">
        <div className="flex items-center gap-2 text-[12px] text-[#202124]">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#141311] text-[10px] font-bold text-[#E6CE9C]">
            N
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium leading-tight">Nadeem Traders</p>
            <p className="truncate text-[11px] text-[#4D5156]">
              https://nadeemtraders.com{breadcrumb ? ` › ${breadcrumb}` : ""}
            </p>
          </div>
        </div>
        <p className="mt-1.5 line-clamp-1 text-[17px] font-medium leading-snug text-[#1A0DAB]">
          {shownTitle}
        </p>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#4D5156]">
          {shownDesc}
        </p>
      </div>
    </div>
  );
}
