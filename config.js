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
  // Second bump: Christmas Without the Bloat (+$9, regular $19). The checkbox stays hidden until
  // BOTH combo plans below are filled in, and it disappears on its own after XMAS_BUMP_END_ISO.
  WHOP_PLAN_XMAS: "plan_jmtCYpSajXH8H",        // $9 Christmas Without the Bloat
  WHOP_PLAN_BUNDLE_XMAS: "plan_Jwohbem5et1tD", // $23.99 Book + Christmas (config ch_szmU5uSJTsy74qW -> upsell.html)
  WHOP_PLAN_BUNDLE_ALL: "plan_2RW736gxg3W96",  // $30.99 Book + Sweet + Christmas (config ch_3NEativmAlbKYvH -> upsell.html)
  XMAS_BUMP_END_ISO: "2026-12-25T23:59:59-05:00",
  WHOP_PLAN_UPSELL: "plan_hE6uNHoWmd6FO", // $39.99 30-Day Meal Plan (strike-through $79.99)
  CHECKOUT_RETURN_URL: "upsell.html",     // where buyers land after paying (relative or full https URL)

  // Plain Whop checkout links (fallback if the embedded checkout cannot load)
  WHOP_CHECKOUT_URL: "https://whop.com/checkout/ch_VirdGqrApKPow4X/", // book, redirects to susanhealthy.com/upsell.html after purchase
  WHOP_CHECKOUT_CONFIG_BOOK: "ch_VirdGqrApKPow4X",   // redirect_url = https://susanhealthy.com/upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE: "ch_M8eNcjS3wn3GuNk", // redirect_url = https://susanhealthy.com/upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE_XMAS: "ch_szmU5uSJTsy74qW", // book + Christmas, redirect_url = upsell.html
  WHOP_CHECKOUT_CONFIG_BUNDLE_ALL: "ch_3NEativmAlbKYvH",  // book + Sweet + Christmas, redirect_url = upsell.html
  WHOP_UPSELL_URL: "https://whop.com/checkout/ch_3NjtZnwN6nvA0wx/", // upsell $39.99, redirects to susanhealthy.com/thank-you.html
  WHOP_UPSELL_DECLINE_URL: "thank-you.html",

  // 2. Microsoft Clarity (Free at https://clarity.microsoft.com -> Settings -> Overview -> Project ID)
  CLARITY_PROJECT_ID: "zwlxe8piri",

  // 3. Optional Meta Pixel (leave empty string "" if not used yet)
  META_PIXEL_ID: "",

  // 5. Real Date-Based Holiday Sale Countdown
  // Currently set to Dec 26, 2026 11:59:59 PM EST (-05:00).
  // To extend through Jan 1 Holiday Sale, change to: "2027-01-01T23:59:59-05:00"
  SALE_END_ISO: "2026-12-26T23:59:59-05:00",
  SALE_EXPIRED_TEXT: "Holiday Sale: 50% off for a limited time ($14.99 instead of $29.99)",

  // 6. Support Email
  SUPPORT_EMAIL: "support@susanhealthy.com"
};
