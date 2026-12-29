/*
 * POST /api/withdraw {name, email, order}: the withdrawal form (withdraw.html).
 * Sends the legally required confirmation to the customer and a copy to support, both in one request.
 * Needs RESEND_API_KEY in Netlify and the domain verified at resend.com. Without it the answer is
 * {ok:false} and the page offers a ready email instead, so a withdrawal is never lost silently.
 */
export const config = {
  path: "/api/withdraw", method: "POST",
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] }
};

const BRAND = "Susan's Healthy World";
const SUPPORT = "support@susanhealthy.com";
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});

/** One plain line without links, so the form cannot be used to send somebody else an advert. */
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/https?:\/\/|www\./gi, "").trim().slice(0, max);

function sameOrigin(req) {
  const origin = req.headers.get("origin");
  try { return !!origin && new URL(origin).host === new URL(req.url).host; } catch { return false; }
}

export default async (req) => {
  if (!sameOrigin(req)) return json({ ok: false, reason: "origin" }, 403);
  let input;
  try { input = await req.json(); } catch { return json({ ok: false, reason: "input" }, 400); }
  const name = clean(input?.name, 100), email = clean(input?.email, 200), order = clean(input?.order, 200);
  if (!name || !order || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(email)) return json({ ok: false, reason: "input" }, 400);
  if (!process.env.RESEND_API_KEY) return json({ ok: false, reason: "off" }, 503);

  const received = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeStyle: "long", timeZone: "UTC" }).format(new Date());
  const entries = "I hereby withdraw from my contract for the following order.\n\nName: " + name + "\nEmail: " + email + "\nOrder: " + order + "\n\nReceived on: " + received;
  const from = BRAND + " <" + SUPPORT + ">";
  try {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify([
        {
          from, to: [email], reply_to: SUPPORT, subject: "We have received your withdrawal",
          text: "Hello,\n\nthis email confirms that we have received the following withdrawal through the form on our website:\n\n" + entries +
            "\n\nWe will get back to you about your order. If you did not send this, please reply to this email.\n\n" +
            "Richard Brunsch, " + BRAND + "\nBinswangersteig 32A, 12526 Berlin, Germany\n" + SUPPORT + ", +49 160 5756059"
        },
        {
          from, to: [SUPPORT], reply_to: email, subject: "Withdrawal: " + order,
          text: "New withdrawal from the website form. If it is valid, refund the order in Whop within 14 days.\n\n" + entries
        }
      ])
    });
    if (!res.ok) { console.error("withdraw: Resend answered " + res.status); return json({ ok: false, reason: "mail" }, 502); }
  } catch (e) { console.error("withdraw: " + e.name); return json({ ok: false, reason: "mail" }, 502); }
  return json({ ok: true, received });
};
