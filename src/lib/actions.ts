import { createServerFn } from "@tanstack/react-start";
import { sql } from "./db";
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, cleanProductTitle, type ProductOption } from "./catalog";
import { assertAdmin, readStoreSettings } from "./admin";
import { ensureCareTables, ensureOrderColumns, syncProductRating } from "./care-tables";
import { escapeHtml, sendTransactionalEmail } from "./mailer";
import { adminNotificationEmail, sendOrderStatusEmail as sendSharedOrderEmail } from "./order-emails";
import { calculateDeliveryFee } from "./store-settings";
import { assertOrderStatus, normalizeOrderStatus } from "./order-status";
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const oauthClient = new OAuth2Client(GOOGLE_CLIENT_ID);

async function getAdminNotificationEmail(): Promise<string> {
  return adminNotificationEmail(await readStoreSettings());
}

// Helper to send order status emails
async function sendOrderStatusEmail(
  orderId: number,
  customerName: string,
  customerEmail: string,
  status: string,
  totalAmount: number,
  items: Array<{ name: string; weight?: string | null; quantity: number; price: number }>,
  deliveryFee?: number,
  trackingNumber?: string | null,
  courier?: string | null,
  extras?: { discountAmount?: number; customerPhone?: string | null; shippingAddress?: string | null },
) {
  const settings = await readStoreSettings();
  await sendSharedOrderEmail({
    orderId,
    customerName,
    customerEmail,
    status,
    totalAmount,
    items,
    deliveryFee,
    trackingNumber,
    courier,
    discountAmount: extras?.discountAmount,
    customerPhone: extras?.customerPhone,
    shippingAddress: extras?.shippingAddress,
    settings,
  });
}

// Helper to verify Google ID Token
async function verifyGoogleIdToken(token: string) {
  try {
    const ticket = await oauthClient.verifyIdToken({
      idToken: token,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload) throw new Error("No payload returned from Google");
    return payload;
  } catch (err) {
    console.error("Google token verification failed:", err);
    throw new Error("Invalid Google sign-in credentials.");
  }
}

// Audit log helper
async function createAuditLog(userId: number | null, action: string, ip: string | null, details: string) {
  try {
    await sql`
      INSERT INTO audit_logs (user_id, action, ip_address, details)
      VALUES (${userId}, ${action}, ${ip}, ${details})
    `;
  } catch (e) {
    console.error("Failed to write audit log:", e);
  }
}

// 0. Complete Google Authentication
export const loginWithGoogleCredential = createServerFn({ method: "POST" })
  .validator((data: { credential: string; deviceInfo?: string; browser?: string; os?: string }) => data)
  .handler(async ({ data: input }) => {
    const { setSessionToken, clearGuestToken, getGuestToken, getClientIp } = await import("./server-cookies");
    const data = { ...input, ip: getClientIp(), guestSessionId: await getGuestToken() };
    // 1. Verify token securely
    const payload = await verifyGoogleIdToken(data.credential);
    const email = payload.email!;
    const googleId = payload.sub;
    const name = payload.name!;
    const firstName = payload.given_name || "";
    const lastName = payload.family_name || "";
    const picture = payload.picture || "";
    const emailVerified = payload.email_verified || false;

    // 2. Check if user already exists
    let user;
    const existing = await sql`
      SELECT * FROM users WHERE google_id = ${googleId} OR email = ${email}
    `;

    if (existing.length > 0) {
      user = existing[0];
      // If user had email OTP before, update their google_id
      if (!user.google_id) {
        await sql`
          UPDATE users SET google_id = ${googleId}, updated_at = NOW() WHERE id = ${user.id}
        `;
        user.google_id = googleId;
      }
    } else {
      // 3. Register new user
      const result = await sql`
        INSERT INTO users (google_id, email, name, first_name, last_name, picture, email_verified, reward_points)
        VALUES (${googleId}, ${email}, ${name}, ${firstName}, ${lastName}, ${picture}, ${emailVerified}, 100) -- give 100 welcome reward points
        RETURNING *
      `;
      user = result[0];
      // Log account creation
      await createAuditLog(user.id, "Account Created", data.ip || null, `User registered using Google OAuth: ${email}`);
      
      // Seed first notification
      await sql`
        INSERT INTO notifications (user_id, title, message)
        VALUES (${user.id}, 'Welcome to Nadeem Traders!', 'Thank you for registering. You have been awarded 100 welcome reward points! Start shopping and explore our fresh catalog.')
      `;
      // Seed welcome rewards history
      await sql`
        INSERT INTO rewards_history (user_id, points, action, description)
        VALUES (${user.id}, 100, 'Earned', 'Welcome bonus reward points')
      `;
    }

    // 4. Check if account is Disabled
    if (user.account_status === "Disabled") {
      await createAuditLog(user.id, "Blocked Login Attempt", data.ip || null, `Attempted login on disabled account: ${email}`);
      throw new Error("Your account has been disabled by an administrator.");
    }

    // 5. Update user activity & login metadata
    await sql`
      UPDATE users SET 
        picture = ${picture},
        name = ${name},
        first_name = ${firstName},
        last_name = ${lastName},
        email_verified = ${emailVerified},
        device_info = ${data.deviceInfo || null},
        browser_info = ${data.browser || null},
        operating_system = ${data.os || null},
        last_ip = ${data.ip || null},
        last_login = NOW(),
        last_activity = NOW(),
        updated_at = NOW()
      WHERE id = ${user.id}
    `;

    // 6. Log login event
    await sql`
      INSERT INTO login_history (user_id, ip_address, device, browser, status)
      VALUES (${user.id}, ${data.ip || null}, ${data.os || null}, ${data.browser || null}, 'Success')
    `;
    await createAuditLog(user.id, "Login", data.ip || null, `Logged in successfully via Google OAuth from ${data.os || 'Unknown OS'}`);

    // 7. Session Rotation: delete any previous active session tokens on this device or just create new session token
    const sessionToken = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days session

    await sql`
      INSERT INTO sessions (id, user_id, device_id, browser, ip_address, expires_at)
      VALUES (${sessionToken}, ${user.id}, ${data.os || null}, ${data.browser || null}, ${data.ip || null}, ${expiresAt})
    `;

    // 8. Set HTTP-only, secure, SameSite=Lax cookie
    await setSessionToken(sessionToken, expiresAt);

    // 9. Preserving guest cart & guest recently viewed
    if (data.guestSessionId) {
      // Merge guest cart items into user cart
      const guestCart = await sql`SELECT * FROM cart_items WHERE guest_session_id = ${data.guestSessionId}`;
      for (const item of guestCart) {
        await sql`
          INSERT INTO cart_items (user_id, product_id, variant, quantity)
          VALUES (${user.id}, ${item.product_id}, ${item.variant}, ${item.quantity})
          ON CONFLICT (user_id, product_id, variant)
          DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, 999)
        `;
      }
      await sql`DELETE FROM cart_items WHERE guest_session_id = ${data.guestSessionId}`;

      // Merge recently viewed
      const guestRV = await sql`SELECT * FROM recently_viewed WHERE guest_session_id = ${data.guestSessionId}`;
      for (const item of guestRV) {
        await sql`
          INSERT INTO recently_viewed (user_id, product_id, viewed_at)
          VALUES (${user.id}, ${item.product_id}, ${item.viewed_at})
          ON CONFLICT (user_id, product_id)
          DO UPDATE SET viewed_at = GREATEST(recently_viewed.viewed_at, EXCLUDED.viewed_at)
        `;
      }
      await sql`DELETE FROM recently_viewed WHERE guest_session_id = ${data.guestSessionId}`;

      await clearGuestToken();
    }

    return { success: true, user };
  });

// Restore persistent user session
export const restoreSession = createServerFn({ method: "POST" }).handler(async () => {
  if (!sql) return null;
  const { getSessionToken, clearSessionToken } = await import("./server-cookies");
  const token = await getSessionToken();
  if (!token) return null;

  const sessionResult = await sql`
    SELECT * FROM sessions 
    WHERE id = ${token} AND active = TRUE AND expires_at > NOW()
  `;

  if (sessionResult.length === 0) {
    await clearSessionToken();
    return null;
  }

  const session = sessionResult[0];
  const userResult = await sql`
    SELECT * FROM users WHERE id = ${session.user_id}
  `;

  if (userResult.length === 0 || userResult[0].account_status === "Disabled") {
    // If account was disabled in database, force destroy session
    await sql`UPDATE sessions SET active = FALSE WHERE id = ${token}`;
    await clearSessionToken();
    return null;
  }

  const user = userResult[0];
  await sql`
    UPDATE users SET last_activity = NOW() WHERE id = ${user.id}
  `;

  return { success: true, user };
});

// Logout customer
export const logoutCustomer = createServerFn({ method: "POST" }).handler(async () => {
  const { getSessionToken, clearSessionToken } = await import("./server-cookies");
  const token = await getSessionToken();
  if (token) {
    const sessionResult = await sql`
      SELECT * FROM sessions WHERE id = ${token}
    `;
    if (sessionResult.length > 0) {
      const session = sessionResult[0];
      await sql`UPDATE sessions SET active = FALSE WHERE id = ${token}`;
      await createAuditLog(session.user_id, "Logout", session.ip_address, "Customer logged out explicitly");
    }
    await clearSessionToken();
  }
  return { success: true };
});

// Guest token initialization
export const getOrCreateGuestSession = createServerFn({ method: "POST" }).handler(async () => {
  const { getGuestToken, setGuestToken } = await import("./server-cookies");
  let guestToken = await getGuestToken();
  if (!guestToken) {
    guestToken = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    await setGuestToken(guestToken);
  }
  return { guestSessionId: guestToken };
});

// Every user-scoped action derives its identity from the httpOnly session/guest cookies, never from client input.
async function cartOwner() {
  const { resolveUserOrGuest } = await import("./server-cookies");
  return resolveUserOrGuest();
}

async function sessionUserId() {
  const { requireSessionUserId } = await import("./server-cookies");
  return requireSessionUserId();
}

async function optionsByProduct(productIds: number[]): Promise<Map<number, ProductOption[]>> {
  const map = new Map<number, ProductOption[]>();
  if (productIds.length === 0) return map;
  const { ensureSeoTables } = await import("./seo-tables");
  await ensureSeoTables();
  const rows = await sql`
    SELECT product_id, name, short_name, name_ur, price, weight, image_url FROM product_variants
    WHERE product_id = ANY(${productIds}) AND COALESCE(status, 'active') = 'active'
    ORDER BY position, id
  `;
  for (const r of rows) {
    const list = map.get(r.product_id) ?? [];
    list.push({ name: r.name, short_name: r.short_name, name_ur: r.name_ur, price: r.price, weight: r.weight, image_url: r.image_url });
    map.set(r.product_id, list);
  }
  return map;
}

// A product with options always sells as one of them; unknown or missing choices fall back to the first.
function pickOption(options: ProductOption[] | undefined, variant?: string | null): ProductOption | null {
  if (!options || options.length === 0) return null;
  return options.find((o) => o.name === variant) ?? options[0];
}

function assertQuantity(quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    throw new Error("Invalid quantity");
  }
}

