// Pages/queries sitting at positions 5-20 in Google: the cheapest rankings to improve.
// Usage: node --env-file=.env.local scripts/gsc-opportunities.mjs [days=28]
// Also resubmits the sitemap with --sitemap.
import { createSign } from "node:crypto";

const SITE = "sc-domain:nadeemtraders.com";
const days = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 28);

const account = JSON.parse(process.env.GSC_SERVICE_ACCOUNT ?? "null");
if (!account) throw new Error("GSC_SERVICE_ACCOUNT is not set");

const now = Math.floor(Date.now() / 1000);
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
  iss: account.client_email,
  scope: "https://www.googleapis.com/auth/webmasters",
  aud: "https://oauth2.googleapis.com/token",
  iat: now,
  exp: now + 3600,
})}`;
const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url");
const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
});
const { access_token: token } = await tokenRes.json();
if (!token) throw new Error(`Token request failed (${tokenRes.status})`);
const auth = { Authorization: `Bearer ${token}` };
const site = encodeURIComponent(SITE);

if (process.argv.includes("--sitemap")) {
  const map = encodeURIComponent("https://nadeemtraders.com/sitemap.xml");
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${site}/sitemaps/${map}`, { method: "PUT", headers: auth });
  console.log(`Sitemap resubmitted: HTTP ${res.status}\n`);
}

const day = (offset) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ startDate: day(days + 3), endDate: day(3), dimensions: ["query", "page"], rowLimit: 1000 }),
});
if (!res.ok) throw new Error(`Search Analytics failed: HTTP ${res.status} ${await res.text()}`);
const rows = (await res.json()).rows ?? [];

const fmt = (r) =>
  [r.position.toFixed(1).padStart(5), String(r.impressions).padStart(6), String(r.clicks).padStart(5), `${(r.ctr * 100).toFixed(1)}%`.padStart(6)].join(" ");
const head = "  pos   impr click    ctr";

const striking = rows.filter((r) => r.position >= 5 && r.position <= 20).sort((a, b) => b.impressions - a.impressions);
console.log(`Last ${days} days: ${rows.length} query/page pairs\n`);
console.log(`Striking distance (positions 5-20), by impressions:\n${head}  query  ->  page`);
for (const r of striking.slice(0, 40)) {
  console.log(`${fmt(r)}  ${r.keys[0]}  ->  ${r.keys[1].replace("https://nadeemtraders.com", "")}`);
}

const lowCtr = rows.filter((r) => r.position < 5 && r.impressions >= 20 && r.ctr < 0.03).sort((a, b) => b.impressions - a.impressions);
if (lowCtr.length) {
  console.log(`\nTop 5 but rarely clicked (rewrite the title/description):\n${head}  query  ->  page`);
  for (const r of lowCtr.slice(0, 20)) console.log(`${fmt(r)}  ${r.keys[0]}  ->  ${r.keys[1].replace("https://nadeemtraders.com", "")}`);
}

if (process.argv.includes("--aeo")) {
  const aeoRx = /\b(fayde|benefits|uses|vs|versus|in urdu|meaning|kaise|kitna|price|per kg|what|how|taseer|pechan|pehchan)\b/i;
  const aeoRows = rows.filter((r) => aeoRx.test(r.keys[0])).sort((a, b) => b.impressions - a.impressions);
  console.log(`\nAEO question & intent queries (top 40 by impressions):\n${head}  query  ->  page`);
  for (const r of aeoRows.slice(0, 40)) {
    console.log(`${fmt(r)}  ${r.keys[0]}  ->  ${r.keys[1].replace("https://nadeemtraders.com", "")}`);
  }
}
