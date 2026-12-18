import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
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
  PanelLeftClose,
  PanelLeftOpen,
  SearchCheck,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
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

export function usePortalQuery<T>(key: unknown[], fn: () => Promise<T>, refetchInterval?: number) {
  const { lockOut } = usePortalSession();
  const query = useQuery({
    queryKey: ["portal", ...key],
    queryFn: fn,
    retry: false,
    ...(refetchInterval ? { refetchInterval } : {}),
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
  badgeKey?: "unread" | "tasks" | "report" | "pendingOrders" | "totalProducts" | "openMessages" | "pendingReviews";
  badgeTone?: "blue" | "alert" | "neutral";
};

const NAV_GROUPS: Array<{ title: string; items: UnifiedNavItem[] }> = [
  {
    title: "Team Workspace",
    items: [
      { to: "/portal", label: "Command Center", icon: LayoutDashboard, exact: true, permission: "overview" },
      { to: "/portal/channels", label: "Channels & Chat", icon: Hash, permission: "overview", badgeKey: "unread", badgeTone: "blue" },
      { to: "/portal/tasks", label: "Daily Work & Tasks", icon: CheckSquare, permission: "overview", badgeKey: "tasks", badgeTone: "neutral" },
      { to: "/portal/reports", label: "Daily Reports", icon: ClipboardCheck, permission: "overview", badgeKey: "report" },
      { to: "/portal/team", label: "Team & Roles", icon: Users, permission: "overview" },
    ],
  },
  {
    title: "Sales",
    items: [
      { to: "/admin", label: "Store Overview", icon: Home, exact: true, permission: "overview" },
      { to: "/admin/orders", label: "Orders", icon: ShoppingCart, permission: "orders", badgeKey: "pendingOrders", badgeTone: "alert" },
      { to: "/admin/rates", label: "Daily Rates", icon: Coins, permission: "rates" },
      { to: "/admin/coupons", label: "Coupons", icon: Ticket, permission: "coupons" },
      { to: "/admin/customers", label: "Customers", icon: Users, permission: "customers" },
    ],
  },
  {
    title: "Catalog",
    items: [
      { to: "/admin/products", label: "Products", icon: Package, permission: "catalog", badgeKey: "totalProducts", badgeTone: "neutral" },
      { to: "/admin/categories", label: "Categories", icon: Tags, permission: "catalog" },
      { to: "/admin/guides", label: "Guides & SEO CMS", icon: BookOpen, permission: "catalog" },
    ],
  },
  {
    title: "Customer Care",
    items: [
      { to: "/admin/reviews", label: "Q&A & Reviews", icon: MessageSquareQuote, permission: "reviews", badgeKey: "pendingReviews", badgeTone: "alert" },
      { to: "/admin/messages", label: "Messages", icon: Inbox, permission: "messages", badgeKey: "openMessages", badgeTone: "alert" },
    ],
  },
  {
    title: "Insights",
    items: [
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3, permission: "analytics" },
      { to: "/admin/google-analytics", label: "Google Analytics", icon: LineChart, permission: "google_analytics" },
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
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

  useEffect(() => setMobileOpen(false), [pathname]);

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
    const timer = window.setInterval(check, 60_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [authed]);

  const pulse = useQuery({
    queryKey: ["portal", "pulse"],
    queryFn: () => portalGetDashboard(),
    enabled: authed,
    refetchInterval: 20_000,
    retry: false,
  });

  const navCountsQuery = useQuery({
    queryKey: ["admin", "nav-counts"],
    queryFn: () => adminNavCounts(),
    enabled: authed,
    staleTime: 30_000,
    retry: false,
  });

  if (!session) {
    return (
      <div className="ghl-portal grid min-h-screen place-items-center bg-[#0F172A]">
        <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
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
  const myPendingTasks = Math.max(0, (pulse.data?.stats.myTotal ?? 0) - (pulse.data?.stats.myDone ?? 0));
  const reportPending = pulse.data ? !pulse.data.myReportSubmitted : false;

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => can(item.permission)),
  })).filter((g) => g.items.length > 0);

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to || pathname === `${to}/` : pathname.startsWith(to);

  const allItems = visibleGroups.flatMap((g) => g.items);
  const activeNav = allItems.find((n) => isActive(n.to, n.exact));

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

  const sidebarContent = (isMobile = false) => {
    const compact = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-[#111827] text-slate-200">
        {/* Workspace Header */}
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.08] px-3.5">
          <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#155EEF] to-[#3B82F6] text-white shadow-[0_6px_18px_-4px_rgba(21,94,239,0.75)]">
            <Sparkles className="h-4.5 w-4.5" />
            <span className="ghl-live-dot absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#111827] bg-emerald-400" />
          </div>
          {!compact && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-bold tracking-tight text-white">Nadeem Traders</p>
              <p className="truncate text-[11px] font-medium text-slate-400">portal.nadeemtraders.com</p>
            </div>
          )}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              title={compact ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            >
              {compact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Unified Navigation */}
        <nav className="ghl-scroll flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              {!compact && (
                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.to, item.exact);
                  const Icon = item.icon;
                  const count = badgeCountFor(item.badgeKey);
                  const dot = item.badgeKey === "report" && reportPending;

                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to as "/portal"}
                        title={compact ? item.label : undefined}
                        className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
                          active
                            ? "bg-[#155EEF] text-white shadow-[0_6px_16px_-4px_rgba(21,94,239,0.65)]"
                            : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                            active ? "text-white" : "text-slate-400 group-hover:text-white"
                          }`}
                        />
                        {!compact && <span className="truncate flex-1">{item.label}</span>}
                        {!compact && count > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              active
                                ? "bg-white/20 text-white"
                                : item.badgeTone === "alert"
                                  ? "bg-rose-500 text-white"
                                  : item.badgeTone === "blue"
                                    ? "bg-[#155EEF] text-white"
                                    : "bg-white/10 text-slate-200"
                            }`}
                          >
                            {count > 99 ? "99+" : count}
                          </span>
                        )}
                        {!compact && dot && (
                          <span
                            className={`h-2 w-2 rounded-full ${active ? "bg-amber-300" : "bg-amber-400"}`}
                            title="Daily report not submitted yet"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="border-t border-white/[0.08] pt-3">
            <a
              href="https://nadeemtraders.com"
              target="_blank"
              rel="noreferrer"
              title={compact ? "Live Storefront" : undefined}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              {!compact && <span className="truncate">View Live Store</span>}
            </a>
          </div>
        </nav>

        {/* User Profile Footer */}
        <div className="border-t border-white/[0.08] p-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-xs font-bold text-white">
              {memberInitials(user.name)}
            </div>
            {!compact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
                <p className="truncate text-[11px] text-slate-400">{roleLabel(user.role)}</p>
              </div>
            )}
            {!compact && (
              <button
                type="button"
                onClick={logout}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <PortalContext.Provider value={{ user, isLead, can, lockOut }}>
      <div className="ghl-portal flex min-h-screen bg-[#F4F7FB] text-slate-900">
        {/* Desktop Sidebar */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 transition-[width] duration-250 ease-out md:block ${
            collapsed ? "w-[70px]" : "w-[258px]"
          }`}
        >
          {sidebarContent(false)}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 w-[268px] max-w-[82vw] animate-[admin-drawer-in_0.22s_ease-out]">
              {sidebarContent(true)}
            </div>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] font-bold tracking-tight text-slate-900 sm:text-[18px]">
                  {activeNav?.label ?? (isAdminPath ? "Store Operations" : "Team Portal")}
                </h1>
              </div>
              <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 sm:inline-flex">
                {todayLabel} · PKT
              </span>
            </div>

            <div className="flex items-center gap-2">
              {reportPending && pathname !== "/portal/reports" && (
                <Link
                  to="/portal/reports"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(21,94,239,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#004EEB]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Submit Daily Report</span>
                  <span className="sm:hidden">Report</span>
                </Link>
              )}
              {!reportPending && pulse.data && (
                <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Report submitted
                </span>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
            {allowedOnRoute ? (
              children ?? <Outlet />
            ) : (
              <div className="ghl-card mx-auto mt-12 max-w-md p-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                  <Lock className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">Access restricted</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Your current role ({roleLabel(user.role)}) does not have permission for this section. Ask the Store Owner if you need access.
                </p>
                <Link
                  to="/portal"
                  className="mt-5 inline-flex items-center rounded-xl bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004EEB]"
                >
                  Back to Command Center
                </Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </PortalContext.Provider>
  );
}

function PortalLogin({ session, onSuccess }: { session: UnifiedSessionInfo; onSuccess: () => Promise<void> }) {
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
    <div className="ghl-portal relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B1120] px-4 py-12">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #155EEF 0%, transparent 70%)" }}
      />

      <div className="ghl-pop-in relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-white p-7 shadow-2xl sm:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#155EEF] to-[#3B82F6] text-white shadow-[0_8px_20px_-4px_rgba(21,94,239,0.65)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">Nadeem Traders Portal</h1>
            <p className="text-xs font-medium text-slate-500">portal.nadeemtraders.com · All-in-One Workspace &amp; Admin</p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-600">
          One sign-in for your team channels, daily tasks, daily shift reports, and store operations based on your role.
        </p>

        {!session.dbConnected && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200">
            Database is not connected in this environment.
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Work Email <span className="font-normal text-slate-400">(leave blank for Owner master key)</span>
            </label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@nadeemtraders.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/15"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-[#155EEF]"
            />
            Keep me signed in for 7 days on this device
          </label>

          {err && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !session.secretConfigured}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-4px_rgba(21,94,239,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#004EEB] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Sign in to Portal
          </button>
        </form>
      </div>
    </div>
  );
}
