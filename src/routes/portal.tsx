import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "../components/portal-shell";
import { adminSession } from "../lib/admin";

export const Route = createFileRoute("/portal")({
  loader: () => adminSession(),
  staleTime: 0,
  headers: () => ({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  }),
  head: () => ({
    meta: [
      { title: "Team Portal — Nadeem Traders" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PortalLayoutRoute,
});

function PortalLayoutRoute() {
  const initialSession = Route.useLoaderData();
  return <PortalShell initialSession={initialSession} />;
}
