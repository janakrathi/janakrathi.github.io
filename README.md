# Janak Rathi

Two static pages for GitHub Pages. No build step and no dependencies: push it and it's live.

- `index.html`: the front page (profile, trades strip, work)
- `ai/index.html`: the AI Audit page (block stack, sample call, services, missed-call sums, prices, contact form)

| To change | Edit |
|---|---|
| Email address in the form, form service, booking page, WhatsApp | `js/config.js` |
| Words, links, prices, questions | `index.html`, `ai/index.html` |
| Front page look | `css/home.css`, `js/home.js` |
| The moving characters | `js/field-engine.js` (drawing), `js/field.js` (page, mouse, scroll); needs no graphics card |
| Services in the moving strip | `index.html`, section "band"; logos in `img/strip.svg` (Simple Icons, CC0) |
| Audit page look | `css/audit.css` |
| Audit page block stack, moving marks, sample call | `js/stack.js`, `js/signals.js`, `js/call.js` |
| Portrait | `img/portrait.svg` (pixels and characters, transparent background; after changing it, raise the `?v=` number in both places in `index.html` so browsers fetch the new one), drawn from the photo in `img/portrait-850.*`; `img/portrait-520.*` is the small photo |

## Make the form send by itself

Until `FORM_ENDPOINT` is set in `js/config.js`, the form opens the visitor's email app with the message written, and says so.
Paste the address of a form service that accepts JSON (Formspree, for example) and it sends, with success and error messages.
`BOOKING_URL` and `WHATSAPP` add a link beside the email address when they are filled in.

## Domain

The site runs on janakrathi.com, connected 26 December 2026. Old janakrathi.github.io links forward to it.

- The domain is managed at sale319766.myorderbox.com. DNS: four `A` records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `CNAME` record for `www` to `janakrathi.github.io`.
- The `CNAME` file here tells GitHub Pages about the domain. Do not delete it.
- Google Search Console: `googlecc84ca1cd50dc929.html` and a `TXT` record prove ownership. Do not delete either. When a page is added, add it to `sitemap.xml`.

Open the pages through a server while working (`python -m http.server`), because the scripts are modules.
Typefaces: Instrument Sans, Geist and Gelasio, SIL Open Font License (`fonts/OFL.txt`). Call voices are AI generated (Kokoro).
