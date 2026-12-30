import { escapeHtml, sendTransactionalEmail } from "./mailer";
import type { StoreSettings } from "./store-settings";

const SITE_URL = "https://nadeemtraders.com";
const SUPPORT_PHONE_DISPLAY = "+92-3397002925";
const SUPPORT_WA_DIGITS = "923397002925";

export interface OrderEmailItem {
  name: string;
  weight?: string | null;
  quantity: number;
  price: number;
}

export interface SendOrderStatusEmailInput {
  orderId: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  status: string;
  totalAmount: number;
  items: OrderEmailItem[];
  deliveryFee?: number;
  discountAmount?: number;
  trackingNumber?: string | null;
  courier?: string | null;
  settings: Pick<StoreSettings, "store_address" | "store_email">;
}

export function adminNotificationEmail(settings: Pick<StoreSettings, "store_email">): string {
  return process.env.ADMIN_EMAIL || settings.store_email;
}

type StatusCopy = {
  kind: "received" | "confirmed" | "shipped" | "delivered" | "cancelled" | "updated";
  badge: string;
  badgeBg: string;
  badgeColor: string;
  eyebrow: string;
  subject: string;
  openingLines: string[];
  afterSummaryLine?: string;
};

function resolveStatusCopy(
  status: string,
  orderId: number,
  cleanCourier: string,
  cleanTracking: string,
): StatusCopy {
  const s = status.trim().toLowerCase();

  if (s.includes("pending") || s.includes("received")) {
    return {
      kind: "received",
      badge: "Order Received",
      badgeBg: "#e6f2ed",
      badgeColor: "#0B4A36",
      eyebrow: "Order Confirmation",
      subject: `Order Received — #${orderId} | Nadeem Traders`,
      openingLines: [
        "Thank you for shopping with Nadeem Traders!",
        "We’ve received your order and are preparing it with care.",
      ],
      afterSummaryLine: cleanTracking
        ? `Your order is booked with ${cleanCourier}. Tracking details are shown below.`
        : "We’ll share your tracking details once your order is dispatched.",
    };
  }

  if (s.includes("confirm") || s.includes("process")) {
    return {
      kind: "confirmed",
      badge: s.includes("process") ? "Preparing Your Order" : "Order Confirmed",
      badgeBg: "#e6f2ed",
      badgeColor: "#0B4A36",
      eyebrow: "Order Confirmed",
      subject: `Order Confirmed — #${orderId} | Nadeem Traders`,
      openingLines: [
        "Thank you for shopping with Nadeem Traders!",
        "Your order has been confirmed and our Faisalabad Grain Market team is freshly packing it for dispatch.",
      ],
      afterSummaryLine: cleanTracking
        ? `Your parcel is assigned to ${cleanCourier}. Tracking details are shown below.`
        : "We’ll share your PostEx tracking details as soon as your parcel is handed over to the courier.",
    };
  }

  if (s.includes("ship") || s.includes("dispatch")) {
    return {
      kind: "shipped",
      badge: "Dispatched",
      badgeBg: "#dcfce7",
      badgeColor: "#166534",
      eyebrow: "Order Dispatched",
      subject: cleanTracking
        ? `Order #${orderId} Dispatched — ${cleanCourier} Tracking ${cleanTracking}`
        : `Order #${orderId} Dispatched | Nadeem Traders`,
      openingLines: [
        `Great news! Your order #${orderId} has been dispatched via ${cleanCourier}.`,
        cleanTracking
          ? "Use your tracking number below to follow your parcel all the way to your doorstep."
          : "Your parcel is on its way and tracking details will be updated shortly.",
      ],
      afterSummaryLine: "Typical delivery is 1–2 days in Punjab and 2–4 business days across Pakistan.",
    };
  }

  if (s.includes("deliver")) {
    return {
      kind: "delivered",
      badge: "Delivered",
      badgeBg: "#dcfce7",
      badgeColor: "#166534",
      eyebrow: "Order Delivered",
      subject: `Order #${orderId} Delivered — Thank You! | Nadeem Traders`,
      openingLines: [
        `Your Nadeem Traders order #${orderId} has been delivered.`,
        "We hope you love the freshness, purity and aroma of your products!",
      ],
      afterSummaryLine: "If you have a minute, we’d truly appreciate your feedback on our website or WhatsApp.",
    };
  }

  if (s.includes("cancel") || s.includes("return")) {
    const label = s.includes("return") ? "Returned" : "Cancelled";
    return {
      kind: "cancelled",
      badge: label,
      badgeBg: "#fee2e2",
      badgeColor: "#991b1b",
      eyebrow: `Order ${label}`,
      subject: `Order #${orderId} ${label} | Nadeem Traders`,
      openingLines: [
        `Your Nadeem Traders order #${orderId} has been marked as ${label}.`,
        "If this was unexpected or you’d like to reorder, please reach out to us on WhatsApp below.",
      ],
    };
  }

  return {
    kind: "updated",
    badge: status,
    badgeBg: "#e6f2ed",
    badgeColor: "#0B4A36",
    eyebrow: "Order Update",
    subject: `Order #${orderId} Update: ${status} | Nadeem Traders`,
    openingLines: [
      `Thank you for shopping with Nadeem Traders!`,
      `Your order #${orderId} status has been updated to: ${status}.`,
    ],
    afterSummaryLine: cleanTracking ? undefined : "We’ll share your tracking details once your order is dispatched.",
  };
}

