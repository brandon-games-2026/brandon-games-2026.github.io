# The Neighborhood

![Street-level view from the game](street.jpg)

A first-person browser game for phones and desktop. Serve this directory over HTTP with WebGL 2 enabled. No build step or external asset requests are required.

He talks himself through parts of the morning and the walk. Most chores are quiet. Ringing the bicycle bell before trying the car can change what he says later. Seeing distinct events, spending time in unfamiliar homes and leaving through the wrong door change the delivery of later lines. Once he starts whispering to himself about what’s following him, even familiar sights draw a more frightened reaction. Waiting in place does not advance the performance. Tap **CC** on the title or pause screen for dialogue captions. Muting the game or a missing voice recording automatically shows captions. Instructions for movement and interactions stay visible when needed.

Turn your phone sideways to begin. Turning it upright pauses the game. Turn it sideways again and press Resume.

Drag with your left thumb to walk and your right to look around. Outdoors, tap SPRINT to toggle running or hold Shift on a keyboard. Entering a house or car clears the toggle. Follow the arrows on objects. Slide the alarm switch down, lift the keys and pull doors open. Hold the ignition to insert the key and crank the engine. Release early to pull the key back out. Look right to find the door handle. On desktop use WASD to walk, drag to look, and either drag the indicated controls or hold E. Escape pauses the game.

![Driver’s view while turning the key](driver.jpg)

Slide down on the little bicycle bell to ring it. You can explore the court to the right of the house and come back whenever you like.

### The morning at home

![The bedside clock and Evie’s pickup note at sunrise](morning.jpg)

You can reach for the clock as soon as the alarm sounds. After you silence it, you can hold the heart on Evie’s pickup note to make a promise. A blue heart appears beside hers. Push up on the stick whenever you want to stand. On desktop, hold E to promise or use W to get up. Try moving sideways in front of the bathroom mirror and checking the glass after a shower.

Only the keys are required to leave home. For the full routine, open the shower curtain, turn on the water, wash, and turn it off before dressing. Pull the top drawer toward you, lift out the folded shirt and push the drawer shut. Putting the shirt on first skips the shower for this morning.

Hold to apply toothpaste, scrub side to side and rinse. Place the mug under the machine, brew, then lift it to drink. Layer the sandwich, pack it, close the lunchbox and fasten the latch. You can step away between gestures.

The drawings, bedding and other personal items are built in `home.js`. The window light falls across the furniture in room coordinates. `morning-light.js` uses a small reflection camera at the vanity and one batch of particles for the dust, droplets and steam.

The walk after the failed start uses spatial audio. Headphones are optional. The street layout is fixed. The house interiors depend on the order of first visits and retain that order until the game ends. Progress lasts for the current page session.

### Visual horror

Watch the rearview mirror as you turn the key, then look around as the engine dies. The transition includes a heartbeat, fluorescent lights switching on in rows and a brief blackout. You can open the door at any point. The closest lights over the street wait until you step outside.

<details>
<summary>See the transition from the driver’s seat (spoiler)</summary>

![The empty room outside the car](crossing.jpg)

The room in `crossing.js` uses the same 3D geometry for the driver's view and the mirrors. As the ceiling drops, the reflected lights move across the floor and dashboard. Street geometry is hidden while the room surrounds the car.

</details>

![The swings across the street under fluorescent lights](swings.jpg)

![Two empty chairs in the front yard beneath the fluorescent ceiling](garden.jpg)

The front yards in `yards.js` have ten small scenes, from a half-mowed lawn to a tea party for two. Look around the garden at home before you get into the car. Check the chairs again on the way out.

![The back steps and picnic table under the fluorescent ceiling](backyard.jpg)

Follow the stepping stones between houses. The back yards have kitchen doors, potting beds, patios, clotheslines, and sheds. The back doors are scenery. Enter houses from the street. The privacy fences use short sections so the visible boards follow the bends in the street all the way to the corners.

After the car fails, the neighborhood reacts to pauses and changes in where you look. You can keep walking through every event. The visual effects work with sound muted. Some scenery reuses low-resolution views of your playthrough. They stay in local graphics memory for the session. The game does not use your device camera, store screenshots or upload images.

### The walk to the main road

After the car stalls, look at a surface and tap CHALK or press C. Draw across the view with a finger or mouse. Lift between strokes, then tap DONE or press C to keep the drawing. Cancel or Escape discards it. Move closer if your target is more than about 12 metres away. Try the pavement, lawn, fences, front doors and interior walls. The last 24 drawings stay in place. Your first drawing can follow you beyond the bus stop. Starting a new game clears the drawings. Chalk is optional.