// Shopping Cart Actions
export const getCartItems = createServerFn({ method: "POST" }).handler(async () => {
  if (!sql) return [];
  const { userId, guestSessionId } = await cartOwner();
  const rows = userId
    ? await sql`
        SELECT c.id as cart_item_id, c.quantity, c.variant, p.*, cat.name as category_name
        FROM cart_items c
        JOIN products p ON c.product_id = p.id
        LEFT JOIN categories cat ON p.category_id = cat.id
        WHERE c.user_id = ${userId}
      `
    : await sql`
        SELECT c.id as cart_item_id, c.quantity, c.variant, p.*, cat.name as category_name
        FROM cart_items c
        JOIN products p ON c.product_id = p.id
        LEFT JOIN categories cat ON p.category_id = cat.id
        WHERE c.guest_session_id = ${guestSessionId!}
      `;
  const options = await optionsByProduct([...new Set(rows.map((r) => r.id as number))]);
  return rows.map((r: Record<string, any>) => {
    const option = pickOption(options.get(r.id), r.variant);
    return {
      ...r,
      variant: option?.name ?? "",
      price: option ? option.price : r.price,
      weight: option?.weight ?? r.weight,
      image_url: option?.image_url ?? r.image_url,
    };
  });
});

export const addToCartDb = createServerFn({ method: "POST" })
  .validator((data: { productId: number; variant?: string; quantity: number }) => data)
  .handler(async ({ data }) => {
    if (!sql) return { success: true };
    assertQuantity(data.quantity);
    const [product] = await sql`SELECT id FROM products WHERE id = ${data.productId}`;
    if (!product) throw new Error("Product not found");
    const options = await optionsByProduct([product.id]);
    const variant = pickOption(options.get(product.id), data.variant)?.name ?? "";
    const { userId, guestSessionId } = await cartOwner();
    if (userId) {
      await sql`
        INSERT INTO cart_items (user_id, product_id, variant, quantity)
        VALUES (${userId}, ${data.productId}, ${variant}, ${data.quantity})
        ON CONFLICT (user_id, product_id, variant)
        DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, 999)
      `;
    } else {
      await sql`
        INSERT INTO cart_items (guest_session_id, product_id, variant, quantity)
        VALUES (${guestSessionId!}, ${data.productId}, ${variant}, ${data.quantity})
        ON CONFLICT (guest_session_id, product_id, variant)
        DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, 999)
      `;
    }
    return { success: true };
  });

export const updateCartItemQuantityDb = createServerFn({ method: "POST" })
  .validator((data: { productId: number; variant?: string; quantity: number }) => data)
  .handler(async ({ data }) => {
    if (!sql) return { success: true };
    assertQuantity(data.quantity);
    const variant = data.variant ?? "";
    const { userId, guestSessionId } = await cartOwner();
    if (userId) {
      await sql`
        UPDATE cart_items SET quantity = ${data.quantity}
        WHERE user_id = ${userId} AND product_id = ${data.productId} AND variant = ${variant}
      `;
    } else {
      await sql`
        UPDATE cart_items SET quantity = ${data.quantity}
        WHERE guest_session_id = ${guestSessionId!} AND product_id = ${data.productId} AND variant = ${variant}
      `;
    }
    return { success: true };
  });

export const removeFromCartDb = createServerFn({ method: "POST" })
  .validator((data: { productId: number; variant?: string }) => data)
  .handler(async ({ data }) => {
    if (!sql) return { success: true };
    const variant = data.variant ?? "";
    const { userId, guestSessionId } = await cartOwner();
    if (userId) {
      await sql`DELETE FROM cart_items WHERE user_id = ${userId} AND product_id = ${data.productId} AND variant = ${variant}`;
    } else {
      await sql`DELETE FROM cart_items WHERE guest_session_id = ${guestSessionId!} AND product_id = ${data.productId} AND variant = ${variant}`;
    }
    return { success: true };
  });

export const clearCartDb = createServerFn({ method: "POST" }).handler(async () => {
  if (!sql) return { success: true };
  const { userId, guestSessionId } = await cartOwner();
  if (userId) {
    await sql`DELETE FROM cart_items WHERE user_id = ${userId}`;
  } else {
    await sql`DELETE FROM cart_items WHERE guest_session_id = ${guestSessionId!}`;
  }
  return { success: true };
});

// Wishlist Actions
export const getWishlist = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  return await sql`
    SELECT w.id as wishlist_item_id, p.*, cat.name as category_name
    FROM wishlist_items w
    JOIN products p ON w.product_id = p.id
    LEFT JOIN categories cat ON p.category_id = cat.id
    WHERE w.user_id = ${userId}
  `;
});

export const toggleWishlistDb = createServerFn({ method: "POST" })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    const removed = await sql`
      DELETE FROM wishlist_items WHERE user_id = ${userId} AND product_id = ${data.productId} RETURNING id
    `;
    if (removed.length > 0) return { success: true, wishlisted: false };
    await sql`INSERT INTO wishlist_items (user_id, product_id) VALUES (${userId}, ${data.productId})`;
    return { success: true, wishlisted: true };
  });

// Recently Viewed Actions
export const recordRecentlyViewedDb = createServerFn({ method: "POST" })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    const { userId, guestSessionId } = await cartOwner();
    if (userId) {
      await sql`
        INSERT INTO recently_viewed (user_id, product_id, viewed_at)
        VALUES (${userId}, ${data.productId}, NOW())
        ON CONFLICT (user_id, product_id)
        DO UPDATE SET viewed_at = NOW()
      `;
    } else {
      await sql`
        INSERT INTO recently_viewed (guest_session_id, product_id, viewed_at)
        VALUES (${guestSessionId!}, ${data.productId}, NOW())
        ON CONFLICT (guest_session_id, product_id)
        DO UPDATE SET viewed_at = NOW()
      `;
    }
    return { success: true };
  });

