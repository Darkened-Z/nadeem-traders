import { createServerFn } from "@tanstack/react-start";
import { assertAdmin } from "./admin";
import { getGoogleAccessToken } from "./google-service-auth";

const RANGES = [7, 28, 90] as const;
const SITE = process.env.GSC_SITE_URL || "sc-domain:nadeemtraders.com";
const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

type Row = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function query(auth: string, startDate: string, endDate: string, dimensions: string[], rowLimit = 25): Promise<Row[]> {
  const res = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate, endDate, dimensions, rowLimit, dataState: "all" }),
  });
  if (res.status === 403) throw new Error("The service account has no access yet. Add its email as a user in Search Console.");
  if (!res.ok) throw new Error(`Search Console query failed (${res.status})`);
  return ((await res.json()) as { rows?: Row[] }).rows ?? [];
}

async function fetchZeroResultSearches(days: number): Promise<Array<{ query: string; count: number }>> {
  if (!process.env.POSTHOG_PERSONAL_API_KEY || !process.env.POSTHOG_PROJECT_ID) return [];
  try {
    const res = await fetch(`https://us.posthog.com/api/projects/${process.env.POSTHOG_PROJECT_ID}/query/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.POSTHOG_PERSONAL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query: `
            SELECT lower(trim(coalesce(properties.query, ''))) AS q, count() AS n
            FROM events
            WHERE event = 'searched'
              AND timestamp >= now() - INTERVAL ${days} DAY
              AND toInt(coalesce(properties.results, 0)) = 0
              AND length(trim(coalesce(properties.query, ''))) >= 3
            GROUP BY q
            ORDER BY n DESC
            LIMIT 20
          `,
        },
      }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: unknown[][] };
    return (data.results ?? []).map(([q, count]) => ({ query: String(q ?? ""), count: Number(count ?? 0) })).filter((r) => r.query);
  } catch {
    return [];
  }
}

const metrics = (r: Row) => ({
  clicks: r.clicks,
  impressions: r.impressions,
  ctr: Math.round(r.ctr * 1000) / 10,
  position: Math.round(r.position * 10) / 10,
});

const stripHost = (url: string) => url.replace(/^https:\/\/(www\.)?nadeemtraders\.com/, "") || "/";

export const adminGetSearchConsole = createServerFn({ method: "GET" })
  .validator((data: { days: number }) => ({
    days: (RANGES as readonly number[]).includes(data.days) ? data.days : 28,
  }))
  .handler(async ({ data }) => {
    await assertAdmin("search");
    if (!process.env.GSC_SERVICE_ACCOUNT) return { configured: false as const };

    const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
    const start = day(data.days);
    const end = day(0);
    const auth = await getGoogleAccessToken(process.env.GSC_SERVICE_ACCOUNT, GSC_SCOPE);
    const [totals, queries, pages, queryPages, daily, devices, zeroSearches] = await Promise.all([
      query(auth, start, end, []),
      query(auth, start, end, ["query"], 25),
      query(auth, start, end, ["page"], 15),
      query(auth, start, end, ["query", "page"], 100),
      query(auth, start, end, ["date"], 100),
      query(auth, start, end, ["device"], 5),
      fetchZeroResultSearches(data.days),
    ]);

    const named = (rows: Row[]) => rows.map((r) => ({ name: r.keys?.[0] ?? "", ...metrics(r) }));
    const opportunities = queryPages
      .map((r) => ({
        query: r.keys?.[0] ?? "",
        page: stripHost(r.keys?.[1] ?? ""),
        ...metrics(r),
      }))
      .filter((r) => r.query && r.position > 5 && r.position <= 20 && r.impressions >= 3)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 20);

    return {
      configured: true as const,
      days: data.days,
      totals: totals[0] ? metrics(totals[0]) : { clicks: 0, impressions: 0, ctr: 0, position: 0 },
      queries: named(queries),
      pages: named(pages).map((p) => ({ ...p, name: stripHost(p.name) })),
      opportunities,
      zeroSearches,
      daily: named(daily).map(({ name, clicks, impressions }) => ({ day: name, clicks, impressions })),
      devices: named(devices),
    };
  });
