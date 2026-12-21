/*
 * "Look Inside" flip-through: center page large, neighbours fanned behind.
 * Swipe, arrow keys, prev/next buttons or tap a side page.
 * If a real exported page (look-inside-N.jpg) exists it replaces the built page.
 */
(function () {
  "use strict";

  document.querySelectorAll("[data-flip]").forEach(function (flip) {
    var stage = flip.querySelector("[data-flip-stage]");
    var pages = Array.prototype.slice.call(stage.querySelectorAll(".flip__page"));
    var caption = flip.querySelector("[data-flip-caption]");
    var desc = flip.querySelector("[data-flip-desc]");
    var prev = flip.querySelector("[data-flip-prev]");
    var next = flip.querySelector("[data-flip-next]");
    var current = 0;
    var rendered = false;

    pages.forEach(function (page, i) {
      var real = page.querySelector(".flip__real");
      if (real) {
        var ok = function () { if (real.naturalWidth > 0) page.classList.add("is-real"); };
        if (real.complete) ok(); else real.addEventListener("load", ok);
        real.addEventListener("error", function () { real.remove(); });
      }
      page.addEventListener("click", function () { if (i !== current) go(i); });
    });

    function go(i) {
      current = (i + pages.length) % pages.length;
      render();
    }

    function render() {
      pages.forEach(function (page, i) {
        var d = i - current;
        if (d > pages.length / 2) d -= pages.length;
        if (d < -pages.length / 2) d += pages.length;
        page.style.setProperty("--d", d);
        page.style.setProperty("--ad", Math.abs(d));
        var wasCurrent = page.classList.contains("is-current");
        page.classList.toggle("is-current", d === 0);
        if (d === 0 && !wasCurrent && rendered) {
          page.classList.remove("is-shine");
          void page.offsetWidth;
          page.classList.add("is-shine");
        }
        page.classList.toggle("is-far", Math.abs(d) > 2);
        page.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      });
      rendered = true;
      var p = pages[current];
      if (caption) caption.textContent = p.getAttribute("data-caption") || "";
      var fc = p.querySelector("figcaption");
      if (desc && fc) {
        var t = fc.textContent;
        var colon = t.indexOf(":");
        desc.textContent = colon > -1 ? t.slice(colon + 1).trim() : t;
      }
    }

    prev.addEventListener("click", function () { go(current - 1); });
    next.addEventListener("click", function () { go(current + 1); });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
    });

    // swipe
    var x0 = null, y0 = null;
    stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });

    render();
  });
})();