export const getRecentlyViewed = createServerFn({ method: "POST" }).handler(async () => {
  const { userId, guestSessionId } = await cartOwner();
  if (userId) {
    return await sql`
      SELECT rv.viewed_at, p.*, cat.name as category_name
      FROM recently_viewed rv
      JOIN products p ON rv.product_id = p.id
      LEFT JOIN categories cat ON p.category_id = cat.id
      WHERE rv.user_id = ${userId}
      ORDER BY rv.viewed_at DESC
      LIMIT 12
    `;
  }
  return await sql`
    SELECT rv.viewed_at, p.*, cat.name as category_name
    FROM recently_viewed rv
    JOIN products p ON rv.product_id = p.id
    LEFT JOIN categories cat ON p.category_id = cat.id
    WHERE rv.guest_session_id = ${guestSessionId!}
    ORDER BY rv.viewed_at DESC
    LIMIT 12
  `;
});

// Address Book Actions
export const getUserAddresses = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  return await sql`
    SELECT * FROM user_addresses WHERE user_id = ${userId} ORDER BY is_default DESC, id DESC
  `;
});

export const addUserAddressDb = createServerFn({ method: "POST" })
  .validator((data: {
    type: string;
    firstName: string;
    lastName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
    isDefault: boolean;
  }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    if (data.isDefault) {
      await sql`
        UPDATE user_addresses SET is_default = FALSE WHERE user_id = ${userId} AND type = ${data.type}
      `;
    }
    await sql`
      INSERT INTO user_addresses (user_id, type, first_name, last_name, address_line1, address_line2, city, state, postal_code, country, phone, is_default)
      VALUES (${userId}, ${data.type}, ${data.firstName}, ${data.lastName}, ${data.addressLine1}, ${data.addressLine2 || null}, ${data.city}, ${data.state}, ${data.postalCode}, ${data.country}, ${data.phone}, ${data.isDefault})
    `;
    return { success: true };
  });

export const deleteUserAddressDb = createServerFn({ method: "POST" })
  .validator((data: { addressId: number }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    await sql`DELETE FROM user_addresses WHERE id = ${data.addressId} AND user_id = ${userId}`;
    return { success: true };
  });

// Preference Actions
export const updateUserPreferences = createServerFn({ method: "POST" })
  .validator((data: { marketingConsent: boolean; newsletterSubscription: boolean; phone?: string }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    await sql`
      UPDATE users SET
        marketing_consent = ${data.marketingConsent},
        newsletter_subscription = ${data.newsletterSubscription},
        phone_number = ${data.phone || null},
        updated_at = NOW()
      WHERE id = ${userId}
    `;
    return { success: true };
  });

// Reviews & Q&A Actions
export const submitReview = createServerFn({ method: "POST" })
  .validator((data: { productId: number; rating: number; comment: string }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    if (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5) {
      throw new Error("Rating must be between 1 and 5");
    }
    await ensureCareTables();
    const comment = data.comment?.trim() || "";
    const result = await sql`
      INSERT INTO reviews (user_id, product_id, rating, comment, approved)
      VALUES (${userId}, ${data.productId}, ${data.rating}, ${comment}, FALSE)
      RETURNING *
    `;

    await syncProductRating(data.productId);
    return result[0];
  });

export const getProductReviews = createServerFn({ method: "POST" })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    if (!sql) return [];
    await ensureCareTables();
    return await sql`
      SELECT r.*, u.name as user_name, u.picture as user_picture
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.product_id = ${data.productId} AND COALESCE(r.approved, TRUE) = TRUE
      ORDER BY r.created_at DESC
    `;
  });

export const getProductQuestions = createServerFn({ method: "POST" })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    if (!sql) return [];
    await ensureCareTables();
    return await sql`
      SELECT id, product_id, author_name, question, answer, answered_by, answered_at, created_at
      FROM product_questions
      WHERE product_id = ${data.productId} AND COALESCE(published, TRUE) = TRUE
      ORDER BY created_at DESC
    `;
  });

export const submitProductQuestion = createServerFn({ method: "POST" })
  .validator((data: { productId: number; authorName?: string; authorEmail?: string; question: string }) => data)
  .handler(async ({ data }) => {
    if (!sql) throw new Error("Database not connected");
    await ensureCareTables();
    const question = data.question?.trim().slice(0, 1000);
    if (!question || question.length < 5) throw new Error("Please enter your question (at least 5 characters).");
    const { getSessionUserId, getClientIp } = await import("./server-cookies");
    const { assertUnderLimit, recordAttempt } = await import("./rate-limit");
    const limitKey = `question:${getClientIp() ?? "unknown"}`;
    await assertUnderLimit(limitKey, 5, 60);
    await recordAttempt(limitKey);
    const userId = await getSessionUserId();

    let authorName = (data.authorName ?? "").trim().slice(0, 100);
    let authorEmail = (data.authorEmail ?? "").trim().slice(0, 200) || null;
    if (userId) {
      const [u] = await sql`SELECT name, email FROM users WHERE id = ${userId} LIMIT 1`;
      if (u) {
        if (!authorName) authorName = String(u.name || "Customer");
        if (!authorEmail) authorEmail = String(u.email || "");
      }
    }
    if (!authorName) throw new Error("Please enter your name.");

    const [row] = await sql`
      INSERT INTO product_questions (product_id, user_id, author_name, author_email, question, published)
      VALUES (${data.productId}, ${userId}, ${authorName}, ${authorEmail}, ${question}, FALSE)
      RETURNING id, product_id, author_name, question, answer, answered_by, answered_at, created_at
    `;
    return row;
  });

// Support Ticket Actions
export const getSupportTickets = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  await ensureCareTables();
  return await sql`SELECT * FROM support_tickets WHERE user_id = ${userId} ORDER BY id DESC`;
});

export const createSupportTicket = createServerFn({ method: "POST" })
  .validator((data: { subject: string; message: string }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    await ensureCareTables();
    await sql`
      INSERT INTO support_tickets (user_id, subject, message)
      VALUES (${userId}, ${data.subject}, ${data.message})
    `;
    return { success: true };
  });

// Notifications Actions
export const getUserNotifications = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  return await sql`SELECT * FROM notifications WHERE user_id = ${userId} ORDER BY id DESC`;
});

export const markNotificationRead = createServerFn({ method: "POST" })
  .validator((data: { notificationId: number }) => data)
  .handler(async ({ data }) => {
    const userId = await sessionUserId();
    await sql`
      UPDATE notifications SET is_read = TRUE
      WHERE id = ${data.notificationId} AND user_id = ${userId}
    `;
    return { success: true };
  });

// Coupons & Rewards Actions
export const getCoupons = createServerFn({ method: "GET" }).handler(async () => {
  await sessionUserId();
  return await sql`
    SELECT code, discount_percent, min_order_amount FROM coupons WHERE active = TRUE ORDER BY discount_percent DESC
  `;
});

export const getCustomerDashboardStats = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  const userResult = await sql`
    SELECT created_at, reward_points, last_login FROM users WHERE id = ${userId}
  `;

  const ordersResult = await sql`
    SELECT status, count(*), sum(total_amount) as total_spent FROM orders 
    WHERE user_id = ${userId} 
    GROUP BY status
  `;

  const wishlistCountResult = await sql`
    SELECT count(*) FROM wishlist_items WHERE user_id = ${userId}
  `;

  const stats = {
    memberSince: userResult[0]?.created_at || new Date(),
    rewardPoints: userResult[0]?.reward_points || 0,
    lastLogin: userResult[0]?.last_login || new Date(),
    wishlistCount: parseInt(wishlistCountResult[0]?.count || "0"),
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    returnedOrders: 0,
    totalSpending: 0
  };

  ordersResult.forEach(row => {
    const count = parseInt(row.count);
    stats.totalOrders += count;
    if (row.status !== "Cancelled") stats.totalSpending += parseFloat(row.total_spent || "0");
    if (row.status === "Pending") stats.pendingOrders = count;
    else if (row.status === "Completed" || row.status === "Delivered") stats.completedOrders = count;
    else if (row.status === "Cancelled") stats.cancelledOrders = count;
    else if (row.status === "Returned") stats.returnedOrders = count;
  });

  return stats;
});

export const getCustomerLoginHistory = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  return await sql`
    SELECT * FROM login_history WHERE user_id = ${userId} ORDER BY id DESC LIMIT 20
  `;
});

