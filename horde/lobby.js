const $ = (id) => document.getElementById(id);
const sheet = $("sheet");
const broods = [
  {
    name: "Sprout",
    color: "#bbff36",
    hue: 0,
    trait: "Hatch 35% more slimes from portals.",
    palette: ["#f0ff75", "#9af100", "#4ca004"],
  },
  {
    name: "Frost",
    color: "#70eeff",
    hue: 110,
    trait: "Slow knight movement and dashes by 25%.",
    palette: ["#ddffff", "#60e7ff", "#2787e8"],
  },
  {
    name: "Ember",
    color: "#ff915c",
    hue: -72,
    trait: "Deal 40% more damage during a combo.",
    palette: ["#fff59c", "#ff9b35", "#e63720"],
  },
];
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("horde_" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem("horde_" + key, JSON.stringify(value));
  } catch {}
}
let muted = read("mute", false);
function showSound() {
  document.body.classList.toggle("muted", muted);
  document
    .querySelector("nav .audio")
    .setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
  document.querySelector("#pause .audio").textContent = muted
    ? "Sound off"
    : "Sound on";
}
showSound();
for (const button of document.querySelectorAll(".audio"))
  button.onclick = () => {
    muted = !muted;
    save("mute", muted);
    showSound();
  };
function open(title, html) {
  $("content").innerHTML = "<h2>" + title + "</h2>" + html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
$("close").onclick = () => sheet.close();
$("guide").onclick = () => {
  open(
    "How to play",
    `
 <div class="tip"><strong>1 · Draw a loop</strong><br>Drag around the knight and as many slimes as you can. Close the loop to crush him. Lift to recharge your line.</div>
 <div class="tip"><strong>2 · Chain your hits</strong><br>Snap again before the combo fades for up to 5× damage. Catch the gold crown and knight together for double damage and 10 souls.</div>
 <div class="tip"><strong>3 · Grow the horde</strong><br>Loop blue gems to steal souls and pick mutations. Break shields with two loops. Interrupt the final knight’s red shockwave by trapping him before it bursts.</div>
 <div class="tip">Five knights. Each escape costs a heart. Lose all three and the hunt ends.</div>
 <button id="ready" class="action">Choose brood</button>`,
  );
  $("ready").onclick = choose;
};
$("records").onclick = () => {
  const best = read("best", {}),
    life = read("life", 0),
    wins = read("wins", {});
  const rows = [
    ["Biggest snap", best.snap || 0],
    ["Knights crushed", Math.min(5, best.crushed || 0) + " / 5"],
    ["Crowns in one run", best.crowns || 0],
    ["Lifetime souls", life],
  ];
  open(
    "Records",
    rows
      .map(
        ([label, value]) =>
          `<div class="stat">${label}<b>${String(value).replace(/[^0-9, /]/g, "")}</b></div>`,
      )
      .join("") +
      "<p>" +
      (life < 700
        ? "Hive Mind unlocks at 700 souls."
        : life < 1800
          ? "Swarm Tide unlocks at 1,800 souls."
          : "All mutations unlocked!") +
      '</p><strong>Perfect hunts</strong><div class="stat">' +
      broods
        .map(
          (b) =>
            `<span style="color:${b.color}">${b.name} · ${Number(wins[b.name] || 0)}</span>`,
        )
        .join("") +
      "</div>",
  );
};
function choose() {
  open(
    "Pick a brood",
    `<p>Choose your slimes to start the hunt.</p>` +
      broods
        .map(
          (b, i) => `
 <button class="choice" style="--accent:${b.color}" data-index="${i}"><img alt="" src="slime.svg" style="filter:hue-rotate(${b.hue}deg)"><span><b>${b.name}</b>${b.trait}</span></button>`,
        )
        .join(""),
  );
  for (const button of sheet.querySelectorAll(".choice"))
    button.onclick = () => launch(+button.dataset.index);
}
$("play").onclick = choose;
async function launch(index) {
  window.brood = broods[index];
  $("brief").textContent = window.brood.name + " · " + window.brood.trait;
  open("Gathering slimes…", "");
  $("close").hidden = true;
  sheet.oncancel = (e) => e.preventDefault();
  try {
    const { default: startHunt } = await import("./assets/crown.js");
    await startHunt();
  } catch (error) {
    console.error(error);
    document.body.classList.add("home");
    open(
      "Couldn’t load",
      '<p>Reload the page and try again.</p><button class="minor" onclick="location.reload()">Reload</button>',
    );
  }
}
window.beginHunt = () => {
  sheet.close();
  document.body.classList.remove("home");
};
window.finishHunt = (perfect) => {
  if (perfect) {
    const wins = read("wins", {}),
      key = window.brood.name;
    wins[key] = (wins[key] || 0) + 1;
    save("wins", wins);
  }
};
if (new URLSearchParams(location.search).get("bot") === "human") launch(0);
