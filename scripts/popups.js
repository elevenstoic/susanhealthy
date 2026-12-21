/*
 * Modal manager + Exit Popup 1 (holiday price reminder) and Exit Popup 2 (3 free recipes).
 *
 * Popup 1 triggers once per session:
 *   - Desktop: mouse leaves through the top of the window (exit intent).
 *   - Mobile: after 35s on the page and a deep scroll (50%+), when the visitor
 *     scrolls back up quickly or sits idle for 35s.
 * Popup 2 triggers only after Popup 1 was dismissed and the visitor keeps leaving,
 * or when someone taps a "3 free recipes" link. Each popup shows at most once per session.
 */
(function () {
  "use strict";

  var cfg = window.SUSAN_CONFIG || {};
  var KEY_P1 = "susan_exit_popup_1";
  var KEY_P2 = "susan_exit_popup_2";

  function store(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* ---------- Generic accessible modal ---------- */
  var openModal = null;
  var lastFocus = null;
  var onCloseHandlers = {};

  function focusables(root) {
    return Array.prototype.filter.call(
      root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null; }
    );
  }

  function open(id) {
    var modal = document.getElementById(id);
    if (!modal) return false;
    if (openModal && openModal !== modal) close(openModal.id, "replaced");
    lastFocus = lastFocus || document.activeElement;
    modal.hidden = false;
    openModal = modal;
    document.body.classList.add("modal-open");
    document.dispatchEvent(new CustomEvent("susan:modal", { detail: { open: true, id: id } }));
    var f = focusables(modal.querySelector(".modal__panel"));
    var first = f.filter(function (el) { return !el.classList.contains("modal__x"); })[0] || f[0];
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
    return true;
  }

  function close(id, reason) {
    var modal = id ? document.getElementById(id) : openModal;
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (openModal === modal) openModal = null;
    if (reason !== "replaced") {
      document.body.classList.remove("modal-open");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    }
    document.dispatchEvent(new CustomEvent("susan:modal", { detail: { open: false, id: modal.id } }));
    var handler = onCloseHandlers[modal.id];
    if (handler) handler(reason || "dismiss");
  }

  document.addEventListener("click", function (e) {
    var closer = e.target.closest("[data-modal-close]");
    if (closer && openModal && openModal.contains(closer)) { close(openModal.id, "dismiss"); return; }
    var opener = e.target.closest("[data-modal-open]");
    if (opener) { e.preventDefault(); open(opener.getAttribute("data-modal-open")); }
  });

  document.addEventListener("keydown", function (e) {
    if (!openModal) return;
    if (e.key === "Escape") { e.preventDefault(); close(openModal.id, "dismiss"); return; }
    if (e.key === "Tab") {
      var f = focusables(openModal.querySelector(".modal__panel"));
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.SusanModal = { open: open, close: close, isOpen: function () { return !!openModal; } };

  /* ---------- Exit popups ---------- */
  var p1 = document.getElementById("exit-popup-1");
  var p2 = document.getElementById("exit-popup-2");
  if (!p1 || !p2) return;

  var p1DismissedAt = 0;
  var loadedAt = Date.now();

  function boughtIntent() { return store("susan_cta_clicked") === "1"; }

  function showPopup1() {
    if (store(KEY_P1) || boughtIntent() || openModal) return false;
    store(KEY_P1, "1");
    if (window.SusanAnalytics) window.SusanAnalytics.track("exit_popup_1_shown");
    return open("exit-popup-1");
  }

  function showPopup2(fromLink) {
    if (!fromLink && (store(KEY_P2) || boughtIntent() || openModal)) return false;
    store(KEY_P2, "1");
    if (window.SusanAnalytics) window.SusanAnalytics.track("exit_popup_2_shown");
    return open("exit-popup-2");
  }

  onCloseHandlers["exit-popup-1"] = function (reason) {
    if (reason === "dismiss") p1DismissedAt = Date.now();
  };

  // "3 free recipes" links (Popup 1 secondary link, footer link)
  document.addEventListener("click", function (e) {
    var link = e.target.closest("[data-open-popup='2']");
    if (!link) return;
    e.preventDefault();
    showPopup2(true);
  });

  // Visitor keeps leaving after dismissing Popup 1 -> Popup 2
  function nextExitStep() {
    if (openModal) return;
    if (!store(KEY_P1)) { showPopup1(); return; }
    if (p1DismissedAt && Date.now() - p1DismissedAt > 4000) showPopup2(false);
  }

  /* Desktop exit intent */
  var desktop = window.matchMedia("(hover: hover) and (pointer: fine)").matches && window.innerWidth >= 768;
  if (desktop) {
    document.addEventListener("mouseout", function (e) {
      if (e.relatedTarget || e.toElement) return;
      if (e.clientY > 8) return;
      if (Date.now() - loadedAt < 6000) return;
      nextExitStep();
    });
  } else {
    /* Mobile: deep scroll + (fast scroll back up OR idle) after 35s */
    var MIN_TIME = 35000;
    var IDLE_TIME = 35000;
    var maxDepth = 0;
    var lastY = window.scrollY;
    var lastT = Date.now();
    var idleTimer = null;

    function depth() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      return h > 0 ? window.scrollY / h : 0;
    }
    function eligible() { return Date.now() - loadedAt >= MIN_TIME && maxDepth >= 0.5; }

    function resetIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { if (eligible()) nextExitStep(); }, IDLE_TIME);
    }

    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      var t = Date.now();
      maxDepth = Math.max(maxDepth, depth());
      var dy = lastY - y;            // positive = scrolling up
      var dt = t - lastT || 1;
      if (dy > 0 && dy / dt > 1.6 && eligible()) nextExitStep(); // quick flick back toward the top
      lastY = y; lastT = t;
      resetIdle();
    }, { passive: true });
    window.addEventListener("touchstart", resetIdle, { passive: true });
    resetIdle();
  }

  /* ---------- Popup 2 lead form -> Beehiiv ---------- */
  var form = p2.querySelector("[data-lead-form]");
  if (form) {
    var input = form.querySelector("input[type='email']");
    var error = form.querySelector("[data-lead-error]");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (input.value || "").trim();
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      error.hidden = valid;
      input.setAttribute("aria-invalid", valid ? "false" : "true");
      if (!valid) { input.focus(); return; }
      var target = "#"; // exit popups are disabled (no email capture yet)
      try {
        var url = new URL(target, window.location.href);
        url.searchParams.set("email", email);
        if (window.SusanAnalytics) target = window.SusanAnalytics.withUtms(url.toString());
        else target = url.toString();
      } catch (err) { /* keep raw */ }
      if (window.SusanAnalytics) window.SusanAnalytics.track("free_recipes_submit");
      var win = window.open(target, "_blank", "noopener");
      if (!win) window.location.href = target;
      close("exit-popup-2", "submitted");
    });
  }
})();
