import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckSquare,
  ClipboardCheck,
  Coins,
  ExternalLink,
  Hash,
  Home,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  LineChart,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  SearchCheck,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { adminLogin, adminLogout, adminNavCounts, adminSession } from "../lib/admin";
import { portalGetDashboard } from "../lib/portal";
import {
  hasAdminPermission,
  requiredPermissionForAdminPath,
  roleLabel,
  type AdminPermission,
  type AdminUserView,
} from "../lib/admin-roles";

export type UnifiedSessionInfo = {
  authed: boolean;
  user: AdminUserView | null;
  dbConnected: boolean;
  secretConfigured: boolean;
  masterPasswordConfigured: boolean;
};

type WorkspaceContextValue = {
  user: AdminUserView | null;
  isLead: boolean;
  can: (perm: AdminPermission) => boolean;
  lockOut: () => void;
};

const PortalContext = createContext<WorkspaceContextValue>({
  user: null,
  isLead: false,
  can: () => false,
  lockOut: () => {},
});

export function usePortalSession() {
  return useContext(PortalContext);
}

let lastPortalActivityAt = Date.now();
let portalActivityBound = false;
const PORTAL_IDLE_POLL_CUTOFF_MS = 5 * 60_000;

function bindPortalActivityListeners() {
  if (portalActivityBound || typeof window === "undefined") return;
  portalActivityBound = true;
  const mark = () => {
    lastPortalActivityAt = Date.now();
  };
  for (const ev of ["pointerdown", "keydown", "scroll", "focus"] as const) {
    window.addEventListener(ev, mark, { passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") mark();
  });
}

function isPortalUserActive(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.visibilityState === "visible" &&
    Date.now() - lastPortalActivityAt < PORTAL_IDLE_POLL_CUTOFF_MS
  );
}

export function usePortalQuery<T>(key: unknown[], fn: () => Promise<T>, refetchInterval?: number) {
  const { lockOut } = usePortalSession();
  useEffect(() => {
    bindPortalActivityListeners();
  }, []);
  const query = useQuery({
    queryKey: ["portal", ...key],
    queryFn: fn,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    retry: false,
    ...(refetchInterval
      ? { refetchInterval: () => (isPortalUserActive() ? refetchInterval : false) }
      : {}),
  });
  useEffect(() => {
    if (query.error instanceof Error && query.error.message === "Unauthorized") lockOut();
  }, [query.error, lockOut]);
  return query;
}

export function useUnifiedAdminQuery<T>(key: unknown[], fn: () => Promise<T>) {
  const { lockOut } = usePortalSession();
  const query = useQuery({ queryKey: ["admin", ...key], queryFn: fn, retry: false });
  useEffect(() => {
    if (query.error instanceof Error && query.error.message === "Unauthorized") lockOut();
  }, [query.error, lockOut]);
  return query;
}

export function useUnifiedAdminInfiniteQuery<T, C>(
  key: unknown[],
  fn: (cursor: C | undefined) => Promise<T>,
  nextCursor: (lastPage: T, pages: T[]) => C | undefined,
) {
  const { lockOut } = usePortalSession();
  const query = useInfiniteQuery({
    queryKey: ["admin", ...key],
    queryFn: ({ pageParam }) => fn(pageParam as C | undefined),
    initialPageParam: undefined as C | undefined,
    getNextPageParam: nextCursor,
    retry: false,
  });
  useEffect(() => {
    if (query.error instanceof Error && query.error.message === "Unauthorized") lockOut();
  }, [query.error, lockOut]);
  return query;
}

export function memberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type NavIcon = typeof Home;

type UnifiedNavItem = {
  to: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  permission: AdminPermission;
  badgeKey?:
    | "unread"
    | "tasks"
    | "report"
    | "pendingOrders"
    | "totalProducts"
    | "openMessages"
    | "pendingReviews";
  badgeTone?: "blue" | "alert" | "neutral";
};

