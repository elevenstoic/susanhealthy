/*
 * Susan's Healthy Recipe Book: central settings.
 * Change links, tracking IDs and the sale end date here. No HTML edits needed.
 */
window.SUSAN_CONFIG = {
  // 1. Checkout
  // Every "Buy" button goes to our own checkout page (checkout.html) with the order bump.
  // It embeds Whop's checkout using the plan IDs below (Whop dashboard -> product -> plan -> ID "plan_...").
  CHECKOUT_PAGE_URL: "checkout.html",
  // Whop plan IDs (account biz_FTpair4WoTMPYA, "Susan's Healthy World")
  WHOP_ACCOUNT_ID: "biz_FTpair4WoTMPYA",
  WHOP_PLAN_BOOK: "plan_Vky3OkDV8t6xM",   // $14.99 (strike-through $29.99)
  WHOP_PLAN_BUMP: "plan_T9aoDNOgkjppB",   // $7 Sweet Without the Bloat (strike-through $15.99)
  WHOP_PLAN_BUNDLE: "plan_r3McBec0WMxMR", // $21.99 Book + Sweet bundle, used when bump is ticked
  // Second bump: Susan's Winter Kitchen (+$9, regular $19). The checkbox stays hidden until
  // BOTH combo plans below are filled in, and it disappears on its own after WINTER_BUMP_END_ISO.
  // The offers after the order (winter, winter_down) end at the same moment.
  WHOP_PLAN_WINTER: "plan_Yc2fxzUQWqTUQ",        // $9 Susan's Winter Kitchen
  WHOP_PLAN_BUNDLE_WINTER: "plan_uK7bTtq7Bey7U", // $23.99 Book + Winter (config ch_h6JWpZUieeG8EX7 -> upsell.html)
  WHOP_PLAN_BUNDLE_ALL: "plan_1tQsZ5YRAAovo",    // $30.99 Book + Sweet + Winter (config ch_zv5smyKDIIMRy0e -> upsell.html)
  get WINTER_BUMP_END_ISO() { return this.currentEnd(); },
  CHECKOUT_RETURN_URL: "upsell.html",     // where buyers land after paying (relative or full https URL)

  // Plain Whop checkout links (fallback if the embedded checkout cannot load)
  WHOP_CHECKOUT_URL: "https://whop.com/checkout/ch_VirdGqrApKPow4X/", // book, redirects to susanhealthy.com/upsell.html after purchase
  WHOP_CHECKOUT_CONFIG_BOOK: "ch_VirdGqrApKPow4X",   // redirect_url = https://susanhealthy.com/upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE: "ch_M8eNcjS3wn3GuNk", // redirect_url = https://susanhealthy.com/upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE_WINTER: "ch_h6JWpZUieeG8EX7", // book + Winter, redirect_url = upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE_ALL: "ch_zv5smyKDIIMRy0e",    // book + Sweet + Winter, redirect_url = upsell.html
  // The offers after the order live in scripts/funnel-offers.js (texts, timers) and netlify/lib/catalog.mjs (Whop plans).

  // 2. Microsoft Clarity (Free at https://clarity.microsoft.com -> Settings -> Overview -> Project ID)
  CLARITY_PROJECT_ID: "zwlxe8piri",

  // 3. Optional Meta Pixel (leave empty string "" if not used yet)
  META_PIXEL_ID: "",

  // 5. Real Date-Based Holiday Sale Countdown
  // End of the special: Jan 1, 2027 11:59:59 PM EST. When that moment passes, the special goes on once,
  // by itself, until Jan 6, 2027 11:59:59 PM EST (Richard, Dec 30, 2026). Prices stay the same.
  // Countdown, dates on the pages, Winter Kitchen in the checkout and after the order all follow.
  SPECIAL_ENDS: ["2027-01-01T23:59:59-05:00", "2027-01-06T23:59:59-05:00"],
  currentEnd: function () {
    var e = this.SPECIAL_ENDS;
    return Date.now() < Date.parse(e[0]) ? e[0] : e[1];
  },
  get SALE_END_ISO() { return this.currentEnd(); },
  SALE_EXPIRED_TEXT: "Holiday Sale: 50% off for a limited time ($14.99 instead of $29.99)",

  // 6. Support Email
  SUPPORT_EMAIL: "support@susanhealthy.com"
};
