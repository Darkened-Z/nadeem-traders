import {
  PortalShell,
  usePortalSession,
  useUnifiedAdminInfiniteQuery,
  useUnifiedAdminQuery,
  type UnifiedSessionInfo,
} from "./portal-shell";

export type AdminSessionInfo = UnifiedSessionInfo;

export function useAdminSession() {
  const { user, can } = usePortalSession();
  return { user, can };
}

export const useAdminQuery = useUnifiedAdminQuery;
export const useAdminInfiniteQuery = useUnifiedAdminInfiniteQuery;

/** Unified GoHighLevel Portal shell shared across both /portal/* and /admin/* routes. */
export function AdminShell({ initialSession }: { initialSession?: AdminSessionInfo }) {
  return <PortalShell initialSession={initialSession} />;
}
