// Auto-load .env in Node.js production if process.env.DATABASE_URL is not already set
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // Ignore if .env doesn't exist or environment variables are already set
  }
}

import "./lib/error-capture";
import { initDb } from "./lib/db";

// Initialize the database on startup (only in dev or when explicitly opted in via RUN_DB_INIT=true)
if (process.env.RUN_DB_INIT === "true" || process.env.NODE_ENV !== "production") {
  initDb().catch((err) => {
    console.error("Database initialization failed on startup:", err);
  });
}

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"error": true, "status": 500, "unhandled": true} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; error?: unknown; status?: unknown; statusCode?: unknown; message?: unknown };
    return payload.unhandled === true || payload.error === true || payload.status === 500 || payload.statusCode === 500;
  } catch {
    return false;
  }
}

const PORTAL_SHORT_PATHS = new Set(["/channels", "/tasks", "/reports", "/team"]);

function isPortalHost(request: Request): boolean {
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(":")[0]
    .toLowerCase();
  return host.startsWith("portal.");
}

function handlePortalHost(request: Request): Response | null {
  if (!isPortalHost(request)) return null;

  const url = new URL(request.url);
  if (url.pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }
  if (url.pathname === "/" || url.pathname === "") {
    return Response.redirect(new URL(`/portal${url.search}`, url.origin), 302);
  }
  if (PORTAL_SHORT_PATHS.has(url.pathname)) {
    return Response.redirect(new URL(`/portal${url.pathname}${url.search}`, url.origin), 302);
  }
  return null;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const portalRedirect = handlePortalHost(request);
      if (portalRedirect) return portalRedirect;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      if (isPortalHost(request)) {
        const headers = new Headers(normalized.headers);
        headers.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(normalized.body, {
          status: normalized.status,
          statusText: normalized.statusText,
          headers,
        });
      }
      return normalized;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
