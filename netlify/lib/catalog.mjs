/*
 * What this store sells after the first order. Prices live in Whop (each plan has one fixed price),
 * so nothing a browser sends can change what is charged.
 */
export const ACCOUNT_ID = "biz_FTpair4WoTMPYA";
export const FUNNEL = "susan-post-purchase";

// Whop product -> the books it contains
export const PRODUCTS = {
  prod_BnQVoPcEs7xPD: ["book"],
  prod_UvtYBDVj5bSYT: ["book", "sweet"],
  prod_3UUWbxQSQxHCo: ["book", "xmas"],
  prod_DFpsk0N8PHSE1: ["book", "sweet", "xmas"],
  prod_pxMVwJhQAnIGU: ["sweet"],
  prod_scmyHFXMu82rp: ["xmas"],
  prod_LfiCaxfMPaFQB: ["plan"]
};

// Offer step -> book it adds and the Whop plan that is charged
export const OFFERS = {
  plan: { book: "plan", plan: "plan_hE6uNHoWmd6FO" },        // $24.99
  plan_down: { book: "plan", plan: "plan_VH6QReGZepqL2" },   // $17.99
  sweet: { book: "sweet", plan: "plan_T9aoDNOgkjppB" },      // $7
  sweet_down: { book: "sweet", plan: "plan_cerJNywfURGGc" }, // $4.99
  xmas: { book: "xmas", plan: "plan_jmtCYpSajXH8H" },        // $9
  xmas_down: { book: "xmas", plan: "plan_tXTc2GISRr5sF" }    // $5.99
};

// Book -> Whop course lesson that holds the PDF
export const LESSONS = {
  book: "lesn_rwOb2m4T4gtdk",
  sweet: "lesn_qZ9GM6g80QAMC",
  plan: "lesn_rzNRd6IOLR1AH",
  xmas: "lesn_g0bgba7wo1zAS"
};
