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
  var BOOK = 14.99, BUMP = 7.99, XMAS = 9.00;

  var bump = document.querySelector('[data-bump="sweet"]');
  var xmas = document.querySelector('[data-bump="xmas"]');
  var xmasCard = document.querySelector("[data-bump-xmas]");
  var bumpLine = document.querySelector('[data-bump-line="sweet"]');
  var xmasLine = document.querySelector('[data-bump-line="xmas"]');
  var totalEl = document.querySelector("[data-total]");
  var mountEl = document.getElementById("whop-checkout");
  var fallback = document.querySelector("[data-fallback]");
  var fallbackLink = document.querySelector("[data-fallback-link]");

  var handle = null;
  var loaderPromise = null;

  function money(n) { return "$" + n.toFixed(2); }

  // The Christmas bump only shows once its combo plans exist and until Christmas Day ends.
  var xmasEnd = Date.parse(cfg.XMAS_BUMP_END_ISO || "");
  var xmasLive = !!xmas && A.isConfigured(cfg.WHOP_PLAN_BUNDLE_XMAS) && A.isConfigured(cfg.WHOP_PLAN_BUNDLE_ALL) &&
    !(xmasEnd && Date.now() > xmasEnd);
  if (xmasCard) xmasCard.hidden = !xmasLive;
  if (!xmasLive && xmas) xmas.checked = false;

  function sweetOn() { return !!(bump && bump.checked); }
  function xmasOn() { return !!(xmasLive && xmas && xmas.checked); }

  function renderTotals() {
    if (bumpLine) bumpLine.hidden = !sweetOn();
    if (xmasLine) xmasLine.hidden = !xmasOn();
    if (totalEl) totalEl.textContent = money(BOOK + (sweetOn() ? BUMP : 0) + (xmasOn() ? XMAS : 0));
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
    var withBump = sweetOn(), withXmas = xmasOn();
    // One combined plan per selection (Whop refuses multi-plan carts in the embed).
    var key = withBump && withXmas ? "WHOP_PLAN_BUNDLE_ALL" : withXmas ? "WHOP_PLAN_BUNDLE_XMAS" : withBump ? "WHOP_PLAN_BUNDLE" : "WHOP_PLAN_BOOK";
    var purchase;
    if (A.isConfigured(cfg[key])) purchase = { plan: cfg[key].trim() };
    else if (withBump && !withXmas && A.isConfigured(cfg.WHOP_PLAN_BUMP)) purchase = { items: [{ plan: cfg.WHOP_PLAN_BOOK.trim() }, { plan: cfg.WHOP_PLAN_BUMP.trim() }] };
    else purchase = { plan: cfg.WHOP_PLAN_BOOK.trim() };

    loadWhop().then(function () {
      if (handle) { try { handle.destroy(); } catch (e) {} handle = null; }
      mountEl.innerHTML = "";
      var opts = {
        plan: purchase.plan,
        items: purchase.items,
        attribution: attribution(),
        metadata: { bump: [withBump ? "sweet_without_the_bloat" : "", withXmas ? "christmas_without_the_bloat" : ""].filter(Boolean).join("+") || "none" },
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

  [[bump, "order_bump"], [xmas, "order_bump_xmas"]].forEach(function (pair) {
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
