# Signal Harbor

Havenport is a fictional tram network for GitHub Pages. The main game is endless. Keep reliability above zero. Each eight-minute cycle brings another destination contract and two rush hours. After the first cycle demand grows by 55% of the full-city baseline over each subsequent cycle. All 14 sites remain on the same map. A separate eight-minute shift is available from the title screen.

## Play

* Start with practice, or skip it. The book opens practice again. Sound is opt-in from the title or Settings.
* Choose New service, tap two or more distinct stations, then Confirm. Assign a tram to carry passengers. Trams reverse at the last stop.
* Tap a station to see destinations. Transfers require an actual shared station. A crossing alone has no interchange.
* Select a service and Edit route. Tap stops to extend. Tap a letter in the draft strip to insert, remove or move a stop. Undo affects only the draft. The information button shows riders aboard and retires a service on request.
* A queue of 9 warns, above 12 costs 0.8 reliability per second. Keep every queue under 9 for five seconds to start recovering 0.4 per second.
* Four deliveries pay 1 credit. A new slot costs 12, a tram 10, four more seats across a line 8, and a new bridge pair 6. Fleet limits are 4 lines, 8 trams and 16 seats per tram. The optional contract pays 12 credits.
* The score adds 10 per arrival, 150 per complete contract and 5 per remaining reliability point. Retry preserves the seed. Best scores are separate per mode.
* Use Tab and Enter for actions, Space for pause when focus is on the map background, Esc to cancel, +/- or pinch to zoom, drag to pan. Planning and dialogs stop the clock. A backgrounded game returns paused. Saves stay in this browser.

## Build and verify

Use Node 24.22 or compatible, from this source folder. Run npm ci, npm test, npm run build. Serve the website repository at port 3000, for example with python -m http.server 3000 from the repository root. The public copy is one level above this source folder. To publish a revision, copy the contents of dist to that parent and remove only obsolete generated hashes from its assets folder. The library card and its 760 × 504 crop live in the site index and library-art respectively.

Install Playwright browsers with npx playwright install --with-deps firefox webkit ffmpeg. Tests use system Chromium by default. Override CHROMIUM_PATH or WEBKIT_PATH for other installs. QA_DIR selects the capture directory. URL overrides the game URL. LIBRARY overrides the library root.

    npm test
    node tests/browser.mjs tutorial chromium
    node tests/browser.mjs tutorial firefox
    node tests/browser.mjs tutorial webkit
    node tests/browser.mjs shift chromium
    node tests/browser.mjs video chromium
    node tests/network.mjs
    node tests/perf.mjs
    node tests/library.mjs

The shift test accelerates animation timestamps. The network test builds a deterministic run through simulation commands and uses normal save restoration. The performance test excludes HTML and audio. A real phone is still needed to evaluate thermal throttling, Safari chrome, speakers and safe area behavior on hardware.

## Dependencies and rights

The game ships with no third-party JavaScript runtime. The original coast geometry, chart, street patterns, vehicles, lighthouse, UI, library artwork and synthesized Web Audio effects were made for this game. No reference art, recordings or trailer assets are included. Manrope variable Latin from @fontsource-variable/manrope 6.0.0 is licensed under SIL OFL 1.1. Its license accompanies the deployed font.

| Project reviewed | License | Decision |
| --- | --- | --- |
| [Vite 8.4.6](https://github.com/vitejs/vite) | MIT | Relative static builds |
| [Vitest 5.1.2](https://github.com/vitest-dev/vitest) | MIT | Simulation tests |
| [Playwright 1.66.1](https://github.com/microsoft/playwright) | Apache-2.0 | Browser automation and video |
| [TypeScript 7.1.2](https://github.com/microsoft/TypeScript) | Apache-2.0 | Static type checks |
| [PixiJS 8.24.0](https://github.com/pixijs/pixijs) | MIT | Omitted. Cached Canvas meets the measured threshold without a GPU framework. |
| [TinyQueue 3.0.0](https://github.com/mourner/tinyqueue) | ISC | Omitted. At most 56 nodes and cached source trees make linear frontier scans adequate. |
| [seedrandom 3.0.5](https://github.com/davidbau/seedrandom) | MIT | Omitted. One serializable 32-bit PRNG state is sufficient. |

The supplied research and [official game page](https://dinopoloclub.com/games/mini-metro/), [press screenshots](https://dinopoloclub.com/press/mini-metro/) and silent launch trailer frames informed studies of pacing, legibility and network growth. Havenport uses its own geometry, destinations, economics and scoring.