const NAV_GROUPS: Array<{ title: string; items: UnifiedNavItem[] }> = [
  {
    title: "Team Workspace",
    items: [
      {
        to: "/portal",
        label: "Command Center",
        icon: LayoutDashboard,
        exact: true,
        permission: "overview",
      },
      {
        to: "/portal/channels",
        label: "Channels & Chat",
        icon: Hash,
        permission: "overview",
        badgeKey: "unread",
        badgeTone: "blue",
      },
      {
        to: "/portal/tasks",
        label: "Daily Work & Tasks",
        icon: CheckSquare,
        permission: "overview",
        badgeKey: "tasks",
        badgeTone: "neutral",
      },
      {
        to: "/portal/reports",
        label: "Daily Reports",
        icon: ClipboardCheck,
        permission: "overview",
        badgeKey: "report",
      },
      { to: "/portal/team", label: "Team & Roles", icon: Users, permission: "overview" },
    ],
  },
  {
    title: "Sales",
    items: [
      { to: "/admin", label: "Store Overview", icon: Home, exact: true, permission: "overview" },
      {
        to: "/admin/orders",
        label: "Orders",
        icon: ShoppingCart,
        permission: "orders",
        badgeKey: "pendingOrders",
        badgeTone: "alert",
      },
      { to: "/admin/rates", label: "Daily Rates", icon: Coins, permission: "rates" },
      { to: "/admin/coupons", label: "Coupons", icon: Ticket, permission: "coupons" },
      { to: "/admin/customers", label: "Customers", icon: Users, permission: "customers" },
    ],
  },
  {
    title: "Catalog",
    items: [
      {
        to: "/admin/products",
        label: "Products",
        icon: Package,
        permission: "catalog",
        badgeKey: "totalProducts",
        badgeTone: "neutral",
      },
      { to: "/admin/categories", label: "Categories", icon: Tags, permission: "catalog" },
      { to: "/admin/guides", label: "Guides & SEO CMS", icon: BookOpen, permission: "catalog" },
    ],
  },
  {
    title: "Customer Care",
    items: [
      {
        to: "/admin/reviews",
        label: "Q&A & Reviews",
        icon: MessageSquareQuote,
        permission: "reviews",
        badgeKey: "pendingReviews",
        badgeTone: "alert",
      },
      {
        to: "/admin/messages",
        label: "Messages",
        icon: Inbox,
        permission: "messages",
        badgeKey: "openMessages",
        badgeTone: "alert",
      },
    ],
  },
  {
    title: "Insights",
    items: [
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3, permission: "analytics" },
      {
        to: "/admin/google-analytics",
        label: "Google Analytics",
        icon: LineChart,
        permission: "google_analytics",
      },
      { to: "/admin/visitors", label: "Visitors & Funnel", icon: Activity, permission: "visitors" },
      { to: "/admin/search", label: "Google Search", icon: SearchCheck, permission: "search" },
    ],
  },
  {
    title: "Store",
    items: [
      { to: "/admin/homepage", label: "Homepage", icon: LayoutTemplate, permission: "homepage" },
      { to: "/admin/settings", label: "Store Settings", icon: Settings, permission: "settings" },
      { to: "/admin/team", label: "Team & Access", icon: ShieldCheck, permission: "team" },
    ],
  },
];