export const getCustomerAuditLogs = createServerFn({ method: "POST" }).handler(async () => {
  const userId = await sessionUserId();
  return await sql`
    SELECT * FROM audit_logs WHERE user_id = ${userId} ORDER BY id DESC LIMIT 20
  `;
});

const PRODUCT_IMAGE_FALLBACKS: Record<string, string> = {
  "Almonds": "/products/almonds.jpg",
  "Premium Almonds": "/products/almonds.jpg",
  "Cashews": "/products/cashews.jpg",
  "Cashew Nuts": "/products/cashews.jpg",
  "Roasted Cashews": "/products/cashews.jpg",
  "Cashews Premium": "/products/cashews.jpg",
  "Cashews (Kaju)": "/products/cashews.jpg",
  "Kaju (Roasted, Plain)": "/products/cashews.jpg",
  "Walnuts": "/products/walnuts.jpg",
  "Walnuts (Akhrot)": "/products/walnuts.jpg",
  "Walnuts (Akhrot, Without Cap)": "/products/walnut-kernels.jpg",
  "Walnut Kernels": "/products/walnut-kernels.jpg",
  "Pistachios": "/products/pista.jpg",
  "Pistachios (Pista)": "/products/pista.jpg",
  "Pista (Shell)": "/products/pista.jpg",
  "Pistachio Kernels": "/products/pista-kernels.jpg",
  "Cloves": "/products/cloves.jpg",
  "Cloves (Capped)": "/products/cloves-capped.jpg",
  "Cloves (Uncapped)": "/products/cloves-uncapped.jpg",
  "Pumpkin Seeds": "/products/pumpkin-seeds.jpg",
  "Red Chilli": "/products/red-chilli.jpg",
  "Kashmiri Red Chilli": "/products/red-chilli.jpg",
  "Red Chilli Powder": "/products/red-chilli-powder.jpg",
  "Chilli Flakes": "/products/chilli-flakes.jpg",
  "Round Red Chilli": "/products/gol-mirch.jpg",
  "Turmeric": "/products/haldi-powder.jpg",
  "Haldi Powder": "/products/haldi-powder.jpg",
  "Black Pepper": "/products/black-pepper.jpg",
  "Black Pepper (Kaali Mirch)": "/products/black-pepper.jpg",
  "Black Pepper Powder": "/products/black-pepper.jpg",
  "Garam Masala": "/products/garam-masala.jpg",
  "Garam Masala (Sabat, Powder)": "/products/garam-masala.jpg",
  "Garam Masala Powder": "/products/garam-masala-powder.jpg",
  "Cumin Seeds": "/products/zeera.jpg",
  "Zeera (Cumin)": "/products/zeera.jpg",
  "Zeera Sabit": "/products/zeera.jpg",
  "Masoor Dal": "/products/masoor-dal.jpg",
  "Chana Dal": "/products/chana-dal.jpg",
  "Super Kainat Rice": "/products/kainat-rice.jpg",
  "Sunflower Oil": "/products/sunflower-oil.jpg",
  "Pink Salt": "/products/pink-salt.jpg",
  "White Sugar": "/products/white-sugar.jpg",
  "Kishmish": "/products/kishmish.jpg",
  "Sunflower Seeds": "/products/sunflower-seeds.jpg",
  "Chia Seeds": "/products/chia-seeds.jpg",
  "Sonf": "/products/sonf.jpg",
  "Fennel Seeds": "/products/sonf.jpg",
  "Flax Seeds": "/products/flax-seeds.jpg",
  "Kalonji": "/products/kalonji.jpg",
  "Green Cardamom": "/products/green-cardamom.jpg",
  "Black Cardamom": "/products/black-cardamom.jpg",
  "Oats": "/products/oats.jpg",
  "Ispaghol Chilka": "/products/ispaghol.jpg",
  "Ispaghol": "/products/ispaghol.jpg",
};

const CATEGORY_IMAGE_FALLBACKS: Record<string, string> = {
  "Dry Fruits": "/categories/dry-fruits.jpg",
  "Seeds": "/categories/seeds.jpg",
  "Spices": "/categories/spices.jpg",
  "Whole Spices": "/categories/whole-spices.jpg",
  "Special Items": "/categories/special-items.jpg",
  "Pulses & Lentils": "/categories/pulses-lentils.jpg",
  "Rice & Grains": "/categories/rice-grains.jpg",
  "Cooking Oils": "/categories/cooking-oils.jpg",
  "Sugar & Salt": "/categories/sugar-salt.jpg",
};

function resolveCategoryImageUrl(name: string, imageUrl?: string | null): string | null {
  if (!imageUrl || imageUrl.includes("wikimedia")) {
    const fb = CATEGORY_IMAGE_FALLBACKS[name];
    if (fb) return fb;
  }
  return imageUrl ?? null;
}

// 1. Categories
const MOCK_CATEGORIES = CATALOG_CATEGORIES;
const MOCK_PRODUCTS = CATALOG_PRODUCTS;

const MOCK_BRANDS = [
  { id: 1, name: "Nadeem Traders", image_url: null },
  { id: 2, name: "Punjab Fresh", image_url: null },
  { id: 3, name: "Farm Direct", image_url: null },
];

export const getCategories = createServerFn({ method: "GET" }).handler(
  async () => {
    if (!sql) return MOCK_CATEGORIES;
    const { serverCache } = await import("./server-cache");
    const cached = serverCache.get("categories");
    if (cached) return cached;
    const { ensureSeoTables } = await import("./seo-tables");
    await ensureSeoTables();
    const res = await sql`SELECT * FROM categories WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`;
    const mapped = (res as any[]).map((c) => ({
      ...c,
      image_url: resolveCategoryImageUrl(c.name, c.image_url),
    }));
    serverCache.set("categories", mapped, 1_800_000);
    return mapped;
  }
);

export const getProducts = createServerFn({ method: "GET" }).handler(
  async () => {
    if (!sql) return MOCK_PRODUCTS;
    const { serverCache } = await import("./server-cache");
    const cached = serverCache.get("products");
    if (cached) return cached;
    const { ensureSeoTables } = await import("./seo-tables");
    await ensureSeoTables();
    const res = await sql`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.status = 'active' AND (c.id IS NULL OR COALESCE(c.status, 'active') = 'active')
      ORDER BY c.position NULLS LAST, c.id, p.id
    `;
    const mapped = (res as any[]).map((p) => {
      const name = cleanProductTitle(p.name);
      const name_ur = p.name_ur;
      let img = p.image_url;
      if (!img || img.includes("wikimedia")) {
        const fb = PRODUCT_IMAGE_FALLBACKS[name] || PRODUCT_IMAGE_FALLBACKS[p.name];
        if (fb) img = fb;
      }
      return { ...p, name, name_ur, image_url: img };
    });
    const options = await optionsByProduct(mapped.map((p) => p.id as number));
    for (const p of mapped) p.variants = options.get(p.id) ?? [];
    serverCache.set("products", mapped, 1_800_000);
    return mapped;
  }
);

export interface ProductSeoOption {
  name: string;
  price: number | null;
  weight: string | null;
  image_url: string | null;
}

export interface ProductSeoReview {
  id: number;
  user_name: string | null;
  rating: number;
  comment: string | null;
  admin_reply: string | null;
}

export interface ProductSeoQuestion {
  id: number;
  author_name: string;
  question: string;
  answer: string | null;
}

export interface ProductSeoData {
  id: number;
  name: string;
  name_ur: string | null;
  category_id: number | null;
  category_name: string | null;
  price: number | null;
  weight: string | null;
  image_url: string | null;
  origin: string | null;
  description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  image_alt: string | null;
  stock: boolean;
  options: ProductSeoOption[];
  rating: { average: number; count: number } | null;
  reviews: ProductSeoReview[];
  questions: ProductSeoQuestion[];
}

export interface CategorySeoData {
  id: number;
  name: string;
  image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  image_alt: string | null;
  seo_intro: string | null;
  seo_faq: { q: string; a: string }[] | null;
  productCount: number;
  productNames: string[];
}

export function truncateWords(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\s]+$/, "");
}

