// Submits sitemap URLs (or custom paths passed as CLI args) to IndexNow (Bing / ChatGPT Search / Yandex / Seznam).
// Usage:
//   node scripts/ping-indexnow.mjs
//   node scripts/ping-indexnow.mjs /price-list /guides/red-chilli-in-urdu

const SITE_URL = "https://nadeemtraders.com";
const HOST = new URL(SITE_URL).host;
const KEY = (process.env.INDEXNOW_KEY || "d5ccc842614ddde1514a667d793f0b25").trim();

const args = process.argv.slice(2).filter(Boolean);
let urlList = [];

if (args.length > 0) {
  urlList = [...new Set(args.map((u) => (u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`)))];
} else {
  const smRes = await fetch(`${SITE_URL}/sitemap.xml`);
  if (!smRes.ok) {
    console.error(`Failed to fetch sitemap.xml: HTTP ${smRes.status}`);
    process.exit(1);
  }
  const xml = await smRes.text();
  urlList = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()))];
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: `${SITE_URL}/${KEY}.txt`,
    urlList,
  }),
});

console.log(`IndexNow status=${res.status} ok=${res.ok || res.status === 202} submitted=${urlList.length}`);
if (!res.ok && res.status !== 202) {
  const text = await res.text().catch(() => "");
  console.error(text.slice(0, 300));
  process.exit(1);
}
