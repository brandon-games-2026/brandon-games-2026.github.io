const paths = {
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
    s.total +
    " scrap</div><p>" +
    chassis() +
    " · " +
    s.lv
      .map((l, i) => (l ? names[i] + " " + l : ""))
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
    "<p>Drag anywhere or use WASD / arrows to move. Fire is automatic. Tap to mark for 2.4× damage. Marked kills explode and drop bonus scrap. Fill the gold ring with kills for a blast that clears enemy fire. Dodge red charge lanes and plasma. Move onto a cyan cross for repairs and six seconds of overdrive.</p><p>Tap Upgrade to slow time and install parts. Auto-buy takes the cheapest level first. Switch +1 to MAX to buy in bulk. Every module evolves at level 5.</p><p>Salvage a part at stage 2. Choose your chassis at stage 3. Kill the Drill Lord every fourth stage to advance. Spend recovered cores in the Tech Lab after destruction.</p>" +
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
    "Stage " + s.stage + " · " + Math.floor(s.t) + "s",
    "Paused",
    stats() +
      "<p>" +
      s.dps +
      " DPS · " +
      s.count +
      " / " +
      quota() +
      " stage kills</p><p>Blaster boosts all damage. Arc chains hits. Pulse knocks out groups. Drones fire independently. Hull restores HP and boosts speed and pickup range.</p>" +
      btn("continue", "Resume", "primary") +
      btn("settings", "Settings") +
      btn("home", "Save & exit") +
      btn("end", "Salvage run"),
  );
}
function choose() {
  if (s.choice === "form") {
    let desc = [
      "",
      "Explosive shells · 37% less damage. Charge a radial shrapnel blast.",
      "Rapid twin fire · +45% speed. Charge piercing crossfire.",
      "Five strike drones. Charge a swarm of electric blasts.",
    ];
    show(
      "Stage " + s.stage + " · chassis evolution",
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
              (s.form ? "New plating, +60 hull and +42% base power" : desc[i]) +
              "</small></span>",
            "row",
          ),
        )
        .join(""),
    );
  } else
    show(
      "Stage " + s.stage + " · rare salvage",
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
  if (id.startsWith("form")) {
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
  chord(true);
  resume();
  persist();
}
function action(id) {
  if (stale) return;
  wake();
  tone(420, 270, 0.07, 0.08, "triangle");
  if (id.startsWith("buy") && mode === "play") return buy(+id.slice(-1));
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
    forge: () => setShop(!shopOpen),
    auto: () => {
      s.auto = !s.auto;
      setShop(!s.auto);
      hint(s.auto ? "Auto-buy · lowest cost first" : "Manual upgrades");
      persist();
    },
    multi: () => {
      s.multi = s.multi === 1 ? 100 : 1;
      updateUI();
    },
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
let shopOpen = false;
function setShop(open) {
  shopOpen = open;
  $("tray").hidden = !open;
  $("forge").hidden = open;
  $("forge").setAttribute("aria-expanded", String(open));
  $("hud").classList.toggle("open", open);
  updateUI();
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
      ? "BOSS " + s.stage + bar(boss.hp, boss.max)
      : "STAGE " + s.stage + bar(s.count, quota()),
  );
  html("bank", icon("coin") + num(s.cash));
  let ready = names.filter((_, i) => price(i)[0] <= s.cash).length;
  $("forge").className = s.auto ? "running" : ready ? "ready" : "";
  html(
    "forge",
    icon("upgrade") +
      (s.auto ? "Auto on" : "Upgrade") +
      (ready && !s.auto ? "<b>" + ready + "</b>" : ""),
  );
  let tip =
    s.t < until
      ? note
      : shopOpen
        ? ""
        : !s.moved && s.t < 4
          ? "Drag to move"
          : !s.focused && s.t < 7
            ? "Tap foes for explosive kills"
            : s.crate && s.t < 11
              ? "Collect + for overdrive"
              : "";
  $("tip").textContent = tip;
  if (!shopOpen) return;
  html("multi", s.multi === 1 ? "+1" : "MAX");
  html("autoBuy", "Auto-buy · " + (s.auto ? "On" : "Off"));
  $("autoBuy").classList.toggle("running", !!s.auto);
  let goal =
    s.stage < 3
      ? "EVOLVE AT 3"
      : boss
        ? "DRILL LORD"
        : "BOSS AT " + 4 * (Math.floor(s.stage / 4) + 1);
  html(
    "build",
    "<span>" +
      num(s.dps) +
      " DPS · " +
      s.kills +
      " KILLS</span><span class='ice'>" +
      goal +
      "</span><span>" +
      Math.min(s.count, quota()) +
      " / " +
      quota() +
      "</span>",
  );
  s.lv.forEach((l, i) => {
    let [cost, n] = price(i),
      b = $("mod" + i);
    b.className = cost <= s.cash ? "ready" : "";
    html(
      b.id,
      icon(i) +
        "<small>" +
        (l || "") +
        "</small>" +
        (l >= 5 ? evolved[i] : names[i]) +
        "<b>" +
        (n > 1 ? "×" + n : icon("coin")) +
        " " +
        num(cost) +
        "</b>",
    );
  });
}
$("pause").innerHTML = icon("pause");
$("shop").innerHTML = names
  .map(
    (_, i) => '<button id="mod' + i + '" data-action="buy' + i + '"></button>',
  )
  .join("");
document.addEventListener("click", (e) => {
  let b = e.target.closest("button");
  if (b && !b.disabled) action(b.dataset.action);
});
canvas.onpointerdown = (e) => {
  if (mode !== "play") return;
  if (shopOpen) setShop(false);
  let x = e.clientX,
    y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  let p = { x: s.x + (x - cx) / Z, y: s.y + (y - cy) / Z },
    target = nearest(p, Math.max(34, 28 / Z));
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
  if (mode === "play" && /^[1-5]$/.test(k)) buy(+k - 1);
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