export const getProductSeo = createServerFn({ method: "GET" })
  .validator((data: { id: number | string }) => ({ id: Number(data.id) }))
  .handler(async ({ data }): Promise<ProductSeoData | null> => {
    if (!Number.isInteger(data.id) || data.id < 1) return null;
    if (!sql) {
      const p = MOCK_PRODUCTS.find((item) => item.id === data.id);
      if (!p) return null;
      return {
        id: p.id,
        name: p.name,
        name_ur: p.name_ur ?? null,
        category_id: p.category_id ?? null,
        category_name: p.category_name ?? null,
        price: p.price ?? null,
        weight: p.weight ?? null,
        image_url: p.image_url ?? null,
        origin: p.origin ?? null,
        description: null,
        seo_title: null,
        seo_description: null,
        image_alt: null,
        stock: p.stock !== false,
        options: (p.variants ?? []).map((v) => ({
          name: v.name,
          price: v.price ?? null,
          weight: v.weight ?? null,
          image_url: v.image_url ?? null,
        })),
        rating: null,
        reviews: [],
        questions: [],
      };
    }
    const { serverCache } = await import("./server-cache");
    const cacheKey = `seo:product:${data.id}`;
    const cached = serverCache.get(cacheKey);
    if (cached) return cached as ProductSeoData;
    const { ensureSeoTables } = await import("./seo-tables");
    await ensureSeoTables();
    const rows = await sql`
      SELECT p.id, p.name, p.name_ur, p.category_id, c.name AS category_name, p.price, p.weight, p.image_url, p.origin, p.description, p.seo_title, p.seo_description, p.image_alt, p.stock
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ${data.id} AND p.status = 'active'
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const p = rows[0];
    await ensureCareTables();
    const [optRows, ratingRows, reviewRows, qaRows] = await Promise.all([
      sql`
        SELECT name, price, weight, image_url
        FROM product_variants
        WHERE product_id = ${p.id} AND COALESCE(status, 'active') = 'active'
        ORDER BY position, id
      `,
      sql`
        SELECT count(*)::int AS n, avg(rating)::float AS avg
        FROM reviews
        WHERE product_id = ${p.id} AND approved = TRUE
      `,
      sql`
        SELECT r.id, u.name AS user_name, r.rating, r.comment, r.admin_reply
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.product_id = ${p.id} AND COALESCE(r.approved, TRUE) = TRUE
        ORDER BY r.created_at DESC
        LIMIT 10
      `,
      sql`
        SELECT id, author_name, question, answer
        FROM product_questions
        WHERE product_id = ${p.id} AND COALESCE(published, TRUE) = TRUE
        ORDER BY created_at DESC
        LIMIT 20
      `,
    ]);
    const ratingRow = ratingRows[0];
    const reviewCount = Number(ratingRow?.n ?? 0);
    const titleName = cleanProductTitle(p.name);
    let img = (p.image_url as string | null) ?? null;
    if (!img || img.includes("wikimedia")) {
      img = PRODUCT_IMAGE_FALLBACKS[titleName] || PRODUCT_IMAGE_FALLBACKS[String(p.name)] || img;
    }
    const result: ProductSeoData = {
      id: Number(p.id),
      name: String(p.name),
      name_ur: (p.name_ur as string | null) ?? null,
      category_id: p.category_id != null ? Number(p.category_id) : null,
      category_name: (p.category_name as string | null) ?? null,
      price: p.price != null ? Number(p.price) : null,
      weight: (p.weight as string | null) ?? null,
      image_url: img,
      origin: (p.origin as string | null) ?? null,
      description: (p.description as string | null) ?? null,
      seo_title: (p.seo_title as string | null) ?? null,
      seo_description: (p.seo_description as string | null) ?? null,
      image_alt: (p.image_alt as string | null) ?? null,
      stock: p.stock !== false,
      options: optRows.map((o) => ({
        name: String(o.name),
        price: o.price != null ? Number(o.price) : null,
        weight: (o.weight as string | null) ?? null,
        image_url: (o.image_url as string | null) ?? null,
      })),
      rating: reviewCount > 0 ? { average: Math.round(Number(ratingRow.avg) * 10) / 10, count: reviewCount } : null,
      reviews: reviewRows.map((r) => ({
        id: Number(r.id),
        user_name: (r.user_name as string | null) ?? null,
        rating: Number(r.rating),
        comment: (r.comment as string | null) ?? null,
        admin_reply: (r.admin_reply as string | null) ?? null,
      })),
      questions: qaRows.map((q) => ({
        id: Number(q.id),
        author_name: String(q.author_name || "Customer"),
        question: String(q.question),
        answer: (q.answer as string | null) ?? null,
      })),
    };
    serverCache.set(cacheKey, result, 1_800_000);
    return result;
  });

export const getCategorySeo = createServerFn({ method: "GET" })
  .validator((data: { id: number | string }) => ({ id: String(data.id ?? "").trim() }))
  .handler(async ({ data }): Promise<CategorySeoData | null> => {
    const raw = data.id.toLowerCase();
    if (!raw) return null;
    const isNumeric = /^\d+$/.test(raw);
    const { getCategoryMeta } = await import("../components/store-layout");
    if (!sql) {
      const cat = isNumeric
        ? MOCK_CATEGORIES.find((c) => c.id === Number(raw))
        : MOCK_CATEGORIES.find((c) => c.name.toLowerCase() === raw || getCategoryMeta(c.name).slug === raw);
      if (!cat) return null;
      const items = MOCK_PRODUCTS.filter((p) => p.category_id === cat.id);
      return {
        id: cat.id,
        name: cat.name,
        image_url: resolveCategoryImageUrl(cat.name, cat.image_url),
        seo_title: null,
        seo_description: null,
        image_alt: null,
        seo_intro: null,
        seo_faq: null,
        productCount: items.length,
        productNames: items.slice(0, 4).map((p) => cleanProductTitle(p.name)),
      };
    }
    const { serverCache } = await import("./server-cache");
    const cacheKey = `seo:category:${raw}`;
    const cached = serverCache.get(cacheKey);
    if (cached) return cached as CategorySeoData;
    const { ensureSeoTables } = await import("./seo-tables");
    await ensureSeoTables();
    const cat = isNumeric
      ? (await sql`SELECT id, name, image_url, seo_title, seo_description, image_alt, seo_intro, seo_faq FROM categories WHERE id = ${Number(raw)} AND COALESCE(status, 'active') = 'active' LIMIT 1`)[0]
      : (await sql`SELECT id, name, image_url, seo_title, seo_description, image_alt, seo_intro, seo_faq FROM categories WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`).find(
          (c) => String(c.name).toLowerCase() === raw || getCategoryMeta(String(c.name)).slug === raw,
        );
    if (!cat) return null;
    const prodRows = await sql`
      SELECT name FROM products
      WHERE category_id = ${cat.id} AND status = 'active'
      ORDER BY id
    `;
    const catName = String(cat.name);
    let parsedFaq: { q: string; a: string }[] | null = null;
    if (Array.isArray(cat.seo_faq)) {
      parsedFaq = (cat.seo_faq as { q: string; a: string }[]).filter((f) => f?.q && f?.a);
    } else if (typeof cat.seo_faq === "string") {
      try {
        const arr: unknown = JSON.parse(cat.seo_faq);
        if (Array.isArray(arr)) {
          parsedFaq = arr
            .filter((f): f is { q: string; a: string } => Boolean(f && typeof f === "object" && "q" in f && "a" in f))
            .filter((f) => Boolean(f.q && f.a));
        }
      } catch {
        parsedFaq = null;
      }
    }
    const result: CategorySeoData = {
      id: Number(cat.id),
      name: catName,
      image_url: resolveCategoryImageUrl(catName, (cat.image_url as string | null) ?? null),
      seo_title: (cat.seo_title as string | null) ?? null,
      seo_description: (cat.seo_description as string | null) ?? null,
      image_alt: (cat.image_alt as string | null) ?? null,
      seo_intro: (cat.seo_intro as string | null) ?? null,
      seo_faq: parsedFaq && parsedFaq.length > 0 ? parsedFaq : null,
      productCount: prodRows.length,
      productNames: prodRows.slice(0, 4).map((p) => cleanProductTitle(String(p.name))),
    };
    serverCache.set(cacheKey, result, 1_800_000);
    return result;
  });

export const getPublicGuides = createServerFn({ method: "GET" }).handler(async () => {
  const { loadManagedGuides } = await import("./guides-server");
  return loadManagedGuides({ includeDrafts: false });
});

export const getPublicGuideBySlug = createServerFn({ method: "GET" })
  .validator((data: { slug: string }) => ({ slug: String(data.slug ?? "").trim() }))
  .handler(async ({ data }) => {
    const { loadManagedGuides } = await import("./guides-server");
    const all = await loadManagedGuides({ includeDrafts: false });
    const guide = all.find((g) => g.slug === data.slug) ?? null;
    if (!guide) return null;
    const idx = all.findIndex((g) => g.slug === guide.slug);
    const others = [...all.slice(idx + 1), ...all.slice(0, idx)];
    const overlap = (g: typeof guide) => g.productIds.filter((id) => guide.productIds.includes(id)).length;
    const [next, ...rest] = others;
    const related = next
      ? [
          next,
          ...rest
            .map((g, order) => ({ g, order, score: overlap(g) }))
            .sort((a, b) => b.score - a.score || a.order - b.order)
            .map((x) => x.g),
        ].slice(0, 3)
      : [];
    return { guide, related };
  });

export const getBrands = createServerFn({ method: "GET" }).handler(async () => {
  if (!sql) return MOCK_BRANDS;
  const { serverCache } = await import("./server-cache");
  const cached = serverCache.get("brands");
  if (cached) return cached;
  const res = await sql`SELECT * FROM brands ORDER BY name ASC`;
  serverCache.set("brands", res);
  return res;
});

type CartLineInput = { product_id: number; variant?: string; quantity: number };
type PricedLine = { product_id: number; product_name: string; weight?: string | null; quantity: number; price: number };

async function priceCart(items: CartLineInput[]): Promise<{ lines: PricedLine[]; subtotal: number }> {
  if (!Array.isArray(items) || items.length === 0) throw new Error("Cart is empty");
  for (const item of items) assertQuantity(item.quantity);
  const ids = [...new Set(items.map((i) => i.product_id))];
  const rows = await sql`
    SELECT id, name, weight, price, stock, status
    FROM products WHERE id = ANY(${ids})
  `;
  const byId = new Map(rows.map((r) => [r.id as number, r]));
  const options = await optionsByProduct(ids);
  const merged = new Map<string, PricedLine>();
  for (const item of items) {
    const p = byId.get(item.product_id);
    const option = p ? pickOption(options.get(p.id), item.variant) : null;
    const price = option ? option.price : p?.price;
    if (!p || p.status !== "active" || p.stock === false || price == null) {
      throw new Error(`${p?.name ?? "A product in your cart"} is not available for online order right now.`);
    }
    const variant = option?.name ?? "";
    const key = `${p.id}|${variant}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity += item.quantity;
      assertQuantity(existing.quantity);
      continue;
    }
    const baseName = cleanProductTitle(p.name) || p.name;
    merged.set(key, {
      product_id: p.id,
      product_name: variant ? `${baseName} (${variant})` : baseName,
      weight: (option?.weight ?? p.weight ?? null) as string | null,
      quantity: item.quantity,
      price: Number(price),
    });
  }
  const lines = [...merged.values()];
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  return { lines, subtotal };
}

