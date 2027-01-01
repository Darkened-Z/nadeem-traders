import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Loader2,
  Download,
  Truck,
  ExternalLink,
  MessageCircle,
  Save,
  Printer,
  X,
  Search,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminBookOrderOnPostex,
  adminGetPostexAirwayBill,
  adminGetPostexAirwayBills,
  adminGetSettings,
  adminListOrders,
  adminPostexStatus,
  adminTrackPostexOrder,
  adminUpdateOrderTracking,
  type OrderListFilters,
} from "../lib/admin";
import { DEFAULT_STORE_SETTINGS, type StoreSettings } from "../lib/store-settings";
import { updateOrderStatus } from "../lib/actions";
import { productPath } from "../lib/catalog";
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  normalizeOrderStatus,
} from "../lib/order-status";
import { useAdminInfiniteQuery, useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, PageHeader, errorMessage, inputClass } from "../components/admin-ui";

const COURIERS = ["PostEx", "TCS", "M&P", "Leopards", "Trax"];

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "All", label: "All" },
  { key: "Pending", label: "To confirm" },
  { key: "Confirmed", label: "To ship" },
  { key: "Shipped", label: "Shipped" },
  { key: "Delivered", label: "Delivered" },
  { key: "Cancelled", label: "Cancelled" },
  { key: "Returned", label: "Returned" },
];

export const Route = createFileRoute("/admin/orders")({
  component: OrdersPage,
});

interface OrderItemRow {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  quantity: number;
  price: number;
}

interface AdminOrderRow {
  id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  total_amount: number;
  discount_amount?: number | null;
  status: string;
  tracking_number: string | null;
  courier: string | null;
  admin_notes: string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  created_at: string | Date;
  items: OrderItemRow[];
}

interface OrderDraft {
  tracking: string;
  courier: string;
  paymentStatus: string;
  paymentMethod: string;
  adminNotes: string;
}

function formatPakPhone(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("0")) return "92" + cleaned.slice(1);
  if (cleaned.startsWith("+92")) return cleaned.slice(1);
  return cleaned;
}

function formatPlacedAt(raw: string | Date): string {
  return new Date(raw).toLocaleString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Karachi",
  });
}

