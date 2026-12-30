# Macon

Run an endless fictional tram network in Macon, Missouri. Every eight-minute cycle brings a new destination contract and two rush hours. After the first cycle, demand grows by 55% of the full-city baseline per cycle. Stay above zero reliability to keep playing.

The map uses simplified U.S. Census Bureau 2024 TIGER/Line® data for Macon County, Missouri. The source URLs for All Lines and Area Hydrography are in src/macon-data.ts. Tram stops and routes are fictional. Opening the old bookmark redirects to /macon/. Earlier saves retain their stop letters, passenger trips, elapsed time and credits. Existing tracks get any necessary permits on the new map.

## Play

* Choose Start game for six guided steps or skip practice. How to play reopens the tutorial. Enable sound from the title or Settings.
* Draw from A to B, or tap A and then B for straight track. In practice, follow the moving dots. You can replay any step or tap the information button for a hint.
* In a new game, connect A, B and D. Confirm the line, then assign one of your two free trams to start the clock. Trams reverse at each end. They follow your curves and longer detours take longer. To redraw a link, select the line and trace between its two stops again in either direction.
* Lines can meet at stations for free. Each crossing elsewhere, even on your own line, requires a 4-credit overpass. Curve around existing tracks or water to save construction costs. Review the price before buying. Built overpasses remain yours after edits.
* Tap Delivered, Reliability or Credits to open a guide with live values. Tap the goal to see its reward and remaining time.
* Tap a station to see destinations. Transfers require an actual shared station. A crossing alone has no interchange.
* Select a service and Edit route. Tap stops to extend. Tap a letter in the draft strip to insert, remove or move a stop. Undo affects only the draft. The information button shows riders aboard and retires a service on request.
* A queue of 9 warns, above 12 costs 0.8 reliability per second. Keep every queue under 9 for five seconds to start recovering 0.4 per second.
* Four deliveries pay 1 credit. A new slot costs 12, a tram 10, four more seats across a line 8, and a new bridge pair 6. Fleet limits are 4 lines, 8 trams and 16 seats per tram. The optional contract pays 12 credits.
* The score adds 10 per arrival, 150 per complete contract and 5 per remaining reliability point. Retry preserves the seed. Your best score is saved locally.
* Use Tab and Enter for actions, Space for pause when focus is on the map background, Esc to cancel, and the map arrows to unlock pan and zoom. Planning and dialogs stop the clock. A backgrounded game returns paused. Saves stay in this browser.

## Build and verify

Use Node 24.22 or compatible, from this source folder. Run npm ci, npm test, npm run build. Serve the website repository at port 3000, for example with python -m http.server 3000 from the repository root. The public copy is one level above this source folder. To publish a revision, copy the contents of dist to that parent and remove only obsolete generated hashes from its assets folder. The library card and its 760 × 504 crop live in the site index and library-art respectively.

Install Playwright browsers with npx playwright install --with-deps firefox webkit ffmpeg. Tests use system Chromium by default. Override CHROMIUM_PATH or WEBKIT_PATH for other installs. QA_DIR selects the capture directory. URL overrides the game URL. LIBRARY overrides the library root.

    npm test
    node tests/browser.mjs tutorial chromium
    node tests/browser.mjs tutorial firefox
    node tests/browser.mjs tutorial webkit
    node tests/browser.mjs shift chromium
    node tests/browser.mjs video chromium
    node tests/hud.mjs chromium
    node tests/hud.mjs webkit
    node tests/drawing.mjs
    node tests/freehand.mjs
    node tests/network.mjs
    node tests/perf.mjs
    node tests/sim-perf.mjs /path/to/previous/source
    node tests/library.mjs

The shift test accelerates animation timestamps. The network test builds a deterministic run through simulation commands and uses normal save restoration. The rendering benchmark measures a busy map with four curved lines, eight trams and 200 riders. It excludes HTML and audio. The separate simulation benchmark checks for identical game state against an earlier source tree before reporting timings. A real phone is still needed to evaluate thermal throttling, Safari chrome, speakers and safe area behavior on hardware.

## Dependencies and rights

The game ships with no third-party JavaScript runtime. The cartographic styling, vehicles, tram emblem, UI, library artwork and synthesized Web Audio effects were made for this game. No reference art, recordings or trailer assets are included. Manrope variable Latin from @fontsource-variable/manrope 6.0.0 is licensed under SIL OFL 1.1. Its license accompanies the deployed font.

| Project reviewed | License | Decision |
| --- | --- | --- |
| [Vite 8.4.6](https://github.com/vitejs/vite) | MIT | Relative static builds |
| [Vitest 5.1.2](https://github.com/vitest-dev/vitest) | MIT | Simulation tests |
| [Playwright 1.66.1](https://github.com/microsoft/playwright) | Apache-2.0 | Browser automation and video |
| [TypeScript 7.1.2](https://github.com/microsoft/TypeScript) | Apache-2.0 | Static type checks |
| [PixiJS 8.24.0](https://github.com/pixijs/pixijs) | MIT | Omitted. Cached Canvas meets the measured threshold without a GPU framework. |
| [TinyQueue 3.0.0](https://github.com/mourner/tinyqueue) | ISC | Omitted. At most 56 nodes and cached source trees make linear frontier scans adequate. |
| [seedrandom 3.0.5](https://github.com/davidbau/seedrandom) | MIT | Omitted. One serializable 32-bit PRNG state is sufficient. |

The supplied research and [official game page](https://dinopoloclub.com/games/mini-metro/), [press screenshots](https://dinopoloclub.com/press/mini-metro/) and silent launch trailer frames informed studies of pacing, legibility and network growth. Macon has original destinations, crossing rules, economics and scoring.
