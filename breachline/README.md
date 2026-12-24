# Breachline

A portrait-first tower defense prototype for a modern mobile browser. Serve this directory as static files or run python -m http.server from inside it. No build step or external assets are required.

## Play

Hold the Red Basin gate for ten waves. The top bar tracks gate health, credits and tech cores. You start with 190 credits and a free autocannon. Tap the blue core counter for the tech lab.

Select a weapon from the bottom row and tap the battlefield, or drag the weapon onto the map. Tap again elsewhere to adjust its position. Build on high ground or in the path of the horde. Leave room between bases and a route to the gate. Placement pauses combat until you deploy or cancel.

Drag outward from the preview to point its 90° firing sector. Focused weapons deal 30% extra damage. Tap the angle button to switch to 360° tracking. The free starting cannon, mortars and Tesla coils start in 360° mode. New cannons and flamethrowers start focused.

Tap a deployed weapon to move or aim it for free, upgrade it or sell it for 75% of what you spent. You can reposition the starting cannon too.

Airstrike slows time as you aim. Tap the map to send seven bombs along a vertical strip. Cryo slows all hostiles for 4.5 seconds. Both abilities recharge during combat and reset at the next wave.

Tech cores, research, your best cleared wave and the sound setting stay in this browser's local storage. Reloading starts a fresh run. The supply drop applies when starting a run or purchased before the first wave.

## How the horde moves

The northern entrance splits into several routes around the ridges. Side passages open into another fork above the gate. Wave one holds more enemies in reserve and gives the starting defenses extra time. Reinforcements feed into gaps behind the front ranks. Watch for an opening on the flanks if the central pass backs up. Autocannons turn to track the front and pierce enemies in a line. Flamethrowers sweep across tight groups. The fire travels outward over six simulation steps, so the tip follows a turn after the muzzle. Each section burns the enemies it passes. Mortars aim ahead of dense groups and shove survivors outward when the shell lands. Heavy units resist the shove. Tesla coils jump between nearby targets and slow survivors.

The terrain field rebuilds on placement, relocation and sale so crowds split around occupied ground. Troops under a newly placed base move to nearby open ground. A second, coarser flow field updates five times per simulated second using local crowd density. Nearby enemies moving in the same direction influence each other as they turn. A spatial hash and two XPBD contact passes per step handle compression. Weapons query nearby cells after the contacts resolve. The simulation runs on the CPU at a fixed 30 Hz with interpolated canvas rendering. No WebGPU support is required.

Wave ten sends 13,500 enemies over the course of the wave. Reinforcements wait when 4,800 are active. The cap also applies at double speed.

## Battlefield visuals

The layered sandstone cliffs follow the collision map. Enemy sprites use eight headings and two strides, with separate poses for frozen and hit units. Scorch marks and fallen equipment accumulate on a shared ground layer and fade during each wave. Starting a new wave clears the layer. Smoke and flashes use pre-rendered frames, and at most 192 moving debris pieces are active at once.

Barlow Condensed is bundled under the SIL Open Font License. See Barlow-license.txt. The numbered MP3s are original sound effects generated with Sound.
