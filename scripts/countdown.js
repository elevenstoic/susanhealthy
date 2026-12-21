/*
 * Real date-based countdown to SUSAN_CONFIG.SALE_END_ISO.
 * Same deadline for every visitor. Never resets. Shows fallback text once it passes.
 */
(function () {
  "use strict";

  var cfg = window.SUSAN_CONFIG || {};
  var saleEnd = Date.parse(cfg.SALE_END_ISO || "");
  // Keep the "Regular price ... after <date>" note in sync with SALE_END_ISO.
  var note = document.querySelector("[data-sale-note]");
  if (note && saleEnd) {
    if (Date.now() > saleEnd) note.hidden = true;
    else {
      try { note.textContent = "Regular price $29.99 after " + new Date(saleEnd).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" }); } catch (e) {}
    }
  }
  var wrap = document.querySelector("[data-countdown-wrap]");
  if (!wrap) return;

  var live = wrap.querySelector("[data-countdown-live]");
  var expired = wrap.querySelector("[data-countdown-expired]");
  var parts = {
    d: wrap.querySelector('[data-cd="d"]'),
    h: wrap.querySelector('[data-cd="h"]'),
    m: wrap.querySelector('[data-cd="m"]'),
    s: wrap.querySelector('[data-cd="s"]')
  };

  var end = Date.parse(cfg.SALE_END_ISO || "");

  var timer = null;

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function showExpired() {
    if (timer) clearInterval(timer);
    if (live) live.hidden = true;
    if (expired) expired.hidden = false;
    if (cfg.SALE_EXPIRED_TEXT) wrap.setAttribute("aria-label", cfg.SALE_EXPIRED_TEXT);
  }

  function tick() {
    var diff = end - Date.now();
    if (!(diff > 0)) { showExpired(); return; }
    var total = Math.floor(diff / 1000);
    var d = Math.floor(total / 86400);
    var h = Math.floor((total % 86400) / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    if (parts.d) parts.d.textContent = pad(d);
    if (parts.h) parts.h.textContent = pad(h);
    if (parts.m) parts.m.textContent = pad(m);
    if (parts.s) parts.s.textContent = pad(s);
  }

  if (isNaN(end)) { showExpired(); return; }
  tick();
  timer = setInterval(tick, 1000);
})();
