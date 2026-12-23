/*
 * GET /api/check: shows on a deploy preview whether WHOP_API_KEY is set, belongs to this store and may
 * read what the funnel needs. Answers only yes or no, never the key or any customer data. Not on the live site.
 */
import { ACCOUNT_ID, LESSONS } from "../lib/catalog.mjs";
import { hasKey, whop } from "../lib/whop.mjs";

export const config = { path: "/api/check", method: "GET" };

async function allowed(path, ok) {
  try { return ok(await whop(path)) ? "ok" : "no data"; } catch (e) { return e.status ? "refused (" + e.status + ")" : "no answer"; }
}

export default async (req, context) => {
  if (!context.deploy || context.deploy.context === "production") return new Response("Not found", { status: 404 });
  const result = { key: hasKey() ? "set" : "missing" };
  if (hasKey()) {
    const [payments, downloads] = await Promise.all([
      allowed("/payments?first=1&account_id=" + ACCOUNT_ID, (r) => (r.data || []).every((p) => p.account_id === ACCOUNT_ID)),
      Promise.all(Object.values(LESSONS).map((id) => allowed("/course_lessons/" + id, (l) => l.main_pdf && l.main_pdf.url)))
    ]);
    result.payments = payments;
    result.downloads = downloads.every((d) => d === "ok") ? "ok" : downloads.join(", ");
  }
  return new Response(JSON.stringify(result, null, 2), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
};
