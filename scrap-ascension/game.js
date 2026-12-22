const $ = (id) => document.getElementById(id),
  TAU = 2 * Math.PI,
  R = Math.random,
  squared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
  dist = (a, b) => Math.sqrt(squared(a, b));
const cyan = "#54f4ff",
  gold = "#ffb421",
  red = "#ff4e48",
  violet = "#cd87ff";
const forms = ["Mite", "Titan", "Wraith", "Hive"],
  names = [
    "Plasma cutter",
    "Tesla coil",
    "Frost pulse",
    "Stingers",
    "Briar hull",
    "Saw ring",
    "Salvo",
    "Gravity mine",
  ];
const evolved = [
  "Crosscut",
  "Storm fork",
  "Ice nova",
  "Hornet swarm",
  "Aegis",
  "Twin orbit",
  "Starburst",
  "Singularity",
];
const parts = [
  "Blast cells",
  "Flux coils",
  "Repair gel",
  "Reactor",
  "Shrapnel",
  "Cryo mesh",
];
const perks = [
  "Kills explode for 55% damage",
  "Every 10 kills triggers a shockwave",
  "Restore 2 HP per 20 kills",
  "+35% to all damage",
  "Shockwaves fire six shards",
  "Slow all hostiles by 20%",
];
const tech = [
  "Hot start",
  "Reinforced hull",
  "Reclaimer",
  "Drone bay",
  "Arc starter",
];
const details = [
  "+35% base damage",
  "+35 starting HP",
  "+10% XP from every kill",
  "Start with a drone",
  "Start with chain lightning",
];
const key = "scrap-ascension:v1";
let save = {
  v: 1,
  sound: true,
  music: true,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  cores: 0,
  best: 0,
  tech: [0, 0, 0, 0, 0],
  run: null,
  runs: 0,
};
try {
  let data = JSON.parse(localStorage.getItem(key));
  if (data?.v === 1) Object.assign(save, data);
} catch {
  $("warning").hidden = false;
}
let revision = save.revision || 0,
  stale = false;
let s = save.run,
  mode = "home",
  fx = [],
  keys = {},
  stick = null,
  shake = 0,
  freeze = 0,
  lastSave = 0,
  uiTime = 0;
function persist() {
  if (stale) return;
  try {
    let current = JSON.parse(localStorage.getItem(key));
    if (current && ((current.revision || 0) !== revision || current.v !== 1)) {
      stale = true;
      mode = "stale";
      $("warning").textContent = "Newer save detected. Reload to use it.";
      $("warning").hidden = false;
      return;
    }
    save.revision = revision + 1;
    localStorage.setItem(key, JSON.stringify(save));
    revision++;
  } catch {
    $("warning").hidden = false;
  }
}
function start() {
  let hp = 105 + save.tech[1] * 35;
  s = save.run = {
    x: 0,
    y: 0,
    hp,
    max: hp,
    t: 0,
    kills: 0,
    level: 1,
    xp: 0,
    bosses: 0,
    stageTime: 0,
    nextRush: 6,

    stage: 1,
    count: 0,
    boss: false,
    lv: [1, save.tech[4], 0, save.tech[3], 0],
    parts: [],
    form: 0,
    rank: 0,
    enemy: [],

    bullets: [],
    spawn: 0.6,
    shot: 0.45,
    pulse: 1,
    orb: 0.6,
    hurt: 0,

    energy: 0,
    mark: 0,
    id: 0,

    combo: 0,
    chain: 0,
    choice: null,
    burst: 0,
    face: 1,
    dps: 0,
    damage: 0,
    sec: 0,
    charge: 0,
    lock: 0,
  };
  for (let i = 0; i < 18; i++) spawn(4, 101 + i * 16, i * 2.4);
  // A loose outer cordon is already closing when the Mite boots.
  for (let i = 0; i < 64; i++) swarmer(232 + (i % 5) * 42, i * 2.4);
  s.packAt = 0.5;
  resume();
  chord();
  persist();
}
function resetInput() {
  keys = {};
  stick = null;
}
function resume() {
  mode = "play";
  resetInput();
  uiTime = lastSave = 0;
  $("home").hidden = $("overlay").hidden = true;
  $("hud").hidden = false;
  prepareRun();
  updateUI();
  if (s.choice) choose();
}
function die() {
  if (!save.run) return;
  let reward = Number(s.kills >= 5) + Math.floor(s.kills / 250) + 3 * s.bosses;
  save.cores += reward;
  save.runs++;
  save.best = Math.max(save.best, s.stage);
  save.run = null;
  persist();
  tone(330, 25, 1, 0.45, "triangle");
  tone(700, 100, 0.8, 0.42, "noise");
  show(
    "Core recovered",
    "+" + reward + " data cores",
    "<p>1 at 5 kills · +1 per 250 kills · +3 per boss</p>" +
      stats() +
      btn("lab", "Tech lab", "primary") +
      btn("new", "Rebuild Mite") +
      btn("home", "Main menu"),
  );
}
const has = (i) => s.parts.includes(i);
const stageDuration = 32;
const bosses = ["Drill Lord", "Kiln Queen"];
const bossName = () =>
  bosses[Math.max(0, Math.floor(s.stage / 3) - 1) % bosses.length];
const nextLevel = () =>
  Math.ceil(5 + 2.35 * s.level + 0.123 * s.level * s.level);
