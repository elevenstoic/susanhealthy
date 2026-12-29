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
  var BOOK = 14.99, BUMP = 7.00, WINTER = 9.00;

  var bump = document.querySelector('[data-bump="sweet"]');
  var winter = document.querySelector('[data-bump="winter"]');
  var winterCard = document.querySelector("[data-bump-winter]");
  var bumpLine = document.querySelector('[data-bump-line="sweet"]');
  var winterLine = document.querySelector('[data-bump-line="winter"]');
  var totalEl = document.querySelector("[data-total]");
  var mountEl = document.getElementById("whop-checkout");
  var fallback = document.querySelector("[data-fallback]");
  var fallbackLink = document.querySelector("[data-fallback-link]");

  var handle = null;
  var loaderPromise = null;

  function money(n) { return "$" + n.toFixed(2); }

  // The Winter Kitchen bump only shows once its combo plans exist and until WINTER_BUMP_END_ISO (New Year).
  var winterEnd = Date.parse(cfg.WINTER_BUMP_END_ISO || "");
  var winterLive = !!winter && A.isConfigured(cfg.WHOP_PLAN_BUNDLE_WINTER) && A.isConfigured(cfg.WHOP_PLAN_BUNDLE_ALL) &&
    !(winterEnd && Date.now() > winterEnd);
  if (winterCard) winterCard.hidden = !winterLive;
  if (!winterLive && winter) winter.checked = false;

  function sweetOn() { return !!(bump && bump.checked); }
  function winterOn() { return !!(winterLive && winter && winter.checked); }

  function renderTotals() {
    if (bumpLine) bumpLine.hidden = !sweetOn();
    if (winterLine) winterLine.hidden = !winterOn();
    if (totalEl) totalEl.textContent = money(BOOK + (sweetOn() ? BUMP : 0) + (winterOn() ? WINTER : 0));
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
    var withBump = sweetOn(), withWinter = winterOn();
    // One combined plan per selection (Whop refuses multi-plan carts in the embed).
    var key = withBump && withWinter ? "WHOP_PLAN_BUNDLE_ALL" : withWinter ? "WHOP_PLAN_BUNDLE_WINTER" : withBump ? "WHOP_PLAN_BUNDLE" : "WHOP_PLAN_BOOK";
    // Prefer the matching Whop checkout configuration: it carries redirect_url = upsell.html,
    // so even a buyer whom Whop moves to whop.com (e.g. to sign in) still lands on the upsell.
    var cfgKey = { WHOP_PLAN_BOOK: "WHOP_CHECKOUT_CONFIG_BOOK", WHOP_PLAN_BUNDLE: "WHOP_CHECKOUT_CONFIG_BUNDLE", WHOP_PLAN_BUNDLE_WINTER: "WHOP_CHECKOUT_CONFIG_BUNDLE_WINTER", WHOP_PLAN_BUNDLE_ALL: "WHOP_CHECKOUT_CONFIG_BUNDLE_ALL" }[key];
    var purchase;
    if (A.isConfigured(cfg[key]) && A.isConfigured(cfg[cfgKey])) purchase = { checkoutConfiguration: cfg[cfgKey].trim() };
    else if (A.isConfigured(cfg[key])) purchase = { plan: cfg[key].trim() };
    else if (withBump && !withWinter && A.isConfigured(cfg.WHOP_PLAN_BUMP)) purchase = { items: [{ plan: cfg.WHOP_PLAN_BOOK.trim() }, { plan: cfg.WHOP_PLAN_BUMP.trim() }] };
    else purchase = { plan: cfg.WHOP_PLAN_BOOK.trim() };

    // Where every buyer goes next: the one-time upsell, with the visit's UTMs carried over.
    var next;
    try {
      next = new URL(cfg.CHECKOUT_RETURN_URL || "upsell.html", window.location.href);
      new URLSearchParams(window.location.search).forEach(function (v, k) { if (!next.searchParams.has(k)) next.searchParams.set(k, v); });
      // Which add-ons are in this order, so upsell.html never offers them again
      next.searchParams.set("b", [withBump ? "sweet" : "", withWinter ? "winter" : ""].filter(Boolean).join(" ") || "none");
    } catch (e) { next = null; }

    loadWhop().then(function () {
      if (handle) { try { handle.destroy(); } catch (e) {} handle = null; }
      mountEl.innerHTML = "";
      var opts = {
        plan: purchase.plan,
        items: purchase.items,
        checkoutConfiguration: purchase.checkoutConfiguration,
        attribution: attribution(),
        metadata: { bump: [withBump ? "sweet_without_the_bloat" : "", withWinter ? "susans_winter_kitchen" : ""].filter(Boolean).join("+") || "none" },
        locale: "en",
        onComplete: function (payload) {
          A.track("checkout_complete");
          // Go to the upsell right away (Whop also redirects to returnUrl; whichever is first wins).
          var url = next ? new URL(next.toString()) : null;
          if (url && payload && payload.paymentId) url.searchParams.set("payment", payload.paymentId);
          var dest = url ? url.toString() : "upsell.html";
          try { (window.top || window).location.assign(dest); } catch (e) { window.location.assign(dest); }
        }
      };
      if (!opts.plan) delete opts.plan;
      if (!opts.items) delete opts.items;
      if (!opts.checkoutConfiguration) delete opts.checkoutConfiguration;
      if (next) opts.returnUrl = next.toString();
      handle = window.WhopElements().checkout.create(opts);
      handle.create("checkout").mount("#whop-checkout");
    }).catch(function (err) { showFallback(err && err.message); });
  }

  [[bump, "order_bump"], [winter, "order_bump_winter"]].forEach(function (pair) {
    var box = pair[0];
    if (!box) return;
    box.addEventListener("change", function () {
      renderTotals();
      A.track(pair[1] + (box.checked ? "_added" : "_removed"));
      if (handle) mount();
    });
  });

  renderTotals();
  mount();
})();
