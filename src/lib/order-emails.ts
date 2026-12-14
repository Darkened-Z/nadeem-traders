import { escapeHtml, sendTransactionalEmail } from "./mailer";
import type { StoreSettings } from "./store-settings";

const SITE_URL = "https://nadeemtraders.com";

export interface OrderEmailItem {
  name: string;
  quantity: number;
  price: number;
}

export interface SendOrderStatusEmailInput {
  orderId: number;
  customerName: string;
  customerEmail: string;
  status: string;
  totalAmount: number;
  items: OrderEmailItem[];
  deliveryFee?: number;
  trackingNumber?: string | null;
  courier?: string | null;
  settings: Pick<StoreSettings, "store_address" | "store_email">;
}

export function adminNotificationEmail(settings: Pick<StoreSettings, "store_email">): string {
  return process.env.ADMIN_EMAIL || settings.store_email;
}

/** Sends order status/tracking confirmation to the customer and an alert copy to the store admin. */
export async function sendOrderStatusEmail({
  orderId,
  customerName,
  customerEmail,
  status,
  totalAmount,
  items,
  deliveryFee,
  trackingNumber,
  courier,
  settings,
}: SendOrderStatusEmailInput): Promise<{ customerEmailed: boolean; adminEmailed: boolean }> {
  const adminEmail = adminNotificationEmail(settings);
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail);
  const safeStatus = escapeHtml(status);
  const safeAddress = escapeHtml(settings.store_address);
  const trackPageUrl = `${SITE_URL}/track-order?id=${orderId}`;
  const cleanTracking = trackingNumber?.trim() || "";
  const cleanCourier = courier?.trim() || "PostEx";
  const postexUrl =
    cleanTracking && cleanCourier.toLowerCase().includes("postex")
      ? `https://postex.pk/tracking?cn=${encodeURIComponent(cleanTracking)}`
      : null;

  const itemsHtml = items
    .map(
      (item) =>
        `<li>${escapeHtml(item.name)} &times; ${item.quantity} - Rs. ${(
          Number(item.price) * Number(item.quantity)
        ).toLocaleString()}</li>`,
    )
    .join("");

  const deliveryRowHtml =
    deliveryFee !== undefined
      ? `<p style="font-size: 14px; color: #333333; margin-top: 12px;">Delivery (${escapeHtml(cleanCourier)}): <strong>${
          deliveryFee === 0 ? "FREE" : `Rs. ${deliveryFee.toLocaleString()}`
        }</strong></p>`
      : "";

  const trackingHtml = cleanTracking
    ? `<div style="margin-top: 16px; padding: 12px 14px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; font-size: 13px; color: #14532d;">
        <strong>Dispatch Tracking (${escapeHtml(cleanCourier)}):</strong>
        <span style="font-family: monospace; font-weight: bold;">${escapeHtml(cleanTracking)}</span>
        ${
          postexUrl
            ? `<div style="margin-top: 6px;"><a href="${escapeHtml(postexUrl)}" style="color: #0B4A36; font-weight: bold; text-decoration: underline;">Track on PostEx &rarr;</a></div>`
            : ""
        }
      </div>`
    : "";

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #fdfdfd;">
      <div style="background-color: #0B4A36; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 24px;">Nadeem Traders</h1>
        <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">Order Update</p>
      </div>
      <div style="padding: 20px; color: #333333; line-height: 1.6;">
        <p>Dear <strong>${safeName}</strong>,</p>
        <p>Your order <strong>#${orderId}</strong> status has been updated to: <span style="background-color: #e6f2ed; color: #0B4A36; padding: 4px 8px; border-radius: 6px; font-weight: bold; font-size: 14px;">${safeStatus}</span></p>
        ${trackingHtml}

        <h3 style="border-bottom: 2px solid #f3f4f6; padding-bottom: 8px; margin-top: 24px;">Order Summary</h3>
        <ul style="padding-left: 20px; margin-top: 10px;">
          ${itemsHtml}
        </ul>
        ${deliveryRowHtml}
        <p style="font-size: 16px; font-weight: bold; margin-top: 12px;">Total Amount: <span style="color: #0B4A36;">Rs. ${Number(totalAmount).toLocaleString()}</span></p>

        <div style="margin-top: 24px; padding: 15px; background-color: #f9fafb; border-radius: 8px; font-size: 12px; color: #6b7280; border-left: 4px solid #0B4A36;">
          <strong>Live Order Tracking:</strong> View live status anytime on <a href="${escapeHtml(trackPageUrl)}" style="color: #0B4A36; font-weight: bold; text-decoration: underline;">Track Order #${orderId}</a>.
          <br/><br/>
          <em style="font-size: 11px;">* Note: This email was sent to your registered address: ${safeEmail}</em>
        </div>
      </div>
      <div style="text-align: center; padding: 15px; font-size: 12px; color: #9ca3af; border-top: 1px solid #f3f4f6; margin-top: 24px;">
        &copy; ${new Date().getFullYear()} Nadeem Traders. ${safeAddress}.
      </div>
    </div>
  `;

  let customerEmailed = false;
  if (customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    try {
      const sent = await sendTransactionalEmail({
        to: customerEmail,
        subject: `[Order #${orderId}] Status Update: ${status}`,
        html: emailHtml,
      });
      customerEmailed = sent.ok;
      if (!sent.ok && !sent.simulated) {
        console.error(`Failed to send order email to ${customerEmail} via Resend:`, sent.error);
      }
    } catch (err) {
      console.error(`Failed to send order email to ${customerEmail} via Resend:`, err);
    }
  }

  let adminEmailed = false;
  if (adminEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    try {
      const sent = await sendTransactionalEmail({
        to: adminEmail,
        subject: `[Admin Alert - Order #${orderId}] Status: ${status}`,
        html:
          `<div style="background: #fff3cd; color: #856404; padding: 12px; border: 1px solid #ffeeba; border-radius: 6px; margin-bottom: 20px;">
            <strong>Admin Notification:</strong> This is a copy of the customer notification sent for Order #${orderId}.
          </div>` + emailHtml,
      });
      adminEmailed = sent.ok;
      if (!sent.ok && !sent.simulated) {
        console.error(`Failed to send admin order email copy via Resend:`, sent.error);
      }
    } catch (err) {
      console.error(`Failed to send admin order email copy via Resend:`, err);
    }
  }

  return { customerEmailed, adminEmailed };
}
