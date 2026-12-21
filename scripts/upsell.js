/*
 * Upsell page: a real 10-minute window. The deadline is stored once per
 * browser, so reloading does not restart it, and when it runs out the offer
 * is actually removed from the page.
 */
(function () {
  "use strict";
  var cfg = window.SUSAN_CONFIG || {};
  var KEY = "susan_upsell_deadline";
  var WINDOW_MS = 10 * 60 * 1000;

  var deadline = 0;
  try { deadline = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}
  if (!deadline) {
    deadline = Date.now() + WINDOW_MS;
    try { localStorage.setItem(KEY, String(deadline)); } catch (e) {}
  }

  var offer = document.querySelector("[data-offer]");
  var expired = document.querySelector("[data-offer-expired]");
  var timer = document.querySelector("[data-offer-timer]");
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
    if (timer) timer.textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    setTimeout(tick, 1000 - (left % 1000));
  }
  tick();

  // decline link
  var decline = document.querySelector("[data-decline]");
  if (decline) {
    if (cfg.WHOP_UPSELL_DECLINE_URL && cfg.WHOP_UPSELL_DECLINE_URL.indexOf("REPLACE") === -1) decline.setAttribute("href", cfg.WHOP_UPSELL_DECLINE_URL);
    decline.addEventListener("click", function () { if (window.SusanAnalytics) window.SusanAnalytics.track("upsell_decline"); });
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
    new IntersectionObserver(function (entries) {
      var show = !entries[0].isIntersecting && entries[0].boundingClientRect.top > 0;
      sticky.classList.toggle("is-visible", show);
      sticky.setAttribute("aria-hidden", show ? "false" : "true");
      if (btn) btn.tabIndex = show ? 0 : -1;
    }).observe(mainCta);
  }
})();