function extractCityHint(address: string): string {
  const parts = address
    .split(/[,\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";
  return parts[parts.length - 1].slice(0, 32);
}

const EMPTY_FILTER_FORM = {
  search: "",
  paymentStatus: "All",
  courier: "All",
  dateFrom: "",
  dateTo: "",
};

function OrdersPage() {
  const qc = useQueryClient();
  const { data: settingsData } = useAdminQuery(["settings"], () => adminGetSettings());
  const storeSettings = settingsData ?? DEFAULT_STORE_SETTINGS;

  const [activeStatus, setActiveStatus] = useState<string>("All");
  const [filterDraft, setFilterDraft] = useState(EMPTY_FILTER_FORM);
  const [appliedFilters, setAppliedFilters] = useState<Omit<OrderListFilters, "beforeId" | "status">>(EMPTY_FILTER_FORM);

  const queryFilters: Omit<OrderListFilters, "beforeId"> = {
    status: activeStatus,
    search: appliedFilters.search,
    paymentStatus: appliedFilters.paymentStatus,
    courier: appliedFilters.courier,
    dateFrom: appliedFilters.dateFrom,
    dateTo: appliedFilters.dateTo,
  };

  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useAdminInfiniteQuery(
    ["orders", queryFilters],
    (beforeId: number | undefined) => adminListOrders({ data: { ...queryFilters, beforeId } }),
    (last) => last.nextBeforeId,
  );

  const [open, setOpen] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, OrderDraft>>({});
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [trackingId, setTrackingId] = useState<number | null>(null);
  const [labelId, setLabelId] = useState<number | null>(null);
  const [cityOverrides, setCityOverrides] = useState<Record<number, string>>({});
  const [liveTrackInfo, setLiveTrackInfo] = useState<Record<number, { status: string; updatedAt?: string }>>({});
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [batchLabelLoading, setBatchLabelLoading] = useState(false);
  const { data: postexStatus } = useAdminQuery(["postex-status"], () => adminPostexStatus());

  const bookOnPostex = async (order: AdminOrderRow, fallbackCity: string) => {
    const cityName = (cityOverrides[order.id] ?? fallbackCity ?? "").trim();
    if (!cityName) {
      toast.error("Enter the destination city before booking on PostEx.");
      return;
    }
    setBookingId(order.id);
    try {
      const res = await adminBookOrderOnPostex({ data: { id: order.id, cityName } });
      patchDraft(order, { tracking: res.trackingNumber, courier: "PostEx" });
      toast.success(`Booked on PostEx! CN: ${res.trackingNumber}${res.emailed ? " (customer emailed)" : ""}`);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBookingId(null);
    }
  };

  const trackLiveOnPostex = async (order: AdminOrderRow, cn: string) => {
    setTrackingId(order.id);
    try {
      const res = await adminTrackPostexOrder({ data: { trackingNumber: cn } });
      const latest = res.history?.[0];
      setLiveTrackInfo((prev) => ({
        ...prev,
        [order.id]: { status: res.transactionStatus, updatedAt: latest?.date },
      }));
      toast.success(`PostEx #${cn}: ${res.transactionStatus}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTrackingId(null);
    }
  };

  const openAirwayBillPdf = async (order: AdminOrderRow, cn: string) => {
    setLabelId(order.id);
    try {
      const res = await adminGetPostexAirwayBill({ data: { trackingNumber: cn } });
      const bytes = Uint8Array.from(atob(res.pdfBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLabelId(null);
    }
  };

  const openBatchAirwayBillsPdf = async (cns: string[]) => {
    const clean = [...new Set(cns.map((c) => c.trim()).filter(Boolean))];
    if (clean.length === 0) {
      toast.error("Select at least one PostEx order with a tracking number.");
      return;
    }
    setBatchLabelLoading(true);
    try {
      const res = await adminGetPostexAirwayBills({ data: { trackingNumbers: clean } });
      const bytes = Uint8Array.from(atob(res.pdfBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      const pages = Math.ceil(clean.length / 3);
      toast.success(`Opened ${clean.length} PostEx label${clean.length === 1 ? "" : "s"} (${pages} A4 page${pages === 1 ? "" : "s"})`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBatchLabelLoading(false);
    }
  };

  const pages = data?.pages ?? [];
  const list = pages.flatMap((p) => p.orders) as unknown as AdminOrderRow[];
  const statusCounts = pages[0]?.statusCounts ?? {};
  const totalMatching = pages[0]?.totalMatching ?? list.length;

  const isPostexRow = (o: AdminOrderRow) =>
    Boolean(o.tracking_number?.trim()) && (o.courier || "PostEx").toLowerCase().includes("postex");
  const postexVisibleOrders = list.filter(isPostexRow);
  const selectedPostexOrders = postexVisibleOrders.filter((o) => selectedOrderIds.includes(o.id));
  const selectedCns = selectedPostexOrders.map((o) => String(o.tracking_number).trim());
  const allPostexSelected =
    postexVisibleOrders.length > 0 && selectedPostexOrders.length === postexVisibleOrders.length;

  const toggleSelectOrder = (id: number) => {
    setSelectedOrderIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleSelectAllPostex = () => {
    setSelectedOrderIds(allPostexSelected ? [] : postexVisibleOrders.map((o) => o.id));
  };

  const getDraft = (o: AdminOrderRow): OrderDraft =>
    drafts[o.id] ?? {
      tracking: o.tracking_number || "",
      courier: o.courier || "PostEx",
      paymentStatus: o.payment_status || "Unpaid",
      paymentMethod: o.payment_method || "COD",
      adminNotes: o.admin_notes || "",
    };

  const patchDraft = (o: AdminOrderRow, patch: Partial<OrderDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [o.id]: { ...getDraft(o), ...patch },
    }));
  };

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ ...filterDraft });
  };

  const handleResetFilters = () => {
    setFilterDraft(EMPTY_FILTER_FORM);
    setAppliedFilters(EMPTY_FILTER_FORM);
    setActiveStatus("All");
  };

  const changeStatus = async (id: number, status: string) => {
    setUpdating(id);
    try {
      await updateOrderStatus({ data: { id, status } });
      toast.success(`Order #${id} marked ${status}`);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUpdating(null);
    }
  };

  const saveOrderDetails = async (order: AdminOrderRow) => {
    const current = getDraft(order);
    setSavingOrderId(order.id);
    try {
      await adminUpdateOrderTracking({
        data: {
          id: order.id,
          tracking_number: current.tracking,
          courier: current.courier,
          payment_status: current.paymentStatus,
          payment_method: current.paymentMethod,
          admin_notes: current.adminNotes,
          status:
            (order.status === "Pending" || order.status === "Confirmed" || order.status === "Processing") &&
            current.tracking.trim()
              ? "Shipped"
              : undefined,
        },
      });
      toast.success(`Saved dispatch & payment details for Order #${order.id}`);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingOrderId(null);
    }
  };

  const exportCSV = () => {
    if (list.length === 0) {
      toast.error("No orders to export");
      return;
    }
    const headers = [
      "Order ID",
      "Date",
      "Customer Name",
      "Phone",
      "Email",
      "Shipping Address",
      "Total Amount (PKR)",
      "Payment Status",
      "Payment Method",
      "Fulfillment Status",
      "Courier",
      "Tracking Number",
      "Admin Notes",
      "Items Summary",
    ];
    const rows = list.map((o) => {
      const itemsSummary = (o.items || []).map((it) => `${it.quantity}x ${it.product_name}`).join(" | ");
      return [
        o.id,
        new Date(o.created_at).toISOString().split("T")[0],
        `"${(o.customer_name || "").replace(/"/g, '""')}"`,
        `"${(o.customer_phone || "").replace(/"/g, '""')}"`,
        `"${(o.customer_email || "").replace(/"/g, '""')}"`,
        `"${(o.shipping_address || "").replace(/"/g, '""')}"`,
        o.total_amount,
        o.payment_status || "Unpaid",
        o.payment_method || "COD",
        normalizeOrderStatus(o.status),
        o.courier || "PostEx",
        `"${(o.tracking_number || "").replace(/"/g, '""')}"`,
        `"${(o.admin_notes || "").replace(/"/g, '""')}"`,
        `"${itemsSummary.replace(/"/g, '""')}"`,
      ].join(",");
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `nadeem-traders-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Orders exported to CSV");
  };

  const hasActiveFilters =
    activeStatus !== "All" ||
    Boolean(appliedFilters.search) ||
    appliedFilters.paymentStatus !== "All" ||
    appliedFilters.courier !== "All" ||
    Boolean(appliedFilters.dateFrom) ||
    Boolean(appliedFilters.dateTo);

  return (
    <>
      <PageHeader
        title={`Orders${!isLoading ? ` (${totalMatching})` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {postexVisibleOrders.length > 0 && postexStatus?.configured && (
              <Button
                variant="secondary"
                loading={batchLabelLoading}
                onClick={() =>
                  openBatchAirwayBillsPdf(
                    selectedCns.length > 0
                      ? selectedCns
                      : postexVisibleOrders.map((o) => String(o.tracking_number).trim()),
                  )
                }
              >
                <Printer className="h-4 w-4" />{" "}
                {selectedCns.length > 0
                  ? `Print Labels (${selectedCns.length} → ${Math.ceil(selectedCns.length / 3)} A4)`
                  : `Print All Labels (${postexVisibleOrders.length} → ${Math.ceil(postexVisibleOrders.length / 3)} A4)`}
              </Button>
            )}
            <Button variant="secondary" onClick={exportCSV} disabled={list.length === 0}>
              <Download className="h-4 w-4" /> Export CSV (PostEx)
            </Button>
          </div>
        }
      />

      {/* Status Filter Tabs */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => {
          const active = activeStatus === tab.key;
          const count = statusCounts[tab.key] ?? 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveStatus(tab.key);
                setOpen(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#1A1A1A] text-white shadow-sm"
                  : "bg-white text-[#4A4A4A] ring-1 ring-black/[0.08] hover:bg-[#FAFAFA]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.key === "Pending" && count > 0 ? (
                <span className="inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {count}
                </span>
              ) : count > 0 && tab.key !== "All" ? (
                <span className={`text-[11px] tabular-nums ${active ? "text-white/75" : "text-[#8A8A8A]"}`}>{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Search & Multi-Filter Bar */}
      <form
        onSubmit={handleApplyFilters}
        className="mb-4 rounded-xl bg-white p-3 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]"
      >
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <label className="block lg:col-span-4">
            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Search</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
              <input
                type="text"
                placeholder="Order #, email, name, phone, CN"
                value={filterDraft.search}
                onChange={(e) => setFilterDraft((prev) => ({ ...prev, search: e.target.value }))}
                className={`${inputClass} pl-8`}
              />
            </div>
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Payment</span>
            <select
              value={filterDraft.paymentStatus}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, paymentStatus: e.target.value }))}
              className={inputClass}
            >
              <option value="All">All</option>
              {PAYMENT_STATUSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1 block text-[11px] font-medium text-[#616161]">Courier</span>
            <select
              value={filterDraft.courier}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, courier: e.target.value }))}
              className={inputClass}
            >
              <option value="All">All</option>
              {COURIERS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block lg:col-span-1">
            <span className="mb-1 block text-[11px] font-medium text-[#616161]">From</span>
            <input
              type="date"
              value={filterDraft.dateFrom}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, dateFrom: e.target.value }))}
              className={inputClass}
            />
          </label>

          <label className="block lg:col-span-1">
            <span className="mb-1 block text-[11px] font-medium text-[#616161]">To</span>
            <input
              type="date"
              value={filterDraft.dateTo}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, dateTo: e.target.value }))}
              className={inputClass}
            />
          </label>

          <div className="flex items-center gap-1.5 lg:col-span-2 lg:justify-end">
            <Button type="submit" variant="primary" className="px-3.5 py-1.5">
              Apply
            </Button>
            {hasActiveFilters && (
              <Button type="button" variant="secondary" onClick={handleResetFilters} className="px-3 py-1.5">
                Reset
              </Button>
            )}
          </div>
        </div>
      </form>

      {selectedCns.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B7DFC9] bg-[#EDF7F1] px-3.5 py-2 text-xs text-[#0B4A36]">
          <span className="font-semibold">
            {selectedCns.length} PostEx label{selectedCns.length === 1 ? "" : "s"} selected · prints on{" "}
            <strong>{Math.ceil(selectedCns.length / 3)} A4 page{Math.ceil(selectedCns.length / 3) === 1 ? "" : "s"}</strong>{" "}
            (up to 3 per sheet)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              loading={batchLabelLoading}
              disabled={!postexStatus?.configured}
              onClick={() => openBatchAirwayBillsPdf(selectedCns)}
              className="py-1 text-xs"
            >
              <Printer className="h-3.5 w-3.5" /> Print 3-per-A4 PDF
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSelectedOrderIds([])}
              className="py-1 text-xs"
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
        {isLoading ? (
          <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-[#616161]" />
        ) : list.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? "No matching orders" : "No orders yet"}
            body={
              hasActiveFilters
                ? "Try clearing your search or status/date filters."
                : "When customers check out, their orders appear here."
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F7F7F7] text-xs font-semibold text-[#616161]">
                <tr>
                  <th className="w-9 pl-4 pr-1 py-2.5">
                    {postexVisibleOrders.length > 0 && (
                      <input
                        type="checkbox"
                        aria-label="Select all PostEx orders for batch printing"
                        checked={allPostexSelected}
                        onChange={toggleSelectAllPostex}
                        className="h-3.5 w-3.5 cursor-pointer rounded border-gray-300 accent-[#0B4A36]"
                      />
                    )}
                  </th>
                  <th className="px-2 py-2.5">Order</th>
                  <th className="py-2.5 pr-3">Customer</th>
                  <th className="hidden py-2.5 pr-3 md:table-cell">Placed</th>
                  <th className="hidden py-2.5 pr-3 sm:table-cell">Payment</th>
                  <th className="py-2.5 pr-3">Fulfilment</th>
                  <th className="hidden py-2.5 pr-3 lg:table-cell">Shipping</th>
                  <th className="py-2.5 pr-3 text-right">Total</th>
                  <th className="py-2.5 pr-4 text-center">Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {list.map((o) => {
                  const phoneForWa = formatPakPhone(o.customer_phone);
                  const draft = getDraft(o);
                  const displayStatus = normalizeOrderStatus(o.status);
                  const paymentStatus = o.payment_status || "Unpaid";
                  const paymentMethod = o.payment_method || "COD";
                  const cityHint = extractCityHint(o.shipping_address);

                  const reviewItems = [
                    ...new Map(
                      (o.items || []).filter((it) => it.product_id).map((it) => [it.product_id, it] as const),
                    ).values(),
                  ].slice(0, 3);
                  const reviewMsg = `Assalam-o-Alaikum ${o.customer_name}! Umeed hai aapko Nadeem Traders ka order #${o.id} pasand aaya. Agar 1 minute ho to apna review zaroor dein, is se doosre customers ki madad hoti hai:\n${reviewItems
                    .map((it) => `${it.product_name}: https://nadeemtraders.com${productPath({ id: it.product_id!, name: it.product_name })}#reviews`)
                    .join("\n")}\nShukriya!`;
                  const confirmMsg = `Assalam-o-Alaikum ${o.customer_name}! Aapka Nadeem Traders order #${o.id} confirm ho chuka hai.\nTotal Bill: Rs. ${Number(o.total_amount).toLocaleString()} (${paymentMethod}).\nAddress: ${o.shipping_address}\nShukriya!`;
                  const trackUrl =
                    draft.tracking && draft.courier.toLowerCase().includes("postex")
                      ? `https://postex.pk/tracking?cn=${encodeURIComponent(draft.tracking)}`
                      : null;
                  const trackingMsg = `Assalam-o-Alaikum ${o.customer_name}! Aapka Nadeem Traders order #${o.id} dispatch ho gaya hai via ${draft.courier}.\nTracking Number (CN): ${draft.tracking || "Pending"}${trackUrl ? `\nTrack karein: ${trackUrl}` : ""}\nShukriya!`;

                  return (
                    <Fragment key={o.id}>
                      <tr onClick={() => setOpen(open === o.id ? null : o.id)} className="cursor-pointer hover:bg-[#FAFAFA]">
                        <td
                          className="w-9 pl-4 pr-1 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isPostexRow(o) && (
                            <input
                              type="checkbox"
                              aria-label={`Select order #${o.id} for batch printing`}
                              checked={selectedOrderIds.includes(o.id)}
                              onChange={() => toggleSelectOrder(o.id)}
                              className="h-3.5 w-3.5 cursor-pointer rounded border-gray-300 accent-[#0B4A36]"
                            />
                          )}
                        </td>
                        <td className="px-2 py-3 font-semibold whitespace-nowrap">
                          <span className="flex items-center gap-1">
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-[#8A8A8A] transition-transform ${open === o.id ? "rotate-180" : ""}`}
                            />
                            #{o.id}
                          </span>
                        </td>
                        <td className="py-3 pr-3 min-w-[10rem]">
                          <div className="font-medium text-[#303030]">{o.customer_name}</div>
                          <div className="text-[11px] text-[#616161] truncate max-w-[14rem]">
                            {o.customer_phone || o.customer_email}
                          </div>
                        </td>
                        <td className="hidden py-3 pr-3 text-xs text-[#616161] whitespace-nowrap md:table-cell">
                          {formatPlacedAt(o.created_at)}
                        </td>
                        <td className="hidden py-3 pr-3 whitespace-nowrap sm:table-cell">
                          <div className="flex items-center gap-1">
                            <Badge tone={paymentStatus}>{paymentStatus}</Badge>
                            <Badge tone="draft">{paymentMethod}</Badge>
                          </div>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <Badge tone={displayStatus}>{displayStatus}</Badge>
                        </td>
                        <td className="hidden py-3 pr-3 text-xs text-[#616161] lg:table-cell">
                          {o.tracking_number ? (
                            <div className="inline-flex items-center gap-1 font-mono text-[#005BD3]">
                              <Truck className="h-3 w-3 shrink-0" />
                              <span>
                                {o.courier || "PostEx"}: {o.tracking_number}
                              </span>
                            </div>
                          ) : (
                            <div className="font-medium text-[#303030]">{o.courier || "Standard delivery"}</div>
                          )}
                          {cityHint && <div className="text-[11px] text-[#8A8A8A] truncate max-w-[11rem]">{cityHint}</div>}
                        </td>
                        <td className="py-3 pr-3 text-right font-medium whitespace-nowrap">
                          Rs. {Number(o.total_amount).toLocaleString()}
                        </td>
                        <td className="py-3 pr-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPrintOrder(o);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#8A8A8A]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#303030] hover:bg-[#FAFAFA] transition-colors"
                              title="Print PostEx Packing Slip / Invoice"
                            >
                              <Printer className="h-3 w-3 text-[#616161]" /> Slip
                            </button>
                            {displayStatus === "Delivered" && phoneForWa && reviewItems.length > 0 && (
                              <a
                                href={`https://wa.me/${phoneForWa}?text=${encodeURIComponent(reviewMsg)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#25D366]/15 px-2.5 py-1 text-xs font-semibold text-[#075E54] hover:bg-[#25D366]/25 transition-colors"
                                title="Request product review via WhatsApp"
                              >
                                <Star className="h-3 w-3" /> Review
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                      {open === o.id && (
                        <tr className="bg-[#FAFAFA]">
                          <td colSpan={9} className="px-4 py-4">
                            <div className="grid gap-6 lg:grid-cols-3">
                              {/* Column 1: Order Items & Delivery */}
                              <div className="space-y-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#616161]">
                                  Items ({o.items?.length || 0})
                                </p>
                                <ul className="space-y-1.5 rounded-lg bg-white p-3 ring-1 ring-black/[0.05]">
                                  {o.items.map((it) => (
                                    <li key={it.id} className="flex justify-between gap-3 text-xs">
                                      <span className="font-medium text-[#303030]">
                                        {it.quantity}× {it.product_name}
                                      </span>
                                      <span className="text-[#616161]">Rs. {(it.price * it.quantity).toLocaleString()}</span>
                                    </li>
                                  ))}
                                </ul>
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-[#616161]">Deliver to</p>
                                  <p className="mt-1 whitespace-pre-line text-xs font-medium text-[#303030]">
                                    {o.shipping_address}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-[#616161]">
                                    {o.customer_phone && (
                                      <a href={`tel:${o.customer_phone}`} className="text-[#005BD3] hover:underline font-mono">
                                        {o.customer_phone}
                                      </a>
                                    )}
                                    {o.customer_email && <span>· {o.customer_email}</span>}
                                  </div>
                                </div>
                              </div>

                              {/* Column 2: Courier, Payment & Admin Notes */}
                              <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-black/[0.05]">
                                <div className="flex items-center gap-2">
                                  <Truck className="h-4 w-4 text-[#166534]" />
                                  <span className="text-xs font-semibold text-[#303030]">
                                    Dispatch, Payment &amp; Notes
                                  </span>
                                </div>
                                <div className="space-y-2.5">
                                  <div className="grid grid-cols-2 gap-2">
                                    <label className="block text-xs text-[#616161]">
                                      Courier
                                      <select
                                        value={draft.courier}
                                        onChange={(e) => patchDraft(o, { courier: e.target.value })}
                                        className={`${inputClass} mt-1`}
                                      >
                                        {COURIERS.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                    <label className="block text-xs text-[#616161]">
                                      Tracking # / CN
                                      <input
                                        type="text"
                                        placeholder="e.g. 240112345678"
                                        value={draft.tracking}
                                        onChange={(e) => patchDraft(o, { tracking: e.target.value })}
                                        className={`${inputClass} mt-1 font-mono`}
                                      />
                                    </label>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    <label className="block text-xs text-[#616161]">
                                      Payment status
                                      <select
                                        value={draft.paymentStatus}
                                        onChange={(e) => patchDraft(o, { paymentStatus: e.target.value })}
                                        className={`${inputClass} mt-1`}
                                      >
                                        {PAYMENT_STATUSES.map((p) => (
                                          <option key={p} value={p}>
                                            {p}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                    <label className="block text-xs text-[#616161]">
                                      Payment method
                                      <select
                                        value={draft.paymentMethod}
                                        onChange={(e) => patchDraft(o, { paymentMethod: e.target.value })}
                                        className={`${inputClass} mt-1`}
                                      >
                                        {PAYMENT_METHODS.map((m) => (
                                          <option key={m} value={m}>
                                            {m}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                  </div>

                                  <label className="block text-xs text-[#616161]">
                                    Internal admin notes
                                    <textarea
                                      rows={2}
                                      placeholder="Packing instructions, caller verification, advance ref..."
                                      value={draft.adminNotes}
                                      onChange={(e) => patchDraft(o, { adminNotes: e.target.value })}
                                      className={`${inputClass} mt-1 resize-y`}
                                    />
                                  </label>

                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <Button
                                      variant="primary"
                                      onClick={() => saveOrderDetails(o)}
                                      loading={savingOrderId === o.id}
                                      className="py-1.5 text-xs"
                                    >
                                      <Save className="h-3 w-3" /> Save Details
                                    </Button>
                                    {trackUrl && (
                                      <a
                                        href={trackUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-[#005BD3] hover:underline"
                                      >
                                        <ExternalLink className="h-3 w-3" /> Track on PostEx
                                      </a>
                                    )}
                                  </div>

                                  <div className="mt-2 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] p-2.5 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11px] font-semibold text-[#303030]">
                                        PostEx Auto-Dispatch
                                      </span>
                                      <span className={`text-[10px] font-semibold ${postexStatus?.configured ? "text-[#166534]" : "text-[#8A8A8A]"}`}>
                                        {postexStatus?.configured ? "API connected" : "Needs POSTEX_API_TOKEN"}
                                      </span>
                                    </div>
                                    {!draft.tracking.trim() ? (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <input
                                          type="text"
                                          placeholder="Destination city (e.g. Lahore)"
                                          value={cityOverrides[o.id] ?? cityHint ?? ""}
                                          onChange={(e) => setCityOverrides((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                          className={`${inputClass} flex-1 min-w-[9rem] py-1 text-xs`}
                                        />
                                        <Button
                                          type="button"
                                          onClick={() => bookOnPostex(o, cityHint || "")}
                                          loading={bookingId === o.id}
                                          disabled={!postexStatus?.configured}
                                          className="py-1 text-xs"
                                        >
                                          <Truck className="h-3 w-3" /> Book on PostEx
                                        </Button>
                                      </div>
                                    ) : draft.courier.toLowerCase().includes("postex") ? (
                                      <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <Button
                                            type="button"
                                            onClick={() => trackLiveOnPostex(o, draft.tracking.trim())}
                                            loading={trackingId === o.id}
                                            disabled={!postexStatus?.configured}
                                            className="py-1 text-xs"
                                          >
                                            Live Track
                                          </Button>
                                          <Button
                                            type="button"
                                            onClick={() => openAirwayBillPdf(o, draft.tracking.trim())}
                                            loading={labelId === o.id}
                                            disabled={!postexStatus?.configured}
                                            className="py-1 text-xs"
                                          >
                                            <Printer className="h-3 w-3" /> Airway Bill PDF
                                          </Button>
                                        </div>
                                        {liveTrackInfo[o.id] && (
                                          <p className="text-[11px] text-[#166534]">
                                            Live status: <strong>{liveTrackInfo[o.id].status}</strong>
                                            {liveTrackInfo[o.id].updatedAt ? ` (${liveTrackInfo[o.id].updatedAt})` : ""}
                                          </p>
                                        )}
                                      </div>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              {/* Column 3: Status & WhatsApp Customer Messenger */}
                              <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-black/[0.05]">
                                <label className="block">
                                  <span className="text-xs font-semibold text-[#616161]">Fulfilment Status</span>
                                  <select
                                    value={displayStatus}
                                    disabled={updating === o.id}
                                    onChange={(e) => changeStatus(o.id, e.target.value)}
                                    className={`${inputClass} mt-1`}
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                {phoneForWa ? (
                                  <div className="pt-2 border-t border-[#EBEBEB] space-y-2">
                                    <span className="block text-xs font-semibold text-[#166534]">
                                      One-Click WhatsApp Messenger
                                    </span>
                                    <div className="flex flex-col gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setPrintOrder(o)}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8A8A8A]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#303030] hover:bg-[#F1F1F1] transition-colors"
                                      >
                                        <Printer className="h-3.5 w-3.5" /> Print PostEx Packing Slip / Invoice
                                      </button>
                                      <a
                                        href={`https://wa.me/${phoneForWa}?text=${encodeURIComponent(confirmMsg)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366]/10 px-2.5 py-1.5 text-xs font-medium text-[#075E54] hover:bg-[#25D366]/20 transition-colors"
                                      >
                                        <MessageCircle className="h-3.5 w-3.5" /> Confirm Order via WhatsApp
                                      </a>
                                      <a
                                        href={`https://wa.me/${phoneForWa}?text=${encodeURIComponent(trackingMsg)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366]/10 px-2.5 py-1.5 text-xs font-medium text-[#075E54] hover:bg-[#25D366]/20 transition-colors"
                                      >
                                        <Truck className="h-3.5 w-3.5" /> Send Tracking via WhatsApp
                                      </a>
                                      {displayStatus === "Delivered" && reviewItems.length > 0 && (
                                        <a
                                          href={`https://wa.me/${phoneForWa}?text=${encodeURIComponent(reviewMsg)}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366]/10 px-2.5 py-1.5 text-xs font-medium text-[#075E54] hover:bg-[#25D366]/20 transition-colors"
                                        >
                                          <Star className="h-3.5 w-3.5" /> Ask for a Review via WhatsApp
                                        </a>
                                      )}
                                      <a
                                        href={`https://wa.me/${phoneForWa}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-center text-[11px] text-[#616161] hover:underline"
                                      >
                                        Direct Chat with Customer ({o.customer_phone}) ↗
                                      </a>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    <button
                                      type="button"
                                      onClick={() => setPrintOrder(o)}
                                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8A8A8A]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#303030] hover:bg-[#F1F1F1] transition-colors"
                                    >
                                      <Printer className="h-3.5 w-3.5" /> Print PostEx Packing Slip / Invoice
                                    </button>
                                    <p className="text-xs text-[#8A8A8A] italic">No phone number provided for WhatsApp.</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {hasNextPage && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
            Load older orders
          </Button>
        </div>
      )}

      {printOrder && (
        <PrintInvoiceModal order={printOrder} settings={storeSettings} onClose={() => setPrintOrder(null)} />
      )}
    </>
  );
}

function PrintInvoiceModal({
  order,
  settings,
  onClose,
}: {
  order: AdminOrderRow;
  settings: StoreSettings;
  onClose: () => void;
}) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 font-[system-ui,-apple-system,'Segoe_UI',sans-serif]">
      <div className="flex max-h-[95vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl overflow-hidden">
        <div className="print:hidden flex items-center justify-between border-b border-[#EBEBEB] bg-[#F7F7F7] px-5 py-3">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-[#166534]" />
            <span className="text-sm font-semibold text-[#303030]">Print Dispatch Slip &amp; Invoice</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={handlePrint} className="py-1.5 text-xs">
              <Printer className="h-3.5 w-3.5" /> Print Now (A4 / Thermal)
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-lg hover:bg-[#EBEBEB] text-[#616161]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 text-[#1A1A1A] print:p-0 print:overflow-visible">
          <div className="flex items-start justify-between border-b-2 border-black pb-5">
            <div className="flex items-center gap-3">
              <img src="/LOGO.png" alt="Nadeem Traders" className="h-14 w-14 object-contain" />
              <div>
                <h1 className="text-xl font-bold tracking-tight uppercase text-black">Nadeem Traders</h1>
                <p className="text-xs font-semibold text-[#78350F]">100% PURITY GUARANTEED · APKA TRUSTED STOP</p>
                <p className="text-[11px] text-[#4A4A4A]">
                  {settings.store_address} · WhatsApp / Support: {settings.store_phone}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block rounded bg-black px-2 py-0.5 text-xs font-bold uppercase text-white">
                {order.payment_status === "Paid" ? "Paid" : order.payment_method || "Cash on Delivery"}
              </span>
              <p className="mt-1 text-base font-bold">Order #{order.id}</p>
              <p className="text-xs text-[#4A4A4A]">
                Date: {new Date(order.created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded border border-black/20 bg-[#F9F9F9] p-3 text-xs">
            <div>
              <span className="font-semibold text-black">Courier:</span> {order.courier || "PostEx Courier"}
            </div>
            <div>
              <span className="font-semibold text-black">Consignment # (CN):</span>{" "}
              <span className="font-mono font-bold">{order.tracking_number || "To be assigned"}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div className="rounded border border-black/20 p-3">
              <p className="font-bold uppercase tracking-wider text-[#616161]">Shipper (Sender)</p>
              <p className="mt-1 font-semibold text-black">Nadeem Traders</p>
              <p className="text-[#4A4A4A]">{settings.store_address}</p>
              <p className="text-[#4A4A4A]">Verified Kiryana &amp; Dry Fruits Source</p>
            </div>
            <div className="rounded border-2 border-black p-3 bg-yellow-50/30">
              <p className="font-bold uppercase tracking-wider text-black">Deliver To (Customer)</p>
              <p className="mt-1 text-sm font-bold text-black">{order.customer_name}</p>
              <p className="font-mono font-bold text-black">{order.customer_phone || "No phone"}</p>
              <p className="mt-1 whitespace-pre-line text-[#1A1A1A]">{order.shipping_address}</p>
            </div>
          </div>

          <table className="mt-5 w-full text-left text-xs border border-black/20">
            <thead className="bg-[#EBEBEB] font-bold text-black">
              <tr>
                <th className="p-2 border-b border-black/20">Item</th>
                <th className="p-2 text-center border-b border-black/20">Qty</th>
                <th className="p-2 text-right border-b border-black/20">Rate</th>
                <th className="p-2 text-right border-b border-black/20">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {(order.items || []).map((it) => (
                <tr key={it.id}>
                  <td className="p-2">
                    <span className="font-semibold">{it.product_name}</span>
                  </td>
                  <td className="p-2 text-center font-bold">{it.quantity}</td>
                  <td className="p-2 text-right">Rs. {Number(it.price).toLocaleString()}</td>
                  <td className="p-2 text-right font-medium">Rs. {(it.price * it.quantity).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {(() => {
            const itemsSum = (order.items || []).reduce((s, it) => s + Number(it.price) * Number(it.quantity), 0);
            const deliveryCharge = Math.max(
              0,
              Number(order.total_amount) + Number(order.discount_amount || 0) - itemsSum,
            );
            return (
              <div className="mt-4 flex justify-end">
                <div className="w-64 rounded border-2 border-black p-3 bg-white text-right space-y-1">
                  <div className="flex justify-between text-xs text-[#4A4A4A]">
                    <span>Delivery ({order.courier || "PostEx"}):</span>
                    <span>{deliveryCharge === 0 ? "FREE" : `Rs. ${deliveryCharge.toLocaleString()}`}</span>
                  </div>
                  <div className="border-t border-black pt-1.5 flex justify-between items-baseline">
                    <span className="text-xs font-bold uppercase text-black">
                      {order.payment_status === "Paid" ? "Total (Paid):" : "Total COD to Collect:"}
                    </span>
                    <span className="text-lg font-black text-black">
                      {order.payment_status === "Paid" ? "Rs. 0" : `Rs. ${Number(order.total_amount).toLocaleString()}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="mt-5 rounded border border-dashed border-black/40 p-2.5 text-center text-[10px] text-[#4A4A4A]">
            <p className="font-bold uppercase text-black">Instructions for Courier Rider</p>
            <p>Please collect exact cash on delivery before handover (unless marked Paid). For queries, call Nadeem Traders.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