function formatItemLineText(item: OrderEmailItem): string {
  const weightPart = item.weight?.trim() ? ` — ${item.weight.trim()}` : "";
  return `* ${item.name}${weightPart} × ${item.quantity}`;
}

export function buildOrderEmailContent(input: Omit<SendOrderStatusEmailInput, "customerEmail"> & { customerEmail?: string }) {
  const {
    orderId,
    customerName,
    status,
    totalAmount,
    items,
    deliveryFee,
    discountAmount,
    trackingNumber,
    courier,
    settings,
  } = input;

  const safeName = escapeHtml(customerName || "Valued Customer");
  const safeAddress = escapeHtml(
    settings.store_address || "Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad, Punjab",
  );
  const trackPageUrl = `${SITE_URL}/track-order?id=${orderId}`;
  const cleanTracking = trackingNumber?.trim() || "";
  const cleanCourier = courier?.trim() || "PostEx";
  const postexUrl =
    cleanTracking && cleanCourier.toLowerCase().includes("postex")
      ? `https://postex.pk/tracking?cn=${encodeURIComponent(cleanTracking)}`
      : null;

  const waSupportUrl = `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(
    `Assalam-o-Alaikum, I need help regarding Order #${orderId}`,
  )}`;

  const copy = resolveStatusCopy(status, orderId, cleanCourier, cleanTracking);
  const formattedTotal = `Rs. ${Number(totalAmount).toLocaleString("en-PK")}`;

  const itemsHtml = items
    .map((item) => {
      const weight = item.weight?.trim();
      const lineTotal = Number(item.price) * Number(item.quantity);
      return `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0ece4; font-size: 14px; color: #222222;">
            <strong style="color: #1f2937;">${escapeHtml(item.name)}</strong>${
              weight ? ` <span style="color: #6b7280;">&mdash; ${escapeHtml(weight)}</span>` : ""
            }
            <span style="color: #4b5563;"> &times; ${item.quantity}</span>
          </td>
          <td align="right" style="padding: 8px 0; border-bottom: 1px solid #f0ece4; font-size: 14px; color: #374151; white-space: nowrap;">
            Rs. ${lineTotal.toLocaleString("en-PK")}
          </td>
        </tr>`;
    })
    .join("");

  const discountRowHtml =
    discountAmount && discountAmount > 0
      ? `<tr>
          <td style="padding: 6px 0; font-size: 13px; color: #166534;">Discount</td>
          <td align="right" style="padding: 6px 0; font-size: 13px; color: #166534;">-Rs. ${Number(discountAmount).toLocaleString("en-PK")}</td>
        </tr>`
      : "";

  const deliveryRowHtml =
    deliveryFee !== undefined
      ? `<tr>
          <td style="padding: 6px 0; font-size: 13px; color: #6b7280;">Delivery (${escapeHtml(cleanCourier)})</td>
          <td align="right" style="padding: 6px 0; font-size: 13px; color: #374151;">${
            deliveryFee === 0 ? "FREE" : `Rs. ${Number(deliveryFee).toLocaleString("en-PK")}`
          }</td>
        </tr>`
      : "";

  const trackingBlockHtml = cleanTracking
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 18px 0; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px;">
        <tr>
          <td style="padding: 16px 18px;">
            <div style="font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #166534; margin-bottom: 6px;">
              ${escapeHtml(cleanCourier)} Tracking Details
            </div>
            <div style="font-family: 'Courier New', Courier, monospace; font-size: 18px; font-weight: bold; color: #0B4A36; letter-spacing: 0.04em; margin-bottom: 12px;">
              ${escapeHtml(cleanTracking)}
            </div>
            ${
              postexUrl
                ? `<a href="${escapeHtml(postexUrl)}" style="display: inline-block; background-color: #0B4A36; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold; padding: 10px 18px; border-radius: 6px; margin-right: 8px; margin-bottom: 6px;">
                    Track on PostEx &rarr;
                  </a>`
                : ""
            }
            <a href="${escapeHtml(trackPageUrl)}" style="display: inline-block; background-color: #ffffff; color: #0B4A36; text-decoration: none; font-size: 13px; font-weight: bold; padding: 9px 16px; border: 1px solid #0B4A36; border-radius: 6px; margin-bottom: 6px;">
              View Order #${orderId}
            </a>
          </td>
        </tr>
      </table>`
    : "";

  const primaryCtaHtml =
    !cleanTracking && copy.kind !== "cancelled"
      ? `<div style="margin: 20px 0 8px 0;">
          <a href="${escapeHtml(trackPageUrl)}" style="display: inline-block; background-color: #0B4A36; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold; padding: 10px 20px; border-radius: 6px;">
            Track Order #${orderId} &rarr;
          </a>
        </div>`
      : "";

  const codReminderHtml =
    copy.kind === "shipped"
      ? `<p style="margin: 12px 0 0 0; padding: 10px 14px; background-color: #fffbeb; border-left: 3px solid #c89b3c; border-radius: 4px; font-size: 13px; color: #78350f;">
          <strong>Cash on Delivery Reminder:</strong> Please keep <strong>${formattedTotal}</strong> ready when the ${escapeHtml(cleanCourier)} rider arrives.
        </p>`
      : "";

  const openingHtml = copy.openingLines
    .map((line) => `<p style="margin: 0 0 12px 0; font-size: 14px; color: #333333; line-height: 1.65;">${escapeHtml(line)}</p>`)
    .join("");

  const html = `<!doctype html>
<html>
  <body style="margin: 0; padding: 20px 12px; background-color: #f4f1eb; font-family: Arial, Helvetica, sans-serif; color: #222222;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5dfd5; border-radius: 12px; overflow: hidden;">
      <!-- Header -->
      <tr>
        <td style="background-color: #0B4A36; padding: 24px 24px 20px 24px; text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: #ffffff; letter-spacing: 0.02em;">Nadeem Traders</div>
          <div style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #d8c38a; margin-top: 4px;">
            Pure &bull; Natural &bull; Premium
          </div>
        </td>
      </tr>
      <!-- Body -->
      <tr>
        <td style="padding: 26px 24px 10px 24px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 16px;">
            <tr>
              <td>
                <span style="display: inline-block; background-color: ${copy.badgeBg}; color: ${copy.badgeColor}; font-size: 12px; font-weight: bold; padding: 5px 12px; border-radius: 999px;">
                  ${escapeHtml(copy.badge)}
                </span>
              </td>
              <td align="right" style="font-size: 13px; color: #6b7280;">
                Order No: <strong style="color: #111827;">#${orderId}</strong>
              </td>
            </tr>
          </table>

          <p style="margin: 0 0 12px 0; font-size: 15px; color: #111827;">Dear <strong>${safeName}</strong>,</p>
          ${openingHtml}
          ${trackingBlockHtml}
          ${codReminderHtml}

          <!-- Order Summary -->
          <div style="margin-top: 22px; background-color: #fbf9f5; border: 1px solid #ece6db; border-radius: 10px; padding: 16px 18px;">
            <div style="font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.06em; color: #0B4A36; margin-bottom: 10px;">
              Your Order
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              ${itemsHtml}
              ${discountRowHtml}
              ${deliveryRowHtml}
              <tr>
                <td style="padding: 12px 0 2px 0; font-size: 15px; font-weight: bold; color: #111827;">Total Amount</td>
                <td align="right" style="padding: 12px 0 2px 0; font-size: 17px; font-weight: bold; color: #0B4A36; white-space: nowrap;">
                  ${formattedTotal}
                </td>
              </tr>
            </table>
          </div>

          ${
            copy.afterSummaryLine
              ? `<p style="margin: 18px 0 0 0; font-size: 14px; color: #333333; line-height: 1.65;">${escapeHtml(copy.afterSummaryLine)}</p>`
              : ""
          }
          ${primaryCtaHtml}

          <!-- Sign-off -->
          <div style="margin-top: 24px; padding-top: 18px; border-top: 1px solid #ece6db; font-size: 14px; color: #333333; line-height: 1.65;">
            <p style="margin: 0 0 12px 0;">Thank you for choosing quality, purity and freshness.</p>
            <p style="margin: 0;">
              Warm regards,<br/>
              <strong style="color: #0B4A36;">Team Nadeem Traders</strong><br/>
              <span style="font-size: 12px; color: #8a6d3b; letter-spacing: 0.06em;">Pure &bull; Natural &bull; Premium</span>
            </p>
            <p style="margin: 10px 0 0 0; font-size: 13px;">
              <a href="${SITE_URL}" style="color: #0B4A36; font-weight: bold; text-decoration: none;">nadeemtraders.com</a><br/>
              WhatsApp: <a href="${escapeHtml(waSupportUrl)}" style="color: #0B4A36; font-weight: bold; text-decoration: none;">${SUPPORT_PHONE_DISPLAY}</a>
            </p>
          </div>
        </td>
      </tr>
      <!-- Complaints / Auto-generated notice -->
      <tr>
        <td style="padding: 14px 24px 20px 24px;">
          <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-left: 4px solid #c89b3c; border-radius: 6px; padding: 12px 14px; font-size: 12px; color: #4b5563; line-height: 1.55;">
            <strong style="color: #1f2937;">Have a complaint or issue with your order or products?</strong><br/>
            Please <strong>do not reply to this email</strong> — this is an auto-generated message and replies are not monitored. Contact our support team directly on WhatsApp or phone below:<br/>
            <a href="${escapeHtml(waSupportUrl)}" style="display: inline-block; margin-top: 6px; background-color: #25D366; color: #0b3d1f; font-weight: bold; text-decoration: none; padding: 6px 12px; border-radius: 5px; font-size: 12px;">
              WhatsApp: ${SUPPORT_PHONE_DISPLAY}
            </a>
          </div>
        </td>
      </tr>
      <!-- Footer -->
      <tr>
        <td style="background-color: #f9f7f3; text-align: center; padding: 14px 20px; font-size: 11px; color: #9ca3af; border-top: 1px solid #ece6db;">
          &copy; ${new Date().getFullYear()} Nadeem Traders &middot; ${safeAddress}
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textLines = [
    `Dear ${customerName || "Valued Customer"},`,
    "",
    ...copy.openingLines,
    "",
    `Order No: #${orderId}`,
    ...(cleanTracking
      ? [
          `${cleanCourier} Tracking Number: ${cleanTracking}`,
          ...(postexUrl ? [`Track on PostEx: ${postexUrl}`] : []),
          "",
        ]
      : []),
    "",
    "Your Order:",
    "",
    ...items.map(formatItemLineText),
    ...(discountAmount && discountAmount > 0 ? [`Discount: -Rs. ${Number(discountAmount).toLocaleString("en-PK")}`] : []),
    ...(deliveryFee !== undefined
      ? [`Delivery (${cleanCourier}): ${deliveryFee === 0 ? "FREE" : `Rs. ${Number(deliveryFee).toLocaleString("en-PK")}`}`]
      : []),
    "",
    `Total Amount: ${formattedTotal}`,
    ...(copy.afterSummaryLine ? ["", copy.afterSummaryLine] : []),
    `Track your order: ${trackPageUrl}`,
    "",
    "Thank you for choosing quality, purity and freshness.",
    "",
    "Warm regards,",
    "Team Nadeem Traders",
    "Pure • Natural • Premium",
    "",
    "nadeemtraders.com",
    `WhatsApp: ${SUPPORT_PHONE_DISPLAY}`,
    "",
    "---",
    "If you have any complaints regarding your order or products, please do not reply to this email — this is an auto-generated message. Contact us directly on WhatsApp/phone:",
    `${SUPPORT_PHONE_DISPLAY} (${waSupportUrl})`,
  ];

  return {
    subject: copy.subject,
    html,
    text: textLines.join("\n"),
    badge: copy.badge,
  };
}

