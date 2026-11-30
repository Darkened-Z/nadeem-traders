export const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["Unpaid", "Paid"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["COD", "Bank Transfer", "JazzCash", "Easypaisa"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export function assertOrderStatus(status: string): asserts status is OrderStatus {
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) throw new Error("Invalid order status");
}

export function assertPaymentStatus(status: string): asserts status is PaymentStatus {
  if (!(PAYMENT_STATUSES as readonly string[]).includes(status)) throw new Error("Invalid payment status");
}

export function normalizeOrderStatus(status?: string | null): string {
  if (!status || status === "Processing") return status === "Processing" ? "Confirmed" : "Pending";
  return status;
}
