/*
 * Page behaviour: image fallbacks, sticky mobile CTA, FAQ accordion,
 * support email, legal modals (handled by popups.js modal manager).
 */
(function () {
  "use strict";

  var cfg = window.SUSAN_CONFIG || {};

  /* ---------- Graceful image fallbacks ---------- */
  document.querySelectorAll("[data-media]").forEach(function (box) {
    var img = box.querySelector("img");
    if (!img) return;
    if (box.classList.contains("page-media")) {
      var lines = document.createElement("span");
      lines.className = "page-lines";
      lines.setAttribute("aria-hidden", "true");
      box.appendChild(lines);
    }
    function ok() { box.classList.add("is-loaded"); box.classList.remove("is-missing"); }
    function missing() { box.classList.add("is-missing"); box.classList.remove("is-loaded"); }
    if (img.complete) {
      if (img.naturalWidth > 0) ok(); else if (img.currentSrc || img.src) missing();
    }
    img.addEventListener("load", ok);
    img.addEventListener("error", missing);
  });

  /* ---------- End date of the special ("Jan 1"), always the one the countdown runs to ---------- */
  function showEndDate() {
    var end = new Date(cfg.SALE_END_ISO || "");
    if (isNaN(end)) return;
    var text = end.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
    document.querySelectorAll("[data-end-date]").forEach(function (el) { if (el.textContent !== text) el.textContent = text; });
  }
  if (document.querySelector("[data-end-date]")) {
    showEndDate();
    setInterval(showEndDate, 1000);
  }

  /* ---------- Support email ---------- */
  var email = cfg.SUPPORT_EMAIL || "";
  document.querySelectorAll("[data-support-email]").forEach(function (a) {
    a.textContent = email;
    a.setAttribute("href", "mailto:" + email);
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll("[data-faq] .faq__q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      var expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      if (panel) panel.hidden = expanded;
    });
  });

  /* ---------- Sticky mobile CTA ---------- */
  var bar = document.querySelector("[data-sticky-cta]");
  var heroCta = document.getElementById("hero-cta");
  var footer = document.querySelector(".footer");
  if (bar && heroCta && "IntersectionObserver" in window) {
    var barLink = bar.querySelector("a");
    var pastHero = false;
    var footerVisible = false;
    var modalOpen = false;
    var mq = window.matchMedia("(max-width: 767.98px)");

    function render() {
      var show = mq.matches && pastHero && !footerVisible && !modalOpen;
      bar.classList.toggle("is-visible", show);
      bar.setAttribute("aria-hidden", show ? "false" : "true");
      if (barLink) barLink.tabIndex = show ? 0 : -1;
    }

    new IntersectionObserver(function (entries) {
      var e = entries[0];
      pastHero = !e.isIntersecting && e.boundingClientRect.top < 0;
      render();
    }).observe(heroCta);

    if (footer) {
      new IntersectionObserver(function (entries) {
        footerVisible = entries[0].isIntersecting;
        render();
      }, { rootMargin: "0px 0px -40px 0px" }).observe(footer);
    }

    document.addEventListener("susan:modal", function (e) {
      modalOpen = !!(e.detail && e.detail.open);
      render();
    });
    if (mq.addEventListener) mq.addEventListener("change", render);
  }
})();
