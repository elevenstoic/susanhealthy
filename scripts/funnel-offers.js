/*
 * The offers after the order, in the order they appear. Texts and prices are only shown here:
 * the amount charged comes from the Whop plan (see netlify/lib/catalog.mjs, same step ids).
 *   minutes  real countdown of this offer
 *   after    only shown when that step was declined or ran out of time
 *   addon    only shown when the buyer does not have this book yet
 *   ends     the offer is not shown after this moment
 *   checkout Whop checkout configuration for the payment form (when one click is not possible)
 *   last     texts used when nothing else follows
 *   vary     other texts for buyers who have all books in "has"; the first match wins, no match keeps the texts above it
 *   sure     optional window after "No thanks", with its own buy button (only the first offer has one)
 */
(function () {
  "use strict";
  var cfg = window.SUSAN_CONFIG || {};
  var IMG = "assets/images/";
  var PLAN = { src: IMG + "offer-plan-duo.webp", w: 1040, h: 887, alt: "The 30-Day Happy Gut Meal Plan with a printable Fridge Door Sheet" };
  var SWEET = { src: IMG + "book3d-sweet.webp", w: 520, h: 733, alt: "Sweet Without the Bloat, the dessert book" };
  var WINTER = { src: IMG + "book3d-winter.webp", w: 520, h: 733, alt: "Susan's Winter Kitchen, the soup and stew book" };
  var XMAS = { src: IMG + "book3d-xmas.webp", w: 520, h: 733, alt: "Christmas Without the Bloat, the holiday book" };
  var LAST_NO = "No thanks, take me to my downloads";

  window.FUNNEL = {
    steps: [
      {
        id: "plan", book: "plan", minutes: 5, price: "$24.99", checkout: "ch_ip3IrryZ8OJoM0h",
        pill: "Wait! Only on this page",
        title: "You've got the recipes.", accent: "Now the whole month is planned.",
        lede: "My book gives you the recipes. This plan tells you what to buy, what to prep on Sunday and what to eat every night, so the recipes you just got end up on your table.",
        ribbon: "+ FREE printable fridge sheets",
        img: PLAN, name: "The 30-Day Happy Gut Meal Plan", tagline: "Prep on Sunday. Eat gut-friendly all week.",
        bullets: [
          { t: "28 days, every meal decided", d: "Start on any Monday. Page numbers point to your Recipe Book." },
          { t: "4 Prep Sundays, minute by minute", d: "70 to 120 minutes, most of it the oven. Then the week is ready." },
          { t: "4 shopping lists with tick boxes", d: "Sorted by store section, so one trip a week is enough." },
          { t: "14 new recipes that are not in your book", d: "Eight inside the weeks, plus six batch staples that carry the month." },
          { t: "Dinners in 25 minutes or less", d: "Eight from a cold stove, five more in ten minutes when Sunday did the cooking." },
          { free: true, t: "FREE bonus: 5 Fridge Door Sheets + 30-Day Tracker", d: "One sheet per week, already filled in, plus a blank one for your own weeks." }
        ],
        yes: "Yes! Add the Meal Plan for $24.99", no: "No thanks, continue to my book",
        note: "This price is only shown right after your order.",
        vary: [["sweet"], ["winter"]].map(function (has) {
          return { has: has, no: "No thanks, continue to my books",
            lede: "Your books give you the recipes. This plan tells you what to buy, what to prep on Sunday and what to eat every night, so the recipes you just got end up on your table." };
        }),
        sure: {
          title: "Sure you want to plan it all yourself?",
          text: "That's 28 days of deciding what to eat and what to buy. In the plan, every meal, every shopping list and every Prep Sunday is already written down.",
          yes: "Yes, add the plan for $24.99", no: "No, I don't need the plan"
        }
      },
      {
        id: "plan_down", book: "plan", after: "plan", minutes: 3, price: "$17.99", was: "$24.99", checkout: "ch_DhrglzYeoq3NX0l",
        title: "Is it the price?", accent: "Take $7 off the plan.",
        img: PLAN, name: "The 30-Day Happy Gut Meal Plan",
        bullets: [
          { t: "28 days, every meal decided", d: "The same complete plan, nothing left out." },
          { t: "4 Prep Sundays", d: "Minute by minute, so Monday is already done." },
          { t: "4 shopping lists with tick boxes", d: "Everything sorted by store section." }
        ],
        yes: "Yes! Add the plan for $17.99", no: "No thanks, just my recipes"
      },
      {
        id: "sweet", book: "sweet", addon: true, minutes: 4, price: "$7", was: "$15.99", checkout: "ch_UHhmDD7UeUxdZeE",
        title: "You've got the recipes.", accent: "What about something sweet?",
        img: SWEET, name: "Sweet Without the Bloat: 25 desserts",
        bullets: [
          { t: "25 desserts from my kitchen", d: "Brownies, nice cream, baked fruit and more." },
          { t: "No white flour, no refined sugar", d: "In all 25 of them." },
          { t: "Sweet Potato Brownies on page 16", d: "Most recipes need five ingredients and 15 minutes." }
        ],
        yes: "Yes! Add my dessert book for $7", no: "No thanks, no desserts for me",
        vary: [
          { has: ["plan", "winter"], title: "Your month and the cold nights are planned." },
          { has: ["plan"], title: "Your meals are planned." },
          { has: ["winter"], title: "The cold nights are covered.", accent: "What about something sweet after the soup?" }
        ]
      },
      {
        id: "sweet_down", book: "sweet", addon: true, after: "sweet", minutes: 2, price: "$4.99", was: "$7", checkout: "ch_JbFzH3OujpjdT7j",
        title: "Just a little sweet?", accent: "All 25 desserts for $4.99.",
        img: SWEET, name: "Sweet Without the Bloat: 25 desserts",
        bullets: [{ t: "Brownies, nice cream and baked fruit", d: "No white flour, no refined sugar." }],
        yes: "Yes! Add it for $4.99", no: "No thanks, not for me",
        last: { title: "One last thing.", no: LAST_NO }
      },
      {
        id: "winter", book: "winter", addon: true, get ends() { return cfg.WINTER_BUMP_END_ISO; }, minutes: 4, price: "$9", was: "$19", checkout: "ch_GaNXlL1EoZg0WdX",
        title: "Cold and dark outside?", accent: "Put a warm pot on the table.",
        img: WINTER, name: "Susan's Winter Kitchen: 20 recipes",
        bullets: [
          { t: "20 soups, stews and warm drinks", d: "No wheat flour, no refined sugar." },
          { t: "One pot, cook once, eat twice", d: "With a Freezer Guide on page 31." },
          { t: "Start with the beef stew on page 18", d: "Then the real hot chocolate on page 24." }
        ],
        yes: "Yes! Add my Winter book for $9", no: "No thanks, I'm warm enough",
        vary: [
          { has: ["plan", "sweet"], title: "Your meals and desserts are covered.", accent: "Now a warm pot for the cold nights." },
          { has: ["plan"], title: "Your everyday meals are planned.", accent: "Now a warm pot for the cold nights." },
          { has: ["sweet"], title: "You've got dinner and dessert.", accent: "Now a warm pot for the cold nights." }
        ]
      },
      {
        id: "winter_down", book: "winter", addon: true, after: "winter", get ends() { return cfg.WINTER_BUMP_END_ISO; }, minutes: 2, price: "$5.99", was: "$9", checkout: "ch_edSZ90FAa5cVzaS",
        title: "One last thing.", accent: "The Winter book for $5.99.",
        img: WINTER, name: "Susan's Winter Kitchen: 20 recipes",
        bullets: [{ t: "20 soups, stews and warm drinks", d: "One pot, and most of it freezes." }],
        yes: "Yes! Add it for $5.99", no: LAST_NO
      }
    ],

    // Downloads page (thank-you.html)
    mailSubject: "My books from Susan's Healthy World",
    shelf: [
      { book: "book", name: "Susan's Healthy Recipe Book", sub: "50 recipes", img: IMG + "book3d-main.webp", w: 520, h: 733,
        start: "Start with the Ginger Turmeric Lemon Morning Drink on page 7. It's the one mug I never skip." },
      { book: "plan", name: "The 30-Day Happy Gut Meal Plan", img: PLAN.src, w: PLAN.w, h: PLAN.h,
        start: "Start with Week 1: the shopping list on page 10, then the Prep Sunday. On Monday your week is ready." },
      { book: "sweet", name: "Sweet Without the Bloat", sub: "25 desserts", img: SWEET.src, w: 520, h: 733,
        start: "Start with the Banana Nice Cream on page 6. Then the Sweet Potato Brownies on page 16." },
      { book: "winter", name: "Susan's Winter Kitchen", sub: "20 recipes", img: WINTER.src, w: 520, h: 733,
        start: "Start with the Slow Beef and Root Vegetable Stew on page 18. Then the real hot chocolate on page 24." },
      // No longer sold, still shown to everyone who bought it
      { book: "xmas", name: "Christmas Without the Bloat", sub: "20 recipes", img: XMAS.src, w: 520, h: 733,
        start: "Start with the Christmas Day Timeline on page 29 and the shopping list on page 30." }
    ]
  };
})();
