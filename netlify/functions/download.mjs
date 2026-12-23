/*
 * GET /api/download?payment=pay_...&book=book
 * Sends a buyer to a fresh, signed link of the PDF in Whop. Only for books this buyer has paid for.
 */
import { LESSONS } from "../lib/catalog.mjs";
import { booksOf, getPayment, hasKey, isPaid, whop } from "../lib/whop.mjs";

export const config = { path: "/api/download", method: "GET" };

const back = (req) => new Response(null, {
  status: 302, headers: { Location: new URL("/thank-you.html?download=email", req.url).toString(), "Cache-Control": "no-store" }
});

export default async (req) => {
  const q = new URL(req.url).searchParams;
  const book = q.get("book");
  if (!hasKey() || !Object.hasOwn(LESSONS, book || "")) return back(req);
  try {
    const p = await getPayment(q.get("payment"));
    if (!p || !isPaid(p) || !(await booksOf(p)).owned.includes(book)) return back(req);
    const lesson = await whop("/course_lessons/" + LESSONS[book]);
    const url = lesson.main_pdf && lesson.main_pdf.url;
    if (!url) throw new Error("no PDF in lesson");
    return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch (e) {
    console.error("download", book, e.message);
    return back(req);
  }
};
