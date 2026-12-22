const paths = {
  5: "M12 3l3 3 5-1-1 5 3 3-5 2-1 5-5-2-4 3-1-5-4-2 3-4-1-5 5 1zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  6: "M6 14Q11 3 21 3q0 10-11 15zM8 11H4l-2 4 5-1M13 17v4l-4 1 1-5M6 18l-3 3M15 9h1",
  7: "M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M2 12h6m8 0h6M12 2v6m0 8v6",

  upgrade: "M4 12l8-7 8 7M4 19l8-7 8 7",
  play: "M5 2L22 12 5 22Z",
  pause: "M6 4h4v16H6zM15 4h4v16h-4z",
  lab: "M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8",
  book: "M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16",
  mute: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6",
  gear: "M10 2h4l1 3 2 1 3-.4 2 3.4-2 2v2l2 2-2 3.4-3-.4-2 1-1 3h-4l-1-3-2-1-3 .4L2 15l2-2v-2L2 9l2-3.4L7 6l2-1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  core: "M12 2l9 5v10l-9 5-9-5V7zM8 10l4-2 4 2v4l-4 2-4-2z",
  cup: "M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 6 5 6M18 5h4q0 6-5 6M12 15v5M7 21h10",
  coin: "M7 3h10l5 9-5 9H7l-5-9zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  0: "M3 16l5 5 12-12 1-6-6 1zM12 7l5 5M2 22l3-3",
  1: "M14 2L4 14h7l-1 8 10-13h-7z",
  2: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M6 6q-6 6 0 12M18 6q6 6 0 12M2 5l2-2M22 19l-2 2",
  3: "M2 5l6 4h8l6-4-2 9-5 2-3 4-3-4-5-2zM10 12h4",
  4: "M12 2l9 4q0 12-9 16Q3 18 3 6zM12 8v8M8 12h8",
};
function icon(n) {
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (["play", "pause"].includes(n) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[n] +
    '"/></svg>'
  );
}
const btn = (id, title, cls = "") =>
  '<button class="' + cls + '" data-action="' + id + '">' + title + "</button>";
const num = (n) =>
  n >= 1e6
    ? (n / 1e6).toFixed(1) + "M"
    : n >= 10000
      ? (n / 1000).toFixed(1) + "K"
      : n;
