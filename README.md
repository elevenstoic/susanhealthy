# susanhealthy.com

Static sales funnel for Susan's Healthy Recipe Book. Plain HTML/CSS/JS, no build step.
Hosted on Netlify (publish directory `/`), every push to `main` deploys automatically.

- `index.html` sales page, `checkout.html` checkout with order bump (Whop Elements), `upsell.html` one-click offers after the order, `thank-you.html` downloads
- Settings (Whop plans, Clarity ID, sale end date, support email) live in `config.js`

## After the order

`upsell.html` shows the offers one by one (`scripts/funnel-offers.js`), `thank-you.html` hands out the PDFs.
Both use two Netlify functions in `netlify/functions` that talk to Whop:

- `/api/offer` charges the payment method of the first order with one tap (only within 2 hours, once per book)
- `/api/download` sends a buyer to a fresh PDF link of a book they paid for

They need the environment variable `WHOP_API_KEY` in Netlify (an account API key of this Whop business; never put it in this repo).
`/api/check` on a deploy preview tells whether the key works. A new key only counts after the next deploy.
Without it the offers open Whop's payment form and the downloads page points to the email.

Look at the funnel without paying: open a deploy preview with `/upsell.html?reset=1&demo=1` (`&step=sweet` jumps to one offer, `&b=sweet` pretends that book was already bought).

## Legal pages

`impressum.html`, `privacy.html`, `terms.html` and `withdraw.html` are linked in the footer of every page. The withdrawal form collects the entries and opens a ready email to support; whoever answers support confirms the receipt (date and time) by email.
The privacy policy names every provider the site uses. When one is added or removed, change it there too.

## Legal pages

`impressum.html`, `privacy.html`, `terms.html` and `withdraw.html` are linked in the footer of every page. The withdrawal form posts to `/api/withdraw`, which emails the confirmation through Resend and needs `RESEND_API_KEY` in Netlify. Without the key the page offers a ready email instead.
The privacy policy names every provider the site uses. When one is added or removed, change it there too.
