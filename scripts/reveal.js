/*
 * Gentle fade / slide-in as sections scroll into view.
 * Off for visitors who prefer reduced motion. Content is visible without JS.
 */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var groups = [
    ".section-head", ".pain h2", ".pain__photo", ".pain__body", ".rule", ".chapter", ".chapters__total",
    ".story__portrait", ".story__copy > h2", ".story__text", ".habits li", ".step", ".review",
    ".bump", ".stack li", ".checkout-card", ".guarantee", ".faq__item", ".faq__cta", ".flip", ".highlights li"
  ];
  var els = document.querySelectorAll(groups.join(","));
  var seen = new Map();

  els.forEach(function (el) {
    var parent = el.parentElement;
    var n = seen.get(parent) || 0;
    seen.set(parent, n + 1);
    el.classList.add("reveal");
    if (el.matches(".story__portrait, .rule:nth-child(odd)")) el.classList.add("reveal--left");
    el.style.setProperty("--reveal-delay", Math.min(n, 6) * 70 + "ms");
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        var el = entry.target;
        el.classList.add("is-in");
        io.unobserve(el);
        // hand the element back to its normal hover styles once it has arrived
        setTimeout(function () { el.classList.remove("reveal", "reveal--left", "is-in"); el.style.removeProperty("--reveal-delay"); }, 1300);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  els.forEach(function (el) {
    // anything already on screen shows at once
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.remove("reveal", "reveal--left");
    else io.observe(el);
  });
})();
