/* Talks to the store's own functions (/api/...). Used by the offers and the downloads page. */
(function () {
  "use strict";
  var Order = window.Order, S = Order.state;

  function post(body, timeout) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, timeout);
    return fetch("/api/offer", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).finally(function () { clearTimeout(t); });
  }

  function demo(body) {
    var books = {};
    ["book"].concat(S.hint || [], S.books).forEach(function (b) { books[b] = "demo"; });
    var out = body.action === "session" ? { ok: true, books: books, pending: [], oneClick: true, card: "Visa ending in 4242" } : { ok: true, state: "paid" };
    return new Promise(function (r) { setTimeout(function () { r(out); }, body.action === "session" ? 200 : 1100); });
  }

  window.OfferApi = {
    session: function () {
      if (Order.demo) return demo({ action: "session" });
      if (!S.order) return Promise.resolve({ ok: false, reason: "order" });
      return post({ action: "session", payment: S.order, extra: S.extra }, 9000).catch(function () { return { ok: false, reason: "network" }; });
    },
    charge: function (step) {
      if (Order.demo) return demo({ action: "charge" });
      return post({ action: "charge", payment: S.order, offer: step }, 25000);
    },
    status: function (charge) { return post({ action: "status", payment: S.order, charge: charge }, 9000); },
    downloadUrl: function (payment, book) {
      return "/api/download?payment=" + encodeURIComponent(payment) + "&book=" + encodeURIComponent(book);
    }
  };
})();
