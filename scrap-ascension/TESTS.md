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
