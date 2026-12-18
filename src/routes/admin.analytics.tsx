import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Loader2, TrendingUp, ShoppingCart, DollarSign, CheckCircle2 } from "lucide-react";
import { adminGetAnalytics } from "../lib/admin";
import { adminGetCheckoutIssues } from "../lib/visitor-analytics";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Card, EmptyState, PageHeader } from "../components/admin-ui";

export const Route = createFileRoute("/admin/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { data, isLoading } = useAdminQuery(["analytics"], () => adminGetAnalytics());
  const checkoutIssues = useAdminQuery(["checkout-issues", 30], () => adminGetCheckoutIssues({ data: { days: 30 } }));

  if (isLoading || !data) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }

  const { rev, topProducts, statusCounts, recentDaily } = data;

  const totalSalesAll = topProducts.reduce((acc: number, p: any) => acc + (Number(p.total_sales) || 0), 0) || 1;

  return (
    <>
      <PageHeader title="Analytics &amp; Performance" />

      {/* Top 4 Key Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between text-[#616161]">
            <p className="text-[13px] font-medium">Total Revenue</p>
            <DollarSign className="h-4 w-4 text-[#166534]" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#303030]">
            Rs. {Number(rev.total_revenue || 0).toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-[#616161]">Excludes cancelled orders</p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between text-[#616161]">
            <p className="text-[13px] font-medium">Total Orders</p>
            <ShoppingCart className="h-4 w-4 text-[#005BD3]" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{rev.total_orders}</p>
          <p className="mt-0.5 text-[11px] text-[#616161]">{rev.pending_orders} pending dispatch</p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between text-[#616161]">
            <p className="text-[13px] font-medium">Average Order Value</p>
            <TrendingUp className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#303030]">
            Rs. {Number(rev.avg_order_value || 0).toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-[#616161]">Average cart size</p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between text-[#616161]">
            <p className="text-[13px] font-medium">Fulfillment Rate</p>
            <CheckCircle2 className="h-4 w-4 text-[#166534]" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#303030]">
            {rev.total_orders > 0 ? Math.round((rev.delivered_orders / rev.total_orders) * 100) : 0}%
          </p>
          <p className="mt-0.5 text-[11px] text-[#616161]">{rev.delivered_orders} delivered parcels</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Top-Selling Commodities Leaderboard */}
        <Card title="Top-Selling Commodities (By Revenue)">
          {topProducts.length === 0 ? (
            <EmptyState title="No sales data yet" body="Top commodities will appear once orders are placed." />
          ) : (
            <div className="space-y-3.5 pt-2">
              {topProducts.map((p: any) => {
                const pct = Math.round(((Number(p.total_sales) || 0) / totalSalesAll) * 100);
                return (
                  <div key={p.product_name} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs font-semibold">
                      <span className="text-[#303030]">{p.product_name}</span>
                      <span className="text-[#1A1A1A]">Rs. {Number(p.total_sales).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#616161]">
                      <span>{p.total_qty} units / packs sold</span>
                      <span>{pct}% of sales</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBEBEB]">
                      <div className="h-full rounded-full bg-[#1A1A1A]" style={{ width: `${Math.max(5, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Order Status Pipeline */}
        <Card title="Order Pipeline &amp; Fulfillment">
          {statusCounts.length === 0 ? (
            <EmptyState title="No orders" body="Fulfillment status will show as orders arrive." />
          ) : (
            <div className="space-y-3 pt-2">
              {statusCounts.map((sc: any) => (
                <div
                  key={sc.status}
                  className="flex items-center justify-between rounded-lg border border-[#EBEBEB] p-3 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone={sc.status}>{sc.status}</Badge>
                    <span className="text-[#616161]">orders</span>
                  </div>
                  <span className="text-sm font-bold text-[#303030]">{sc.count}</span>
                </div>
              ))}

              <div className="rounded-lg bg-[#F7F7F7] p-3 text-xs text-[#616161] space-y-1 mt-4">
                <p className="font-semibold text-[#303030]">PostEx Courier Integration</p>
                <p>
                  Orders marked as <em>Shipped</em> with a PostEx tracking number allow customers to track their COD parcels directly.
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 30-Day Daily Sales Activity Table */}
      <Card title="30-Day Daily Sales Activity" className="mt-6">
        {recentDaily.length === 0 ? (
          <EmptyState title="No recent activity" body="Daily volume will appear as sales occur." />
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EBEBEB] text-[#616161] font-semibold">
              <tr>
                <th className="py-2.5">Date</th>
                <th className="py-2.5 text-center">Orders Placed</th>
                <th className="py-2.5 text-right">Daily Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB]">
              {recentDaily.map((d: any) => (
                <tr key={d.day} className="hover:bg-[#FAFAFA]">
                  <td className="py-2.5 font-medium text-[#303030]">
                    {new Date(d.day).toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short" })}
                  </td>
                  <td className="py-2.5 text-center font-bold text-[#303030]">{d.orders}</td>
                  <td className="py-2.5 text-right font-semibold text-[#166534]">
                    Rs. {Number(d.revenue).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Abandoned Checkout & Failed Orders Feed */}
      <Card title="Abandoned Checkouts &amp; Failed Orders (Last 30 Days)" className="mt-6">
        {checkoutIssues.isLoading ? (
          <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-[#616161]" />
        ) : !checkoutIssues.data || !checkoutIssues.data.configured ? (
          <p className="py-6 text-center text-xs text-[#8A8A8A]">
            Connect PostHog (`POSTHOG_PERSONAL_API_KEY` + `POSTHOG_PROJECT_ID`) to monitor abandoned checkouts and failed order attempts here.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#EBEBEB] p-3">
                <p className="text-[11px] font-medium text-[#616161]">Abandoned Checkouts</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#303030]">
                  {checkoutIssues.data.abandonedCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-[#EBEBEB] p-3">
                <p className="text-[11px] font-medium text-[#616161]">Failed Order Submits</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#C70A24]">
                  {checkoutIssues.data.failedCount.toLocaleString()}
                </p>
              </div>
              <div className="col-span-2 rounded-lg border border-[#EBEBEB] p-3 sm:col-span-1">
                <p className="text-[11px] font-medium text-[#616161]">Top Drop-off Field</p>
                <p className="mt-1 truncate text-sm font-bold text-[#303030]">
                  {checkoutIssues.data.abandonedFields[0]?.name ?? "None"}
                </p>
              </div>
            </div>

            {checkoutIssues.data.recent.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#8A8A8A]">
                No abandoned checkouts or failed orders recorded in the last 30 days.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EBEBEB] font-semibold text-[#616161]">
                    <tr>
                      <th className="py-2 pr-3">Time (PKT)</th>
                      <th className="py-2 pr-3">Event</th>
                      <th className="py-2 pr-3">Field / Reason</th>
                      <th className="py-2 pr-3">Page</th>
                      <th className="py-2 pr-3">Device</th>
                      <th className="py-2 text-right">Cart Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEBEB]">
                    {checkoutIssues.data.recent.map((ev, idx) => (
                      <tr key={`${ev.ts}-${idx}`} className="hover:bg-[#FAFAFA]">
                        <td className="py-2 pr-3 whitespace-nowrap tabular-nums text-[#616161]">{ev.ts}</td>
                        <td className="py-2 pr-3">
                          <Badge tone={ev.event === "order_failed" ? "critical" : "warning"}>
                            <AlertCircle className="mr-1 inline h-3 w-3" />
                            {ev.event === "order_failed" ? "Failed Order" : "Abandoned"}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 font-medium text-[#303030]">{ev.detail}</td>
                        <td className="max-w-[10rem] truncate py-2 pr-3 text-[#616161]">{ev.path}</td>
                        <td className="py-2 pr-3 text-[#616161]">{ev.device}</td>
                        <td className="py-2 text-right tabular-nums font-medium">
                          {ev.value > 0 ? `Rs. ${ev.value.toLocaleString("en-PK")}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