You can experience the whole street sequence without going indoors. Watch the street signs and listen for the bike bell. If you hear it again, try looking back. Stop walking for a few seconds and listen for the last step.

<details>
<summary>What happens on the walk (spoilers)</summary>

![The road under a second ceiling, lined with pictures of the player's morning](hall.jpg)

The design draws on Thomas Grip’s [9 Years, 9 Lessons on Horror](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/) and the way [The Exit 8](https://store.steampowered.com/app/2653790/The_Exit_8/) and [I'm on Observation Duty](https://store.steampowered.com/app/1046820/Im_on_Observation_Duty/) reward remembering ordinary details. Here, you can leave your own evidence and retrace your steps to check it.

`chalk.js` records the shape and timing of your marks. Later drawings can reappear turned around or in reverse order across a block. The bus borrows the most recent drawing and the bedroom remembers the first. Watch an unvisited stretch of asphalt ahead and the garages as a block loses power. Try stopping in the middle of the wave. Look beside the first door that takes you to the wrong house, then watch the bus window and check Evie’s signature after you silence the alarm. Without a drawing, the heart from the front path connects those scenes.

Each major street encounter plays at most once per morning. Some trade places when you wake. Cutting across yards defers scenes that need a straight road. After a long detour, listen for a latch behind you and check the street you just left.

The faster you run over the chalk, the faster the countdown writes itself. In another block, a fold travels along the real fluorescent ceiling until the tiles almost touch your head. `close-call.js` temporarily subdivides the ceiling for the fold and restores its flat geometry when you leave the scene.

A second set of footfalls follows your path around corners, changes pace and sometimes keeps going when you stop. Look back at the wet pavement. On an uninterrupted stretch the steps can pass you, taking the light with them.

Watch how a gap in the curtains moves as you pass a house. Sometimes the light behind it catches on something. Look directly at it, then turn away. Some old TVs left at the curb replay your walk with a delay. The screens use the same short in-game recording as the houses.

`pursuer.js` tracks the last 96 samples of the path and draws up to 32 fading prints and four strips of light. `curbside.js` adds furniture, boxes, bins and TVs to the existing street batches. Neither system needs another camera or a second render of the street.

A bus passes as a row of moving lights before you see the vehicle itself. Watch its destination, where it stops, and what happens if you turn away. Street names change out of sight. The actual bicycle can move to new stretches of sidewalk and remembers how you rang the bell before the car failed.

Read a missing person notice up close. Walk past it, then go back and check the photograph. Farther along, look for your red car and Evie’s bike together. If you recognize your front porch, watch the two windows and listen for the latch.

The street can take on the light from the bedroom blinds, the garages play back earlier views, and a second road appears under the asphalt. In the long hall, standing still makes the far end go dark. The pavement, collisions, fences and turns stay in the same places throughout. All these encounters are optional. The only place to wait for the bus is the bench on the main road.

During a quiet stretch, stand still and face a row of houses. If the windows light up in sequence, watch which room stays lit when you take a step.

Evie’s ball bounces into the road. Stop near it, then watch which way it rolls. Parked cars try to start one after another. On a return trip, a breath can mist the view. Watch what slides through it. During a power cut, look above the street for the block you left home on.

For a few seconds the sky comes back. Look at the name on the school bags, then check the bench when you reach the stop. Watch the headlights of the red sedan. It has the same starter trouble you had this morning.

`dismissal.js` draws the rows of bags in two instanced draws, including their shadows. It also handles the sedan and the brief return of daylight. `wrong-side.js` handles the ball and the parked cars. `street-memory.js` tracks outdoor distance after the failed start. It schedules events around the existing porch and blackout sequences. `street-views.js`, `long-hall.js` and `last-bus.js` draw the scenes. Nothing requires entering a house, looking in a particular direction or stopping to advance the story.

</details>

### Exploring the houses

Look for chalk hopscotch squares and a parcel by the front step. There are 23 unlocked houses. You can explore all of them or walk straight to the bus stop.

The order you cross the thresholds determines what you find. Opening a door for a peek leaves your place in the sequence unchanged. Look around, check the back rooms, then look again on your way out. A house remembers the state you left it in until you wake up.

<details>
<summary>House scenes and design references (spoilers)</summary>

![A table set for two under a pendant light](breakfast.jpg)

Try to remember the number beside the door. In nine of the 23 visits, going far enough inside and turning your back on the entrance can leave you on another block. Look at the refrigerator and the photographs by the door, then check the number on the mailbox as you go out. Step back in before the latch catches to revisit the same room. After the latch catches, you can enter the house at the new address.

`lost.js` moves the room, interactions, collision boxes and player together. The original address still owns the visit. Each house can move you once per morning. `homecoming.js` borrows the original facade for the outdoor encounter. It leaves the real road open.

Two chairs scrape back from a table set for breakfast. A drawing you saw on the table changes when you look away. The next house plays back the last few seconds of your approach. Later on, Evie’s pickup time starts appearing in places it doesn’t belong.

![Photographs hung in an empty living room](prints.jpg)

The darkroom hangs images from this morning and the first four houses. Photos come from the game’s existing render pass and stay in local graphics memory. The game keeps up to seventeen stills and a short loop of sixteen views of the walk. The darkroom and security monitors each keep their own exposure so a later visit can’t overwrite it.

![An empty bus outside the bedroom window](last-window.jpg)

Two bedrooms face the main road, even when the house is blocks away. Only one has a bus outside. Move sideways to see past the edge of the window. In others, look down by the bedroom door. Check the bathroom mirror and the pictures beside the front door twice. Once outside, turn around and watch the front windows.

If the front door slams, watch the light underneath it and the pictures beside it. Listen for the same knock twice. The pictures use your last morning activity, the keys and the door you opened. You can still walk straight out. At the end of the walk, give Evie’s note a second look.

`traces.js` links the street and the rooms. `night-window.js` reuses the street bus in a small scene with a perspective that follows the player. `keepsakes.js` draws the ball and the marks on the mirror.

The 23 scenes live in `encounters.js`. Only the current house is built. Its visit record tracks elapsed time, where you looked and which events have happened. Some rooms respond to whether you made coffee, packed lunch, showered or got dressed. The flooded floor, passing bus windows, light well and garage in `depth.js` share one view-dependent surface.

Each house has its own second act. The list follows the order of first entry. A visit can end at any point. Walking back in resumes that house’s clock.

| Visit | What to watch for |
| --- | --- |
| 1 | Look back at the drawing. Only one chair tucks itself in. |
| 2 | The ejected tape pulls itself back in. The walk runs backwards and ends with a shot from inside the room. |
| 3 | The bicycle wheel starts turning in reverse with your steps. A bell answers from the bedroom. |
| 4 | Stop walking after the phone answers. The last two steps come from behind you. |
| 5 | A gap in the shade tracks you across the window and narrows under your gaze. |
| 6 | The lunch box disappears. The sign counts the passengers who left without you. |
| 7 | The prints develop into a single picture of the darkroom itself. |
| 8 | Walk across the three doors after they shut. The nearest one opens a crack. |
| 9 | The audience turns from you to the front door just before the latch moves. |
| 10 | Another set of ripples heads for the spot where you stopped. Step aside. |
| 11 | The locker doors buckle in pairs, closing in on the open one. |
| 12 | A second light catches up to your marker on the model when you stand still. |
| 13 | The vacant hook pulls a key back from your pocket. You can still leave. |
| 14 | Walk after the clocks die. Each half metre brings another row back to morning. |
| 15 | One empty swing sags toward the rug while the other hangs frozen mid-arc. |
| 16 | The straps jerk the other way. The bus runs its entire route in reverse. |
| 17 | Light races up the shaft and the glass cracks beneath your feet. |
| 18 | Keep glancing back at the last working monitor. It advances through your morning to the room you’re in. |
| 19 | Drops of coffee fall up and pool under the table. |
| 20 | The chalk path climbs the wall, crosses the ceiling and lands where you stood. |
| 21 | Headlights accelerate through the garage toward the closing shutter. |
| 22 | The departure board knows the last five addresses you entered and who signed Evie out. |
| 23 | The bedroom alarm answers itself at the front door. The family photos show you waking up twice. |

![The open front door seen from the living room](passage.jpg)

The hallway is drawn through the opening in the door using the player's position in the house. It clears as you approach, including if you hurry out. None of the events change street connections or require you to complete a puzzle.

[ANATOMY](https://kittyhorrorshow.itch.io/anatomy) suggested treating the house itself as a source of unease. [Anemoiapolis](https://store.steampowered.com/app/1522960/) informed the repeated hallway and its ordinary fixtures. [From the Darkness](https://store.steampowered.com/app/1517340/) inspired the use of personal belongings to make an unfamiliar home feel intimate.

</details>

### The bus stop

Slide down on the bench to sit. You can look around while you wait. When the alarm rings again, silence it and take a moment to look around the room. Hold the photograph to lift it and let go to put it back. Push up on the stick or walk with WASD to get out of bed. Go to the front door.

<details>
<summary>The last service (spoilers)</summary>

The ticket carries the number of the last new house you entered, or 315 if you went straight to the stop. Its punches record which morning tasks you finished. Watch the space beside Evie’s bag as you approach the bench.

The bus pulls up empty. You can turn to check the seats through the fogged glass. Its doors stay shut. During a dip in the lights, Evie’s bag moves from the bench to a seat on the bus. Watch the condensation on the glass and listen for three knocks. The alarm continues as you wake up. Silence it, then check the time, the note, the window and the other side of the bed.

The photograph starts with your own view from the bench. Hold it until the shutter clicks. The next exposure includes the hand holding that very photograph.

`terminus.js` controls the encounter. `echoes.js` takes two extra in-game stills. `night-window.js` reuses the existing bus and caches the empty street once the bus leaves.

</details>

### Visiting Hours

Your second morning begins in the same bedroom. Look around before getting up. You can go straight to the front door without fetching keys.

Use the arrows to work your arms loose, then look for the gap in the door. The Night Ward opens beyond the observation corridor. Find the three red calls. You can answer them in any order. Pull each red handle down. If you lose your bearings, approach a wall map and hold the trace control. Follow the little arrows beside your chalk mark on the floor. The trail updates when you finish a room or answer a phone. You can sprint here.

At the junction beyond the grille you can walk down either hall and turn back to inspect the other. **Opening either door commits you to that route for the rest of the game.** Pausing keeps the choice. To choose again you have to start a new game from the first morning.

<details>
<summary>Finding Evie and the two endings (spoilers)</summary>

The padded walls borrow your first chalk mark and the address on the transfer. Evie leaves a heart if you never drew anything. Watch the far wall as you enter the corridor. Look back at a door you just passed. The observation windows reuse views from your own game, including the last minutes of the morning and the padded room. The Night Ward has three call points in Sleep Study, Records and the Family Room. The first answer opens a staff shortcut. Check behind you as you leave each room. Stand still for a few seconds and look down. The observation glass starts showing where you were a few seconds ago. After answering a call, try holding still in front of the observation glass. Check which way the footprints are going when the picture catches up. The last call raises the grille at the north end. The clock at the junction reads 3:15.

- **Exit** takes you back to the stop at 3:15. The bag is gone. Trace the small prints on the pavement and lift the note on the red seat.
- **Visiting Hours** leads into a waiting room. Look down at the red seat next to Evie’s bag and lift the punched transfer. Watch the windows close. Check the seats behind you, then read the two boards above the aisle. Go through the far door into the school. Find Room 315 and lift the desk lid marked EVIE. Read the board before and after opening the desk and check the chairs when you turn back. The drawing shows the order you answered the three ward calls. Hold the bells at the pickup gate in that order. A mistake clears the sequence. Check the drawing above the bells and try again. The two ringing phones, one in each maze, are optional. Answering both changes the last note.

Beyond the school is a street of identical porches. The first call you answered determines which way the street twists. Stop at the first crossing, listen and look into the dark houses. Try spacing your three knocks unevenly at the last door. Check the note again when you hear the reply. The promise follows you into the school register and the notes on this route. At the stop, watch the ground as you walk. Check the time and lift the note.

Hold to close your eyes after reading the note. Both endings lead to the title. There is no checkpoint or chapter selector.

</details>

### Peripheral vision

After the car fails, a few corners of the neighborhood, ward, waiting room and school can seem occupied for an instant. The outline stays attached to the architecture. It can slip out of sight if you approach, turn to inspect it or just keep walking. A corner gets one chance per playthrough. There is no encounter to fight or action you need to take.

### Motion and mobile performance

The road turns beyond the player’s reach. The camera stays level and the path underfoot stays straight. Turn on Reduce Motion in your device settings before loading the game to disable the twist, the stretching street and the new breathing motion.

Resolution adapts to sustained slow frames and recovers after performance stabilizes. The car mirrors skip scenery outside each view. The street windows reuse a single picture from this playthrough. The game prefers WebP copies of the four Poly Haven surface textures and keeps JPEG fallbacks.

### Scene transitions

The alarm carries the last view from the bus stop into the bedroom. The game holds that frame in GPU memory for the dissolve and releases it afterward. The observation windows use small in-game snapshots that stay on the device. The delayed feeds share two reusable frames. The padded room drops out of the render once the observation door closes behind you.

`wings.js` builds the ward and school from two fixed grids. Each grid drives the walls, navigation, directories and optional chalk route. Evie’s drawing and the pickup bells use the same list of answered calls. A new game clears that list.

`crossing-view.js` projects a second 3D view into the door frame while the door opens. The two cameras share the same lens. The second view follows the first until it fills the screen, then the game releases the previous room. The corridor and indoor street change apparent depth beyond arm’s reach. Walking and collision checks stay in the same coordinates.

`ward-drawings.js` prepares the wall textures during the bus ride on browsers with worker canvas support. Other browsers draw the same markings when the room is built.

The long sight lines and reflected light in [POOLS](https://store.steampowered.com/app/2663530/) and [Anemoiapolis](https://store.steampowered.com/app/1522960/) informed the waiting room. [Superliminal](https://store.steampowered.com/app/1049410/) inspired the use of familiar objects to show a change in perspective. [Frictional Games’ lessons on horror](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/) informed the use of player choices and uncertainty. The rooms and effects are original. No reference screenshots appear in the game.

Other references include [The Exit 8](https://store.steampowered.com/app/2653790/) for the importance of small changes on a familiar route, [I’m on Observation Duty](https://store.steampowered.com/app/1046820/) for surveillance and visual memory, and [Visage](https://store.steampowered.com/app/594330/) for pacing environmental scares.

## Credits

- Evie’s note uses a Latin subset of [Patrick Hand](https://github.com/google/fonts/tree/main/ofl/patrickhand) by Patrick Wagesreiter. See [the SIL Open Font License](HANDWRITING-LICENSE.txt).
- [RoundedBoxGeometry](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/geometries/RoundedBoxGeometry.js) comes from Three.js r169 under [the MIT license](THREE-LICENSE.txt). The local copy imports the bundled Three.js module.

- The [WebXR Input Profiles generic right hand](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets/profiles/generic-hand) is bundled as `right.glb` under the [MIT license](HAND-LICENSE.md). The game poses the fingers, extends the wrist into the sleeve, and mirrors the model for the steering hand.
- [Three.js r169](https://github.com/mrdoob/three.js/tree/r169) is bundled under the MIT license in THREE-LICENSE.txt. The [instancing](https://github.com/mrdoob/three.js/blob/r169/examples/webgl_instancing_performance.html), [hemisphere light](https://github.com/mrdoob/three.js/blob/r169/examples/webgl_lights_hemisphere.html) and [first-person movement](https://github.com/mrdoob/three.js/blob/r169/examples/misc_controls_pointerlock.html) examples informed the rendering and control design.
- [nipplejs](https://github.com/yoannmoinet/nipplejs) provided a reference for joystick behavior. The touch controls use native pointer events.
- Poly Haven [CC0](https://polyhaven.com/license) diffuse maps include [Clean Asphalt](https://polyhaven.com/a/clean_asphalt), [Grass Ground](https://polyhaven.com/a/grass_ground), [White Plaster 02](https://polyhaven.com/a/white_plaster_02), and [Plank Flooring 02](https://polyhaven.com/a/plank_flooring_02).
- The [Three.js car materials](https://github.com/mrdoob/three.js/blob/r169/examples/webgl_materials_car.html) and [sky shader](https://github.com/mrdoob/three.js/blob/r169/examples/jsm/objects/Sky.js) examples informed the lighting. The cars, gauges, glass and ceiling are custom procedural models and shaders. The two door mirrors share a panoramic view. The interior mirror uses a separate view through the rear window, sampled according to the driver’s eye position and the curve of the glass. Both views refresh on lighting changes. The cabin in `cabin.js` uses a shared texture for the instrument faces and console. The sound of the starter, the tachometer and the brightness of the dash follow the same compression cycle.
- The remaining scenery, textures, and Web Audio effects are generated at runtime.

### Audio credits

`dialogue.mp3` contains 25 synthetic lines recorded offline with the Aiden preset from [Qwen3-TTS CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) using the [ONNX community export](https://huggingface.co/onnx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice) (Apache 2.0). The second morning loads six more Aiden lines from `visiting.mp3`, recorded with the same model. Each line has its own acting direction. Only the finished recording ships with the game. `voice.js` lists the timing, levels and captions, and chooses reactions based on the player's experiences.

[footfalls.mp3](footfalls.mp3) is an adapted sound bank distributed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The following recordings were retrieved from the [Minetest Game default sounds](https://github.com/luanti-org/minetest_game/tree/master/mods/default/sounds) and [doors sounds](https://github.com/luanti-org/minetest_game/tree/master/mods/doors/sounds), then trimmed, mixed, filtered, pitch-adjusted and encoded as MP3.

- Mito551, grass, dirt and wood footsteps, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Erdie, [hard footsteps](https://freesound.org/people/Erdie/sounds/41579/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- bennstir, door closing, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- mhtaylor67, [gate opening](https://freesound.org/people/mhtaylor67/sounds/126041/), [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
