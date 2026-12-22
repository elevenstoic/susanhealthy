/*
 * Upsell page (the last page of the funnel): a real 5-minute window. The deadline is stored once per
 * browser, so reloading does not restart it, and when it runs out the offer
 * is actually removed from the page.
 */
(function () {
  "use strict";
  var cfg = window.SUSAN_CONFIG || {};
  // Whop sends buyers back here with ?status= after an off-site payment step. Only a
  // succeeded (or absent) status is a real order; anything else goes back to the checkout.
  var st = new URLSearchParams(window.location.search).get("status");
  if (st && st !== "succeeded") { window.location.replace("checkout.html"); return; }
  var KEY = "susan_upsell_deadline_5m";
  var WINDOW_MS = 5 * 60 * 1000;

  var deadline = 0;
  // ?reset=1 starts a fresh window (for checking the page yourself)
  if (/[?&]reset=1\b/.test(window.location.search)) { try { localStorage.removeItem(KEY); } catch (e) {} }
  try { deadline = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}
  if (!deadline) {
    deadline = Date.now() + WINDOW_MS;
    try { localStorage.setItem(KEY, String(deadline)); } catch (e) {}
  }

  var offer = document.querySelector("[data-offer]");
  var expired = document.querySelector("[data-offer-expired]");
  var timers = document.querySelectorAll("[data-offer-timer]");
  var timerBox = document.querySelector(".up-timer");
  var sticky = document.querySelector("[data-up-sticky]");

  function end() {
    if (offer) offer.hidden = true;
    if (expired) expired.hidden = false;
    if (sticky) sticky.remove();
  }

  function tick() {
    var left = deadline - Date.now();
    if (left <= 0) { end(); return; }
    var m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    var txt = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    for (var i = 0; i < timers.length; i++) timers[i].textContent = txt;
    // last minute: the timer turns red and pulses, so the real deadline is impossible to miss
    if (left < 60000) { if (timerBox) timerBox.classList.add("is-final"); if (sticky) sticky.classList.add("is-final"); }
    setTimeout(tick, 1000 - (left % 1000));
  }
  tick();

  // decline link: this is the last page, so "No thanks" just closes the offer here
  var decline = document.querySelector("[data-decline]");
  var declined = document.querySelector("[data-offer-declined]");
  if (decline) {
    decline.addEventListener("click", function (e) {
      e.preventDefault();
      if (window.SusanAnalytics) window.SusanAnalytics.track("upsell_decline");
      if (offer) offer.hidden = true;
      if (declined) declined.hidden = false;
      if (sticky) sticky.remove();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // review mail link
  var review = document.querySelector("[data-review-link]");
  if (review && cfg.SUPPORT_EMAIL && cfg.SUPPORT_EMAIL.indexOf("REPLACE") === -1) {
    review.setAttribute("href", "mailto:" + cfg.SUPPORT_EMAIL + "?subject=" + encodeURIComponent("My review of Susan's Healthy Recipe Book"));
  }

  // sticky bar: show once the main button scrolls out of view
  var mainCta = document.querySelector(".up-cta");
  if (sticky && mainCta && "IntersectionObserver" in window) {
    var btn = sticky.querySelector("a");
    // Wait a few seconds before the bar slides in, so the page does not feel pushy at first.
    var ready = false, below = false;
    function apply() {
      var show = ready && below;
      sticky.classList.toggle("is-visible", show);
      sticky.setAttribute("aria-hidden", show ? "false" : "true");
      if (btn) btn.tabIndex = show ? 0 : -1;
    }
    setTimeout(function () { ready = true; apply(); }, 6000);
    new IntersectionObserver(function (entries) {
      below = !entries[0].isIntersecting && entries[0].boundingClientRect.top > 0;
      apply();
    }).observe(mainCta);
  }

  // "Yes" buttons: open Whop's checkout right here on the page (no redirect to whop.com).
  // If Whop cannot load, the button falls back to its normal link.
  var pay = document.querySelector("[data-up-pay]");
  var payHandle = null, payLoader = null;
  var A = window.SusanAnalytics || { isConfigured: function (v) { return !!v; }, track: function () {} };
  function loadWhop() {
    if (window.WhopElements) return Promise.resolve();
    if (payLoader) return payLoader;
    payLoader = new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "https://cdn.whop.com/elements/amber/elements.js";
      sc.onload = function () { window.WhopElements ? resolve() : reject(new Error("WhopElements missing")); };
      sc.onerror = function () { reject(new Error("Whop script blocked")); };
      document.head.appendChild(sc);
    });
    return payLoader;
  }
  function closePay() {
    if (!pay) return;
    pay.hidden = true;
    document.body.classList.remove("up-pay-open");
  }
  function openPay(e, link) {
    if (!pay || !A.isConfigured(cfg.WHOP_PLAN_UPSELL)) return;
    e.preventDefault();
    pay.hidden = false;
    document.body.classList.add("up-pay-open");
    if (payHandle) return;
    loadWhop().then(function () {
      var upCfg = /^ch_/.test((cfg.WHOP_UPSELL_URL || "").split("/checkout/")[1] || "") ? cfg.WHOP_UPSELL_URL.split("/checkout/")[1].replace(/\/.*$/, "") : "";
      var thanks = new URL("thank-you.html", window.location.href).toString();
      var upOpts = {
        // The upsell checkout configuration redirects to thank-you.html even if Whop leaves the page.
        checkoutConfiguration: upCfg || undefined,
        plan: upCfg ? undefined : cfg.WHOP_PLAN_UPSELL.trim(),
        returnUrl: thanks,
        locale: "en",
        metadata: { source: "upsell_page" },
        onComplete: function () {
          A.track("upsell_complete");
          window.location.assign(thanks);
        }
      };
      if (!upOpts.checkoutConfiguration) delete upOpts.checkoutConfiguration;
      if (!upOpts.plan) delete upOpts.plan;
      payHandle = window.WhopElements().checkout.create(upOpts);
      payHandle.create("checkout").mount("#up-whop-checkout");
    }).catch(function () { closePay(); window.location.assign(link.href); });
  }
  document.querySelectorAll('[data-href-key="WHOP_UPSELL_URL"]').forEach(function (link) {
    link.addEventListener("click", function (e) { openPay(e, link); });
  });
  document.querySelectorAll("[data-up-pay-close]").forEach(function (el) { el.addEventListener("click", closePay); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePay(); });
})();