export function PortalShell({
  initialSession,
  children,
}: {
  initialSession?: UnifiedSessionInfo;
  children?: ReactNode;
}) {
  const [session, setSession] = useState<UnifiedSessionInfo | null>(initialSession ?? null);
  const [navOpen, setNavOpen] = useState(false);
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (initialSession) {
      setSession(initialSession);
      return;
    }
    adminSession()
      .then((s) => setSession(s))
      .catch(() =>
        setSession({
          authed: false,
          user: null,
          dbConnected: true,
          secretConfigured: true,
          masterPasswordConfigured: true,
        }),
      );
  }, [initialSession]);

  useEffect(() => setNavOpen(false), [pathname]);

  const authed = Boolean(session?.authed && session?.user);

  const lockOut = () => {
    qc.removeQueries({ queryKey: ["portal"] });
    qc.removeQueries({ queryKey: ["admin"] });
    setSession((s) =>
      s
        ? { ...s, authed: false, user: null }
        : {
            authed: false,
            user: null,
            dbConnected: true,
            secretConfigured: true,
            masterPasswordConfigured: true,
          },
    );
  };

  // Live session check (signs out revoked/suspended members automatically)
  useEffect(() => {
    if (!authed) return;
    let stopped = false;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      adminSession()
        .then((s) => {
          if (!stopped && !s.authed) lockOut();
        })
        .catch(() => {});
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [authed]);

  const pulse = useQuery({
    queryKey: ["portal", "pulse"],
    queryFn: () => portalGetDashboard(),
    enabled: authed,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const navCountsQuery = useQuery({
    queryKey: ["admin", "nav-counts"],
    queryFn: () => adminNavCounts(),
    enabled: authed,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (!session) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F1F1F1]">
        <Loader2 className="h-6 w-6 animate-spin text-[#616161]" />
      </div>
    );
  }

  if (!session.authed || !session.user) {
    return (
      <PortalLogin
        session={session}
        onSuccess={async () => {
          const fresh = await adminSession();
          setSession(fresh);
          qc.invalidateQueries({ queryKey: ["portal"] });
          qc.invalidateQueries({ queryKey: ["admin"] });
          router.invalidate();
        }}
      />
    );
  }

  const user = session.user;
  const isLead = user.role === "owner" || user.role === "manager";
  const can = (permission: AdminPermission) => hasAdminPermission(user.role, permission);

  const isAdminPath = pathname.startsWith("/admin");
  const allowedOnRoute = isAdminPath ? can(requiredPermissionForAdminPath(pathname)) : true;

  const adminCounts = navCountsQuery.data ?? {
    pendingOrders: 0,
    totalProducts: 0,
    openMessages: 0,
    pendingReviews: 0,
  };
  const unreadTotal = pulse.data?.stats.unreadTotal ?? 0;
  const myPendingTasks = Math.max(
    0,
    (pulse.data?.stats.myTotal ?? 0) - (pulse.data?.stats.myDone ?? 0),
  );
  const reportPending = pulse.data ? !pulse.data.myReportSubmitted : false;

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => can(item.permission)),
  })).filter((g) => g.items.length > 0);

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to || pathname === `${to}/` : pathname.startsWith(to);

  const logout = async () => {
    await adminLogout();
    lockOut();
    router.invalidate();
  };

  const todayLabel = new Date().toLocaleDateString("en-PK", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const badgeCountFor = (key?: UnifiedNavItem["badgeKey"]): number => {
    if (!key || key === "report") return 0;
    if (key === "unread") return unreadTotal;
    if (key === "tasks") return myPendingTasks;
    return adminCounts[key] ?? 0;
  };

  const itemBase =
    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-all duration-200";

  const nav = (
    <nav className="ghl-scroll h-full overflow-y-auto p-3">
      {visibleGroups.map((group, gi) => (
        <div
          key={group.title}
          className={`motion-safe:animate-[admin-nav-in_320ms_ease-out_both] ${gi > 0 ? "mt-4" : ""}`}
          style={{ animationDelay: `${gi * 45}ms` }}
        >
          <p className="mb-1 px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B6B6B]">
            {group.title}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item.to, item.exact);
              const Icon = item.icon;
              const count = badgeCountFor(item.badgeKey);
              const dot = item.badgeKey === "report" && reportPending;

              return (
                <Link
                  key={item.to}
                  to={item.to as "/portal"}
                  className={`${itemBase} ${
                    active
                      ? "bg-white text-[#1A1A1A] shadow-[0_2px_6px_-1px_rgba(26,26,26,0.12),0_1px_2px_rgba(26,26,26,0.06)] ring-1 ring-black/[0.05]"
                      : "text-[#3A3A3A] hover:bg-white/75 hover:text-[#1A1A1A] hover:shadow-[0_1px_3px_rgba(26,26,26,0.06)]"
                  }`}
                >
                  <span
                    className={`absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-[#C9A24A] transition-transform duration-200 ${
                      active ? "scale-y-100" : "scale-y-0"
                    }`}
                  />
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
                      active ? "text-[#0B4A36]" : ""
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                  {count > 0 ? (
                    <span
                      className={`ml-auto inline-flex min-w-[1.25rem] shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                        item.badgeTone === "alert"
                          ? "bg-[#EA580C] text-white"
                          : item.badgeTone === "blue"
                            ? "bg-[#0B4A36] text-white"
                            : "bg-black/[0.09] text-[#3A3A3A]"
                      }`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                  {dot ? (
                    <span
                      className="ml-auto h-2 w-2 shrink-0 rounded-full bg-[#EA580C]"
                      title="Daily report not submitted yet"
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <a
        href="https://nadeemtraders.com"
        target="_blank"
        rel="noopener noreferrer"
        className={`${itemBase} mt-5 border-t border-black/10 pt-3 text-[#3A3A3A] hover:bg-white/75 hover:text-[#1A1A1A]`}
      >
        <ExternalLink className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        View store
      </a>
    </nav>
  );

  return (
    <PortalContext.Provider value={{ user, isLead, can, lockOut }}>
      <div className="ghl-portal min-h-screen bg-[#F7F7F8] font-[system-ui,-apple-system,'Segoe_UI',sans-serif] text-[#303030]">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 bg-[#1A1A1A] px-3 text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] sm:px-4">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10 lg:hidden"
            onClick={() => setNavOpen((o) => !o)}
            aria-label="Toggle navigation"
          >
            {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/portal" className="flex items-center gap-2">
            <img src="/LOGO.png" alt="" className="h-7 w-7 rounded-md bg-white object-contain" />
            <span className="text-sm font-semibold">Nadeem Traders</span>
          </Link>
          <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/75 md:inline-flex">
            {todayLabel} · PKT
          </span>

          <div className="ml-auto flex items-center gap-2.5 sm:gap-3">
            {reportPending && pathname !== "/portal/reports" && (
              <Link
                to="/portal/reports"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A24A] px-2.5 py-1.5 text-xs font-semibold text-[#1A1A1A] transition-colors hover:bg-[#d8b563]"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Submit Daily Report</span>
                <span className="sm:hidden">Report</span>
              </Link>
            )}
            {!reportPending && pulse.data && (
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25 md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Report submitted
              </span>
            )}
            <div className="hidden items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs sm:flex">
              <span className="font-medium text-white">{user.name}</span>
              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#E8D29B]">
                {roleLabel(user.role)}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-white/80 hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <div className="flex">
          <aside className="sticky top-14 z-10 hidden h-[calc(100vh-3.5rem)] w-[17rem] shrink-0 border-r border-black/[0.08] bg-[#E3E4E6] shadow-[4px_0_16px_-4px_rgba(26,26,26,0.12),1px_0_3px_rgba(26,26,26,0.06)] lg:block">
            {nav}
          </aside>
          {navOpen && (
            <div className="fixed inset-0 top-14 z-30 lg:hidden">
              <div
                className="absolute inset-0 bg-black/40 motion-safe:animate-[admin-fade-in_200ms_ease-out_both]"
                onClick={() => setNavOpen(false)}
              />
              <aside className="relative h-full w-[17rem] max-w-[85vw] border-r border-black/[0.08] bg-[#E3E4E6] shadow-[8px_0_24px_rgba(0,0,0,0.2)] motion-safe:animate-[admin-drawer-in_240ms_cubic-bezier(0.2,0.8,0.2,1)_both]">
                {nav}
              </aside>
            </div>
          )}

          <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6">
            <div className={`mx-auto ${isAdminPath ? "max-w-[1000px]" : "max-w-[1280px]"}`}>
              {!session.dbConnected && (
                <div className="mb-4 rounded-xl bg-[#FFEB78] px-4 py-3 text-[13px] text-[#4F4700]">
                  Database not connected — set DATABASE_URL to save changes.
                </div>
              )}
              {allowedOnRoute ? (
                (children ?? <Outlet />)
              ) : (
                <div className="mx-auto mt-12 max-w-md rounded-xl bg-white p-8 text-center shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-[#303030]">Access restricted</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#616161]">
                    Your current role ({roleLabel(user.role)}) does not have permission for this
                    section. Ask the Store Owner if you need access.
                  </p>
                  <Link
                    to="/portal"
                    className="mt-5 inline-flex items-center rounded-lg bg-[#303030] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A1A1A]"
                  >
                    Back to Command Center
                  </Link>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </PortalContext.Provider>
  );
}

function PortalLogin({
  session,
  onSuccess,
}: {
  session: UnifiedSessionInfo;
  onSuccess: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await adminLogin({ data: { email: email.trim() || undefined, password, remember } });
      await onSuccess();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ghl-portal grid min-h-screen place-items-center bg-[#F1F1F1] px-4 py-12 text-[#303030]">
      <div className="ghl-pop-in w-full max-w-sm rounded-xl bg-white p-6 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06] sm:p-7">
        <div className="flex items-center gap-2.5">
          <img src="/LOGO.png" alt="" className="h-9 w-9 object-contain" />
          <div>
            <h1 className="text-sm font-semibold text-[#303030]">Nadeem Traders</h1>
            <p className="text-xs text-[#616161]">portal.nadeemtraders.com · Team &amp; Admin</p>
          </div>
        </div>

        <h2 className="mt-5 text-lg font-bold text-[#303030]">Log in</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#616161]">
          Sign in with your team credentials for channels, daily tasks, daily reports, and store
          admin.
        </p>

        {!session.dbConnected && (
          <div className="mt-4 rounded-lg bg-[#FFEB78] p-3 text-xs text-[#4F4700]">
            Database is not connected in this environment.
          </div>
        )}

        {!session.secretConfigured && (
          <div className="mt-3 rounded-lg bg-[#FEE8EB] px-3 py-2 text-xs text-[#8E0B21]">
            ADMIN_SESSION_SECRET (32+ chars) is not configured on the server.
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#303030]">
              Work Email <span className="font-normal text-[#616161]">(optional for owner)</span>
            </label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@nadeemtraders.com"
              className="w-full rounded-lg border border-[#8A8A8A] bg-white px-3 py-2 text-sm text-[#303030] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#303030] focus:ring-2 focus:ring-[#303030]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#303030]">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#8A8A8A] bg-white px-3 py-2 text-sm text-[#303030] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#303030] focus:ring-2 focus:ring-[#303030]/15"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#303030]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-[#8A8A8A] accent-[#303030]"
            />
            Remember this device for 7 days
          </label>

          {err && (
            <div className="rounded-lg bg-[#FEE8EB] px-3 py-2 text-xs font-medium text-[#8E0B21]">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !session.secretConfigured}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#303030] px-4 py-2 text-[13px] font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors hover:bg-[#1A1A1A] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
            Log in
          </button>
        </form>
      </div>
    </div>
  );
}
