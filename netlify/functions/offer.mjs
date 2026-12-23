/*
 * POST /api/offer: the one-click offers after the first order.
 *   {action:"session", payment, extra?}  what the buyer owns and whether one click works
 *   {action:"charge",  payment, offer}   charges the payment method of the first order once
 *   {action:"status",  payment, charge}  how far that charge got
 *
 * Without WHOP_API_KEY every call answers {ok:false, reason:"off"} and the page uses Whop's payment form.
 */
import { ACCOUNT_ID, FUNNEL, OFFERS } from "../lib/catalog.mjs";
import { PAYMENT_ID, WhopError, booksOf, canReuse, getPayment, hasKey, isPaid, methodLabel, whop } from "../lib/whop.mjs";

export const config = { path: "/api/offer", method: "POST" };

const ONE_CLICK_WINDOW_MS = 2 * 60 * 60 * 1000; // a saved card is only charged right after the order
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});

function sameOrigin(req) {
  const origin = req.headers.get("origin");
  try { return !!origin && new URL(origin).host === new URL(req.url).host; } catch { return false; }
}

const isRecent = (p) => Date.now() - Date.parse(p.paid_at || 0) < ONE_CLICK_WINDOW_MS;

/** Whop's payment status, reduced to what the page has to do next. */
function outcome(s) {
  if (s.status === "succeeded") return "paid";
  if (s.status === "requires_action") return "action";
  if (s.status === "canceled" || (s.status === "requires_confirmation" && s.last_payment_error)) return "declined";
  return "pending";
}

async function follow(id, clientSecret, tries) {
  let state = "pending";
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(900);
    try {
      state = outcome(await whop("/payments/" + id + "/status", { timeout: 4000 }));
    } catch { state = "pending"; }
    if (state !== "pending") break;
  }
  const out = { ok: true, state, charge: id };
  if (state === "action" && clientSecret) out.clientSecret = clientSecret;
  return out;
}

async function session(input) {
  const order = await getPayment(input.payment);
  if (!order || !isPaid(order)) return json({ ok: false, reason: "order" });
  const mine = await booksOf(order);
  const books = {}; // book -> payment id that proves the purchase
  mine.owned.forEach((b) => { books[b] = order.id; });
  // Offers paid through the form with another email sit on another Whop member.
  const extra = Array.isArray(input.extra) ? input.extra.slice(0, 6) : [];
  for (const id of extra) {
    const p = await getPayment(id);
    if (p && isPaid(p)) (await booksOf(p)).owned.forEach((b) => { if (!books[b]) books[b] = p.id; });
  }
  const oneClick = canReuse(order) && isRecent(order);
  return json({ ok: true, books, pending: mine.pending, oneClick, card: oneClick ? methodLabel(order) : null });
}

async function charge(input, req) {
  const offer = Object.hasOwn(OFFERS, input.offer) ? OFFERS[input.offer] : null;
  if (!offer) return json({ ok: false, reason: "offer" }, 400);
  const order = await getPayment(input.payment);
  if (!order || !isPaid(order)) return json({ ok: false, reason: "order" });
  if (!canReuse(order) || !isRecent(order)) return json({ ok: false, reason: "form" });

  const mine = await booksOf(order);
  if (mine.owned.includes(offer.book)) return json({ ok: true, state: "paid", already: true });
  if (mine.pending.includes(offer.book)) return json({ ok: true, state: "pending", already: true });

  const back = new URL("/upsell.html", req.url);
  back.searchParams.set("order", order.id);
  back.searchParams.set("offer", input.offer);
  const body = {
    account_id: ACCOUNT_ID,
    variant_id: offer.plan,
    member_id: order.member_id,
    payment_method_id: order.payment_method_id,
    off_session: false, // the buyer is on the page and can confirm with the bank
    return_url: back.toString(),
    metadata: { funnel: FUNNEL, offer: input.offer, order: order.id }
  };

  // One key per order and book: a double tap, a second tab or a retry can never charge the same book twice.
  const idempotencyKey = "pp-" + order.id + "-" + offer.book;
  let payment;
  try {
    payment = await whop("/payments", { method: "POST", body, idempotencyKey });
  } catch (e) {
    // Still running, or no clear answer: the charge may exist. The page asks again with the same key.
    if (!(e instanceof WhopError) || e.status === 409 || e.status === 429 || e.status >= 500) return json({ ok: true, state: "retry" });
    console.error("charge refused", e.status, JSON.stringify(e.body && e.body.error ? e.body.error : null));
    return json({ ok: false, reason: "form" });
  }
  return json(await follow(payment.id, payment.client_secret, 3));
}

async function status(input) {
  if (!PAYMENT_ID.test(input.charge || "")) return json({ ok: false, reason: "charge" }, 400);
  const [order, p] = await Promise.all([getPayment(input.payment), getPayment(input.charge)]);
  if (!order || !p || !order.member_id || order.member_id !== p.member_id) return json({ ok: false, reason: "charge" });
  if (isPaid(p)) return json({ ok: true, state: "paid", charge: p.id });
  return json(await follow(p.id, p.client_secret, 1));
}

export default async (req) => {
  if (!sameOrigin(req)) return json({ ok: false, reason: "origin" }, 403);
  if (!hasKey()) return json({ ok: false, reason: "off" });
  let input;
  try { input = await req.json(); } catch { input = null; }
  if (!input || typeof input !== "object") return json({ ok: false, reason: "input" }, 400);
  try {
    if (input.action === "session") return await session(input);
    if (input.action === "charge") return await charge(input, req);
    if (input.action === "status") return await status(input);
    return json({ ok: false, reason: "action" }, 400);
  } catch (e) {
    console.error("offer", input.action, e.message);
    return json({ ok: false, reason: "whop" });
  }
};