const chassis = () => forms[s.form] + (s.rank > 1 ? " MK " + s.rank : "");
function home() {
  mode = "home";
  $("home").hidden = false;
  $("hud").hidden = $("overlay").hidden = true;
  $("tools").innerHTML =
    btn("sound", icon(save.sound ? "sound" : "mute")) +
    btn("settings", icon("gear"));
  $("tools").children[0].ariaLabel = "Sound";
  $("tools").children[1].ariaLabel = "Settings";
  $("menu").innerHTML =
    btn(
      s && save.run ? "continue" : "new",
      icon("play") + (save.run ? "Continue" : "Start run"),
      "primary",
    ) +
    btn("lab", icon("lab") + "Tech lab") +
    btn("help", icon("book") + "How to play");
  $("records").innerHTML =
    icon("cup") +
    "<small>Best stage</small>" +
    String(save.best).padStart(2, "0") +
    "<em></em>" +
    icon("core") +
    "<small>Data cores</small>" +
    save.cores;
  document.querySelectorAll(".ember").forEach((e) => e.remove());
  if (!save.reduced)
    for (let i = 0; i < 38; i++) {
      let e = document.createElement("i");
      e.className = "ember";
      e.style.cssText =
        "left:" +
        R() * 94 +
        "%;bottom:" +
        R() * 32 +
        "%;animation-delay:-" +
        R() * 6 +
        "s";
      $("home").appendChild(e);
    }
}
function show(tag, title, content) {
  mode = "panel";
  resetInput();
  $("overlay").hidden = false;
  $("overlay").innerHTML =
    '<article><div class="tag">' +
    tag +
    "</div><h2>" +
    title +
    "</h2>" +
    content +
    "</article>";
}
function stats() {
  return (
    '<div class="row"><span>Stage ' +
    s.stage +
    "</span><span>" +
    s.kills +
    " kills</span>" +
    s.bosses +
    " bosses</div><p>" +
    chassis() +
    " · " +
    s.lv
      .map((l, i) => (l ? (l >= 5 ? evolved[i] : names[i]) + " " + l : ""))
      .filter(Boolean)
      .join(" / ") +
    "<br>" +
    s.parts.map((i) => parts[i]).join(" · ") +
    "</p>"
  );
}
function lab() {
  show(
    save.cores + " data cores available",
    "Tech lab",
    "<p>Permanent upgrades for every new Mite.</p>" +
      tech
        .map((n, i) => {
          let l = save.tech[i],
            p = (l + 1) * (i >= 3 ? 3 : 1);
          return btn(
            "tech" + i,
            icon(i) +
              "<span>" +
              n +
              " " +
              (l ? "· " + l : "") +
              "<small>" +
              details[i] +
              "</small></span><b>" +
              (l >= (i >= 3 ? 1 : 8) ? "MAX" : p + " ◆") +
              "</b>",
            "row",
          );
        })
        .join("") +
      btn(
        save.run ? "continue" : "new",
        save.run ? "Continue run" : "Start run",
        "primary",
      ) +
      btn("home", "Main menu"),
  );
  document
    .querySelectorAll("[data-action^=tech]")
    .forEach(
      (e, i) =>
        (e.disabled =
          e.innerText.includes("MAX") ||
          save.cores < (1 + save.tech[i]) * (i >= 3 ? 3 : 1)),
    );
}
function help() {
  show(
    "Field manual",
    "How to play",
    "<p>Drag to steer your cutter. Stop to aim at the nearest threat. Lead crowds into red strike zones and get out before impact. Fire is automatic. Tap a machine to mark it for 2.4× damage. Marked kills explode, give 50% more XP and charge the gold ring faster.</p><p>Kills level you up automatically. Choose one upgrade every three levels. Your chassis changes at level 9. A weapon evolves at rank 5.</p><p>Fight through 32-second waves. Every third wave brings a boss. Destroy it for a full repair, a choice of rare parts and three extra data cores at run end.</p>" +
      btn("home", "Got it", "primary"),
  );
}
function settings() {
  show(
    "System",
    "Settings",
    ["sound", "music", "reduced"]
      .map((k, i) =>
        btn(
          k + "Opt",
          ["Audio", "Music", "Reduced effects"][i] +
            "<b>" +
            (save[k] ? "ON" : "OFF") +
            "</b>",
          "row",
        ),
      )
      .join("") + btn($("home").hidden ? "pause" : "home", "Back", "primary"),
  );
}
function pause() {
  if (!save.run || s.choice) return;
  persist();
  show(
    zones[zone()] + " · Wave " + s.stage + " · " + Math.floor(s.t) + "s",
    "Paused",
    stats() +
      "<p>" +
      s.dps +
      " DPS · " +
      "Level " +
      s.level +
      " · next choice at " +
      3 * (Math.floor(s.level / 3) + 1) +
      "</p><p>Collect the cyan cross for repair and overdrive. A full gold ring triggers a blast that clears nearby enemy fire.</p>" +
      btn("continue", "Resume", "primary") +
      btn("settings", "Settings") +
      btn("home", "Save & exit") +
      btn("end", "Salvage run"),
  );
}
const gearColor = [
  "#52ecff",
  "#ce8bff",
  "#66c6ff",
  "#ffcc55",
  "#79ed80",
  "#93fbfe",
  "#ff8850",
  "#ff75e6",
];
const pair = [3, 5, 4, 0, 2, 1, 7, 6];
const combo = [
  "Stingers fire a dart with every cut.",
  "Saw hits chain lightning.",
  "Frozen enemies are thrown back.",
  "Each cut fires a dart.",
  "Frost pulse knocks packs back.",
  "Blade hits conduct lightning.",
  "Mines fire six shells.",
  "Mines fire six shells.",
];
const ranks = [
  [
    "Sweep a plasma blade in your direction of travel.",
    "Add a second slash behind you.",
    "Launch a bolt with every cut.",
    "Launch a fan of three bolts.",
    "Slash in four directions at once.",
  ],
  [
    "Chain a violet bolt through four enemies.",
    "Jump to two more enemies per bolt.",
    "Longer arcs reach the next pack.",
    "Chain through up to ten enemies.",
    "Split off extra bolts as lightning jumps.",
  ],
  [
    "Freeze the crowd around you in a cold snap.",
    "Widen the freeze and hold enemies longer.",
    "Leave a frost patch after each pulse.",
    "Freeze a wider circle for 1.4 seconds.",
    "Cast twelve ice shards in every direction.",
  ],
  [
    "Send a wasp through a pack and back again.",
    "Deploy a second diving wasp.",
    "Wasp strikes leave a burning sting.",
    "Launch four wasps with faster recall.",
    "Double the swarm. Hits explode.",
  ],
  [
    "Counter hits with a thorn blast. +35 hull and repair.",
    "Grow a larger thorn field. Repair 72 HP.",
    "Fire eight spikes when hit. +35 hull.",
    "Extend thorn stuns. +35 hull.",
    "Block one hit every six seconds.",
  ],
  [
    "Two orbiting blades shred close packs.",
    "A third saw closes gaps in the ring.",
    "Spin four blades faster around your hull.",
    "Add a fifth blade and increase cutting speed.",
    "Split blades into inner and outer orbits.",
  ],
  [
    "Two homing rockets hunt elites first.",
    "Launch three rockets per salvo.",
    "Hunt four targets in one salvo.",
    "Fire five rockets in faster volleys.",
    "Every warhead bursts into five shards.",
  ],
  [
    "Leave a trap that pulls enemies in, then blows.",
    "Tighter spacing and a wider blast.",
    "Plant a second trap off your flank.",
    "Drop mines faster with a larger blast.",
    "Freeze an entire pack after detonation.",
  ],
];
function describe(i, rank) {
  if (i === 0 && rank === 2 && s.form === 2)
    return "Shoot a bolt behind you with each cut.";
  return (
    ranks[i][rank - 1] ||
    [
      "Cut faster and farther.",
      "Chain to more targets.",
      "Widen your frost field.",
      "Increase sting damage.",
      "Grow thorns and restore 72 HP.",
      "Spin faster and shred armor.",
      "Launch volleys faster.",
      "Deploy wider blasts.",
    ][i]
  );
}
function choose() {
  const c = s.choice;
  if (c.type) {
    const boss = c.type !== "upgrade",
      relic = c.type === "relic";
    const rows = c.options
      .map((i) => {
        const rank = s.lv[i] + (boss ? 2 : 1),
          evo = !relic && s.lv[i] < 5 && rank >= 5;
        const item = relic ? [6, 1, 4, 0, 5, 2][i] : i;
        const link = !relic && !s.lv[i] && s.lv[pair[i]] > 0;
        const badge = relic
          ? "RELIC"
          : evo
            ? "EVOLVE"
            : !s.lv[i]
              ? "NEW"
              : "RANK " + rank;
        const title = relic ? parts[i] : rank >= 5 ? evolved[i] : names[i];
        const line = relic ? perks[i] : describe(i, evo ? 5 : rank);
        return (
          '<button data-action="pick' +
          i +
          '" class="reward row' +
          (evo ? " apex" : "") +
          '" style="--ink:' +
          gearColor[item] +
          '"><img src="assets/gear' +
          item +
          '.webp" alt=""><span><strong>' +
          title +
          "<b>" +
          badge +
          "</b></strong><small>" +
          line +
          "</small>" +
          (link ? "<em>" + combo[i] + "</em>" : "") +
          "</span></button>"
        );
      })
      .join("");
    show(
      boss ? s.prize + " destroyed" : "Level " + s.level + " · choose one",
      boss ? "Boss cache" : "Install a module",
      (boss
        ? '<p class="gold"><img alt="" class="treasure" src="assets/gear8.webp"> Full repair · +3 cores at run end</p>'
        : "") + rows,
    );
    return;
  }
  if (s.choice === "form") {
    let desc = [
      "",
      "Armored siege frame. Each cut blasts the ground ahead. Take 37% less damage.",
      "Cut forward and back at high speed. Move 45% faster.",
      "Five attack wasps pierce crowds on the way out and back.",
    ];
    show(
      "Level " + s.level + " · chassis evolution",
      s.form ? "Ascend again" : "Choose a chassis",
      (s.form ? [s.form] : [1, 2, 3])
        .map((i) =>
          btn(
            "form" + i,
            '<img src="assets/' +
              i +
              '.webp"><span>' +
              forms[i] +
              (s.form ? " MK " + (s.rank + 1) : "") +
              "<small>" +
              (s.form
                ? (s.rank === 1
                    ? [
                        "",
                        "Aftershocks blast a lane beyond each cut.",
                        "Leave a delayed slash in your wake.",
                        "Each returning wasp launches a bolt.",
                      ]
                    : [
                        "",
                        "Tear open a second aftershock farther out.",
                        "Echo cuts strike in both directions.",
                        "Each wasp fires twin bolts on return.",
                      ])[i] + " +60 hull."
                : desc[i]) +
              "</small></span>",
            "row",
          ),
        )
        .join(""),
    );
  } else
    show(
      "Wave " + s.stage + " · rare salvage",
      "Install one part",
      s.choice
        .map((i) =>
          btn(
            "part" + i,
            icon([0, 1, 4, 2, 3, "core"][i]) +
              "<span>" +
              parts[i] +
              "<small>" +
              perks[i] +
              "</small></span>",
            "row",
          ),
        )
        .join(""),
    );
}
function pick(id) {
  let i = +id.slice(-1);
  if (!s.choice) return;
  if (id.startsWith("pick")) {
    const c = s.choice;
    if (!c.options?.includes(i)) return;
    if (c.type === "relic") {
      s.parts.push(i);
      hint(parts[i] + " installed");
    } else {
      install(i);
      if (c.type === "bonus") install(i);
      hint((s.lv[i] >= 5 ? evolved[i] : names[i]) + " · rank " + s.lv[i]);
    }
    if (c.type !== "upgrade") s.prize = null;
    ring(s, 110, cyan);
  } else if (id.startsWith("form")) {
    s.form = i;
    s.rank++;
    s.max += 60;
    s.hp = s.max;
    s.assembly = 1;
    s.banner = chassis() + " online";
    s.bannerT = 2.1;
    shake = 11;
    freeze = 0.09;
    area(s, 440, power() * 5, cyan);
    ring(s, 290, gold);
    sparks(s, cyan, 48);
  } else {
    s.parts.push(i);
    hint(parts[i] + " installed");
    ring(s, 120, cyan);
  }
  s.choice = null;
  s.draftAfter = s.t + 5;
  s.hurt = Math.max(0.65, s.hurt);
  chord(!id.startsWith("pick") || s.lv[i] === 5);
  resume();
  persist();
}
function action(id) {
  if (stale) return;
  wake();
  tone(420, 270, 0.07, 0.08, "triangle");
  if (id.startsWith("pick")) return pick(id);
  if (id.startsWith("form") || id.startsWith("part")) return pick(id);
  if (id.startsWith("tech")) {
    let i = +id.slice(-1),
      cost = (1 + save.tech[i]) * (i >= 3 ? 3 : 1);
    if (save.cores >= cost && save.tech[i] < (i >= 3 ? 1 : 8)) {
      save.cores -= cost;
      save.tech[i]++;
      persist();
      lab();
      chord(true);
      document.querySelector('[data-action="' + id + '"]').style.borderColor =
        cyan;
    }
    return;
  }
  if (id.endsWith("Opt") || id === "sound") {
    let k = id.replace("Opt", "");
    save[k] = !save[k];
    persist();
    wake();
    if (id === "sound") home();
    else settings();
    return;
  }
  let actions = {
    home,
    new: () => {
      until = 0;
      fx = [];
      explosions = [];
      start();
    },
    continue: resume,
    lab,
    help,
    pause,
    settings,
    end: () =>
      show(
        "Recover data cores",
        "End this run?",
        btn("die", "Salvage & rebuild", "primary") + btn("continue", "Resume"),
      ),
    die,
  };
  actions[id]?.();
}
let note = "",
  until = 0;