/** Sends order status/tracking confirmation to the customer and an alert copy to the store admin. */
export async function sendOrderStatusEmail(
  input: SendOrderStatusEmailInput,
): Promise<{ customerEmailed: boolean; adminEmailed: boolean }> {
  const adminEmail = adminNotificationEmail(input.settings);
  const { subject, html, text, badge } = buildOrderEmailContent(input);

  let customerEmailed = false;
  if (input.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail)) {
    try {
      const sent = await sendTransactionalEmail({
        to: input.customerEmail,
        subject,
        html,
        text,
      });
      customerEmailed = sent.ok;
      if (!sent.ok && !sent.simulated) {
        console.error(`Failed to send order email to ${input.customerEmail} via Resend:`, sent.error);
      }
    } catch (err) {
      console.error(`Failed to send order email to ${input.customerEmail} via Resend:`, err);
    }
  }

  let adminEmailed = false;
  if (adminEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    const metaRows = [
      `Customer: ${input.customerName} (${input.customerEmail})`,
      ...(input.customerPhone ? [`Phone: ${input.customerPhone}`] : []),
      ...(input.shippingAddress ? [`Address: ${input.shippingAddress}`] : []),
    ];
    const adminBannerHtml = `<div style="max-width: 600px; margin: 0 auto 12px auto; background: #fff3cd; color: #78350f; padding: 12px 16px; border: 1px solid #fde68a; border-radius: 8px; font-family: Arial, sans-serif; font-size: 12px; line-height: 1.5;">
      <strong>Admin Alert — Order #${input.orderId} (${escapeHtml(badge)})</strong><br/>
      ${metaRows.map((r) => escapeHtml(r)).join("<br/>")}
    </div>`;
    try {
      const sent = await sendTransactionalEmail({
        to: adminEmail,
        subject: `[Admin Alert] Order #${input.orderId} — ${badge} (Rs. ${Number(input.totalAmount).toLocaleString("en-PK")})`,
        html: adminBannerHtml + html,
        text: [`ADMIN ALERT — Order #${input.orderId} (${badge})`, ...metaRows, "", "---", "", text].join("\n"),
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
