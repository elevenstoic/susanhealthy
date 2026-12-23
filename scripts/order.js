/*
 * Runs first on upsell.html and thank-you.html (before analytics).
 * Reads the order from the address, remembers it in this browser and takes the order number
 * out of the address bar, so it never ends up in analytics or in a shared screenshot.
 */
(function () {
  "use strict";
  var KEY = "funnel_v1", HOUR = 60 * 60 * 1000;
  var q = new URLSearchParams(window.location.search);
  var isPay = function (v) { return /^pay_[A-Za-z0-9]{6,40}$/.test(v || ""); };

  var state = null;
  try { state = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (q.get("reset") === "1") state = null;

  function fresh(order) {
    // done: step -> yes | no | expired | pending, until: step -> end of its timer, extra: payments made through the form
    return { order: order || null, hint: null, books: [], done: {}, until: {}, extra: [], form: null, ts: Date.now() };
  }
  // Without an order number an old visit cannot be told apart from a new one, so it ends after 3 hours.
  if (state && !state.order && Date.now() - state.ts > 3 * HOUR) state = null;

  var payment = isPay(q.get("payment")) ? q.get("payment") : null;
  var order = isPay(q.get("order")) ? q.get("order") : null;
  var status = q.get("status");
  var hint = q.get("b");
  var result = null;

  // Back from the bank or from Whop's payment form of an offer (the checkout always sends "b").
  var formOpen = state && state.form && Date.now() - state.form.ts < HOUR ? state.form.step : null;
  var step = q.get("offer") || (hint === null && payment && state && payment !== state.order ? formOpen : null);

  if (step) {
    if (order && (!state || state.order !== order)) state = fresh(order);
    if (!state) state = fresh(null);
    if (payment || status) result = { step: step, payment: payment, status: status || "succeeded" };
    state.form = null;
  } else {
    var id = order || payment;
    if (!state || (id && state.order !== id)) state = fresh(id);
    if (hint !== null) state.hint = hint.split(/[ +]/).filter(function (b) { return b && b !== "none"; });
  }
  (q.get("x") || "").split(",").filter(isPay).forEach(function (p) { if (state.extra.indexOf(p) < 0) state.extra.push(p); });

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  save();

  window.Order = {
    state: state, save: save, result: result,
    failed: !step && !!status && status !== "succeeded",
    params: { demo: q.get("demo") === "1", step: q.get("step"), download: q.get("download") },
    /** Personal link to the downloads. It carries the order number, so it works on every device. */
    link: function () {
      var u = new URL("thank-you.html", window.location.href);
      u.search = ""; u.hash = "";
      if (state.order) u.searchParams.set("order", state.order);
      if (state.extra.length) u.searchParams.set("x", state.extra.join(","));
      if (window.Order.demo) u.searchParams.set("demo", "1");
      return u.toString();
    }
  };
  // ?demo=1 plays the whole funnel without a payment. Never on the live domain.
  window.Order.demo = window.Order.params.demo && /(^localhost$|^127\.|\.netlify\.app$)/.test(window.location.hostname);

  ["payment", "order", "status", "offer", "b", "x", "reset"].forEach(function (k) { q.delete(k); });
  var rest = q.toString();
  try { history.replaceState(null, "", window.location.pathname + (rest ? "?" + rest : "") + window.location.hash); } catch (e) {}
})();