function hint(str) {
  note = str;
  until = s.t + 2;
}
function html(id, str) {
  let e = $(id);
  if (e.cache !== str) {
    e.cache = str;
    e.innerHTML = str;
  }
}
function updateUI() {
  const bar = (value, max) =>
    '<div class="track"><i style="width:' +
    Math.min(100, (100 * value) / max) +
    '%"></i></div>';
  let boss = s.enemy.find((e) => e.k === 8 && e.hp > 0);
  $("unit").classList.toggle("danger", s.hp < s.max * 0.3);
  $("stage").classList.toggle("danger", !!boss);
  html(
    "unit",
    icon(4) + "<span>" + Math.max(0, s.hp) + " HP</span>" + bar(s.hp, s.max),
  );
  html(
    "stage",
    boss
      ? (s.stageTime > 15
          ? "EXPOSED"
          : boss.queen
            ? "KILN QUEEN"
            : "DRILL LORD") + bar(boss.hp, boss.max)
      : Math.floor(s.t / 60) +
          ":" +
          String(Math.floor(s.t % 60)).padStart(2, "0") +
          " · W" +
          s.stage +
          bar(s.stageTime, stageDuration),
  );
  html("bank", "LV " + s.level + bar(s.xp, nextLevel()));
  $("tip").textContent =
    s.t < until
      ? note
      : !s.moved && s.t < 3
        ? "Drag to steer your blade"
        : !s.focused && s.t < 5
          ? "Tap a threat to focus fire"
          : "";
}
$("pause").innerHTML = icon("pause");
document.addEventListener("click", (e) => {
  let b = e.target.closest("button");
  if (b && !b.disabled) action(b.dataset.action);
});
canvas.onpointerdown = (e) => {
  if (mode !== "play") return;

  let x = e.clientX,
    y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  let p = { x: s.x + (x - cx) / Z, y: s.y + (y - cy) / Z },
    target =
      s.enemy.find(
        (b) => b.k === 8 && b.hp > 0 && squared(p, b) < (b.r * 1.3) ** 2,
      ) || nearest(p, Math.max(34, 28 / Z));
  if (!target) target = s.enemy.find((b) => dist(p, b) < b.r * 1.5);
  if (target) focus(target);
  if (!stick) stick = { id: e.pointerId, x, y, ox: x, oy: y };
};
canvas.onpointermove = (e) => {
  if (stick?.id !== e.pointerId) return;
  stick.x = e.clientX;
  stick.y = e.clientY;
  let dx = stick.x - stick.ox,
    dy = stick.y - stick.oy,
    d = Math.hypot(dx, dy);
  if (d > 6) stick.moved = true;
  // Keep the center near the thumb so a long drag can reverse immediately.
  if (d > 44) {
    stick.ox = stick.x - (44 * dx) / d;
    stick.oy = stick.y - (44 * dy) / d;
  }
};
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => {
      if (stick?.id === e.pointerId) stick = null;
    };
document.onkeydown = (e) => {
  let k = e.key.toLowerCase();
  keys[k] = true;
  if (k === "escape" && !e.repeat && mode === "play") pause();
  if (s?.choice?.type && /^[1-3]$/.test(k) && !e.repeat)
    document.querySelectorAll(".reward")[+k - 1]?.click();
};
document.onkeyup = (e) => (keys[e.key.toLowerCase()] = false);
window.onblur = () => {
  resetInput();
  if (mode === "play") pause();
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    if (mode === "play") pause();
    ac?.suspend();
  } else if (ac) wake();
};
window.onpagehide = () => {
  if (save.run) persist();
};
document.oncontextmenu = (e) => e.preventDefault();
// Worn enamel wordmark
let mask = document.createElement("canvas");
mask.width = 900;
mask.height = 330;
let ctx = mask.getContext("2d");
ctx.fillRect(0, 0, 900, 330);
ctx.globalCompositeOperation = "destination-out";
for (let i = 0; i < 7000; i++) {
  ctx.globalAlpha = R() * 0.8;
  ctx.fillRect(R() * 900, R() * 330, 1 + R() ** 6 * 7, R() * 2.4);
}
document.querySelector("h1").style.maskImage = "url(" + mask.toDataURL() + ")";
home();
