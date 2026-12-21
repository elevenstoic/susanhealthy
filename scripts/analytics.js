/*
 * Analytics + checkout link wiring.
 * - Microsoft Clarity (only when a real CLARITY_PROJECT_ID is set)
 * - Optional Meta Pixel (PageView + InitiateCheckout on CTA click)
 * - Clarity custom events per CTA location: cta_click_<location>
 * - UTM forwarding into every Whop checkout link
 */
(function () {
  "use strict";

  var cfg = window.SUSAN_CONFIG || {};
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var UTM_STORE = "susan_utms";

  function isConfigured(value) {
    return typeof value === "string" && value.trim() !== "" && value.indexOf("REPLACE_") === -1;
  }

  /* ---------- Microsoft Clarity ---------- */
  if (isConfigured(cfg.CLARITY_PROJECT_ID)) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", cfg.CLARITY_PROJECT_ID.trim());
  }

  /* ---------- Meta Pixel (optional) ---------- */
  if (isConfigured(cfg.META_PIXEL_ID)) {
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", cfg.META_PIXEL_ID.trim());
    window.fbq("track", "PageView");
  }

  /* ---------- UTM capture & forwarding ---------- */
  function readUtms() {
    var found = {};
    try {
      var params = new URLSearchParams(window.location.search);
      UTM_KEYS.forEach(function (key) {
        var v = params.get(key);
        if (v) found[key] = v;
      });
      if (Object.keys(found).length) {
        sessionStorage.setItem(UTM_STORE, JSON.stringify(found));
      } else {
        found = JSON.parse(sessionStorage.getItem(UTM_STORE) || "{}") || {};
      }
    } catch (e) { /* private mode or old browser: ignore */ }
    return found;
  }

  var utms = readUtms();

  function withUtms(baseUrl) {
    if (!baseUrl) return "#";
    try {
      var url = new URL(baseUrl, window.location.href);
      Object.keys(utms).forEach(function (key) {
        if (!url.searchParams.has(key)) url.searchParams.set(key, utms[key]);
      });
      return url.toString();
    } catch (e) {
      return baseUrl;
    }
  }

  /* ---------- Event helpers ---------- */
  function track(name) {
    try { if (typeof window.clarity === "function") window.clarity("event", name); } catch (e) {}
  }

  function wireCtas() {
    var ctas = document.querySelectorAll("[data-cta]");
    ctas.forEach(function (el) {
      var key = el.getAttribute("data-href-key") || (cfg.CHECKOUT_PAGE_URL ? "CHECKOUT_PAGE_URL" : "WHOP_CHECKOUT_URL");
      if (el.tagName === "A") el.setAttribute("href", withUtms(cfg[key]));

      el.addEventListener("click", function () {
        var location = el.getAttribute("data-cta");
        if (el.tagName === "A") el.setAttribute("href", withUtms(cfg[key]));
        track("cta_click_" + location);
        try { if (typeof window.clarity === "function") window.clarity("set", "cta_clicked", location); } catch (e) {}
        try { sessionStorage.setItem("susan_cta_clicked", "1"); } catch (e) {}
        if (typeof window.fbq === "function" && (key === "WHOP_CHECKOUT_URL" || key === "CHECKOUT_PAGE_URL")) {
          window.fbq("track", "InitiateCheckout", { value: 14.99, currency: "USD", content_name: "Susan's Healthy Recipe Book" });
        }
      });
    });
  }

  window.SusanAnalytics = { track: track, withUtms: withUtms, isConfigured: isConfigured, utms: utms };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireCtas);
  } else {
    wireCtas();
  }
})();
