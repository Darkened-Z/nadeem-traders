import { SITE_URL } from "./structured-data";

// Public domain-ownership proof served at /<key>.txt (not a secret). Can be overridden via INDEXNOW_KEY.
export const DEFAULT_INDEXNOW_KEY = "d5ccc842614ddde1514a667d793f0b25";
const INDEXNOW_HOST = new URL(SITE_URL).host;

export async function pingIndexNow(pathsOrUrls: string[]): Promise<{ ok: boolean; status?: number; submitted: number }> {
  const key = (process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();
  if (!key) return { ok: false, submitted: 0 };

  const uniqueUrls = [
    ...new Set(
      pathsOrUrls
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => (p.startsWith("http://") || p.startsWith("https://") ? p : `${SITE_URL}${p.startsWith("/") ? "" : "/"}${p}`)),
    ),
  ].slice(0, 10_000);

  if (uniqueUrls.length === 0) return { ok: true, submitted: 0 };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: INDEXNOW_HOST,
        key,
        keyLocation: `${SITE_URL}/${key}.txt`,
        urlList: uniqueUrls,
      }),
      signal: controller.signal,
    });
    return { ok: res.ok || res.status === 202, status: res.status, submitted: uniqueUrls.length };
  } catch {
    return { ok: false, submitted: 0 };
  } finally {
    clearTimeout(timeout);
  }
}
