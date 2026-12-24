# Breachline

A portrait-first tower defense prototype for a modern mobile browser. Serve this directory as static files or run python -m http.server from inside it. No build step or external assets are required.

## Play

Hold the Red Basin gate for ten waves. The top bar tracks gate health, credits and tech cores. Use the plus markers to place weapons. Tap a weapon to upgrade it or sell it for 75% of what you spent. The starting autocannon is free. Menus pause the simulation.

Airstrike slows time as you aim. Tap the map to send seven bombs along a vertical strip. Cryo slows all hostiles for 4.5 seconds. Both abilities recharge during combat and reset at the next wave.

Tech cores, research, your best cleared wave and the sound setting stay in this browser's local storage. Reloading starts a fresh run. The supply drop applies when starting a run or purchased before the first wave.

## How the horde moves

Reinforcements feed into gaps behind the front ranks. Watch for an opening on the flanks if the central pass backs up. Autocannons turn to track the front and pierce enemies in a line. Mortars aim ahead of dense groups and shove survivors outward when the shell lands. Heavy units resist the shove. Tesla coils jump between nearby targets and slow survivors.

A fine terrain field routes enemies around the mesas to the gate. A second, coarser flow field updates five times per simulated second using local crowd density. A spatial hash and two XPBD contact passes per step handle compression. Weapons query nearby cells after the contacts resolve. The simulation runs on the CPU at a fixed 30 Hz with interpolated canvas rendering. No WebGPU support is required.

Wave ten sends 13,500 enemies over the course of the wave. Reinforcements wait when 3,800 are active. The cap also applies at double speed.

Barlow Condensed is bundled under the SIL Open Font License. See Barlow-license.txt. The numbered MP3s are original sound effects generated with Sound.
