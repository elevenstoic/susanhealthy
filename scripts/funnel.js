/*
 * One-click offers after the order (upsell.html).
 * Goes through FUNNEL.steps one by one: a step is skipped when the buyer already has the book, and a
 * lower price (after: "...") only shows when the step before it was declined or ran out of time.
 * Each timer is real: it survives a reload, and at 0:00 the offer is gone for good.
 */
(function () {
  "use strict";
  var F = window.FUNNEL, Order = window.Order, Api = window.OfferApi, S = Order.state;
  if (Order.failed) { window.location.replace("checkout.html"); return; }

  var card = document.querySelector("[data-offer]");
  var A = window.SiteAnalytics || window.SusanAnalytics || { track: function () {} };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  var step = null;      // the offer on screen
  var busy = false;     // a payment is running: the timer may reach 0:00 but nothing changes under the buyer
  var session = null;   // what the server knows about the order
  var ticker = null;

  var sessionReady = Api.session().then(function (r) {
    session = r;
    if (r.ok) Object.keys(r.books).forEach(own);
    if (step && !busy && has(step.book)) advance(); else if (step) { renderTop(); renderFine(); }
    return r;
  });

  function own(book) { if (S.books.indexOf(book) < 0) { S.books.push(book); Order.save(); } }
  function has(book) {
    return S.books.indexOf(book) > -1 || (S.hint || []).indexOf(book) > -1 || !!(session && session.ok && session.pending.indexOf(book) > -1);
  }

  /* ---------- which offer is next ---------- */
  function open(s, done) {
    if (done[s.id] || has(s.book)) return false;
    if (s.ends && Date.now() > Date.parse(s.ends)) return false;
    return !s.after || done[s.after] === "no" || done[s.after] === "expired";
  }
  function next(done) {
    for (var i = 0; i < F.steps.length; i++) if (open(F.steps[i], done)) return F.steps[i];
    return null;
  }
  // Would anything else come up if this one is declined too?
  function isLast(s) {
    var d = Object.assign({}, S.done); d[s.id] = "no";
    return !next(d);
  }

  // The texts of a step for this buyer: the first "vary" entry whose books they all have wins.
  function textsFor(s) {
    var mine = function (b) { return has(b) || F.steps.some(function (x) { return x.book === b && S.done[x.id] === "pending"; }); };
    var v = (s.vary || []).filter(function (x) { return x.has.every(mine); })[0];
    return Object.assign({}, s, v);
  }

  function advance() {
    clearTimeout(ticker);
    hideSure();
    var s = next(S.done);
    if (!s) { leave(); return; }
    // An add-on is only offered when we know that the buyer does not have it yet.
    if (s.addon && !S.hint && !(session && session.ok)) {
      if (!session) { sessionReady.then(advance); return; }
      leave(); return;
    }
    show(s);
  }
  function leave() { step = null; window.location.assign(Order.link()); }

  function finish(how) {
    var s = step;
    S.done[s.id] = how; S.form = null; Order.save();
    A.track("offer_" + s.id + "_" + how);
    busy = false;
    if (how === "yes") own(s.book);
    advance();
  }

  /* ---------- drawing ---------- */
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var CHECK = '<span class="fn-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.6 3.6 7.4-8"/></svg></span>';
  var CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.8h5"/></svg>';

  function bullets(list) {
    return '<ul class="fn-list" role="list">' + list.map(function (b) {
      return '<li' + (b.free ? ' class="is-free"' : "") + ">" + (b.free ? '<span class="fn-gift" aria-hidden="true">🎁</span>' : CHECK) +
        "<div><strong>" + esc(b.t) + "</strong><span>" + esc(b.d) + "</span></div></li>";
    }).join("") + "</ul>";
  }

  function show(s) {
    step = s; busy = false;
    var last = isLast(s), big = !s.after && !s.addon, t = textsFor(s);
    var head = last && s.last ? s.last : t;
    if (!S.until[s.id]) { S.until[s.id] = Date.now() + s.minutes * 60000; Order.save(); }

    renderTop();
    card.className = "fn-card" + (big ? " fn-card--big" : "");
    card.innerHTML =
      '<p class="fn-timer" role="timer">' + CLOCK + '<span>This offer disappears in</span> <strong data-timer></strong></p>' +
      (s.pill ? '<p class="fn-pill">' + esc(s.pill) + "</p>" : "") +
      '<h1 class="fn-title" tabindex="-1">' + esc(head.title) + " <em>" + esc(head.accent || t.accent) + "</em></h1>" +
      (t.lede ? '<p class="fn-lede">' + esc(t.lede) + "</p>" : "") +
      '<div class="fn-product">' + (s.ribbon ? '<p class="fn-ribbon">🎁 ' + esc(s.ribbon) + "</p>" : "") +
        '<img src="' + s.img.src + '" width="' + s.img.w + '" height="' + s.img.h + '" alt="' + esc(s.img.alt) + '"' + (s.img.w > 700 ? ' class="is-duo"' : "") + ">" +
        '<p class="fn-name">' + esc(s.name) + "</p>" + (s.tagline ? '<p class="fn-tagline">' + esc(s.tagline) + "</p>" : "") + "</div>" +
      bullets(s.bullets) +
      '<div class="fn-price">' + (big ? '<p class="fn-price__label">Your one-time price</p>' : "") +
        '<p class="fn-price__row"><span>' + s.price + "</span>" + (s.was ? " <s>" + s.was + "</s>" : "") + "</p>" +
        (big ? '<p class="fn-price__sub">Charged once · Instant PDF · No subscription</p>' : "") + "</div>" +
      '<p class="fn-msg" role="alert" data-msg hidden></p>' +
      '<button class="fn-yes" type="button" data-yes><span data-yes-text></span></button>' +
      '<p class="fn-fine" data-fine data-clarity-mask="true"></p>' +
      '<button class="fn-no" type="button" data-no>' + esc(last && s.last ? s.last.no : t.no) + "</button>" +
      (s.note ? '<p class="fn-note">' + esc(s.note) + "</p>" : "");
    card.hidden = false;
    setBusy(false);
    renderFine();
    $("[data-yes]", card).addEventListener("click", yes);
    $("[data-no]", card).addEventListener("click", askSure);
    window.scrollTo(0, 0);
    if (Object.keys(S.done).length) $(".fn-title", card).focus({ preventScroll: true });
    A.track("offer_" + s.id + "_view");
    tick();
  }

  function renderTop() {
    var added = F.steps.some(function (s) { return S.done[s.id] === "yes"; });
    var books = { book: 1 };
    S.books.concat(S.hint || []).forEach(function (b) { books[b] = 1; });
    var many = Object.keys(books).length > 1;
    $("[data-kicker]").textContent = added ? "Added to your order" : "Order confirmed";
    $("[data-line]").textContent = "Your payment went through. Your " + (many ? "books are" : "book is") + " ready.";
  }

  function renderFine() {
    if (!step) return;
    var single = " It's a single payment: no subscription, nothing else is charged later.";
    var form = session && !(session.ok && session.oneClick);
    var text = form
      ? "Next you enter your payment details. " + step.price + ", plus any sales tax, is charged one time." + single
      : "Tap once and your " + (session ? session.card : "payment method from this order") + " is charged " + step.price + ", plus any sales tax, one time, now." + single;
    document.querySelectorAll("[data-fine]").forEach(function (el) { el.textContent = text; });
  }

  function setBusy(on, text) {
    busy = on;
    var btn = $("[data-yes]", card), no = $("[data-no]", card);
    btn.disabled = on; no.disabled = on;
    btn.classList.toggle("is-busy", on);
    $("[data-yes-text]", card).textContent = on ? (text || "Adding it to your order...") : step.yes + " →";
    sureYes.disabled = sureNo.disabled = on;
    sureYes.classList.toggle("is-busy", on);
    $("span", sureYes).textContent = on ? (text || "Adding it to your order...") : (step.sure || step).yes + " →";
  }
  function message(text) {
    var el = $("[data-msg]", card);
    el.textContent = text || ""; el.hidden = !text;
    if (text) { hideSure(); el.scrollIntoView({ block: "center" }); }
  }

  function tick() {
    clearTimeout(ticker);
    if (!step) return;
    var left = S.until[step.id] - Date.now();
    if (left <= 0 && !busy) { finish("expired"); return; }
    left = Math.max(0, left);
    var sec = Math.ceil(left / 1000);
    var clock = Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
    document.querySelectorAll("[data-timer]").forEach(function (el) { el.textContent = clock; });
    $(".fn-timer", card).classList.toggle("is-final", sec <= 60);
    ticker = setTimeout(tick, left % 1000 || 1000);
  }

  /* ---------- "No thanks" asks once more, if the offer has a "sure" text ---------- */
  var sure = $("[data-sure]"), sureYes = $("[data-sure-yes]"), sureNo = $("[data-sure-no]");

  function askSure() {
    if (busy) return;
    var s = step.sure;
    if (!s) { finish("no"); return; }
    $("[data-sure-title]").textContent = s.title;
    $("[data-sure-text]").textContent = s.text;
    $("[data-sure-name]").textContent = step.name;
    $("[data-sure-price]").textContent = step.price;
    $("[data-sure-was]").textContent = step.was || "";
    var img = $("[data-sure-img]");
    img.src = step.img.src; img.width = step.img.w; img.height = step.img.h;
    sureNo.textContent = s.no;
    sure.hidden = false;
    $("main").inert = true;
    document.body.classList.add("fn-lock");
    $(".fn-sure__panel").scrollTop = 0;
    $("[data-sure-title]").focus({ preventScroll: true });
    A.track("offer_" + step.id + "_sure_view");
  }
  function hideSure() {
    if (sure.hidden) return;
    sure.hidden = true;
    $("main").inert = false;
    document.body.classList.remove("fn-lock");
  }
  // Closing the window is not a "no": the buyer is back at the offer.
  function closeSure() {
    if (sure.hidden || busy) return;
    hideSure();
    $("[data-no]", card).focus({ preventScroll: true });
  }
  sureYes.addEventListener("click", function () { if (!busy) { A.track("offer_" + step.id + "_sure_yes"); yes(); } });
  sureNo.addEventListener("click", function () { if (!busy) finish("no"); });
  document.querySelectorAll("[data-sure-close]").forEach(function (el) { el.addEventListener("click", closeSure); });

  /* ---------- buying ---------- */
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function yes() {
    if (busy) return;
    setBusy(true); message("");
    A.track("offer_" + step.id + "_click");
    sessionReady.then(function (r) {
      if (has(step.book)) { advance(); return; }
      if (r.ok && r.oneClick) return oneClick(0);
      openForm();
    });
  }

  function oneClick(attempt) {
    // Asking again is safe: the server uses one key per order and book, so it is charged once at most.
    var again = function () { return attempt < 4 ? wait(1800).then(function () { return oneClick(attempt + 1); }) : confirming(); };
    return Api.charge(step.id).then(function (r) {
      if (!r.ok) { openForm(); return; }
      if (r.state === "retry") return again();
      return settle(r, 0);
    }, again);
  }

  function settle(r, polls) {
    if (r.state === "paid") { finish("yes"); return; }
    if (r.state === "declined") { declined(); return; }
    if (r.state === "action" && r.clientSecret) return bankStep(r);
    if (!r.charge || polls >= 20) { confirming(); return; }
    return wait(polls < 5 ? 1200 : 2500).then(function () { return Api.status(r.charge); }).catch(function () { return r; }).then(function (n) {
      return settle(n.ok ? n : r, polls + 1);
    });
  }

  function bankStep(r) {
    hideSure();
    setBusy(true, "Waiting for your bank...");
    return loadWhop().then(function () {
      return window.WhopElements().payments.handleNextAction({ clientSecret: r.clientSecret, returnUrl: backUrl() });
    }).then(function (res) {
      if (res.redirected) return;
      if (res.status === "succeeded") { finish("yes"); return; }
      if (res.status === "processing" || res.status === "confirming") return settle({ ok: true, state: "pending", charge: r.charge }, 0);
      setBusy(false);
      message("Your bank did not confirm the payment, so nothing was charged. Tap the button to try again.");
      session.oneClick = false; renderFine();
    }, function () { setBusy(false); message("We could not open your bank's page, so nothing was charged. Tap the button to try again."); session.oneClick = false; renderFine(); });
  }

  function declined() {
    session.oneClick = false; renderFine();
    message("Your card was declined, so nothing was charged. You can use another card.");
    openForm();
  }

  // The bank needs longer. The offer is closed, so nobody pays twice, and the buyer moves on.
  function confirming() {
    S.note = step.name; Order.save();
    finish("pending");
  }

  function backUrl() {
    var u = new URL("upsell.html", window.location.href);
    u.search = "";
    if (S.order) u.searchParams.set("order", S.order);
    u.searchParams.set("offer", step.id);
    return u.toString();
  }

  /* ---------- payment form (when one click is not possible) ---------- */
  var pay = $("[data-pay]"), handle = null, loader = null;

  function loadWhop() {
    if (window.WhopElements) return Promise.resolve();
    if (loader) return loader;
    loader = new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "https://cdn.whop.com/elements/amber/elements.js";
      sc.onload = function () { window.WhopElements ? resolve() : reject(new Error("WhopElements missing")); };
      sc.onerror = function () { loader = null; reject(new Error("Whop script blocked")); };
      document.head.appendChild(sc);
    });
    return loader;
  }

  function openForm() {
    var s = step;
    setBusy(true, "Opening the payment form...");
    // Whop may leave the page (sign-in, bank). This note tells us which offer the buyer comes back from.
    S.form = { step: s.id, ts: Date.now() }; Order.save();
    loadWhop().then(function () {
      if (step !== s) return;
      hideSure();
      $("[data-pay-name]").textContent = s.name;
      $("[data-pay-price]").textContent = s.price;
      $("#fn-whop").innerHTML = "";
      pay.hidden = false;
      document.body.classList.add("fn-lock");
      $(".fn-pay__close").focus();
      handle = window.WhopElements().checkout.create({
        checkoutConfiguration: s.checkout, returnUrl: backUrl(), locale: "en",
        metadata: { source: "post_purchase", offer: s.id },
        onComplete: function (p) {
          if (p && p.paymentId && S.extra.indexOf(p.paymentId) < 0) S.extra.push(p.paymentId);
          hideForm(); finish("yes");
        }
      });
      handle.create("checkout").mount("#fn-whop");
    }).catch(function () { window.location.assign("https://whop.com/checkout/" + s.checkout); });
  }
  function hideForm() {
    if (handle) { try { handle.destroy(); } catch (e) {} handle = null; }
    pay.hidden = true;
    document.body.classList.remove("fn-lock");
  }
  function closeForm() {
    if (pay.hidden) return;
    hideForm();
    S.form = null; Order.save();
    setBusy(false);
    $("[data-yes]", card).focus();
    tick();
  }
  document.querySelectorAll("[data-pay-close]").forEach(function (el) { el.addEventListener("click", closeForm); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeForm(); closeSure(); } });

  /* ---------- start ---------- */
  var skip = $("[data-skip]");
  skip.addEventListener("click", function (e) {
    e.preventDefault();
    if (busy) return;
    A.track("offer_skip_to_downloads");
    leave();
  });
  // Back button from the downloads: continue where the buyer left off instead of showing a stale page.
  window.addEventListener("pageshow", function (e) { if (e.persisted) window.location.reload(); });

  var r = Order.result, back = r && F.steps.filter(function (s) { return s.id === r.step; })[0];
  if (Order.demo && Order.params.step) {
    F.steps.some(function (s) { if (s.id === Order.params.step) return true; if (!S.done[s.id]) S.done[s.id] = "no"; return false; });
  }
  if (back && (r.status === "succeeded" || r.status === "processing" || r.status === "confirming")) {
    if (r.payment && S.extra.indexOf(r.payment) < 0) S.extra.push(r.payment);
    step = back;
    if (r.status === "succeeded") finish("yes"); else confirming();
  } else if (S.order && Date.now() - S.ts > 3 * 60 * 60 * 1000) {
    leave(); // these offers belong to the moment right after the order
  } else {
    advance();
    if (back && step === back) message("The payment did not go through, so nothing was charged. You can try again.");
  }
})();
