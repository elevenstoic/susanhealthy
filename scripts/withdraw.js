/* Withdrawal form (/withdraw): enter, check, confirm. Confirming opens a ready email to support. */
(function () {
  "use strict";
  var form = document.querySelector("[data-withdraw]");
  if (!form) return;
  var $ = function (sel) { return document.querySelector(sel); };
  var one = $('[data-step="1"]'), two = $('[data-step="2"]'), error = $("[data-error]"), result = $("[data-result]"), confirm = $("[data-confirm]");
  var FIELDS = ["name", "email", "order"], data = {};

  function check() {
    var bad = null, text = "";
    FIELDS.forEach(function (f) {
      var el = form.elements[f], v = el.value.trim();
      var ok = f === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : !!v;
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !bad) {
        bad = el;
        text = f === "email" ? "Please enter a valid email address." : f === "name" ? "Please enter your name." : "Please tell us which order you mean.";
      }
      data[f] = v;
    });
    error.textContent = text; error.hidden = !bad;
    if (bad) bad.focus();
    return !bad;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (one.hidden || !check()) return;
    FIELDS.forEach(function (f) { $('[data-show="' + f + '"]').textContent = data[f]; });
    one.hidden = true; two.hidden = false;
    $("[data-check-title]").focus();
  });
  $("[data-back]").addEventListener("click", function () { two.hidden = true; one.hidden = false; form.elements.name.focus(); });

  function show(title, parts) {
    result.innerHTML = "";
    var h = document.createElement("h2"); h.textContent = title; result.appendChild(h);
    parts.forEach(function (n) { var p = document.createElement("p"); p.append(n); result.appendChild(p); });
    result.hidden = false; result.focus();
  }

  // The withdrawal goes out as an email from the customer, so the page never claims that we already have it.
  confirm.addEventListener("click", function () {
    var text = "I hereby withdraw from my contract for the following order.\n\nName: " + data.name + "\nEmail: " + data.email + "\nOrder: " + data.order;
    var link = "mailto:" + window.WITHDRAW_EMAIL + "?subject=" + encodeURIComponent("Withdrawal from contract") + "&body=" + encodeURIComponent(text);
    var a = document.createElement("a");
    a.className = "btn btn--primary btn--block";
    a.textContent = "Open the email again";
    a.href = link;
    var copy = document.createElement("span");
    copy.className = "lg-copy";
    copy.textContent = text;
    form.hidden = true;
    show("Last step: send the email", ["Your withdrawal is on its way to us once you send the email. We will confirm by email when we received it.", a,
      "No email program opened? Send this text to " + window.WITHDRAW_EMAIL + ":", copy]);
    window.location.href = link;
  });
})();