function power() {
  return (
    16 *
    (1 + 0.051 * (s.level - 1)) *
    (1 + save.tech[0] * 0.35) *
    (has(3) ? 1.35 : 1) *
    (1 + s.rank * 0.36) *
    (s.boost > 0 ? 1.65 : 1)
  );
}
function prepareRun() {
  if (!s.level) {
    // Keep old equipment and unsettled choices. Roll any unspent balance into experience.
    s.level = Math.max(1, Math.floor(Math.sqrt(s.kills)) + 1, s.rank * 9);
    s.xp = Math.min(nextLevel() - 1, Math.floor((s.cash || 0) / 2));
    s.bosses = 0;
    s.stageTime = 0;
    s.stage = 1 + Math.floor(s.t / stageDuration);
    s.boss = s.enemy.some((e) => e.k === 8);
    s.nextRush = s.t + 3;
    delete s.loot;
    delete s.auto;
    delete s.cash;
    delete s.total;
  }
  while (s.lv.length < names.length) s.lv.push(0);
  s.strikes ??= [];
  s.nextStrike ??= s.t + 18;
  s.mines ??= [];
  s.missiles ??= [];
  s.mine ??= 0;
  s.rocket ??= 0;
  s.spin ??= 0;
  s.heading ??= 0;
  s.wasps ??= [];
  s.zap ??= 0;
  s.arrival ??= 0;
  s.faults ??= [];
}
function install(i) {
  s.lv[i]++;
  if (i === 4) {
    s.max += 35;
    s.hp = Math.min(s.max, s.hp + 72);
  }
  if (i === 1) s.zap = 0;
  if (i === 2) s.pulse = 0;
  if (i === 3) s.orb = 0;
  if (i === 6) s.rocket = 0;
  if (i === 7) s.mine = 0;
  s.shot = 0;
  if (s.lv[i] === 5) {
    s.banner = evolved[i] + " online";
    s.bannerT = 1.65;
    ring(s, 240, gold);
  }
}
function sample(pool, n = 3) {
  const out = [];
  while (out.length < n && pool.length)
    out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
function offer(choice) {
  s.choice = choice;
  updateUI();
  choose();
  persist();
}
function advance() {
  // Resolve boss spoils before any queued level-ups. Every third level grants a draft.
  if (s.prize) {
    let eligible = parts.map((_, i) => i).filter((i) => !has(i));
    let rewards = sample(eligible);
    if (!rewards.length) rewards = sample(names.map((_, i) => i));
    offer({ type: eligible.length ? "relic" : "bonus", options: rewards });
    return;
  }
  if (s.t < (s.draftAfter || 0)) return;
  while (s.xp >= nextLevel()) {
    s.xp -= nextLevel();
    s.level++;
    s.hp = Math.min(s.max, s.hp + 2);
    tone(420, 840, 0.22, 0.115, "triangle");
    if (s.level % 3 !== 0) continue;
    chord();
    if (s.rank < 3 && s.level >= [9, 21, 36][s.rank]) {
      offer("form");
      return;
    }
    let pool = names.map((_, i) => i);
    if (s.level === 3) {
      // Offer one lane control, one hunter and one crowd control weapon.
      const options = [
        [5, 7],
        [1, 3],
        [2, 6],
      ].map(
        (group) =>
          sample(
            group.filter((i) => !s.lv[i]),
            1,
          )[0] ?? sample(group, 1)[0],
      );
      offer({ type: "upgrade", options: sample(options) });
      return;
    }
    pool = pool.filter((i) => s.lv[i] < 8);
    if (pool.length < 3) pool = [0, 1, 4];
    let owned = pool.filter((i) => s.lv[i] > 0 && s.lv[i] < 5);
    // A nearly evolved weapon deserves a way to finish the build.
    const ready = owned.filter((i) => s.lv[i] === 4);
    const first = sample(ready.length ? ready : owned, 1);
    let cards = first.concat(
      sample(
        pool.filter((i) => !first.includes(i)),
        3 - first.length,
      ),
    );
    if (s.hp < s.max * 0.35 && !cards.includes(4) && s.lv[4] < 8) cards[2] = 4;
    offer({ type: "upgrade", options: cards });
    return;
  }
}
// Reinforcements enter from the edges, even along the long axis of a phone.
// The initial approach is faster so a tall viewport doesn't delay a wave.
function approach(e, r, a) {
  const x = Math.cos(a),
    y = Math.sin(a) * 0.92;
  const edge =
    typeof Z === "number"
      ? Math.min((cx / Z + 30) / Math.abs(x), (cy / Z + 30) / Math.abs(y))
      : r;
  const radius = Math.max(r, Math.min(1000, edge));
  e.x = s.x + radius * x;
  e.y = s.y + radius * y;
  e.entry = radius - r;
}
function spawn(k, r = 430, a = R() * TAU, elite = false) {
  let tier = s.stage - 1;
  let hp =
    (k === 8
      ? 1260 * (1 + 0.62 * (s.stage - 3) + 0.17 * (s.stage - 3) ** 2)
      : [14, 11, 24, 52][k - 4] *
        (1 +
          0.37 * tier +
          0.052 * tier ** 2 +
          0.078 * Math.max(0, tier - 5) ** 3)) * (elite ? 3.5 : 1);
  let e = {
    x: s.x + Math.cos(a) * r,
    y: s.y + Math.sin(a) * r * 0.92,
    k,
    id: ++s.id,
    hp,
    max: hp,
    r: [13, 12, 17, 24, 52][k - 4] * (elite ? 1.4 : 1),
    speed:
      [35, 87, 36, 43, 57][k - 4] *
      (1 + Math.min(1.85, tier * 0.085)) *
      (0.8 + R() * 0.4),
    cd: 1 + R(),
    flash: 0,
    elite,
  };
  if (r >= 355 && s.t > 0) approach(e, r, a);
  s.enemy.push(e);
  return e;
}
const zones = ["The Boneyard", "Cinder Works", "The Hollow Choir", "Frostline"];
function zone() {
  return Math.floor((s.stage - 1) / 3) % 4;
}
function phase() {
  // A measured opening, two crescendos and a short breath between sectors.
  let t = s.stageTime;
  if (s.stage % 3 === 0 && s.enemy.some((e) => e.k === 8)) return 3;
  return t < 6 ? 0 : t < 15 ? 1 : t < 19 ? 0 : t < 29 ? 2 : 0;
}
// Light crawlers fill the space between specialist attacks. They count for
// combos and cores, but carry less XP to keep drafts from interrupting a surge.
const hordeLimit = 580;
function swarmer(radius, angle) {
  const e = spawn(4, radius, angle);
  e.light = true;
  e.hp = e.max = Math.ceil(e.hp * 0.55);
  e.r = 9.5;
  e.speed *= 0.94;
  return e;
}
function reinforce(st, pace) {
  if (s.t < (s.packAt || 0)) return;
  const surge = pace === 2;
  const interval = pace === 0 ? 2.4 : surge ? 1.45 : 1.95;
  s.packAt = s.t + interval;
  // Rotate pressure around the player. Each group occupies an arc with a
  // clear escape lane instead of being scattered over the entire perimeter.
  const a = (s.packAngle =
    ((s.packAngle ?? R() * TAU) + 2.38 + R() * 0.55) % TAU);
  const columns = Math.min(24, 10 + st * 2 + (surge ? 5 : 0));
  const rows = pace === 0 ? 2 : surge ? 4 : 3;
  const room = hordeLimit - 52 - s.enemy.length;
  for (let j = 0; j < Math.min(room, rows * columns); j++) {
    const row = Math.floor(j / columns);
    const angle = a + ((j % columns) - columns * 0.5 + (row % 2) * 0.5) * 0.063;
    const e = swarmer(360 + row * 22 + R() * 10, angle);
    if (surge) e.speed *= 1.23;
  }
}
function wave() {
  if (
    s.stageTime >= stageDuration &&
    !s.enemy.some((e) => e.k === 8 && e.hp > 0)
  ) {
    s.stageTime = 0;
    s.stage++;
    s.boss = false;
    s.count = 0;
    if (s.stage % 3 === 1) {
      s.banner = zones[zone()];
      s.bannerT = 2.4;
      s.arrival = s.t;
      chord(true);
    }
    s.hp = Math.min(s.max, s.hp + 8);
  }
  const st = s.stage;
  if (st % 3 === 0 && !s.boss) {
    let e = spawn(8, 300, -1.17);
    e.queen = st % 6 === 0;
    s.boss = true;
    s.banner = bossName();
    s.bannerT = 1.8;
    tone(110, 28, 1, 0.44, "triangle");
  }
  const pace = phase();
  reinforce(st, pace);
  if (s.enemy.length >= hordeLimit) {
    s.spawn = Math.max(0, s.spawn);
    return;
  }
  if (s.t >= s.nextRush) {
    s.nextRush = s.t + 9 + R() * 4;
    let a = R() * TAU,
      kind = (s.rushIndex = (s.rushIndex || 0) + 1) % 3;
    let n = Math.min(hordeLimit - s.enemy.length, 65, 17 + st * 4);
    for (let j = 0; j < n; j++) {
      if (kind === 1) {
        const e = spawn(4, 375 + (j % 3) * 27, a + (j / n) * 5.05);
        e.speed *= 1.4;
      } else if (kind === 2) {
        // Passing flocks cross the whole field. Slip through the break in formation.
        if (j % 10 < 2) continue;
        let e = spawn(5, 400, a),
          off = (j - n * 0.5) * 16;
        e.x += Math.sin(a) * off;
        e.y -= Math.cos(a) * off;
        e.raid = a + Math.PI;
        e.speed = 160 + st * 4;
        e.exit = s.t + 6;
      } else {
        let e = spawn(
          j % 8 === 0 ? 7 : 4,
          370 + (j % 4) * 22,
          a + (j / n - 0.5) * 1.55,
        );
        e.speed *= 1.52;
      }
    }
  }
  if (s.spawn > 0 || s.enemy.length >= hordeLimit) return;
  let rate = Math.min(35, 4.5 + st * 1.85) * [0.56, 1.2, 1.85, 0.98][pace];
  let count = Math.min(hordeLimit - s.enemy.length, st <= 2 ? 2 : 4);
  s.spawn += count / rate;
  let base = R() * TAU;
  for (let j = 0; j < count; j++) {
    // Cinder has more charging crushers, the Choir fields gunners,
    // Frostline sends fast flanking packs.
    const district = zone(),
      armor = district === 1 ? 0.078 : 0.046;
    let u = R(),
      k =
        st >= 2 && u < armor
          ? 7
          : st >= 2 && u < armor + (district === 2 ? 0.052 : 0.027)
            ? 6
            : s.t > 14 && u < (district === 3 ? 0.36 : 0.19)
              ? 5
              : 4;
    spawn(
      k,
      355 + 105 * R(),
      base + j * (pace === 2 ? 0.18 : 2.4),
      st >= 2 && R() < 0.024,
    );
  }
}
function effect(kind, p, c, life, data = {}) {
  if (kind === "spark" && fx.length > 160) return;
  if (kind === "number" && !data.crit && fx.length > 265) return;
  if (fx.length < 360)
    fx.push({ kind, x: p.x, y: p.y, c, t: life, life, ...data });
}
function ring(p, r, c) {
  effect("ring", p, c, 0.38, { r });
}
function sparks(p, c, n) {
  if (fx.length > 160) return;
  if (p.light) n = 2;
  for (let i = 0; i < (save.reduced ? 2 : n); i++) {
    let a = R() * TAU,
      v = 50 + R() * 210;
    effect("spark", p, c, 0.15 + R() * 0.34, {
      vx: v * Math.cos(a),
      vy: v * Math.sin(a),
      chip: i % 4 === 2,
    });
  }
}
function beam(a, b, c, arc = false) {
  effect("beam", a, c, 0.14, { tx: b.x, ty: b.y, arc });
}
function nearest(p, range, exclude) {
  let found;
  for (let e of s.enemy) {
    if (e.hp <= 0 || exclude?.has(e.id)) continue;
    let d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < range * range) {
      range = Math.sqrt(d);
      found = e;
    }
  }
  return found;
}
let explosions = [];
function hit(e, d, c = cyan) {
  if (e.hp <= 0) return;
  let crit = e.id === s.mark;
  // Extended boss fights expose the reactor. They cannot stall a low single-target build.
  if (e.k === 8 && s.stageTime > 15)
    d *= 1 + Math.min(4, (s.stageTime - 15) * 0.15);
  d = Math.ceil(d * (crit ? 2.4 : 1));
  s.damage += d;
  e.hp -= d;
  e.flash = 0.11;
  if (crit || s.t >= (e.nextNumber || 0)) {
    effect("number", e, crit ? gold : c, 0.43, {
      n: d + (e.pending || 0),
      crit,
      dx: R() * 22 - 11,
    });
    e.nextNumber = s.t + 0.16;
    e.pending = 0;
  } else e.pending = (e.pending || 0) + d;
  if (e.hp > 0) {
    if (e.k < 7) {
      let k = crit ? 10 : 3,
        a = Math.atan2(e.y - s.y, e.x - s.x);
      e.x += Math.cos(a) * k;
      e.y += Math.sin(a) * k;
    }
    sparks(e, c, 4);
    return;
  }
  s.kills++;
  if (!save.reduced && fx.length < 115)
    effect("echo", e, "#91fff6", 0.78, { bend: ((e.id % 7) - 3) * 15 });
  s.xp +=
    (e.elite ? 5 : e.light ? 0.2 : 1) *
    (crit ? 1.5 : 1) *
    (1 + save.tech[2] * 0.1);
  if (has(1) && s.kills % 10 === 0) s.charge = 14;
  s.energy = Math.min(
    1,
    (s.energy || 0) +
      (crit ? 3 : e.light ? 0.35 : 1) / (28 + Math.min(65, s.stage * 6)),
  );
  if (crit) {
    s.mark = 0;
    e.detonate = true;
    tone(180, 42, 0.28, 0.21, "triangle");
    shake = Math.max(shake, 3);
  }
  s.count++;
  s.combo = s.chain > 0 ? s.combo + 1 : 1;
  s.chain = 1.5;
  if (has(2) && s.kills % 20 === 0) s.hp = Math.min(s.max, s.hp + 2);
  let big = e.k === 8 || e.elite;
  if (big) {
    shake = 9;
    freeze = 0.06;
    ring(e, 174, gold);
    if (e.k === 8) {
      chord(true);
      s.bullets = s.bullets.filter((b) => b.ally);
      s.strikes = [];
      s.bosses++;
      s.prize = e.queen ? "Kiln Queen" : "Drill Lord";
      s.hp = s.max;
      s.hurt = 1.4;
      s.banner = s.prize + " down";
      s.bannerT = 1.2;
    }
    if (e.elite) s.hp = Math.min(s.max, s.hp + 3);
  }
  if (big || s.t > (s.boom || 0)) {
    tone(big ? 115 : 175, 39, big ? 0.54 : 0.19, big ? 0.5 : 0.18);
    tone(950 + R() * 500, 20, 0.24, 0.15, "noise");
    s.boom = s.t + 0.065;
  }
  if (!save.reduced && fx.length < 150 && !e.light)
    for (let i = 0; i < (big ? 5 : 2); i++) {
      let a = TAU * R();
      effect("wreck", e, gold, 0.42, {
        k: e.k,
        angle: a,
        vx: Math.cos(a) * 135,
        vy: Math.sin(a) * 95 - 55,
      });
    }
  sparks(e, gold, big ? 27 : 8);
  effect("blast", e, gold, 0.26, { r: e.r * 2 });
  if (crit || (has(0) && explosions.length < 36)) explosions.push(e);
}
function area(p, r, d, c) {
  ring(p, r, c);
  for (let e of s.enemy)
    if (e.hp > 0 && squared(p, e) < (r + e.r) ** 2) hit(e, d, c);
}
function focus(e) {
  if (!e || mode !== "play") return;
  s.mark = e.id;
  s.lock = 3.5;
  s.focused = true;
  tone(540, 1150, 0.11, 0.16);
  tone(1250, 850, 0.08, 0.1, "sine", 0.08);
  beam(s, e, gold);
  ring(e, 40, gold);
  if (s.burst <= 0) {
    hit(e, power() * 1.45, gold);
    s.burst = 0.42;
  }
  s.shot = Math.min(0.07, s.shot);
}
function fleet() {
  return Math.min(
    12,
    (s.lv[3] + (s.form === 3 ? 4 + s.rank : 0)) * (s.lv[3] >= 5 ? 2 : 1),
  );
}
function drone(i) {
  let a = s.t * 1.9 + (i * TAU) / fleet(),
    r = 60 + 13 * s.rank + (i % 2) * 14;
  return { x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.76 };
}
// Plasma fans carve lanes. Moving steers them, a stationary unit turns toward danger.
function cut(angle, reach, half, damage, color, origin = s) {
  effect("cut", origin, color, 0.31, { angle, reach, half });
  let X = Math.cos(angle),
    Y = Math.sin(angle);
  for (let e of s.enemy) {
    if (e.hp <= 0) continue;
    let dx = e.x - origin.x,
      dy = e.y - origin.y,
      d = Math.sqrt(dx * dx + dy * dy);
    if (d > reach + e.r || dx * X + dy * Y < d * Math.cos(half) - e.r) continue;
    hit(e, damage, color);
    if (e.k < 7 && e.hp > 0) {
      e.x += X * 12;
      e.y += Y * 12;
    }
  }
}
function weapons() {
  let [gun, arc, pulse, orb] = s.lv,
    d = power();
  let target =
    s.lock > 0
      ? s.enemy.find((e) => e.id === s.mark && e.hp > 0 && dist(s, e) < 530)
      : null;
  if (!target) s.mark = 0;
  if (s.shot <= 0) {
    let e = target || nearest(s, 205 + gun * 7);
    if (e || s.moving) {
      const a =
        target || !s.moving ? Math.atan2(e.y - s.y, e.x - s.x) : s.heading;
      s.face = Math.cos(a) > 0 ? -1 : 1;
      s.shot = Math.max(0.43, 0.86 - gun * 0.05) * (s.form === 2 ? 0.69 : 1);
      let reach = 126 + Math.min(gun, 8) * 10,
        half = 1.15;
      const damage = d * (1 + gun * 0.19);
      cut(a, reach, half, damage, cyan);
      if (gun >= 3) bullet(s, a, 445, true);
      if (orb) {
        const p = drone(0);
        bullet(
          p,
          Math.atan2(
            s.y + Math.sin(a) * reach - p.y,
            s.x + Math.cos(a) * reach - p.x,
          ),
          525,
          true,
        );
      }
      if (gun >= 4) {
        bullet(s, a - 0.36, 445, true);
        bullet(s, a + 0.36, 445, true);
      }
      if (gun >= 2 || s.form === 2)
        cut(a + Math.PI, reach * 0.88, 0.88, damage * 0.92, cyan);
      if (gun >= 2 && s.form === 2) {
        bullet(s, a + Math.PI, 485, true);
      }
      if (s.form === 2 && s.rank >= 2) {
        // Repeat the slash from where the player stood a moment earlier.
        s.echoCut = { at: s.t + 0.23, x: s.x, y: s.y, a, reach, damage };
      }
      if (gun >= 5) {
        cut(a + 1.57, reach, 0.78, damage, gold);
        cut(a - 1.57, reach, 0.78, damage, gold);
      }
      if (s.form === 1) {
        area(
          { x: s.x + Math.cos(a) * reach, y: s.y + Math.sin(a) * reach },
          62,
          d * 1.4,
          gold,
        );
        for (let i = 1; i < s.rank; i++)
          s.faults.push({
            x: s.x + Math.cos(a) * (reach + i * 85),
            y: s.y + Math.sin(a) * (reach + i * 85),
            at: s.t + i * 0.14,
          });
      }
      if (target && target.hp > 0) {
        beam(s, target, gold);
        hit(target, d * 1.5, gold);
      }
      tone(420, 52, 0.19, 0.12, "triangle");
      tone(1450, 75, 0.12, 0.06, "noise");
    }
  }
  // The relay links a pack at range. Saws also become live contacts.
  if (arc && s.zap <= 0) {
    let last = target || nearest(s, 286);
    if (last) {
      s.zap = Math.max(0.8, 2.2 - 0.16 * arc);
      let origin = s,
        seen = new Set();
      for (let j = 0; last && j < 2 + arc * 2; j++) {
        beam(origin, last, violet, true);
        hit(last, d * (1 + 0.23 * arc), violet);
        seen.add(last.id);
        if (arc >= 5 && j % 2 === 0) {
          let fork = nearest(last, 120, seen);
          if (fork) {
            seen.add(fork.id);
            beam(last, fork, cyan, true);
            hit(fork, d * 1.6);
          }
        }
        origin = last;
        last = nearest(origin, arc >= 3 ? 162 : 107, seen);
      }
      tone(1000, 92, 0.23, 0.12, "noise");
      tone(170, 63, 0.17, 0.09, "sawtooth");
    }
  }
  if (fleet() && s.orb <= 0) {
    s.orb = Math.max(0.74, 1.68 - 0.105 * orb);
    let seen = new Set();
    for (let i = 0; i < fleet(); i++) {
      let p = drone(i),
        e = target || nearest(p, 258, seen) || nearest(p, 240);
      if (!e) continue;
      seen.add(e.id);
      // Individual wasps pierce a line on the way out and again on return.
      s.wasps.push({ ...p, tx: e.x, ty: e.y, t: 0, cuts: [] });
    }
    if (seen.size) tone(165, 510, 0.24, 0.08, "triangle");
  }
  if (((pulse || s.form === 1) && s.pulse <= 0) || s.charge >= 14) {
    if (s.charge >= 14) s.charge = 0;
    else s.pulse = Math.max(1.65, 4.6 - 0.35 * pulse);
    let r = 107 + Math.min(7, pulse) * 15 + (s.form === 1 ? 29 : 0);
    if (pulse >= 3) s.frost = { x: s.x, y: s.y, r, until: s.t + 1.45 };
    area(s, r, d * (1.25 + pulse * 0.45), "#55baff");
    for (let e of s.enemy)
      if (e.hp > 0 && dist(s, e) < r + e.r && e.k !== 8) {
        e.frozen = s.t + 0.65 + pulse * 0.19;
        if (s.lv[4]) {
          let a = Math.atan2(e.y - s.y, e.x - s.x);
          e.x += Math.cos(a) * 55;
          e.y += Math.sin(a) * 55;
        }
      }
    if (pulse >= 5)
      for (let i = 0; i < 12; i++) bullet(s, (i * TAU) / 12 + s.t, 334, true);
    if (has(4))
      for (let i = 0; i < 6; i++)
        bullet(s, (i * TAU) / 6 + s.t + 0.26, 395, true);
    tone(255, 38, 0.48, 0.21);
  }
  for (let i = 0; i < explosions.length; i++) {
    let e = explosions[i];
    if (e.detonate) {
      area(e, 103, d * 1.5, gold);
      sparks(e, cyan, 12);
    } else area(e, 62, d * 0.55, gold);
  }
  explosions.length = 0;
}
function bullet(e, a, v, ally = false) {
  s.bullets.push({
    x: e.x,
    y: e.y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v,
    ally,
    t: 3.5,
  });
}
// Each frame vents the same defensive pulse, with a chassis-specific payload.
function discharge() {
  const d = power();
  ring(s, 280, cyan);
  if (s.form === 1) {
    area(s, 285, d * 2.6, gold);
    for (let i = 0; i < 10; i++) bullet(s, (i * TAU) / 10, 410, true);
  } else if (s.form === 2) {
    const target = nearest(s, 250),
      angle = Math.atan2(target.y - s.y, target.x - s.x);
    for (let j = 0; j < 3; j++) {
      const a = angle + (j * Math.PI) / 3,
        dx = Math.cos(a),
        dy = Math.sin(a);
      beam(
        { x: s.x - dx * 375, y: s.y - dy * 375 },
        { x: s.x + dx * 375, y: s.y + dy * 375 },
        cyan,
      );
      for (let e of s.enemy)
        if (
          e.hp > 0 &&
          dist(e, s) < 375 &&
          Math.abs((e.x - s.x) * dy - (e.y - s.y) * dx) < e.r + 24
        )
          hit(e, d * 3, cyan);
    }
    s.shot = 0;
  } else if (s.form === 3) {
    for (let i = 0; i < fleet(); i++) {
      let p = drone(i),
        e = nearest(p, 335);
      if (!e) continue;
      beam(p, e, violet, true);
      area(e, 66, d * 1.45, violet);
    }
    s.orb = 0;
  } else area(s, 144, d * 1.35, gold);
}
// Independent weapons keep firing while the main gun is locked on a boss.
function specials(dt) {
  s.zap -= dt;
  if (s.echoCut && s.t >= s.echoCut.at) {
    const c = s.echoCut;
    cut(c.a, c.reach, 1.2, c.damage, violet, c);
    if (s.rank >= 3) cut(c.a + Math.PI, c.reach, 1.2, c.damage, violet, c);
    s.echoCut = null;
  }
  if (s.faults.length) {
    for (let f of s.faults)
      if (s.t >= f.at) {
        area(f, 78, power() * 1.6, gold);
        sparks(f, gold, 8);
        tone(118, 45, 0.2, 0.18);
      }
    s.faults = s.faults.filter((f) => f.at > s.t);
  }
  for (let w of s.wasps) {
    w.t += dt;
    let end = w.t < 0.37 ? { x: w.tx, y: w.ty } : s;
    let dx = end.x - w.x,
      dy = end.y - w.y,
      d = Math.hypot(dx, dy) || 1;
    w.angle = Math.atan2(dy, dx);
    let speed = Math.min(1, (dt * 750) / d);
    w.x += dx * speed;
    w.y += dy * speed;
    let leg = w.t < 0.37 ? 1 : -1;
    for (let e of s.enemy)
      if (
        e.hp > 0 &&
        Math.abs(e.x - w.x) < e.r + 14 &&
        squared(e, w) < (e.r + 14) ** 2 &&
        !w.cuts.includes(leg * e.id)
      ) {
        if (s.lv[3] >= 3) e.sting = s.t + 1.4;
        w.cuts.push(leg * e.id);
        hit(e, power() * (0.78 + 0.24 * s.lv[3]), gold);
        if (s.lv[3] >= 5) area(e, 42, power() * 0.8, gold);
      }
    if (leg < 0 && d < 15) {
      w.t = 1;
      if (s.form === 3 && s.rank >= 2) {
        let e = nearest(s, 350);
        if (e) {
          const a = Math.atan2(e.y - s.y, e.x - s.x);
          bullet(w, a, 480, true);
          if (s.rank === 3) bullet(w, a + 0.32, 480, true);
        }
      }
    }
  }
  s.wasps = s.wasps.filter((w) => w.t < 0.95);
  for (let m of s.mines) {
    if (m.t > 4.35) continue;
    for (let e of s.enemy) {
      if (e.hp <= 0 || e.k === 8) continue;
      let d = dist(e, m);
      if (d < 122 && d > 20) {
        let k = (dt * 105) / d;
        e.x += (m.x - e.x) * k;
        e.y += (m.y - e.y) * k;
      }
    }
  }
}
function arsenal(dt) {
  specials(dt);
  const [, , , , , saws, rockets, mines] = s.lv;
  const d = power();
  if (saws) {
    s.spin += dt * (2.55 + saws * 0.36);
    for (let p of blades()) {
      for (let e of s.enemy) {
        if (e.hp <= 0 || s.t < (e.cut || 0) || squared(p, e) > (e.r + 16) ** 2)
          continue;
        e.cut = s.t + 0.22;
        hit(e, d * (1 + 0.37 * saws), cyan);
        if (s.lv[1] && s.t >= (s.linked || 0)) {
          let b = nearest(e, 142, new Set([e.id]));
          if (b) {
            beam(e, b, violet, true);
            hit(b, d * 1.27, violet);
            s.linked = s.t + 0.28;
          }
        }
      }
    }
  }
  if (rockets && s.rocket <= 0) {
    let seen = new Set();
    for (let i = 0; i < Math.min(7, rockets + 1); i++) {
      let e =
        s.enemy.find(
          (b) =>
            b.hp > 0 &&
            (b.k === 8 || b.elite) &&
            dist(b, s) < 435 &&
            !seen.has(b.id),
        ) || nearest(s, 350, seen);
      if (!e) break;
      seen.add(e.id);
      s.missiles.push({
        x: s.x,
        y: s.y,
        id: e.id,
        tx: e.x,
        ty: e.y,
        t: 1.48,
        vx: i % 2 ? 1 : -1,
        vy: -1,
        side: i % 2 ? 1 : -1,
      });
    }
    if (seen.size) {
      s.rocket = Math.max(1.1, 2.91 - rockets * 0.25);
      tone(260, 820, 0.21, 0.06, "triangle");
    }
  }
  for (let m of s.missiles) {
    let target = s.enemy.find((e) => e.id === m.id && e.hp > 0);
    if (target) {
      m.tx = target.x;
      m.ty = target.y;
    }
    let dx = m.tx - m.x,
      dy = m.ty - m.y,
      range = Math.hypot(dx, dy) || 1;
    m.t -= dt;
    if (range < 12 || m.t <= 0) {
      m.t = 0;
      area(m, rockets >= 5 ? 109 : 67, d * (1.6 + 0.38 * rockets), gold);
      sparks(m, gold, 9);
      if (rockets >= 5)
        for (let i = 0; i < 5; i++) bullet(m, (i * TAU) / 5, 310, true);
    } else {
      let a = Math.atan2(dy, dx) + (m.side || 1) * Math.max(0, m.t - 1.04) * 3;
      m.vx = Math.cos(a);
      m.vy = Math.sin(a);
      m.x += m.vx * dt * 465;
      m.y += m.vy * dt * 465;
    }
  }
  s.missiles = s.missiles.filter((m) => m.t > 0);
  if (mines && s.mine <= 0) {
    s.mine = Math.max(0.85, 2.4 - mines * 0.23);
    s.mines.push({ x: s.x, y: s.y, t: 5 });
    if (mines >= 3)
      s.mines.push({
        x: s.x + 85 * Math.sin(s.heading),
        y: s.y - 85 * Math.cos(s.heading),
        t: 5,
      });
  }
  for (let m of s.mines) {
    m.t -= dt;
    if (m.t <= 0 || (m.t < 3.88 && nearest(m, 78))) {
      m.t = 0;
      area(m, 88 + 6 * mines, d * (2.2 + mines * 0.55), violet);
      if (rockets)
        for (let j = 0; j < 6; j++)
          bullet(m, (j * TAU) / 6 + s.spin, 350, true);
      tone(130, 34, 0.32, 0.14);
      if (mines >= 5)
        for (let e of s.enemy) if (dist(m, e) < 180) e.frozen = s.t + 1.2;
    }
  }
  s.mines = s.mines.filter((m) => m.t > 0);
}
function blades() {
  const n = s.lv[5];
  if (!n) return [];
  return Array.from({ length: Math.min(8, n + 1) }, (_, i) => {
    const a = s.spin + (i * TAU) / Math.min(n + 1, 8),
      r = n >= 5 && i % 2 ? 155 : 91;
    return { x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.88, a };
  });
}

