# Scrap Ascension

Use a recent Node.js and a POSIX shell. From this directory, run `sh build.sh` then `python3 -m http.server 3000 --directory dist`. Open http://localhost:3000/scrap-ascension/. The deployable folder is dist/scrap-ascension. The source JS runs directly in the browser. When updating Pages, copy only this build into its matching game subdirectory. Do not replace the shared site root.

## Controls

Drag with one thumb to steer. Tap an enemy with another finger for focused fire. Marked kills explode, award bonus XP and build triple charge. The gold ring triggers a chassis attack and clears nearby projectiles. Dodge red charge lanes, lead pursuers into timed impact circles, and steer onto cyan crosses for repair and overdrive.

XP is credited on kills. Choose one of three modules every third level. Rank 5 evolves a module. Level 9 offers Titan, Wraith or Hive, followed by plating milestones at levels 21 and 36. A module improves independently of the others.

Waves last 22 seconds. Every third wave sends a Drill Lord or Kiln Queen and cannot end until the boss falls. Boss kills repair the hull, grant a choice of remaining rare parts and add three permanent cores at run end. After collecting all six rare parts, choose a double module upgrade instead.

The Tech Lab still upgrades future runs. Progress is local to the browser and site. Loading a 1.1 checkpoint keeps installed gear, pending choices and permanent tech. Elapsed time determines the new wave, kills and chassis determine starting level, and remaining scrap converts to XP up to the next level. Reclaimer boosts XP.

## Development

- game.js controls state, balance, enemy waves and weapon interactions. Tune power, nextLevel, spawn and wave there.
- render.js owns canvas projection, feedback and timing. ui.js owns panels and pointer handling. audio.js synthesizes the score and cues.
- Storage uses the dedicated scrap-ascension:v1 key. Completion writes the core balance and clears the active run together. Preserve that contract and migrate before changing the schema.
- For tests install Playwright and its Chromium and WebKit browsers. Set SHOTS to an existing output directory, then run `node tests/play.cjs` and `node tests/touch.cjs` against the server above. WK and CHROME can optionally specify browser executables. Set URL to override the test address.