async function resolveCoupon(code: string | undefined, subtotal: number) {
  const rawCode = (code || "").trim().toUpperCase();
  if (!rawCode) return { ok: false as const, message: "Coupon code darj karein" };
  const rows = await sql`SELECT * FROM coupons WHERE UPPER(code) = ${rawCode} LIMIT 1`;
  if (rows.length === 0) return { ok: false as const, message: "Coupon code mojood nahi hai" };
  const coupon = rows[0];
  if (!coupon.active) return { ok: false as const, message: "Yeh coupon expire ya inactive hai" };
  const minOrder = Number(coupon.min_order_amount) || 0;
  if (subtotal < minOrder) {
    return { ok: false as const, message: `Kam az kam Rs. ${minOrder.toLocaleString()} ke order par lag sakta hai` };
  }
  const percent = Math.min(100, Math.max(0, Number(coupon.discount_percent) || 0));
  return {
    ok: true as const,
    code: coupon.code as string,
    percent,
    discount: Math.round((subtotal * percent) / 100),
  };
}

export const createOrder = createServerFn({ method: "POST" })
  .validator(
    (data: {
      customer_name: string;
      customer_email: string;
      customer_phone?: string;
      shipping_address: string;
      city?: string;
      coupon_code?: string;
      items: CartLineInput[];
    }) => data
  )
  .handler(async ({ data }) => {
    if (!sql) throw new Error("Database not connected");
    const customerName = data.customer_name?.trim();
    const customerEmail = data.customer_email?.trim();
    const city = data.city?.trim().slice(0, 60) || "";
    const address = data.shipping_address?.trim();
    const shippingAddress =
      address && city && !address.toLowerCase().includes(city.toLowerCase()) ? `${address}, ${city}` : address;
    if (!customerName || !customerEmail || !shippingAddress) {
      throw new Error("Please complete all required fields.");
    }

    const { getSessionUserId } = await import("./server-cookies");
    const userId = await getSessionUserId();
    const { lines, subtotal } = await priceCart(data.items);

    let couponCode: string | null = null;
    let discount = 0;
    if (data.coupon_code?.trim()) {
      const coupon = await resolveCoupon(data.coupon_code, subtotal);
      if (!coupon.ok) throw new Error(coupon.message);
      couponCode = coupon.code;
      discount = coupon.discount;
    }
    const deliveryFee = calculateDeliveryFee(subtotal, await readStoreSettings(), city);
    const total = Math.max(0, subtotal - discount) + deliveryFee;

    const { serverCache } = await import("./server-cache");
    serverCache.delete("orders_list");
    const result = await sql.begin(async (tx) => {
      const order = await tx`
        INSERT INTO orders (
          user_id, customer_name, customer_email, customer_phone, shipping_address, total_amount, status, coupon_code, discount_amount
        ) VALUES (
          ${userId}, ${customerName}, ${customerEmail}, ${data.customer_phone?.trim() || null}, ${shippingAddress}, ${total}, 'Pending', ${couponCode}, ${discount}
        ) RETURNING *
      `;
      const orderId = order[0].id;

      for (const line of lines) {
        await tx`
          INSERT INTO order_items (order_id, product_id, product_name, quantity, price)
          VALUES (${orderId}, ${line.product_id}, ${line.product_name}, ${line.quantity}, ${line.price})
        `;
      }

      if (couponCode) {
        await tx`UPDATE coupons SET times_used = COALESCE(times_used, 0) + 1 WHERE code = ${couponCode}`;
      }

      return order[0];
    });

    sendOrderStatusEmail(
      result.id,
      customerName,
      customerEmail,
      "Pending (COD Received)",
      total,
      lines.map((l) => ({ name: l.product_name, weight: l.weight, quantity: l.quantity, price: l.price })),
      deliveryFee,
      null,
      "PostEx",
      {
        discountAmount: discount,
        customerPhone: data.customer_phone?.trim() || null,
        shippingAddress,
      },
    ).catch(console.error);

    return result;
  });

export const validateCoupon = createServerFn({ method: "POST" })
  .validator((data: { code: string; items: CartLineInput[] }) => data)
  .handler(async ({ data }) => {
    if (!(data.code || "").trim()) return { valid: false, message: "Coupon code darj karein" };
    try {
      const { subtotal } = await priceCart(data.items);
      const coupon = await resolveCoupon(data.code, subtotal);
      if (!coupon.ok) return { valid: false, message: coupon.message };
      return {
        valid: true,
        code: coupon.code,
        discount_percent: coupon.percent,
        discount_amount: coupon.discount,
        message: `${coupon.percent}% discount apply ho gaya! (-Rs. ${coupon.discount.toLocaleString()})`,
      };
    } catch (err) {
      console.error("validateCoupon error:", err);
      return { valid: false, message: err instanceof Error ? err.message : "Coupon check karne mein masla aya" };
    }
  });

export const getMyOrders = createServerFn({ method: "GET" }).handler(async () => {
  const userId = await sessionUserId();
  const orders = await sql`
    SELECT o.* FROM orders o
    JOIN users u ON u.id = ${userId}
    WHERE o.user_id = u.id OR lower(o.customer_email) = lower(u.email)
    ORDER BY o.id DESC
  `;
  const ids = orders.map((o) => o.id as number);
  const items = ids.length ? await sql`SELECT * FROM order_items WHERE order_id = ANY(${ids})` : [];
  return orders.map((o) => ({ ...o, items: items.filter((it) => it.order_id === o.id) }));
});

export interface TrackedOrderResult {
  id: number;
  customer_first_name: string;
  shipping_area: string;
  total_amount: number;
  discount_amount: number;
  coupon_code: string | null;
  status: string;
  payment_status: string;
  payment_method: string;
  courier: string;
  tracking_number: string | null;
  created_at: string | Date;
  items: Array<{ id: number; product_id: number | null; product_name: string; quantity: number; price: number }>;
}

