# Breachline

A portrait-first tower defense prototype for a modern mobile browser. Serve this directory as static files or run python -m http.server from inside it. No build step or external assets are required.

## Play

Hold the Red Basin gate for ten waves. The top bar tracks gate health, credits and tech cores. Use the plus markers to place weapons. Tap a weapon to upgrade it or sell it for 75% of what you spent. The starting autocannon is free. Menus pause the simulation.

Airstrike slows time as you aim. Tap the map to send seven bombs along a vertical strip. Cryo slows all hostiles for 4.5 seconds. Both abilities recharge during combat and reset at the next wave.

Tech cores, research, your best cleared wave and the sound setting stay in this browser's local storage. Reloading starts a fresh run. The supply drop applies when starting a run or purchased before the first wave.

## Implementation

The map is generated locally on a canvas. A shared potential field routes the horde around the mesas. A spatial hash and two passes of XPBD contact projection handle collisions at 60 simulation steps per second on the CPU. Each wave includes reinforcements. Spawning pauses near 3,800 active agents to limit mobile workload.

Barlow Condensed is bundled under the SIL Open Font License. See Barlow-license.txt. The numbered MP3s are original sound effects generated with Sound.
