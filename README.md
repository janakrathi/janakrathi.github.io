# Janak Rathi

Two static pages for GitHub Pages. No build step and no dependencies: push it and it's live.

- `index.html`: the front page (profile, trades strip, work)
- `ai/index.html`: the business page (services, demos, prices, questions, contact form)

| To change | Edit |
|---|---|
| Email address in the form, form service, booking page, WhatsApp | `js/config.js` |
| Words, links, prices, questions | `index.html`, `ai/index.html` |
| Front page look | `css/home.css`, `js/home.js` |
| The moving characters | `js/field.js` (WebGL; a still picture without a graphics card or with reduced motion) |
| Trades and what their customers say | `js/trades.js` |
| Business page look | `css/base.css`, `css/sections.css`, `css/demos.css` |
| Business page call, demos, switches | `js/call.js`, `js/demos.js`, `js/control.js` |
| Portrait | `img/janak-520.*` and `img/janak-1040.*` (transparent background) |

## Make the form send by itself

Until `FORM_ENDPOINT` is set in `js/config.js`, the form opens the visitor's email app with the message written, and says so.
Paste the address of a form service that accepts JSON (Formspree, for example) and it sends, with success and error messages.
`BOOKING_URL` and `WHATSAPP` add a link beside the email address when they are filled in.

## Connect janakrathi.com

Only after the domain is bought and its DNS points here:

1. DNS: four `A` records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `CNAME` record for `www` to `janakrathi.github.io`
2. Add a file named `CNAME` containing `janakrathi.com`, then turn on "Enforce HTTPS" in the Pages settings
3. Replace `janakrathi.github.io` with `janakrathi.com` in both pages, `robots.txt`, `sitemap.xml` and `CALL_DEMO` in `js/config.js`

Open the pages through a server while working (`python -m http.server`), because the scripts are modules.
Typeface: Instrument Sans, SIL Open Font License (`fonts/OFL.txt`). Call voices are AI generated (Kokoro).
