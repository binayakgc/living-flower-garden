# 🌸 Flower Garden — A Little Garden of Happiness

> *“Just like flowers, everyone blooms in their own time. Sometimes all we need is a little sunshine, a little kindness and a gentle reminder that we are doing just fine.”*

Flower Garden (the project began as *BLOOM*) is an immersive, interactive digital flower garden. Visitors arrive in a sunset meadow framed by a cherry blossom tree, with petals drifting on the wind. Every flower in the picture can be clicked, and each one has a gentle message to share — a new one every day.

The garden and the flower pictures are photorealistic images made with AI image generation for this project (see *Credits*). The petals, fireflies, sparkles and Garden Radio's music are made live in the browser. The original illustrated garden, where every petal and blade of grass is drawn with code, is still included: open the site with `?classic` (for example `…/living-flower-garden/?classic`).

## Features

| | |
|---|---|
| **Garden** | A full-screen sunset meadow with a large cherry blossom tree, distant mountains and golden light, plus a moonlit night version. About 45 flowers in each picture are buttons: point at one and it glows with its name, click it to visit. Falling petals, golden light motes (fireflies at night) and sparkles are animated over the photograph, with a gentle parallax as the mouse moves. On narrow screens you can drag or use ← → to look around. |
| **Classic garden** | `?classic` shows the original fully code-drawn garden (~600 procedurally grown flowers that bloom and dance), with the same interface. |
| **10 species** | Rose, Sunflower, Tulip, Daisy, Lavender, Lily, Cherry Blossom (a small tree), Orchid, Cosmos and Bluebell. Each has its own petals, leaves, proportions, blooming style and dance. |
| **Blooming** | Bud → stem grows → leaves unfold → petals open, at a different pace for each species. Late bloomers sprout while you visit, and flowers re-bloom now and then. |
| **Dancing** | Every flower has its own timeline (frequency, amplitude, phase, curve and direction). Sunflowers turn towards the light, tulips bend and spring back, lavender rolls in waves, orchids barely move except for their petals. The mouse brushes flowers and grass aside. |
| **Flower collection** | Glass cards with a realistic photo of each flower, its name, a short phrase and a colour-coded *Visit Flower* button; eight show at once and the row scrolls to the rest. A ♡ badge marks flowers you have visited. |
| **Flower panel** | Click a flower (or *Visit Flower*) and the view glides towards it with a burst of sparkles, and a glass panel opens on the right with the flower's photograph, falling petals, today's message, *Another little reminder*, *Next flower*, *Back to Garden* and a close button. On phones it becomes a bottom sheet. |
| **Daily greeting** | The greeting card shows one of 365 short, positive lines (`src/data/greetings.js`), a new one at the visitor's own midnight, with no repeats within a year. They avoid time-of-day words, so each fits under any greeting from Good Morning to Sweet Dreams. |
| **Daily messages** | 365 positive messages per flower, each on that flower's theme. A flower shows every one of its messages before any repeats, so each comes round once a year. The same message for every visitor all day, stable across refreshes; it changes at 00:00 UTC. |
| **Surprise messages** | *“Another little reminder ♡”*: a separate 30-message pool per flower, random per visitor, with no repeats until all have been seen. |
| **Garden Radio ♡** | 14 original generative tracks across soft piano, garden lo-fi, gentle acoustic, dreamy instrumental, relaxing ambient and nature ambience. A player bar at the bottom left has play/pause, mute, a volume slider and the current track; its panel adds next track, shuffle, repeat, the track list and time-of-day matching. Crossfades and auto-advance between tracks. |
| **A living garden** | The photograph moves. The wind sways the meadow and the cherry blossom in passing gusts, and blows the petals along with it. The sun rises behind the tree, climbs into a blue midday sky, crosses to the right and sets on the mountains exactly where it sits in the photograph. Dusk turns the valley violet, then night falls: the moon rises, stars come out and fireflies appear. |
| **Day, night and in between** | **Day / Night** switches don't cut, they play the time forward: choosing Night from the afternoon shows the sunset, choosing Day at night shows the sunrise. The time menu has Automatic (follows the local clock, moving with it), **Watch a day go by** (a whole day in 2½ minutes), Morning, Afternoon, Evening and Night. A greeting card at the top changes with the time of day. |
| **Live local weather** | The garden shows the visitor's real weather: sunny, cloudy, rain, thunderstorm (with lightning), snow, fog and wind, with the real temperature, the real sunrise and sunset times, and the season (flipped for the southern hemisphere). A weather label in the greeting card opens a menu with today's details, reminders, and a choice to preview any weather in the garden. Temperatures are in °C; °F can be chosen in the menu and is remembered on the device. Data from [Open-Meteo](https://open-meteo.com/), which is free and needs no key. |
| **Weather reminders** | "A little reminder ♡" card: sunscreen when the UV will be 3 or higher (the SunSmart level), an umbrella when rain is coming, and gentle notes for storms, heat, cold, strong wind and fog. Late in the evening it looks ahead to tomorrow. "Got it ♡" puts it away for the day. |
| **Easy to read** | Panels with white text are tinted for at least 4.5:1 contrast even over the brightest sky, nothing to read is smaller than 14px, and sizes follow the browser's text-size setting. The **Aa** button (on automatically when the system asks for more contrast) turns on *easy reading*: bigger plain text, nearly solid panels and no script fonts. On computers the calendar opens wide, with the month beside its holidays. |
| **Calendar** | Click the date in the greeting card for a see-through calendar, with the coming week's forecast on its days. Close it with × or Escape. |
| **Holidays for every country** | The calendar shows public holidays, bank holidays and other official days for about 200 countries, down to the state or region (for example Labour Day, the King's Birthday and Melbourne Cup in Australia, or Dashain and Tihar in Nepal). The country is found from the device's time zone (or language). The state comes from the rounded “Use my area” location when the visitor has turned that on (worked out on the device from a small list of places; the location is never sent anywhere), otherwise from the time zone. Visitors can change either in the calendar; their choice is remembered on this device only, and *Choose automatically* goes back. Tap a day for its details; *This month* lists everything coming up. |
| **A second calendar** | *Also show* adds another calendar's dates to each day: Nepali (Bikram Sambat), Chinese lunar, Islamic (Hijri), Hebrew, Persian, Indian national, Ethiopian, Buddhist or Japanese. |
| **New Years around the world** | On the first day of a New Year celebrated in the visitor's country or second calendar (Nepali New Year, Lunar New Year, Nowruz, Songkran, Sinhala and Tamil New Year, Losar, Rosh Hashanah, Enkutatash and others), the garden greets them in that tradition, with fireworks for the festive ones. Preview with `?newyear=nepali`, `?newyear=lunar`, `?newyear=nowruz`, `?newyear=songkran` and so on. |
| **New Year fireworks** | In each visitor's own time zone: on New Year's Eve the last ten seconds are counted down over the garden, and at midnight a minute-long fireworks show with a grand finale begins for everyone on the page. All through 1 January, entering the garden brings a "Happy New Year" wish and a fireworks display, and the greeting says *Happy New Year!*. Night falls for the show, each burst lights the garden in its colour, and the bangs are made live in the browser (they follow the music's mute). With *reduce motion* a calm, still picture replaces the flashing. Preview any day with `?newyear` (1 January) or `?newyear=midnight` (a countdown a few seconds after entering). |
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
    Garden/                  – PhotoGarden (the default), GardenCanvas (?classic), wooden hint sign
    FlowerArt/               – small code-drawn flowers (classic garden)
    FlowerCards/             – the flower collection tray
    MessageCard/             – glass card with daily + surprise messages
    MusicPlayer/             – Garden Radio ♡ controls
    DailyGreeting/           – time-of-day greeting
    TimeEnvironment/         – Automatic / Morning / Afternoon / Evening / Night
    Navigation/              – brand, settings, about dialog
    Welcome/                 – the welcome screen
  garden/
    photo/hotspots.js        – where each flower sits in the day and night photographs
    photo/ambient.js         – petals, light motes, fireflies, sparkles
    photo/sky.js             – the sky clock: sun and moon paths, daylight, wind, time transitions
    photo/fireworks.js       – New Year fireworks: rockets, bursts, glow and synthesised bangs
  calendar/                  – holidays.js (country files), altCalendars.js (second calendars), worldNewYears.js
    photo/sceneGL.js         – WebGL shader that brings the photograph to life (wind, sky, light)
  weather/                   – location (time zone or rounded area), forecast, conditions, seasons, reminders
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

The look follows two design references: a photorealistic golden-hour meadow framed by a cherry tree, glassmorphism throughout (translucent panels, backdrop blur, soft borders and shadows), a glass **Our Flower Collection** panel, a glass flower panel with a large photograph, a greeting card, a Day / Night switch, a wooden hint sign and a music bar at the bottom left.

**How the photo garden works.** The photograph is scaled to cover the screen (a few percent larger, so the parallax never shows an edge). Flower positions are stored as percentages of the image in `garden/photo/hotspots.js`, measured separately for the day and night pictures, so they stay on their flowers at any screen size. Choosing a flower moves and scales the picture with a CSS transform so the flower sits beside the panel. `PhotoGarden` offers the same small API as the classic `GardenEngine` (`enter`, `focusType`, `unfocus`, `bloomFocused`), so the rest of the app works with either garden. Fonts: Great Vibes (titles), Dancing Script (messages and the sign), Cormorant Garamond and Nunito Sans.

### Why canvas? (classic garden)

The garden is drawn on a single `<canvas>`. With hundreds of animated flowers, thousands of grass blades and particles, one canvas performs far better than thousands of SVG/DOM nodes. Flowers are rendered once into cached sprites (refreshed only when their bloom stage changes), cropped to their measured outline once fully bloomed, and the breeze is applied with a cheap skew. The big cherry tree is grown once by recursive branching into a single image. The nearest row of flowers is drawn at low resolution and stretched, which reads as a camera's shallow depth of field and works in every browser (unlike canvas `filter`, which Safari has long lacked). Grass is batched by colour. The focused flower is drawn live, in full detail, on a second canvas above the blurred garden. Animation pauses automatically when the tab is hidden.

## How it works

**Weather and privacy.** No location is asked for by default. The device's time zone (for example `Australia/Sydney`) names a city, which Open-Meteo's geocoding turns into coordinates, rounded to about 10 km. The optional *Use my area* button asks the browser for permission and rounds the position to about 10 km on the device before anything is sent. The site has no server and no database, so no visitor's location is ever collected or stored online; the rounded area is kept only in the visitor's own browser and can be removed with *Stop using my area*. The published page carries a Content-Security-Policy that only lets it contact the weather service, so even injected code could not send data anywhere else, and requests are sent without a referrer. The forecast is cached on the device for 20 minutes. See `src/weather/`.

**The living photograph.** `public/images/garden-mask.png` is a map of the day photograph made once with Python (NumPy/SciPy): red marks the open sky (found above the mountain line where the image is smooth, so the cherry blossom is excluded), green marks what the wind can move (more in the foreground, gently in the canopy, never the mountains), and blue marks distance for haze. Each frame, a WebGL shader (`sceneGL.js`) draws the photograph through that map: it nudges the green areas with travelling gust waves, paints a live sky in the red area (colours, sun, glow, clouds, moon, stars), and relights the land for the hour (neutral at noon, golden near sunrise and sunset, violet at dusk, moonlit at night). Around the golden hour the photograph's own sky shows through, so the scene matches the original picture. `sky.js` keeps the clock: `skyState(hour)` gives the sun and moon positions and light levels, `windAt(t)` is shared by the shader and the drifting petals, and `SkyClock` moves the time forward to a new choice. Without WebGL the two still photographs are shown instead, and with *reduce motion* the wind stops and times change without animating.

**Daily messages.** `dailyIndex(flower, N, date)` returns `(utcDayNumber + offset(flower)) mod N`. Every visitor shares the same UTC day number, so everyone sees the same message, refreshing changes nothing, and each flower steps through all of its messages before any repeats. The UI shows the message date.

**Surprise messages.** `drawSurprise` picks a random unseen message and records it. When every message has been seen the pool resets, and the last message is never repeated immediately. Progress is stored per flower on the visitor's device.

**Music.** Tracks are presets (tempo, key, scale, chord progression, instruments, nature sounds) played by a look-ahead scheduler using the Web Audio API. Music starts only after the visitor clicks *Enter the Garden ♡*, which respects browser autoplay rules.

## Adding things

### A new flower species
1. In `src/flowers/renderers.js`, add `SPECIES.myflower = { hRange, headR, flex, shadow, bloomDur, width, fit, make(f, r) {...}, draw(ctx, f, t, detail) {...} }`. `draw` works in local units with the stem base at (0, 0) and must use `f.grow`, `f.leaf`, `f.open`, `f.bend` and `f.tilt`. It returns `{ x, y, r }` for the head.
2. Add it to `SPECIES_ORDER`, and give it a dance in `src/animations/dancing.js` and an opening curve in `src/animations/blooming.js`.
3. Add its card info to `src/data/flowers.js`, and messages to both message files.
4. Add it to the `types` list in `buildGarden()` (`src/garden/world.js`).
5. Add a photograph at `public/images/flowers/<key>.webp` (square, about 640 px) for its card and panel, and, if it appears in the garden pictures, its positions in `src/garden/photo/hotspots.js`.

### Motivational messages
Append lines to the flower's array in `src/data/dailyMessages.js` (shared daily) or `src/data/surpriseMessages.js` (personal reminders). Keep them short, warm and genuine. The tests check that every flower has exactly 365 unique daily messages, that none repeats within 365 days, that no message appears under two flowers, and that the daily and surprise lists don't overlap. To add more, replace messages rather than appending, or update the count in `tests/messages.test.js`.

> Adding daily messages changes which message is shown on a given day (the library length is part of the calculation), so add them in batches rather than one by one.

### Music
- **Generative track:** add an entry with `type: 'generative'` and a `preset` to `src/data/musicPlaylist.js`. Copy an existing one and change the tempo, key, progression or instruments.
- **Recorded track:** put the file in `public/audio/` and add `{ id, title, category, type: 'file', src: './audio/file.mp3', periods: [...], licence: '...' }`. Only use music you made yourself or that is licensed for this use (e.g. CC0), and record the licence. Files load lazily, and a missing file is skipped gracefully.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which installs, tests, builds and deploys `dist/` to **GitHub Pages**. In the repository, open **Settings → Pages → Build and deployment → Source: GitHub Actions** once to enable it.

## Holiday data

`public/holidays/<COUNTRY>.json` (one small file per country, 2025–2035) is built from the open-source [holidays](https://github.com/vacanza/holidays) package. To add years or pick up corrections:

```bash
python -m pip install holidays tzdata
python scripts/build-holidays.py
python -m pip install reverse_geocoder
python scripts/build-regions.py   # public/regions: places → state, for “Use my area”
```

Only the file for the country being viewed is downloaded, from this site itself.

## Maintaining the project

- Run `npm test` before pushing. CI runs the same tests and blocks deployment if they fail.
- Visual tweaks: colours and lighting for each time of day live in `src/data/environments.js`, and layout density in `buildGarden()`.
- Performance knobs: the grass count in `buildGrass()`, the cluster count `P` in `buildGarden()`, and the particle caps in `particles.js`.
- Development-only test URL: `/?enter&time=evening&tray=0&focus=rose` skips the welcome screen; add `&fps=20000` to log a real frame-rate report to the console after 20 s. In development, `window.__bloom.prof = {}` collects per-stage render timings. All of this is ignored in production builds.

## Credits & licence

All code, flower drawings, music and messages are original to this project. The garden photographs (`public/images/garden-*.webp`) and flower photographs (`public/images/flowers/`) were generated with AI image generation (via Figma) for this project; they do not show real places. Fonts: Great Vibes, Dancing Script, Cormorant Garamond and Nunito Sans (SIL Open Font License, via Google Fonts). Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Holiday data from [holidays](https://github.com/vacanza/holidays) (MIT). Places for finding the state from GeoNames ([geonames.org](https://www.geonames.org), CC BY 4.0). Nepali dates via [bikram-sambat](https://github.com/medic/bikram-sambat) (Apache-2.0).
