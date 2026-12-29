/* Withdrawal form (/withdraw): enter, check, confirm. The server sends the confirmation email (/api/withdraw). */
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

  confirm.addEventListener("click", function () {
    confirm.disabled = true; confirm.textContent = "Sending...";
    fetch("/api/withdraw", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.reason || "failed");
        form.hidden = true;
        show("We have received your withdrawal", ["Received on " + r.received + ".", "We have sent a confirmation to " + data.email + ". If you don't see it, please check your spam folder."]);
      })
      .catch(function () {
        // Never claim a receipt that did not happen: offer the same statement as a ready email.
        var a = document.createElement("a");
        a.className = "btn btn--primary btn--block";
        a.textContent = "Send my withdrawal by email";
        a.href = "mailto:" + window.WITHDRAW_EMAIL + "?subject=" + encodeURIComponent("Withdrawal from contract") + "&body=" +
          encodeURIComponent("I hereby withdraw from my contract for the following order.\n\nName: " + data.name + "\nEmail: " + data.email + "\nOrder: " + data.order);
        show("The form could not be sent", ["Your withdrawal has not reached us yet. Please send it by email to " + window.WITHDRAW_EMAIL + ". The button opens an email with your entries.", a]);
        confirm.disabled = false; confirm.textContent = "Confirm withdrawal";
      });
  });
})();
