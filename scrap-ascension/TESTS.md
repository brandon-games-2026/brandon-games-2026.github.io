# 1.3 release checks

Scripted production runs used Playwright with mobile viewports, simulated touch and 60 Hz gameplay steps on Linux. Times exclude menus. WebKit and Chromium emulation cannot establish performance on physical iPhones or iPads.

| Chassis and viewport | First choice | Chassis | First boss defeated | End | Bosses defeated |
|---|---:|---:|---:|---:|---:|
| Titan · WebKit 390 × 844 | 8.6 s | 25.0 s | 69.1 s | 262 s | 2 |
| Hive · WebKit 820 × 1180 | 7.8 s | 27.5 s | 72.9 s | 320 s limit | 3 |
| Wraith · Chromium 375 × 667 | 8.6 s | 28.6 s | 95.9 s | 146 s | 1 |

Titan stayed still. Hive and Wraith circled for 100 seconds, then stopped moving. Hive reached Frostline and was salvaged at the time limit. First choices appear later than in 1.2 so the initial weapon gets time to establish its rhythm.

- Compared a stationary WebKit replay on the public 1.2 game with the revised opening using the same seed and build preferences. At 5, 12 and 20 seconds the old run had zero enemies within 165 world units. The new one had 4, 3 and 3. At 12 seconds there were 57 active enemies versus 27 before. Random drafts differed between versions.
- On a circle of 12 enemies the base, two-sided and evolved cutters killed 5, 10 and 12 with one swing. Against an identical 80-enemy opening pack the cutter alone killed 54 in four seconds. Adding two orbiting saws raised that to 61. Verified all four module combinations and the distinct Mk III attacks.
- Verified two-touch steering and marking, overdrive, draft pause and resume, boss heals and caches, duplicate core prevention, permanent upgrades and rebuilds. Transferred a live 1.2 save into 1.3 and verified the installed ranks. Checked short landscape and portrait upgrade layouts.
- Synthetic load held at least 300 enemies for 130 animation frames in a 390 × 844 viewport at device scale 2. After warmup the median and 95th percentile frame intervals were 16.7 and 33.3 ms in Chromium, 35 and 59 ms in WebKit. WebKit occasionally stuttered. Its median was 41 ms before sprite caching and adaptive resolution. These are short headless measurements with audio muted.

# 1.2 release checks

Scripted Playwright runs on the production folder, with Linux WebKit and Chromium in touch emulation. These runs used deterministic spawns, a 60 Hz simulation clock, touch selections and active game seconds. The Titan stayed in place. Hive and Wraith moved in a circle for the first 100 seconds. No physical iOS hardware was used.

| Build and viewport | First draft | Chassis | First boss kill | End | Bosses defeated |
|---|---:|---:|---:|---:|---:|
| Titan · WebKit 390 × 844 | 4.5 s | 15.9 s | 47.1 s | 181 s | 2 |
| Hive · WebKit 820 × 1180 | 5.6 s | 19.3 s | 62.0 s | 119 s | 1 |
| Wraith · Chromium 375 × 667 | 5.6 s | 16.3 s | 71.9 s | 182 s | 2 |

- Verified removal of the combat store and pickup currency, three distinct choices, multiple-of-three draft levels, level 9 forms, boss-only caches and restored HP. Reloaded during both the first draft and a boss reward to check persistence.
- Verified reward settlement against actual kills and bosses destroyed, duplicate settlement prevention, a permanent purchase and a new run.
- Real-time Chromium touch emulation checked simultaneous steering and targeting, pause on upgrade, selection and an overdrive pickup.
- Transferred a live 1.1 checkpoint with a purchased Blaster to the new build. Verified retained weapon rank and conversion to XP progression. Checked portrait and landscape draft buttons on phone and tablet viewports.

# 1.1 release checks

Compared a live 1.0 session with the production 1.1 folder in touch-enabled WebKit emulation. Measured vertical clearance on the center line from the bottom of the stage indicator to the top of the shop or the bottom edge with the shop closed. Temporary banners are excluded. The new Upgrade button occupies the right corner.

| Viewport | 1.0 clear pixels | 1.1 clear pixels |
|---|---:|---:|
| 390 × 844 | 656 | 803 |
| 844 × 390 | 260 | 347 |
| 820 × 1180 | 965 | 1138 |
| 1180 × 820 | 598 | 776 |

- Transferred a test run from live 1.0 to local 1.1 and verified identical kills, elapsed time, scrap and HP. Separately checked opening and closing the tray, auto-buy, multi-touch steering and marking, upgrade purchasing, overdrive pickup, permanent purchases, replay and duplicate settlement protection.
- In seeded active-time simulations, WebKit Titan reached stage 20 at destruction (197 s), WebKit Hive reached 16 (149 s) and Chromium Wraith reached 16 (156 s). First purchase at 5 s and evolution at 21–22 s. Hot Start brought those down to 3 s and 17–18 s.
- In the 240-enemy burst test described below, median / p95 CPU and draw time in milliseconds was 6 / 16 on phone-size WebKit, 5 / 28 on tablet-size WebKit and 1.5 / 41 in Chromium. The new discharge killed most enemies during the sample. Results do not predict sustained performance or physical device frame rates.

# 1.0 release checks

Playwright tests used the static production folder. These were scripted checks in Linux browser engines at touch-enabled iPhone and iPad viewport sizes, without physical devices or iOS Safari chrome. The runs used a seeded simulation clock at 60 steps per second. Times are active game seconds excluding menus. The strategy bought inexpensive modules, favoring Blaster and a second module, and took the first offered salvage. Actual outcomes vary with decisions, movement and spawns.

| Engine and viewport | Chassis | First purchase | Evolved | Destroyed | Stage | Kills | Cores |
|---|---|---:|---:|---:|---:|---:|---:|
| WebKit 390 × 844 | Titan | 5.02 s | 20.23 s | 158.67 s | 16 | 2140 | 26 |
| WebKit 820 × 1180 | Hive | 5.02 s | 21.20 s | 128.63 s | 13 | 1319 | 17 |
| Chromium 375 × 667 | Wraith | 5.02 s | 22.30 s | 151.37 s | 16 | 1970 | 24 |

- Passed instructions, settings, paused reload, pointer steering plus targeting, bulk toggle, early salvage, boss progression, destruction, duplicate settlement guard, lab purchase, reload and replay. Portrait and rotated layouts captured.
- Bought Hot Start immediately after destruction and verified power increased from 16 to 21.6 after reload. First purchase moved to 3.02 s. Stage one fell from 12.78 s to 10.47 s on the Titan replay and 10.77 s on the other two. Tuning included faster reinforcements for strong builds and shorter auto-target range for portrait visibility.
- A separate real-time Chromium touch emulation run at 390 × 844 and 2× pixel ratio used simultaneous touch contacts to steer and mark, kept moving after lifting the second finger, purchased Blaster and collected overdrive.
- Injected 240 enemies and timed 45 simulation and draw calls with periodic canvas readback. Median and 95th percentile in milliseconds were 6 / 16 and 3 / 23 for the two WebKit sizes, 1.6 / 45.8 for Chromium. Enemies died during this test. These are short CPU and canvas samples, not device frame rates. Occasional slow frames remain possible.
- Physical-device frame pacing, audio output, safe areas and thermal behavior need on-device verification.