// Order ids are sequential, so the lookup never returns enough to locate the customer: first name and the last address part only.
function shippingArea(address?: string | null): string {
  const parts = String(address ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function normalizePakDigits(raw?: string | null): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export const trackOrderLookup = createServerFn({ method: "POST" })
  .validator((data: { orderId: string; contact: string }) => {
    const cleanedId = String(data.orderId ?? "")
      .trim()
      .replace(/^#/, "")
      .replace(/^gt-/i, "");
    const orderId = Number.parseInt(cleanedId, 10);
    const contact = String(data.contact ?? "").trim().slice(0, 160);
    if (!Number.isInteger(orderId) || orderId <= 0) throw new Error("Enter a valid Order number (e.g. 12).");
    if (!contact) throw new Error("Enter the phone number or email used at checkout.");
    return { orderId, contact };
  })
  .handler(async ({ data }): Promise<TrackedOrderResult> => {
    if (!sql) throw new Error("Database not connected");
    const { getClientIp } = await import("./server-cookies");
    const { assertUnderLimit, recordAttempt } = await import("./rate-limit");
    const ipKey = `track-order:${getClientIp() ?? "unknown"}`;
    await assertUnderLimit(ipKey, 15, 15);
    await recordAttempt(ipKey);

    await ensureOrderColumns();
    const [order] = await sql`SELECT * FROM orders WHERE id = ${data.orderId} LIMIT 1`;
    if (!order) throw new Error("No order found matching that Order # and phone/email.");

    const isEmail = data.contact.includes("@");
    let matched = false;
    if (isEmail) {
      matched = String(order.customer_email || "").trim().toLowerCase() === data.contact.toLowerCase();
    } else {
      const needle = normalizePakDigits(data.contact);
      const storedPhone = normalizePakDigits(order.customer_phone);
      matched = Boolean(needle && needle.length >= 7 && storedPhone === needle);
    }
    if (!matched) throw new Error("No order found matching that Order # and phone/email.");

    const items = await sql`
      SELECT id, product_id, product_name, quantity, price
      FROM order_items
      WHERE order_id = ${order.id}
      ORDER BY id
    `;
    return {
      id: Number(order.id),
      customer_first_name: String(order.customer_name ?? "").trim().split(/\s+/)[0] ?? "",
      shipping_area: shippingArea(order.shipping_address),
      total_amount: Number(order.total_amount),
      discount_amount: Number(order.discount_amount ?? 0),
      coupon_code: order.coupon_code ? String(order.coupon_code) : null,
      status: normalizeOrderStatus(order.status),
      payment_status: String(order.payment_status || "Unpaid"),
      payment_method: String(order.payment_method || "COD"),
      courier: String(order.courier || "PostEx"),
      tracking_number: order.tracking_number ? String(order.tracking_number) : null,
      created_at: order.created_at as string | Date,
      items: items.map((it) => ({
        id: Number(it.id),
        product_id: it.product_id != null ? Number(it.product_id) : null,
        product_name: String(it.product_name),
        quantity: Number(it.quantity),
        price: Number(it.price),
      })),
    };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .validator((data: { id: number; status: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin("orders");
    assertOrderStatus(data.status);
    const { serverCache } = await import("./server-cache");
    serverCache.delete("orders_list");
    const order = await sql`
      UPDATE orders
      SET status = ${data.status}
      WHERE id = ${data.id}
      RETURNING *
    `;

    if (order.length === 0) {
      throw new Error("Order not found");
    }

    const items = await sql`
      SELECT oi.product_name AS name, p.weight AS weight, oi.quantity, oi.price
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ${data.id}
    `;

    sendOrderStatusEmail(
      order[0].id,
      order[0].customer_name,
      order[0].customer_email,
      data.status,
      order[0].total_amount,
      items as any,
      undefined,
      order[0].tracking_number,
      order[0].courier,
      {
        discountAmount: Number(order[0].discount_amount || 0),
        customerPhone: order[0].customer_phone,
        shippingAddress: order[0].shipping_address,
      },
    ).catch(console.error);

    return order[0];
  });

export const sendVerificationEmail = createServerFn({ method: "POST" })
  .validator((data: { email: string }) => data)
  .handler(async ({ data: input }) => {
    const email = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email address.");
    const { getClientIp } = await import("./server-cookies");
    const { assertUnderLimit, recordAttempt } = await import("./rate-limit");
    const ipKey = `otp-send-ip:${getClientIp() ?? "unknown"}`;
    await assertUnderLimit(`otp-send:${email}`, 5, 15);
    await assertUnderLimit(ipKey, 20, 60);
    await recordAttempt(`otp-send:${email}`);
    await recordAttempt(ipKey);
    const data = { email };

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Save to database
    await sql`
      INSERT INTO verification_codes (email, code, expires_at)
      VALUES (${data.email}, ${code}, ${expiresAt})
    `;

    // Resend v6 reports failures in the return value instead of throwing.
    const sent = await sendTransactionalEmail({
      to: data.email,
      subject: "Verify Your Email Address — Nadeem Traders",
      html: `
        <div style="font-family: sans-serif; padding: 20px; max-width: 500px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff;">
          <h2 style="color: #0B4A36; margin-top: 0;">Nadeem Traders</h2>
          <p style="font-size: 14px; color: #334155;">Thank you for registering at Nadeem Traders. Please use the verification code below to verify your email address:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 5px; padding: 16px; background: #e6f2ed; text-align: center; color: #0B4A36; border-radius: 8px; margin: 20px 0; border: 1px solid #b7dfd0;">
            ${code}
          </div>
          <p style="font-size: 12px; color: #64748b; line-height: 1.5;">This code will expire in 15 minutes. If you did not make this request, please disregard this email.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
          <p style="font-size: 10px; color: #94a3b8; text-align: center;">&copy; ${new Date().getFullYear()} Nadeem Traders. All rights reserved.</p>
        </div>
      `,
    });

    if (!sent.ok) {
      console.error(`Failed to send verification email to ${data.email}:`, sent.error);
      if (process.env.NODE_ENV === "production") throw new Error("Could not send the verification email. Please try again.");
      return { success: true, mockCode: code };
    }
    return { success: true };
  });

export const verifyEmailCodeAndLogin = createServerFn({ method: "POST" })
  .validator((data: { email: string; code: string; username?: string; deviceInfo?: string; browser?: string; os?: string }) => data)
  .handler(async ({ data: input }) => {
    const { setSessionToken, clearGuestToken, getGuestToken, getClientIp } = await import("./server-cookies");
    const data = { ...input, email: input.email.trim().toLowerCase(), ip: getClientIp(), guestSessionId: await getGuestToken() };

    const { assertUnderLimit, recordAttempt, clearAttempts } = await import("./rate-limit");
    const attemptKey = `otp-verify:${data.email}`;
    await assertUnderLimit(attemptKey, 5, 15);

    const match = await sql`
      SELECT * FROM verification_codes 
      WHERE email = ${data.email} AND code = ${String(data.code).trim()} AND expires_at > NOW()
      ORDER BY created_at DESC LIMIT 1
    `;

    if (match.length === 0) {
      await recordAttempt(attemptKey);
      throw new Error("Invalid or expired verification code. Please try again.");
    }
    await clearAttempts(attemptKey);

    // Delete verification codes for this email
    await sql`DELETE FROM verification_codes WHERE email = ${data.email}`;

    // 2. Check if user already exists
    let user;
    const existing = await sql`SELECT * FROM users WHERE email = ${data.email}`;

    if (existing.length > 0) {
      user = existing[0];
      // Update verified status if not set
      if (!user.email_verified) {
        await sql`UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = ${user.id}`;
        user.email_verified = true;
      }
    } else {
      // 3. Register new user
      const name = data.username || data.email.split("@")[0];
      const result = await sql`
        INSERT INTO users (email, name, email_verified, reward_points)
        VALUES (${data.email}, ${name}, true, 100) -- welcome 100 reward points
        RETURNING *
      `;
      user = result[0];
      
      // Seed first notification & welcome rewards
      await sql`
        INSERT INTO notifications (user_id, title, message)
        VALUES (${user.id}, 'Welcome to Nadeem Traders!', 'Thank you for verifying your email. You have been awarded 100 welcome reward points! Start shopping and explore our fresh catalog.')
      `;
      await sql`
        INSERT INTO rewards_history (user_id, points, action, description)
        VALUES (${user.id}, 100, 'Earned', 'Welcome bonus reward points')
      `;
    }

    // 4. Update activity metadata
    await sql`
      UPDATE users SET 
        device_info = ${data.deviceInfo || null},
        browser_info = ${data.browser || null},
        operating_system = ${data.os || null},
        last_ip = ${data.ip || null},
        last_login = NOW(),
        last_activity = NOW(),
        updated_at = NOW()
      WHERE id = ${user.id}
    `;

    // 5. Audit logs
    await sql`
      INSERT INTO login_history (user_id, ip_address, device, browser, status)
      VALUES (${user.id}, ${data.ip || null}, ${data.os || null}, ${data.browser || null}, 'Success')
    `;

    // 6. Create session
    const sessionToken = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days session

    await sql`
      INSERT INTO sessions (id, user_id, device_id, browser, ip_address, expires_at)
      VALUES (${sessionToken}, ${user.id}, ${data.os || null}, ${data.browser || null}, ${data.ip || null}, ${expiresAt})
    `;

    // Set cookie
    await setSessionToken(sessionToken, expiresAt);

    // 7. Preserving guest cart & guest recently viewed
    if (data.guestSessionId) {
      // Merge guest cart items into user cart
      const guestCart = await sql`SELECT * FROM cart_items WHERE guest_session_id = ${data.guestSessionId}`;
      for (const item of guestCart) {
        await sql`
          INSERT INTO cart_items (user_id, product_id, variant, quantity)
          VALUES (${user.id}, ${item.product_id}, ${item.variant}, ${item.quantity})
          ON CONFLICT (user_id, product_id, variant)
          DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, 999)
        `;
      }
      await sql`DELETE FROM cart_items WHERE guest_session_id = ${data.guestSessionId}`;

      // Merge recently viewed
      const guestRV = await sql`SELECT * FROM recently_viewed WHERE guest_session_id = ${data.guestSessionId}`;
      for (const item of guestRV) {
        await sql`
          INSERT INTO recently_viewed (user_id, product_id, viewed_at)
          VALUES (${user.id}, ${item.product_id}, ${item.viewed_at})
          ON CONFLICT (user_id, product_id)
          DO UPDATE SET viewed_at = GREATEST(recently_viewed.viewed_at, EXCLUDED.viewed_at)
        `;
      }
      await sql`DELETE FROM recently_viewed WHERE guest_session_id = ${data.guestSessionId}`;
      await clearGuestToken();
    }

    return { success: true, user };
  });

export const getStoreSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { serverCache } = await import("./server-cache");
  const cached = serverCache.get("store_settings");
  if (cached) return cached;
  const { readStoreSettings } = await import("./admin");
  const settings = await readStoreSettings();
  serverCache.set("store_settings", settings, 1_800_000);
  return settings;
});

type InquiryInput =
  | { kind: "contact"; name: string; email: string; subject: string; message: string }
  | { kind: "bulk"; companyName: string; contactPerson: string; phone: string; city: string; itemsQuery: string }
  | { kind: "supplier"; supplierName: string; city: string; phone: string; catalogType: string };

function cleanInquiryField(raw: unknown, label: string, maxLen = 2000): string {
  const val = String(raw ?? "").trim();
  if (!val) throw new Error(`${label} is required.`);
  return val.slice(0, maxLen);
}

function buildInquiryEmail(data: InquiryInput): { subject: string; rows: Array<[string, string]>; replyTo?: string } {
  if (data.kind === "contact") {
    const email = cleanInquiryField(data.email, "Email", 200);
    return {
      subject: `[Contact] ${cleanInquiryField(data.subject, "Subject", 200)}`,
      replyTo: email,
      rows: [
        ["Name", cleanInquiryField(data.name, "Name", 150)],
        ["Email", email],
        ["Subject", cleanInquiryField(data.subject, "Subject", 200)],
        ["Message", cleanInquiryField(data.message, "Message", 4000)],
      ],
    };
  }
  if (data.kind === "bulk") {
    return {
      subject: `[Bulk Order Inquiry] ${cleanInquiryField(data.companyName, "Business name", 200)} (${cleanInquiryField(data.city, "City", 120)})`,
      rows: [
        ["Business / Organization", cleanInquiryField(data.companyName, "Business name", 200)],
        ["Contact Person", cleanInquiryField(data.contactPerson, "Contact person", 150)],
        ["Phone / WhatsApp", cleanInquiryField(data.phone, "Phone", 60)],
        ["City", cleanInquiryField(data.city, "City", 120)],
        ["Requirements", cleanInquiryField(data.itemsQuery, "Required commodities", 4000)],
      ],
    };
  }
  return {
    subject: `[Supplier Application] ${cleanInquiryField(data.supplierName, "Supplier name", 200)} (${cleanInquiryField(data.city, "City", 120)})`,
    rows: [
      ["Mill / Grower / Company", cleanInquiryField(data.supplierName, "Supplier name", 200)],
      ["Origin City", cleanInquiryField(data.city, "Origin city", 120)],
      ["Contact Phone", cleanInquiryField(data.phone, "Contact phone", 60)],
      ["Commodities & Capacity", cleanInquiryField(data.catalogType, "Commodities", 4000)],
    ],
  };
}

function summarizeInquiryForInbox(data: InquiryInput): {
  senderName: string;
  senderEmail: string | null;
  senderPhone: string | null;
  city: string | null;
  message: string;
} {
  if (data.kind === "contact") {
    return {
      senderName: cleanInquiryField(data.name, "Name", 150),
      senderEmail: cleanInquiryField(data.email, "Email", 200),
      senderPhone: null,
      city: null,
      message: cleanInquiryField(data.message, "Message", 4000),
    };
  }
  if (data.kind === "bulk") {
    const company = cleanInquiryField(data.companyName, "Business name", 200);
    const person = cleanInquiryField(data.contactPerson, "Contact person", 150);
    return {
      senderName: `${company} (${person})`,
      senderEmail: null,
      senderPhone: cleanInquiryField(data.phone, "Phone", 60),
      city: cleanInquiryField(data.city, "City", 120),
      message: cleanInquiryField(data.itemsQuery, "Required commodities", 4000),
    };
  }
  return {
    senderName: cleanInquiryField(data.supplierName, "Supplier name", 200),
    senderEmail: null,
    senderPhone: cleanInquiryField(data.phone, "Contact phone", 60),
    city: cleanInquiryField(data.city, "Origin city", 120),
    message: cleanInquiryField(data.catalogType, "Commodities", 4000),
  };
}

export const submitInquiry = createServerFn({ method: "POST" })
  .validator((data: InquiryInput) => data)
  .handler(async ({ data }) => {
    const { getClientIp } = await import("./server-cookies");
    const ip = getClientIp() || "unknown";
    if (sql !== null) {
      const { assertUnderLimit, recordAttempt } = await import("./rate-limit");
      const key = `inquiry:${ip}`;
      await assertUnderLimit(key, 10, 15);
      await recordAttempt(key);
    }

    const { subject, rows, replyTo } = buildInquiryEmail(data);
    if (sql !== null) {
      try {
        await ensureCareTables();
        const summary = summarizeInquiryForInbox(data);
        await sql`
          INSERT INTO store_inquiries (kind, sender_name, sender_email, sender_phone, city, subject, message, status)
          VALUES (${data.kind}, ${summary.senderName}, ${summary.senderEmail}, ${summary.senderPhone}, ${summary.city}, ${subject}, ${summary.message}, 'Open')
        `;
      } catch (err) {
        console.error("Failed to persist store inquiry:", err);
      }
    }

    const adminEmail = await getAdminNotificationEmail();
    const rowsHtml = rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;font-weight:bold;border-bottom:1px solid #eee;vertical-align:top;width:180px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;white-space:pre-line;">${escapeHtml(v)}</td></tr>`,
      )
      .join("");

    const sent = await sendTransactionalEmail({
      to: adminEmail,
      ...(replyTo ? { replyTo } : {}),
      subject,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e5e5e5;border-radius:10px;"><h2 style="margin-top:0;color:#0B4A36;">${escapeHtml(subject)}</h2><table style="width:100%;border-collapse:collapse;font-size:14px;color:#333;">${rowsHtml}</table></div>`,
    });

    if (!sent.ok) {
      console.error("Failed to send inquiry email:", sent.error);
      if (process.env.NODE_ENV === "production") {
        throw new Error("Could not submit your request right now. Please contact us via WhatsApp or phone.");
      }
      return { success: true, devSimulated: true };
    }

    return { success: true };
  });
