# 🌸 BLOOM — A Little Garden of Happiness

> *“Just like flowers, everyone blooms in their own time. Sometimes all we need is a little sunshine, a little kindness and a gentle reminder that we are doing just fine.”*

BLOOM is an immersive, interactive digital flower garden. Visitors wander a living meadow where flowers grow, bloom and dance in the breeze, butterflies drift between them, the sky follows the time of day, and every flower has a gentle message to share — a new one every day.

Everything you see is drawn with code: every petal, leaf, blade of grass, hill and cloud. There are no photographs or pre-made illustrations, and Garden Radio's music is composed live in the browser.

## Features

| | |
|---|---|
| **Living garden** | ~600 procedurally generated flowers in natural clusters, a large cherry tree framing the scene, hazy mountains and rolling hills, a carpet of distant wildflowers, shadows, wind gusts, pollen, drifting petals, soft out-of-focus light, butterflies and birds. The meadow wraps around, so it feels endless. |
| **10 species** | Rose, Sunflower, Tulip, Daisy, Lavender, Lily, Cherry Blossom (a small tree), Orchid, Cosmos and Bluebell. Each has its own petals, leaves, proportions, blooming style and dance. |
| **Blooming** | Bud → stem grows → leaves unfold → petals open, at a different pace for each species. Late bloomers sprout while you visit, and flowers re-bloom now and then. |
| **Dancing** | Every flower has its own timeline (frequency, amplitude, phase, curve and direction). Sunflowers turn towards the light, tulips bend and spring back, lavender rolls in waves, orchids barely move except for their petals. The mouse brushes flowers and grass aside. |
| **Cinematic camera** | Click a flower (or *Visit Flower* on a card) and the camera flies to it while the garden blurs. The flower blooms fully with a soft glow and a glass message card appears. |
| **Daily messages** | 50+ hand-written messages per flower. The same message for every visitor all day, stable across refreshes; it changes at 00:00 UTC. |
| **Surprise messages** | *“Give me another little reminder ♡”*: a separate 30-message pool per flower, random per visitor, with no repeats until all have been seen. |
| **Garden Radio ♡** | 14 original generative tracks across soft piano, garden lo-fi, gentle acoustic, dreamy instrumental, relaxing ambient and nature ambience. Includes crossfades, auto-advance, shuffle, repeat, track list, volume, mute, and time-of-day recommendations. |
| **Four environments** | A **Day / Night** switch, plus a menu with Automatic, Morning, Afternoon (the golden-hour look), Evening and Night, each with its own sky, light, tint, shadows, dew, birds, butterflies, stars, moon, fireflies and glowing flowers. Automatic mode follows the local clock with smooth blending; manual choices override it. |
| **Accessible & responsive** | Desktop, tablet and phone layouts. Touch-friendly, keyboard support (← → to wander, Esc to go back), reduced-motion support, readable contrast. |
| **Private** | No accounts and no tracking. Preferences (volume, shuffle, time mode, visited flowers, surprise progress) stay in `localStorage` on the visitor's device. |

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run build    # production build in dist/
npm run preview  # serve the build locally
```

Requires Node.js 18+ (CI uses Node 20).

## Project structure

```
src/
  App.jsx                    – wires the garden, UI and state together
  components/
    Garden/                  – canvas host + wooden hint sign
    FlowerArt/               – small code-drawn flowers for the cards
    FlowerCards/             – the flower collection tray
    MessageCard/             – glass card with daily + surprise messages
    MusicPlayer/             – Garden Radio ♡ controls
    DailyGreeting/           – time-of-day greeting
    TimeEnvironment/         – Automatic / Morning / Afternoon / Evening / Night
    Navigation/              – brand, settings, about dialog
    Welcome/                 – the welcome screen
  garden/
    GardenEngine.js          – render loop, camera, input, picking, focus view
    world.js                 – world constants, breeze, garden layout, grass
    scene.js                 – sky, sun, moon, stars, clouds, hills, ground, lighting
    particles.js             – fireflies, pollen, petals, wind, dew, sparkles
    sprites.js               – flower sprite cache + batched grass (performance)
  flowers/renderers.js       – the 10 species, drawn with Canvas paths
  animations/
    blooming.js              – bloom timelines per species
    dancing.js               – per-species, per-flower dance behaviour
    butterflies.js           – butterflies and birds
    camera.js                – eased camera flights + damping
  audio/
    GardenAudioEngine.js     – audio graph, crossfades, file + generative players
    compose.js               – the generative composer
    instruments.js           – synthesised instruments and nature sounds
  data/
    flowers.js               – names, symbolism, colours
    dailyMessages.js         – daily message library
    surpriseMessages.js      – surprise message library
    musicPlaylist.js         – Garden Radio tracks
    environments.js          – the four environments + greetings
  hooks/                     – useTimeOfDay, useDailyMessages, useMusicPlayer, useReducedMotion
  utils/                     – maths, seeded random, dates, messages, playlist, storage
