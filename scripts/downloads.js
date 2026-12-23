/*
 * Downloads page (thank-you.html): one button per book the buyer owns.
 * The server confirms the purchase and hands out a fresh link to each PDF. If that is not possible,
 * the page points to the email that Whop sends after every order.
 */
(function () {
  "use strict";
  var F = window.FUNNEL, Order = window.Order, Api = window.OfferApi, S = Order.state;
  var A = window.SiteAnalytics || window.SusanAnalytics || { track: function () {} };
  var cfg = window.SITE_CONFIG || window.SUSAN_CONFIG || {};
  var $ = function (sel) { return document.querySelector(sel); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var ua = navigator.userAgent;
  var iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Pinterest/i.test(ua);
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15"/></svg>';

  // Bought through a separate link (not right after the first order): the payment is the order itself.
  if (Order.result && Order.result.payment && S.extra.indexOf(Order.result.payment) < 0) { S.extra.push(Order.result.payment); Order.save(); }

  function short(name) { return name.replace(/^The /, "the "); }

  function draw(books) {
    var mine = F.shelf.filter(function (b) { return Object.prototype.hasOwnProperty.call(books, b.book); });
    var many = mine.length > 1;
    $("[data-ty-title]").textContent = "Thank you. Your " + (many ? "books are" : "book is") + " ready.";
    $("#read-title").textContent = "📖 How to read your " + (many ? "books" : "book");

    function button(b) {
      if (!books[b.book]) return "";
      var tab = iOS || android || inApp ? "" : ' target="_blank" rel="noopener"';
      return '<a class="ty-dl" href="' + esc(books[b.book] === "demo" ? "#" : Api.downloadUrl(books[b.book], b.book)) + '"' + tab + ' data-dl="' + b.book + '">' + ARROW +
        "<span><strong>Download " + esc(short(b.name)) + "</strong><small>Your ebook, ready to open on any phone, tablet or computer.</small></span></a>";
    }
    var list = $("[data-ty-buttons]");
    var ready = mine.some(function (b) { return books[b.book]; });
    // With one book its button sits right under the cover, with several they are all on top.
    list.hidden = !many || !ready;
    list.innerHTML = many ? mine.map(button).join("") : "";
    $("[data-ty-shelf]").innerHTML = mine.map(function (b) {
      return '<section class="ty-card ty-book"><img src="' + b.img + '" width="' + b.w + '" height="' + b.h + '" alt=""' + (b.w > 700 ? ' class="is-duo"' : "") + "><h2>" +
        esc(b.name) + (b.sub ? ": " + esc(b.sub) : "") + "</h2>" + (many ? "" : button(b)) +
        '</section><p class="ty-start"><strong>Start here:</strong> ' + esc(b.start) + "</p>";
    }).join("");
    document.querySelectorAll("[data-dl]").forEach(function (a) {
      a.addEventListener("click", function () { A.track("download_" + a.getAttribute("data-dl")); });
    });
  }

  function note(text) { var el = $("[data-ty-note]"); el.textContent = text; el.hidden = !text; }

  function known() {
    var out = {};
    ["book"].concat(S.hint || [], S.books).forEach(function (b) { out[b] = null; });
    return out;
  }

  function pendingName(list) {
    return F.shelf.filter(function (b) { return list.indexOf(b.book) > -1; }).map(function (b) { return b.name; }).join(" and ");
  }

  function load(round) {
    Api.session().then(function (r) {
      if (!r.ok) {
        draw(known());
        $("[data-ty-sub]").textContent = "We've sent your download links to your email. Check your inbox (and spam) in a minute.";
        note(Order.params.download === "email" ? "We could not open the PDF from here. Please use the link in your email, or write to " + cfg.SUPPORT_EMAIL + " and we'll send it to you." : "");
        return;
      }
      draw(r.books);
      $("[data-ty-keep]").hidden = false;
      $("[data-ty-sub]").textContent = "Tap a button to open it. It works on any phone, tablet or computer." + " We've also sent it to your email.";
      // A payment made a moment ago can take a little while to show up.
      var waiting = S.books.filter(function (b) { return !r.books[b]; }).concat(r.pending);
      var name = pendingName(waiting) || (S.note && !waiting.length && !bookOwned(r, S.note) ? S.note : "");
      note(name ? "Your bank is still confirming the payment for " + name + ". Your download appears here and in your email as soon as it goes through. You don't need to do anything." : "");
      if (Order.params.download === "email") note("We could not open that PDF just now. Please try again in a minute, or use the link in your email.");
      if (name && round < 8) setTimeout(function () { load(round + 1); }, 3000 + round * 2000);
    });
  }
  function bookOwned(r, name) { return F.shelf.some(function (b) { return b.name === name && r.books[b.book]; }); }

  /* ---------- how to read ---------- */
  var steps = inApp
    ? ["Tap the download button above. If nothing opens, tap <b>⋯</b> at the top and choose <b>Open in browser</b>, then tap it again.",
       "To keep it on your phone, tap <b>Share</b> and then <b>" + (android ? "Download" : "Books") + "</b>.",
       "Every recipe has a page number in the list at the front."]
    : iOS
    ? ["Tap the download button above. Your book opens.",
       "Tap the Share button <b>⬆︎</b>. (Don't see it? Tap <b>⋯</b> first, then <b>Share</b>.)",
       "Tap <b>Books</b>."]
    : android
    ? ["Tap the download button above. Your book opens.",
       "To keep it on your phone: if it didn't download by itself, tap <b>⋮</b> then <b>Download</b>. It's then in your <b>Files</b> app, under <b>Downloads</b>.",
       "Every recipe has a page number in the list at the front."]
    : ["Click the download button above. Your book opens in a new tab.",
       "To keep it on your computer, click the <b>download</b> icon at the top right.",
       "Every recipe has a page number in the list at the front. You can print any page you like."];
  $("[data-ty-steps]").innerHTML = steps.map(function (t) { return "<li>" + t + "</li>"; }).join("");
  $("[data-ty-steps-note]").textContent = iOS && !inApp ? "Done! Your book is saved in the Books app on your iPhone or iPad. Open it any time, even without internet." : "";

  /* ---------- keep this page ---------- */
  var link = Order.link();
  $("[data-mail]").href = "mailto:?subject=" + encodeURIComponent(F.mailSubject) + "&body=" + encodeURIComponent("Here are my books. This link opens them any time:\n\n" + link + "\n");
  $("[data-copy]").addEventListener("click", function () {
    var label = this.querySelector("span");
    function done(ok) {
      label.textContent = ok ? "Copied!" : "Copy did not work";
      setTimeout(function () { label.textContent = "Copy link"; }, 2500);
    }
    function old() {
      var t = document.createElement("textarea");
      t.value = link; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      t.remove(); done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(link).then(function () { done(true); }, old); else old();
  });
  $("[data-home]").addEventListener("click", function () {
    var help = $("[data-home-help]"), on = help.hidden;
    help.hidden = !on; this.setAttribute("aria-expanded", on ? "true" : "false");
    help.innerHTML = inApp ? "First tap <b>⋯</b> at the top and choose <b>Open in browser</b>. Then add it to your Home Screen from there."
      : iOS ? "Tap the Share button <b>⬆︎</b>, scroll down and tap <b>Add to Home Screen</b>. (Don't see Share? Tap <b>⋯</b> first.)"
      : android ? "Tap <b>⋮</b> at the top right, then <b>Add to Home screen</b>."
      : "On your computer, press <b>" + (/Mac/.test(ua) ? "⌘" : "Ctrl") + " + D</b> to save this page as a bookmark.";
    // The saved icon opens the address shown right now, so it needs the personal link.
    if (on) try { history.replaceState(null, "", link); } catch (e) {}
  });

  draw(known());
  load(0);
})();
