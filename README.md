🚀 **Live Demo:** [https://portfolio-ilamvikram.netlify.app/](https://portfolio-ilamvikram.netlify.app/)
# Ilam Vikram Arjunan — Portfolio (Angular)

Single page portfolio built with **Angular 19**, standalone components and **Signals**, with unit tests (Jasmine + Karma).
The contact form sends messages straight to Ilam's WhatsApp through a small serverless function (`api/contact.js`).

## Run it

```bash
npm install
npm start            # http://localhost:4200  (the form falls back to a wa.me link here, see below)
```

## Test and build

```bash
npm test             # Angular unit tests in watch mode
npm run test:ci      # headless, runs once (good for CI)
npm run test:api     # tests for the serverless function (plain Node, no install needed)
npm run build        # production build in dist/ilam-portfolio/browser
```

Needs Node 20.19+ (or 22) and Chrome for the Angular tests.

## Project layout

```
api/
  contact.js            serverless function: validates the form and sends it to WhatsApp
  contact.test.js       its tests (node --test)
src/
  index.html            fonts, <app-root>
  styles.css            design tokens (light + dark), layout, components
  app/
    app.component.ts    page shell + "click a card to highlight it"
    core/               services and helpers (unit tested)
      whatsapp.service.ts     wa.me links + the fallback message
      contact-api.service.ts  POST /api/contact
      theme.service.ts        dark / light toggle (signal, saved in localStorage)
      scroll.service.ts       page scroll progress (signal)
      reveal.directive.ts     scroll reveal + count-up for every .rv element
      typewriter.ts           typed role text (pure functions)
      count-up.ts             number count-up helpers
    layout/             header, footer, SVG sprite (icons + skill logos), floating WhatsApp button (left)
    sections/           hero, about, why (carousel), services, skills, experience, projects, contact, cta
    data/               skills and "why choose me" content
public/                 profile.jpg, logo.jpg
vercel.json             build settings for Vercel
.env.example            the two secrets the function needs
```

## Things you will probably edit

| What | Where |
| --- | --- |
| WhatsApp number (floating button, fallback link) | `src/app/core/whatsapp.service.ts` (`WA_NUMBER`, digits only with country code) |
| Skills list | `src/app/data/skills.data.ts` |
| Why choose me cards | `src/app/data/why.data.ts` |
| Colours and fonts | top of `src/styles.css` (`:root` tokens) |
| Text of each section | `src/app/sections/*/*.component.html` |
| Photo | replace `public/profile.jpg` and `public/logo.jpg` |

## Make the contact form send to your WhatsApp automatically

A browser cannot message your WhatsApp by itself, so the form posts to `/api/contact`, a tiny serverless function that
calls the free **CallMeBot** WhatsApp API and CallMeBot delivers the text to your own number.

1. On your phone, add the CallMeBot WhatsApp number to your contacts (the current number is on https://www.callmebot.com , it changes now and then).
2. Send it this exact message from WhatsApp: `I allow callmebot to send me messages`
3. It replies with `API Activated ... Your APIKEY is 123456`. If nothing arrives in 2 minutes, try again after 24 hours.
4. Put the number and key into the environment variables of your host (Vercel: Project > Settings > Environment Variables):
   - `CALLMEBOT_PHONE` = `+919385375007`
   - `CALLMEBOT_APIKEY` = the key you received
   (for local tests copy `.env.example` to `.env`.)
5. Deploy. Visitors now press **Submit** and the text lands in your WhatsApp as "New message from your portfolio".

Good to know:
- Without those two variables, or when the function is not running (plain `ng serve`), the form shows a
  "Send it through WhatsApp instead" link that opens WhatsApp with the message filled in, so no message is lost.
- CallMeBot is a free third party service and the messages pass through it. For a business grade setup use the
  WhatsApp Business Cloud API or Twilio and change only `api/contact.js`.
- The function ignores bot submissions (hidden honeypot field), limits the length of every field and allows 5 messages
  per visitor per 10 minutes.
- To try the function locally: `npx vercel dev`.

## Put it on GitHub

```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/ilamvikram/ilam-portfolio.git
git push -u origin main
```

## Deploy (free)

**Vercel** is the easiest because it also runs `api/contact.js`: import the GitHub repo, the settings come from
`vercel.json`, then add the two environment variables above.

Netlify or GitHub Pages only host the static site (no `api/` folder), so there the form uses the WhatsApp link fallback.
For GitHub Pages build with `npm run build -- --base-href /ilam-portfolio/` and publish `dist/ilam-portfolio/browser`
(the `<use href="#icon">` sprite references resolve against `<base href>`, so keep the base href equal to the deploy path).
