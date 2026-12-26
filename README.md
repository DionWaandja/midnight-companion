# Midnight Companion

A New Year's Eve companion for the afternoon of 31 December and the morning of 1 January.
It counts down to midnight in your own time zone, plays the midnight moment, and helps you
send wishes, get home safe, run the party and reflect on the year. It works fully offline.

**Live app:** https://midnight-companion-orpin.vercel.app

## Look and feel

A quiet, editorial night look: near-black paper, soft off-white type, thin lines and one
restrained champagne accent. Headlines and the giant countdown numerals use Instrument Serif;
the rest uses Inter. Controls are small uppercase labels with a thin underline, never filled
boxes. The Countdown is a full-screen poster: days to go in huge type (hours, minutes and
seconds on the final day), the date row, and the precise countdown in small type beneath.

**Auto rotation** — the expand icon in the top bar (or "Auto rotate" on the poster) opens a
full-screen view and turns through Countdown, Wishes, Safety, Party and Reflect every 10–12
seconds, then cycles back. "Re-rotate" restarts from the countdown; "Exit" leaves the rotation.
Typing in a field or an open overlay pauses the rotation. When the browser blocks full screen,
the rotation runs in the window instead.

## What is inside

- **Countdown** — a full-screen poster with a huge serif numeral for the days to go, backed by
  a night sky that fills with stars as midnight gets closer, a champagne time ball in the final
  minute, a dramatic final ten seconds, and a digit-by-digit roll from 2026 to 2027. Party Mode
  keeps the screen awake (Screen Wake Lock API where supported). "Rehearse midnight" runs the
  last minute and the celebration now.
- **Midnight moment** — canvas fireworks, gold confetti, vibration where supported, wish stars
  lighting up, and an instrumental "Auld Lang Syne" synthesised with the Web Audio API.
  Sound only starts after a tap. On 1 January the celebration stays on screen, even after a reload.
- **12 Grapes** (optional) — twelve chimes, one grape and one wish each, before the music starts.
- **Wishes** — a personal message per contact with editable templates, one-tap WhatsApp (`wa.me`)
  or SMS links, and cities with their midnight shown in your local time. City midnight times use
  `Intl` time zones, so daylight saving is respected.
- **Safety** — emergency contacts with one-tap calling, "Call my ride", "Share my location"
  (geolocation or a typed place, with a map link and editable safety-plan message),
  "I'm home safe", designated driver and meeting point.
- **Party** — editable timeline, guest list, checklist, shopping calculator (real arithmetic
  from the guest count, non-alcoholic drinks included), offline games (charades, questions,
  toast builder) and Sparkler mode.
- **Reflect** — year-in-review prompts, resolutions, wish stars, a time capsule that opens on
  the next 31 December, and a 1080 × 1350 PNG resolutions image drawn on canvas.
- **Your data** — everything is stored on the device in `localStorage`. Export and import a JSON
  backup. No account, no backend, no tracking.

## Tech

- React 18, TypeScript, Vite 6
- Installable PWA: `vite-plugin-pwa` (Workbox service worker + web app manifest), precached
  app shell, fonts and icons. No external requests at runtime.
- Fonts are self-hosted from `/fonts`: Instrument Serif and Inter (SIL Open Font
  License; the license files are copied next to the fonts at build time).
- Reminders are offered as `.ics` calendar files. The app does not promise notifications
  while it is closed.

## Develop

```bash
npm install
npm run dev              # http://localhost:3000
npm run typecheck        # tsc --noEmit
npm run build            # prepare assets + typecheck + production build to dist/
npm run preview          # serve dist/ on http://localhost:4173
npm run prepare-assets   # copy the font files and render the PWA icons again
```

`scripts/prepare-assets.mjs` runs before `dev` and `build`. It copies the two WOFF2 font files and
their SIL Open Font License texts from the `@fontsource` packages into `public/fonts/`, and
renders the PNG icons from `public/icons/icon.svg` with `sharp`. That keeps binary files out of git
while the built site still serves every font, license and icon from its own domain. Versions are
pinned exactly in `package.json`.

## Limits to know

- Screen wake lock, vibration, audio output, WhatsApp links and phone/SMS links depend on the
  device and browser. The app shows a fallback message when wake lock is not available.
- City midnight times are computed for 1 January of the current target year.
- A time capsule unlocks on the next 31 December 00:00 in local time.
