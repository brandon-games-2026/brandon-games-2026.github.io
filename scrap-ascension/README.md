# Scrap Ascension

Use a recent Node.js and a POSIX shell. From this directory, run `sh build.sh` then `python3 -m http.server 3000 --directory dist`. Open http://localhost:3000/scrap-ascension/. The deployable folder is dist/scrap-ascension. The source JS runs directly in the browser. When updating Pages, copy only this build into its matching game subdirectory. Do not replace the shared site root.

## Controls

Drag with one thumb to steer and use a second finger to tap an enemy for enhanced fire. Collect cyan crosses to repair, pull scrap and trigger overdrive. Tap Upgrade to slow combat to 18% speed and open the module tray. Tap Done or touch the field to return to full speed. Optional Auto-buy installs the cheapest level while the tray is closed. It spends current-run scrap only. MAX buys as many levels as the displayed total covers. All modules evolve at level 5. Use pause to see the current build, return to the menu with progress intact or salvage early.

Marked kills explode, give 50% extra scrap rounded up and earn triple charge. Fill the gold ring around the mech to clear nearby projectiles and fire a chassis attack. The Mite sends a shockwave, Titan launches shrapnel, Wraith cuts three piercing lines and Hive deploys electric blasts. The attack recharges in combat and has a 3.8-second cooldown.

Stage 2 offers a salvaged part. Stage 3 unlocks the chassis, with further ascensions at 8 and 14. A boss must die every fourth stage. Data cores are credited when a run ends. Permanent Tech Lab purchases apply to new runs. Progress is per browser and origin, including active-run checkpoints. Use one tab at a time. Clearing website data removes the save.

## Development

- game.js controls state, balance, enemy waves and weapon interactions. Tune price, power, quota, spawn and wave there.
- render.js owns canvas projection, feedback and timing. ui.js owns panels and pointer handling. audio.js synthesizes the score and cues.
- Storage uses the dedicated scrap-ascension:v1 key. Completion writes the core balance and clears the active run together. Preserve that contract and migrate before changing the schema.
- For tests install Playwright and its Chromium and WebKit browsers. Set SHOTS to an existing output directory, then run `node tests/play.cjs` and `node tests/touch.cjs` against the server above. WK and CHROME can optionally specify browser executables. Set URL to override the test address.
