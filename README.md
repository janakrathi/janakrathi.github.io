# Janak Rathi AI

One static page for GitHub Pages. No build step and no dependencies: push it and it's live.

| To change | Edit |
|---|---|
| Email address in the form, form service, booking page, WhatsApp | `js/config.js` |
| Words, prices, questions, the email links | `index.html` |
| Colours, type, buttons, header | `css/base.css` |
| Sections, the hero call | `css/sections.css`, `js/call.js` |
| The four demos | `css/demos.css`, `js/demos.js` |
| The "What it can answer" switches | `js/control.js` |

## Make the form send by itself

Until `FORM_ENDPOINT` is set in `js/config.js`, the form opens the visitor's email app with the message written, and says so.
Paste the address of a form service that accepts JSON (Formspree, for example) and it sends, with success and error messages.
`BOOKING_URL` and `WHATSAPP` add a link beside the email address when they are filled in.

## Good to know

- The script files are modules, so open the page through a server: `python -m http.server`.
- Trade links open the `missed-call-demo` repo. The hero call uses the recordings in `audio/` (AI voices, Kokoro).
- When janakrathi.com is connected, change the address in `index.html` (canonical, og, JSON-LD), `robots.txt` and `sitemap.xml`.
- Typeface: Instrument Sans, SIL Open Font License (`fonts/OFL.txt`).
