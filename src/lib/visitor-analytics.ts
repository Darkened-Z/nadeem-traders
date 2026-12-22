import { createServerFn } from "@tanstack/react-start";
import { assertAdmin } from "./admin";

const RANGES = [1, 7, 30, 90] as const;
export type VisitorRange = (typeof RANGES)[number];

async function hogql(query: string): Promise<any[][]> {
  const res = await fetch(`https://us.posthog.com/api/projects/${process.env.POSTHOG_PROJECT_ID}/query/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.POSTHOG_PERSONAL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
  });
  if (!res.ok) throw new Error(`PostHog query failed (${res.status})`);
  return (await res.json()).results ?? [];
}

export const adminGetVisitorAnalytics = createServerFn({ method: "GET" })
  .validator((data: { days: number; pakistanOnly?: boolean }) => ({
    days: (RANGES as readonly number[]).includes(data.days) ? data.days : 7,
    pakistanOnly: Boolean(data.pakistanOnly),
  }))
  .handler(async ({ data }) => {
    await assertAdmin("visitors");
    if (!process.env.POSTHOG_PERSONAL_API_KEY || !process.env.POSTHOG_PROJECT_ID) return { configured: false as const };

    const geoClause = data.pakistanOnly ? " AND properties.$geoip_country_code = 'PK'" : "";
    const since = `timestamp >= now() - INTERVAL ${data.days} DAY${geoClause}`;
    const aiDomains =
      "('chatgpt.com','chat.openai.com','perplexity.ai','www.perplexity.ai','claude.ai','gemini.google.com','copilot.microsoft.com','you.com','phind.com')";
    const [funnel, abandoned, sources, aiSources, devices, searches, whatsapp, products, daily] = await Promise.all([
      hogql(`
        SELECT
          uniqIf(distinct_id, event = '$pageview'),
          uniqIf(distinct_id, event = 'product_viewed'),
          uniqIf(distinct_id, event = 'added_to_cart'),
          uniqIf(distinct_id, event = 'checkout_started'),
          uniqIf(distinct_id, event = 'checkout_submitted'),
          uniqIf(distinct_id, event = 'order_placed'),
          countIf(event = '$pageview'),
          uniqIf(properties.$session_id, event = '$pageview')
        FROM events WHERE ${since}`),
      hogql(`
        SELECT coalesce(properties.last_field, 'never typed') AS field, count()
        FROM events WHERE event = 'checkout_abandoned' AND ${since}
        GROUP BY field ORDER BY count() DESC`),
      hogql(`
        SELECT if(notEmpty(coalesce(properties.utm_source, '')), properties.utm_source, properties.$referring_domain) AS source,
               uniq(distinct_id)
        FROM events WHERE event = '$pageview' AND ${since}
        GROUP BY source ORDER BY uniq(distinct_id) DESC LIMIT 8`),
      hogql(`
        SELECT lower(if(notEmpty(coalesce(properties.utm_source, '')), properties.utm_source, properties.$referring_domain)) AS source,
               uniq(distinct_id)
        FROM events
        WHERE event = '$pageview' AND ${since}
          AND (lower(coalesce(properties.$referring_domain, '')) IN ${aiDomains}
               OR lower(coalesce(properties.utm_source, '')) IN ${aiDomains}
               OR lower(coalesce(properties.utm_source, '')) IN ('chatgpt','perplexity','claude','gemini','copilot'))
        GROUP BY source ORDER BY uniq(distinct_id) DESC LIMIT 8`),
      hogql(`
        SELECT properties.$device_type AS device, uniq(distinct_id)
        FROM events WHERE event = '$pageview' AND ${since}
        GROUP BY device ORDER BY uniq(distinct_id) DESC`),
      hogql(`
        SELECT lower(properties.query) AS q, count(), min(toInt(properties.results))
        FROM events WHERE event = 'searched' AND ${since}
        GROUP BY q ORDER BY count() DESC LIMIT 10`),
      hogql(`
        SELECT coalesce(nullIf(properties.label, ''), 'WhatsApp link') AS label, count()
        FROM events WHERE event = 'whatsapp_clicked' AND ${since}
        GROUP BY label ORDER BY count() DESC LIMIT 8`),
      hogql(`
        SELECT properties.product_name AS product, countIf(event = 'product_viewed'), countIf(event = 'added_to_cart')
        FROM events WHERE event IN ('product_viewed', 'added_to_cart') AND ${since}
        GROUP BY product ORDER BY countIf(event = 'product_viewed') DESC LIMIT 10`),
      hogql(`
        SELECT toDate(toTimeZone(timestamp, 'Asia/Karachi')) AS day, uniqIf(distinct_id, event = '$pageview'), uniqIf(distinct_id, event = 'order_placed')
        FROM events WHERE event IN ('$pageview', 'order_placed') AND ${since}
        GROUP BY day ORDER BY day`),
    ]);

    const [visitors, viewed, added, checkout, submitted, ordered, pageviews, sessions] = (funnel[0] ?? []).map(Number);
    const pairs = (rows: any[][]) => rows.map(([name, count]) => ({ name: String(name ?? "Unknown"), count: Number(count) }));
    return {
      configured: true as const,
      days: data.days,
      totals: { visitors, sessions, pageviews },
      funnel: [
        { step: "Visited the site", count: visitors },
        { step: "Viewed a product", count: viewed },
        { step: "Added to bag", count: added },
        { step: "Opened checkout", count: checkout },
        { step: "Pressed Place Order", count: submitted },
        { step: "Order placed", count: ordered },
      ],
      abandoned: pairs(abandoned),
      sources: pairs(sources),
      aiSources: pairs(aiSources),
      devices: pairs(devices),
      whatsapp: pairs(whatsapp),
      searches: searches.map(([q, count, results]) => ({ query: String(q), count: Number(count), results: Number(results) })),
      products: products.map(([name, views, adds]) => ({ name: String(name ?? "Unknown"), views: Number(views), adds: Number(adds) })),
      daily: daily.map(([day, v, o]) => ({ day: String(day), visitors: Number(v), orders: Number(o) })),
    };
  });

export const adminGetCheckoutIssues = createServerFn({ method: "GET" })
  .validator((data: { days?: number }) => ({
    days: data?.days && (RANGES as readonly number[]).includes(data.days) ? data.days : 30,
  }))
  .handler(async ({ data }) => {
    await assertAdmin(["analytics", "visitors"]);
    if (!process.env.POSTHOG_PERSONAL_API_KEY || !process.env.POSTHOG_PROJECT_ID) {
      return { configured: false as const };
    }
    const since = `timestamp >= now() - INTERVAL ${data.days} DAY`;
    const [summary, abandonedFields, recent] = await Promise.all([
      hogql(`
        SELECT
          countIf(event = 'checkout_abandoned'),
          countIf(event = 'order_failed')
        FROM events
        WHERE event IN ('checkout_abandoned', 'order_failed') AND ${since}
      `),
      hogql(`
        SELECT coalesce(nullIf(properties.last_field, ''), 'never typed') AS field, count()
        FROM events
        WHERE event = 'checkout_abandoned' AND ${since}
        GROUP BY field ORDER BY count() DESC LIMIT 8
      `),
      hogql(`
        SELECT
          formatDateTime(toTimeZone(timestamp, 'Asia/Karachi'), '%Y-%m-%d %H:%i') AS ts,
          event,
          coalesce(nullIf(properties.reason, ''), nullIf(properties.error, ''), nullIf(properties.last_field, ''), '—') AS detail,
          coalesce(nullIf(properties.$pathname, ''), '/') AS path,
          coalesce(properties.$device_type, 'Unknown') AS device,
          coalesce(toIntOrNull(toString(properties.total)), toIntOrNull(toString(properties.value)), 0) AS value
        FROM events
        WHERE event IN ('checkout_abandoned', 'order_failed') AND ${since}
        ORDER BY timestamp DESC
        LIMIT 25
      `),
    ]);
    const [abandonedCount, failedCount] = (summary[0] ?? [0, 0]).map(Number);
    return {
      configured: true as const,
      days: data.days,
      abandonedCount,
      failedCount,
      abandonedFields: abandonedFields.map(([name, count]) => ({ name: String(name ?? "Unknown"), count: Number(count) })),
      recent: recent.map(([ts, event, detail, path, device, value]) => ({
        ts: String(ts ?? ""),
        event: String(event ?? ""),
        detail: String(detail ?? "—"),
        path: String(path ?? "/"),
        device: String(device ?? "Unknown"),
        value: Number(value ?? 0),
      })),
    };
  });
