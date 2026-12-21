/*
 * Checkout page: order bump checkbox + embedded Whop checkout.
 * Whop fixes the plans when the checkout is created, so ticking the bump
 * destroys the embed and mounts a new one with both plans (one payment).
 * If the plan IDs are not set yet or Whop cannot load, a fallback button
 * links to the plain WHOP_CHECKOUT_URL.
 */
(function () {
  "use strict";

  var cfg = window.SUSAN_CONFIG || {};
  var A = window.SusanAnalytics || { isConfigured: function () { return false; }, withUtms: function (u) { return u; }, track: function () {}, utms: {} };
  var BOOK = 14.99, BUMP = 7.99;

  var bump = document.querySelector("[data-bump]");
  var bumpLine = document.querySelector("[data-bump-line]");
  var totalEl = document.querySelector("[data-total]");
  var mountEl = document.getElementById("whop-checkout");
  var fallback = document.querySelector("[data-fallback]");
  var fallbackLink = document.querySelector("[data-fallback-link]");

  var handle = null;
  var loaderPromise = null;

  function money(n) { return "$" + n.toFixed(2); }

  function renderTotals() {
    var on = bump && bump.checked;
    if (bumpLine) bumpLine.hidden = !on;
    if (totalEl) totalEl.textContent = money(BOOK + (on ? BUMP : 0));
  }

  function showFallback(reason) {
    if (mountEl) mountEl.hidden = true;
    if (fallback) fallback.hidden = false;
    if (fallbackLink) fallbackLink.href = A.withUtms(cfg.WHOP_CHECKOUT_URL || "#");
    if (reason && window.console) console.info("[checkout] fallback:", reason);
  }

  function loadWhop() {
    if (window.WhopElements) return Promise.resolve();
    if (loaderPromise) return loaderPromise;
    loaderPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://cdn.whop.com/elements/amber/elements.js";
      s.setAttribute("data-whop-elements", "");
      s.onload = function () { window.WhopElements ? resolve() : reject(new Error("WhopElements missing")); };
      s.onerror = function () { reject(new Error("Whop script blocked")); };
      document.head.appendChild(s);
    });
    return loaderPromise;
  }

  function attribution() {
    var u = A.utms || {};
    return {
      utmSource: u.utm_source, utmMedium: u.utm_medium, utmCampaign: u.utm_campaign,
      utmContent: u.utm_content, utmTerm: u.utm_term
    };
  }

  function mount() {
    if (!A.isConfigured(cfg.WHOP_PLAN_BOOK)) { showFallback("WHOP_PLAN_BOOK not set in config.js"); return; }
    var withBump = bump && bump.checked;
    // Preferred: a single bundle plan (Whop refuses some multi-plan carts). Otherwise a two-item cart.
    var purchase;
    if (withBump && A.isConfigured(cfg.WHOP_PLAN_BUNDLE)) purchase = { plan: cfg.WHOP_PLAN_BUNDLE.trim() };
    else if (withBump && A.isConfigured(cfg.WHOP_PLAN_BUMP)) purchase = { items: [{ plan: cfg.WHOP_PLAN_BOOK.trim() }, { plan: cfg.WHOP_PLAN_BUMP.trim() }] };
    else purchase = { plan: cfg.WHOP_PLAN_BOOK.trim() };

    loadWhop().then(function () {
      if (handle) { try { handle.destroy(); } catch (e) {} handle = null; }
      mountEl.innerHTML = "";
      var opts = {
        plan: purchase.plan,
        items: purchase.items,
        attribution: attribution(),
        metadata: { bump: withBump ? "sweet_without_the_bloat" : "none" },
        locale: "en",
        onComplete: function () {
          A.track("checkout_complete");
          // Send every buyer to the one-time upsell (UTMs carried over).
          setTimeout(function () {
            try {
              var next = new URL(cfg.CHECKOUT_RETURN_URL || "upsell.html", window.location.href);
              new URLSearchParams(window.location.search).forEach(function (v, k) { if (!next.searchParams.has(k)) next.searchParams.set(k, v); });
              window.location.assign(next.toString());
            } catch (e) { window.location.assign("upsell.html"); }
          }, 600);
        }
      };
      if (!opts.plan) delete opts.plan;
      if (!opts.items) delete opts.items;
      if (A.isConfigured(cfg.CHECKOUT_RETURN_URL)) {
        try { opts.returnUrl = new URL(cfg.CHECKOUT_RETURN_URL, window.location.href).toString(); } catch (e) {}
      }
      handle = window.WhopElements().checkout.create(opts);
      handle.create("checkout").mount("#whop-checkout");
    }).catch(function (err) { showFallback(err && err.message); });
  }

  if (bump) {
    bump.addEventListener("change", function () {
      renderTotals();
      A.track(bump.checked ? "order_bump_added" : "order_bump_removed");
      if (handle) mount();
    });
  }

  renderTotals();
  mount();
})();