tests/                       – Vitest unit tests
.github/workflows/deploy.yml – build, test and deploy to GitHub Pages
```

### Design

The look follows a design reference: a golden-hour meadow framed by a cherry tree, a glass **Our Flower Collection** panel with colour-coded *Visit Flower* buttons, a glass message card with the flower drawn beside its message, a Day / Night switch, a wooden hint sign, and a music button at the bottom left. Fonts: Great Vibes (titles), Dancing Script (messages and the sign), Cormorant Garamond and Nunito Sans.

### Why canvas?

The garden is drawn on a single `<canvas>`. With hundreds of animated flowers, thousands of grass blades and particles, one canvas performs far better than thousands of SVG/DOM nodes. Flowers are rendered once into cached sprites (refreshed only when their bloom stage changes), cropped to their measured outline once fully bloomed, and the breeze is applied with a cheap skew. The big cherry tree is grown once by recursive branching into a single image. The nearest row of flowers is drawn at low resolution and stretched, which reads as a camera's shallow depth of field and works in every browser (unlike canvas `filter`, which Safari has long lacked). Grass is batched by colour. The focused flower is drawn live, in full detail, on a second canvas above the blurred garden. Animation pauses automatically when the tab is hidden.

## How it works

**Daily messages.** `dailyIndex(flower, N, date)` returns `(utcDayNumber + offset(flower)) mod N`. Every visitor shares the same UTC day number, so everyone sees the same message, refreshing changes nothing, and each flower steps through all of its messages before any repeats. The UI shows the message date.

**Surprise messages.** `drawSurprise` picks a random unseen message and records it. When every message has been seen the pool resets, and the last message is never repeated immediately. Progress is stored per flower on the visitor's device.

**Music.** Tracks are presets (tempo, key, scale, chord progression, instruments, nature sounds) played by a look-ahead scheduler using the Web Audio API. Music starts only after the visitor clicks *Enter the Garden ♡*, which respects browser autoplay rules.

## Adding things

### A new flower species
1. In `src/flowers/renderers.js`, add `SPECIES.myflower = { hRange, headR, flex, shadow, bloomDur, width, fit, make(f, r) {...}, draw(ctx, f, t, detail) {...} }`. `draw` works in local units with the stem base at (0, 0) and must use `f.grow`, `f.leaf`, `f.open`, `f.bend` and `f.tilt`. It returns `{ x, y, r }` for the head.
2. Add it to `SPECIES_ORDER`, and give it a dance in `src/animations/dancing.js` and an opening curve in `src/animations/blooming.js`.
3. Add its card info to `src/data/flowers.js`, and messages to both message files.
4. Add it to the `types` list in `buildGarden()` (`src/garden/world.js`).

### Motivational messages
Append lines to the flower's array in `src/data/dailyMessages.js` (shared daily) or `src/data/surpriseMessages.js` (personal reminders). Keep them short, warm and genuine. The tests check for at least 50 unique daily messages per flower, and that the daily and surprise lists don't overlap.

> Adding daily messages changes which message is shown on a given day (the library length is part of the calculation), so add them in batches rather than one by one.

### Music
- **Generative track:** add an entry with `type: 'generative'` and a `preset` to `src/data/musicPlaylist.js`. Copy an existing one and change the tempo, key, progression or instruments.
- **Recorded track:** put the file in `public/audio/` and add `{ id, title, category, type: 'file', src: './audio/file.mp3', periods: [...], licence: '...' }`. Only use music you made yourself or that is licensed for this use (e.g. CC0), and record the licence. Files load lazily, and a missing file is skipped gracefully.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which installs, tests, builds and deploys `dist/` to **GitHub Pages**. In the repository, open **Settings → Pages → Build and deployment → Source: GitHub Actions** once to enable it.

## Maintaining the project

- Run `npm test` before pushing. CI runs the same tests and blocks deployment if they fail.
- Visual tweaks: colours and lighting for each time of day live in `src/data/environments.js`, and layout density in `buildGarden()`.
- Performance knobs: the grass count in `buildGrass()`, the cluster count `P` in `buildGarden()`, and the particle caps in `particles.js`.
- Development-only test URL: `/?enter&time=evening&tray=0&focus=rose` skips the welcome screen; add `&fps=20000` to log a real frame-rate report to the console after 20 s. In development, `window.__bloom.prof = {}` collects per-stage render timings. All of this is ignored in production builds.

## Credits & licence

All code, flower drawings, music and messages are original to this project. Fonts: Great Vibes, Dancing Script, Cormorant Garamond and Nunito Sans (SIL Open Font License, via Google Fonts).
