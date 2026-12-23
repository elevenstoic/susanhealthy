/* Small Whop API client plus the rules for who owns what. The API key only exists on the server. */
import { ACCOUNT_ID, PRODUCTS } from "./catalog.mjs";

const API = process.env.WHOP_API_BASE || "https://api.whop.com/api/v1";
const API_VERSION = "2026-12-23";

// Methods Whop can charge again without showing the payment form
const REUSABLE = ["card", "apple", "apple_pay", "google_pay", "link", "paypal"];
// Paid, but the money went back (or is being taken back)
const RETURNED = ["refunded", "auto_refunded", "dispute_lost", "resolution_lost"];

export const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,40}$/;

export function hasKey() { return !!process.env.WHOP_API_KEY; }

export class WhopError extends Error {
  constructor(status, body) {
    super("Whop API " + status);
    this.status = status;
    this.body = body;
  }
}

export async function whop(path, { method = "GET", body, idempotencyKey, timeout = 8000 } = {}) {
  const headers = {
    Authorization: "Bearer " + process.env.WHOP_API_KEY,
    "Api-Version-Date": API_VERSION,
    Accept: "application/json"
  };
  if (body) headers["Content-Type"] = "application/json";
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const res = await fetch(API + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout)
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  if (!res.ok) throw new WhopError(res.status, data);
  return data;
}

export function isPaid(p) {
  return p.status === "paid" && !RETURNED.includes(p.substatus);
}

/** A payment of this store, or null when the id is unknown or belongs to someone else. */
export async function getPayment(id) {
  if (!PAYMENT_ID.test(id || "")) return null;
  try {
    const p = await whop("/payments/" + id);
    return p && p.account_id === ACCOUNT_ID ? p : null;
  } catch (e) {
    if (e instanceof WhopError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

/** Books this buyer has paid for, and books with a payment still on its way. */
export async function booksOf(payment) {
  const owned = new Set(), pending = new Set();
  const add = (p) => {
    const books = PRODUCTS[p.product_id] || [];
    if (isPaid(p)) books.forEach((b) => owned.add(b));
    else if (p.status === "pending" || p.status === "authorized" || (p.status === "open" && p.substatus === "pending")) books.forEach((b) => pending.add(b));
  };
  add(payment);
  if (payment.member_id) {
    const q = new URLSearchParams({ account_id: ACCOUNT_ID, member_id: payment.member_id, first: "50" });
    const list = await whop("/payments?" + q);
    (list.data || []).forEach(add);
  }
  owned.forEach((b) => pending.delete(b));
  return { owned: [...owned], pending: [...pending] };
}

export function canReuse(p) {
  return !!(p.member_id && p.payment_method_id && REUSABLE.includes(p.payment_method_type));
}

/** "Visa ending in 4242", for the line under the button. */
export function methodLabel(p) {
  const i = p.payment_instrument || {};
  const names = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", american_express: "American Express", discover: "Discover" };
  if (i.card && i.card.last4) return (names[String(i.card.brand).toLowerCase()] || "card") + " ending in " + i.card.last4;
  if (p.payment_method_type === "paypal") return "PayPal account";
  return "payment method";
}