function hurt(n) {
  if (s.hurt > 0) return;
  if (s.lv[4] >= 3)
    for (let i = 0; i < 8; i++) bullet(s, (TAU * i) / 8, 280, true);
  if (s.lv[4] > 0) {
    area(s, 80 + 12 * s.lv[4], power() * (1 + s.lv[4]), "#8aff92");
    for (let e of s.enemy)
      if (dist(e, s) < 110 && e.k < 8)
        e.frozen = s.t + (s.lv[4] >= 4 ? 1.75 : 1.2);
  }
  if (s.lv[4] >= 5 && s.t >= (s.shield || 0)) {
    s.shield = s.t + 6;
    s.hurt = 0.55;
    ring(s, 95, cyan);
    return;
  }
  s.hurt = 0.55;
  s.hp -= Math.ceil(n * (1 + s.stage * 0.12) * (s.form === 1 ? 0.63 : 1));
  shake = 6;
  tone(165, 44, 0.32, 0.3, "triangle");
  sparks(s, red, 9);
}
// Foundry barrages follow the player at first, then leave a gap to dodge through.
function bombard(dt) {
  if (s.t >= s.nextStrike) {
    const boss = s.enemy.find((e) => e.k === 8 && e.hp > 0);
    const a = R() * TAU;
    let n = boss ? 5 : Math.min(5, 1 + Math.floor(s.stage / 3));
    for (let i = 0; i < n; i++) {
      const l = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 132;
      const t = 1.45 + i * 0.125;
      s.strikes.push({
        x: s.x + l * Math.cos(a),
        y: s.y + l * Math.sin(a),
        r: boss ? 82 : 66,
        t,
        life: t,
      });
    }
    tone(330, 135, 0.45, 0.14, "triangle");
    s.nextStrike = s.t + (boss ? 5.5 : Math.max(7, 15 - s.stage * 0.6));
  }
  for (let p of s.strikes) {
    p.t -= dt;
    if (p.t <= 0) {
      ring(p, p.r, red);
      sparks(p, gold, 13);
      tone(90, 32, 0.31, 0.19);
      if (dist(p, s) < p.r) hurt(23);
      // Bait a strike into a crowd to turn the foundry against it.
      for (let e of s.enemy)
        if (e.k !== 8 && dist(e, p) < p.r + e.r) hit(e, power() * 3, gold);
    }
  }
  s.strikes = s.strikes.filter((p) => p.t > 0);
}
// A reusable 64 x 64 grid with linked indices. Coordinates wrap but
// candidate hits always check world distance, even on long kiting runs.
const heads = new Int32Array(4096);
let links = new Int32Array(1024);
const cellIndex = (x, y) => (x & 63) | ((y & 63) << 6);
function projectileTarget(p) {
  let best = 24 * 24,
    target;
  const xEnd = Math.floor((p.x + 26) / 48),
    yEnd = Math.floor((p.y + 26) / 48);
  for (let y = Math.floor((p.y - 26) / 48); y <= yEnd; y++)
    for (let x = Math.floor((p.x - 26) / 48); x <= xEnd; x++) {
      for (let i = heads[cellIndex(x, y)]; i >= 0; i = links[i]) {
        const e = s.enemy[i],
          d = squared(e, p);
        if (e.hp > 0 && d < best) {
          best = d;
          target = e;
        }
      }
    }
  return target;
}
function enemies(dt) {
  if (links.length < s.enemy.length) links = new Int32Array(s.enemy.length * 2);
  heads.fill(-1);
  const speedScale = dt * (has(5) ? 0.8 : 1);
  for (let index = 0; index < s.enemy.length; index++) {
    const e = s.enemy[index];
    if (e.hp <= 0) continue;
    e.flash -= dt;
    e.cd -= dt;
    let dx = s.x - e.x,
      dy = s.y - e.y,
      d = Math.sqrt(dx * dx + dy * dy) || 1,
      a = e.k === 4 ? 0 : Math.atan2(dy, dx);
    if (e.raid != null) {
      if (s.t > e.exit) {
        e.hp = 0;
        continue;
      }
      a = e.raid;
    } else if (
      d > 650 + (e.entry || 0) &&
      (typeof Z !== "number" ||
        Math.abs(dx) > cx / Z + 45 ||
        Math.abs(dy) > cy / Z + 45)
    ) {
      const angle = Math.atan2(dy, dx) + (R() - 0.5) * 1.8;
      approach(e, 435, angle);
      continue;
    }
    if (e.k === 5 && e.raid == null) a += 0.58 * Math.sin(s.t * 6 + e.id);
    let v = e.speed * speedScale;
    if (e.entry > 0) {
      if (d < 335) e.entry = 0;
      else {
        const extra = Math.min(e.entry, v * 2.3);
        v += extra;
        e.entry -= extra;
      }
    }
    if (e.k === 6 && d < 195) v *= d < 137 ? -0.6 : 0;
    if (e.k === 8 && e.queen) {
      a += d > 240 ? 0.5 : 1.64;
    }
    if (e.k === 7 || (e.k === 8 && !e.queen)) {
      if (e.cd < 0.65 && e.aim == null && d < 340) {
        e.aim = a;
        e.cd = 0.65;
        tone(100, 340, 0.6, 0.095, "triangle");
      }
      if (e.aim != null) {
        a = e.aim;
        v = e.cd > 0 ? 0 : dt * 440;
        if (e.cd < -0.48) {
          e.cd = 2.7;
          e.aim = null;
        }
      }
    }
    if (e.k === 6 && e.cd <= 0 && d < 260) {
      bullet(e, a, 132);
      tone(390, 138, 0.2, 0.075, "triangle");
      e.cd = 2.6;
    }
    if (e.k === 8 && (e.volley = (e.volley || 0) - dt) <= 0) {
      if (e.queen) {
        e.theta = (e.theta || 0) + 0.45;
        for (let j = 0; j < 4; j++) bullet(e, e.theta + (j * TAU) / 4, 125);
        e.volley = 0.43;
      } else {
        for (let j = 0; j < 12; j++) bullet(e, a + (j * TAU) / 12, 115);
        e.volley = 2.1;
      }
    }
    if (s.frost?.until > s.t && dist(e, s.frost) < s.frost.r) v *= 0.22;
    if (s.t < e.sting && s.t >= (e.dot || 0)) {
      hit(e, power() * 0.42, gold);
      e.dot = s.t + 0.35;
      if (e.hp <= 0) continue;
    }
    if (s.t < e.frozen && e.k !== 8) v = 0;
    if (e.k === 4) {
      e.x += (dx * v) / d;
      e.y += (dy * v) / d;
    } else {
      e.x += Math.cos(a) * v;
      e.y += Math.sin(a) * v;
    }
    const gx = Math.floor(e.x / 48),
      gy = Math.floor(e.y / 48);
    for (let i = gx - 1; i <= gx + 1; i++)
      for (let j = gy - 1; j <= gy + 1; j++) {
        for (let c = heads[cellIndex(i, j)]; c >= 0; c = links[c]) {
          const b = s.enemy[c],
            x = e.x - b.x,
            y = e.y - b.y,
            r = (e.r + b.r) * 0.85,
            q = x * x + y * y;
          if (q < r * r && q) {
            const m = (r / Math.sqrt(q) - 1) * 0.35;
            e.x += x * m;
            e.y += y * m;
            b.x -= x * m;
            b.y -= y * m;
          }
        }
      }
    if (d < e.r + 13) {
      hurt(
        e.light ? 3 : e.k >= 7 ? 16 : s.stage === 1 ? 5 : s.stage < 3 ? 6 : 8,
      );
      e.x -= (dx / d) * 23;
      e.y -= (dy / d) * 23;
    }
    const cell = cellIndex(Math.floor(e.x / 48), Math.floor(e.y / 48));
    links[index] = heads[cell];
    heads[cell] = index;
  }
  for (let b of s.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.t -= dt;
    if (b.ally) {
      let e = projectileTarget(b);
      if (e) {
        hit(e, power(), gold);
        b.t = 0;
      }
    } else if (dist(s, b) < 20) {
      hurt(9);
      b.t = 0;
    }
  }
  s.bullets = s.bullets.filter((b) => b.t > 0);
  let live = 0;
  for (let i = 0; i < s.enemy.length; i++)
    if (s.enemy[i].hp > 0) s.enemy[live++] = s.enemy[i];
  s.enemy.length = live;
}
function step(dt) {
  s.t += dt;
  s.stageTime += dt;
  s.rocket -= dt;
  s.mine -= dt;
  s.sec += dt;
  for (let k of [
    "spawn",
    "shot",
    "pulse",
    "orb",
    "hurt",
    "chain",
    "burst",
    "lock",
    "bannerT",
    "assembly",
    "boost",
  ])
    s[k] = (s[k] || 0) - dt;
  if (s.sec >= 1) {
    s.dps = s.damage;
    s.damage = 0;
    s.sec = 0;
  }
  let x = +!!(keys.d || keys.arrowright) - !!(keys.a || keys.arrowleft),
    y = +!!(keys.s || keys.arrowdown) - !!(keys.w || keys.arrowup);
  if (stick?.moved) {
    x = (stick.x - stick.ox) / 36;
    y = (stick.y - stick.oy) / 36;
  }
  let v =
    (dt * (145 + Math.min(60, s.lv[4] * 12)) * (s.form === 2 ? 1.45 : 1)) /
    Math.max(1, Math.hypot(x, y));
  s.x += x * v;
  s.y += y * v;
  s.moving = !!(x || y);
  if (s.moving) {
    s.moved = true;
    s.heading = Math.atan2(y, x);
  }
  if (s.energy >= 1 && s.t >= (s.cooldown || 0) && nearest(s, 250)) {
    s.energy = 0;
    s.cooldown = s.t + 7.8;
    s.bullets = s.bullets.filter((b) => b.ally || dist(s, b) > 280);
    discharge();

    tone(320, 45, 0.42, 0.29);
    tone(165, 650, 0.25, 0.12, "triangle");
    shake = Math.max(4, shake);
  }
  bombard(dt);
  arsenal(dt);
  weapons();
  enemies(dt);
  if (s.hp <= 0) {
    die();
    return;
  }
  if (s.t > (s.nextCrate || 7) && (!s.crate || dist(s, s.crate) > 490)) {
    let a = R() * TAU;
    s.crate = { x: s.x + Math.cos(a) * 166, y: s.y + Math.sin(a) * 161 };
  }
  if (s.crate && dist(s, s.crate) < 42) {
    s.crate = null;
    s.nextCrate = s.t + 18;
    s.boost = 6;
    s.hp = Math.min(s.max, s.hp + 24);

    area(s, 230, power() * 2, cyan);
    chord(true);
    hint("Overdrive · +65% damage & repair");
  }
  if (!s.prize) wave();
  advance();
  if (s.t - lastSave >= 2) {
    persist();
    lastSave = s.t;
  }
  if (s.t >= uiTime) {
    updateUI();
    uiTime = s.t + 0.12;
  }
}
