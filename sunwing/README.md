# Sunwing

Fly a golden bird through a river canyon. Tap the screen, click, press Space, W or the up arrow to flap. Glide between taps. Each pair of pipes cleared earns one point. The gaps narrow and the flight gradually speeds up. Watch for gold bands starting at gate six. These gates rise and fall, so time your flap for the crossing. Your best score and sound setting stay in this browser. Press P to pause or resume.

## Audio

Sound starts with a tap. Clear the center of a gate to hear the extra glass shimmer. Each fifth and tenth gate has its own reward, and a bird answers when you beat a previous best. Wind responds to dives, and the waterfall grows louder on the left as you approach. Tap the speaker to mute.

## GitHub Pages

Upload the extracted files together, keeping `index.html`, `assets/`, `vendor/`, and the JavaScript and CSS files at the same level. This works at the root of your Pages site or in a subdirectory such as `sunwing/`. When adding to an existing site, use a new subdirectory to preserve your home page. No server code, API keys, build step or external asset hosting is needed.

For local testing of the source, run `python3 -m http.server 3000` in this folder and visit http://localhost:3000. Use a recent browser with WebGL 2 and import maps. The separate standalone HTML edition can also run from a local file.

## Global leaderboard

Open **Ranks** on the [live game](https://brandon-games-2026.github.io/sunwing/#leaderboard) to browse worldwide scores. Enter a nickname of up to 16 characters and tap **Join** to publish your name and current best. New personal bests sync automatically. The rest of your flight history stays private. Ties share a rank. Your rank stays visible above the list even if you are outside the top 25.

Tap **Edit** to rename your entry or leave the leaderboard. Leaving deletes your public entry and keeps your local flight stats. A random key saved in the browser lets you manage your entry. Leave before clearing site data or changing devices, since the key cannot be recovered. Names can repeat and scores are reported by the game on the honor system.

The hosted [ranking service](https://sunwing-ranks.levelferry2048.chatgpt.site) accepts browser submissions from the live GitHub Pages origin. Local and separately hosted copies open the live game for rankings. Their local scores stay separate.

## Credits

- The uploaded gameplay clip informed the perspective, obstacles, scenery and pacing. The bird, animation, flight simulation, foliage, canyon geometry, water effects, interface and synthesized audio were created for this project.
- Original pipe and splash effects generated with Sound and edited into a single MP3. Other effects run through the Web Audio API.
- [Forest Slope](https://polyhaven.com/a/forest_slope), Poly Haven, CC0. Filtered panorama for water and pipe reflections.
- [Mossy Rock](https://polyhaven.com/a/mossy_rock) by Rob Tuytel, Poly Haven, CC0. Adapted color and normal maps.
- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Poly Haven, CC0. Panorama resized and color adjusted.
- [Three.js](https://threejs.org/) r175, MIT. Lilita One and Nunito via Fontsource, SIL Open Font License. License files are included in `vendor/`.

## Flight stats

Tap the trophy labeled **Stats** before launch, while paused or after a flight. Overview shows totals and records with a chart of the last ten scores. Run history lists every tracked launch, newest first. Expand a run for details, or choose **Export CSV** to download all the records.

A run begins with the first flap. A zero score still counts. Resuming a paused run continues the same entry. Flight time measures active play. A run closed before a collision appears as **Left early** at its last checkpoint. Perfect rate is the share of cleared gates passed within 0.4 m of the center. Distances and speeds use the game's world units.

Stats are saved in this browser on this device using IndexedDB with a local storage fallback. Clearing site data removes them. Older versions saved only the best score, which carries over. Run history starts with the first flight after the update.
