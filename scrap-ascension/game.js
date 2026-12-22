const $ = (id) => document.getElementById(id),
  TAU = 2 * Math.PI,
  R = Math.random,
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cyan = "#54f4ff",
  gold = "#ffb421",
  red = "#ff4e48",
  violet = "#cd87ff";
const forms = ["Mite", "Titan", "Wraith", "Hive"],
  names = [
    "Blaster",
    "Arc",
    "Pulse",
    "Drones",
    "Hull",
    "Saw ring",
    "Rockets",
    "Mines",
  ];
const evolved = [
  "Splitter",
  "Storm",
  "Quake",
  "Swarm",
  "Aegis",
  "Twin orbit",
  "Starburst",
  "Permafrost",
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
  for (let i = 0; i < 26; i++) spawn(4, 137 + i * 10, i * 2.4);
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
const stageDuration = 22;
const bosses = ["Drill Lord", "Kiln Queen"];
const bossName = () =>
  bosses[Math.max(0, Math.floor(s.stage / 3) - 1) % bosses.length];
const nextLevel = () =>
  Math.ceil(6 + 1.6 * s.level + 0.083 * s.level * s.level);
function power() {
  return (
    (11 + 5 * s.lv[0]) *
    (1 + 0.055 * (s.level - 1)) *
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
  s.nextStrike ??= s.t + 14;
  s.mines ??= [];
  s.missiles ??= [];
  s.mine ??= 0;
  s.rocket ??= 0;
  s.spin ??= 0;
}
function install(i) {
  s.lv[i]++;
  if (i === 4) {
    s.max += 35;
    s.hp = Math.min(s.max, s.hp + 72);
  }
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
    if (s.level === 3) pool = [1, 2, 3, 5, 6, 7];
    pool = pool.filter((i) => s.lv[i] < 8);
    if (pool.length < 3) pool = [0, 1, 4];
    let owned = pool.filter((i) => s.lv[i] > 0 && s.lv[i] < 5);
    const first = sample(owned, 1);
    let cards = first.concat(
      sample(
        pool.filter((i) => !first.includes(i)),
        3 - first.length,
      ),
    );
    if (s.hp < s.max * 0.35 && !cards.includes(4)) cards[2] = 4;
    offer({ type: "upgrade", options: cards });
    return;
  }
}
function spawn(k, r = 430, a = R() * TAU, elite = false) {
  let tier = s.stage - 1;
  let hp =
    (k === 8
      ? 1800 * (1 + 0.7 * (s.stage - 3) + 0.25 * (s.stage - 3) ** 2)
      : [14, 11, 24, 52][k - 4] *
        (1 +
          0.5 * tier +
          0.092 * tier ** 2 +
          0.13 * Math.max(0, tier - 5) ** 3)) * (elite ? 3.5 : 1);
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
  s.enemy.push(e);
  return e;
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
    s.banner = "Wave " + s.stage;
    s.bannerT = 1.15;
    s.hp = Math.min(s.max, s.hp + 9);
    tone(165, 330, 0.35, 0.13, "triangle");
  }
  const st = s.stage;
  if (st % 3 === 0 && !s.boss) {
    let e = spawn(8, 305, -1.17);
    e.queen = st % 6 === 0;
    s.boss = true;
    s.banner = bossName();
    s.bannerT = 1.6;
    tone(140, 28, 1, 0.52, "triangle");
  }
  if (s.enemy.length >= 300) return;
  if (s.t >= s.nextRush) {
    s.nextRush = s.t + 6 + R() * 3;
    let a = R() * TAU;
    const n = Math.min(48, 14 + st * 3);
    // Alternating broken encirclements and tight moving wedges.
    let wall = (s.rushIndex = (s.rushIndex || 0) + 1) % 2;
    for (let j = 0; j < n; j++) {
      let e = spawn(
        wall || st < 2 ? 4 : 5,
        wall ? 340 : 390 + (j % 4) * 24,
        a + (j / n) * (wall ? 5.1 : 1.1),
      );
      e.speed *= wall ? 1.87 : 1.35;
    }
  }
  if (s.spawn > 0) return;
  const pressure = Math.min(38, 5 + st * 2.13);
  const count = st < 3 ? 2 : 4;
  s.spawn += count / pressure;
  const base = R() * TAU;
  for (let j = 0; j < count; j++) {
    const u = R(),
      k =
        st >= 2 && u < 0.055
          ? 7
          : st >= 2 && u < 0.11
            ? 6
            : s.t > 10 && u < 0.25
              ? 5
              : 4;
    spawn(k, 335 + R() * 110, base + j * 2.4, st > 1 && R() < 0.025);
  }
}
function effect(kind, p, c, life, data = {}) {
  if (kind === "spark" && fx.length > 190) return;
  if (kind === "number" && !data.crit && fx.length > 265) return;
  if (fx.length < 360)
    fx.push({ kind, x: p.x, y: p.y, c, t: life, life, ...data });
}
function ring(p, r, c) {
  effect("ring", p, c, 0.38, { r });
}
function sparks(p, c, n) {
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
  s.xp += (e.elite ? 5 : 1) * (crit ? 1.5 : 1) * (1 + save.tech[2] * 0.1);
  if (has(1) && s.kills % 10 === 0) s.charge = 14;
  s.energy = Math.min(
    1,
    (s.energy || 0) + (crit ? 3 : 1) / (10 + Math.min(38, s.stage * 2)),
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
  if (!save.reduced && fx.length < 150)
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
  for (let e of s.enemy) if (e.hp > 0 && dist(p, e) < r + e.r) hit(e, d, c);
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
    (Math.ceil(s.lv[3] / 2) + (s.form === 3 ? 4 + s.rank : 0)) *
      (s.lv[3] >= 5 ? 2 : 1),
  );
}
function drone(i) {
  let a = s.t * 1.9 + (i * TAU) / fleet(),
    r = 60 + 13 * s.rank + (i % 2) * 14;
  return { x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.76 };
}
function weapons() {
  let [gun, arc, pulse, orb] = s.lv,
    d = power(),
    target = s.enemy.find(
      (e) => e.id === s.mark && e.hp > 0 && dist(s, e) < 460,
    );
  if (!target || s.lock <= 0) {
    s.mark = 0;
    target = null;
  }
  if (s.shot <= 0) {
    let e = target || nearest(s, 231);
    if (e) {
      s.face = e.x > s.x ? -1 : 1;
      s.shot =
        Math.max(0.085, 0.4 / (1 + gun * 0.115)) * (s.form === 2 ? 0.52 : 1);
      tone(540 + R() * 120, 84, 0.12, 0.105, "triangle");
      let seen = new Set([e.id]);
      beam(s, e, cyan);
      hit(e, d);
      if (s.form === 1) area(e, 82, d * 0.78, gold);
      if (gun >= 5 || s.form === 2) {
        for (let i = 0; i < (gun >= 5 ? 2 : 1); i++) {
          let b = nearest(s, 217, seen);
          if (b) {
            beam(s, b, cyan);
            hit(b, d * 0.66);
            seen.add(b.id);
          }
        }
      }
      if (arc) {
        let last = e;
        for (let i = 0; i < Math.min(10, arc + 1); i++) {
          let b = nearest(last, arc >= 5 ? 158 : 112, seen);
          if (!b) break;
          beam(last, b, violet, true);
          hit(b, d * (0.43 + 0.12 * arc), violet);
          seen.add(b.id);
          last = arc >= 5 && i % 2 ? e : b;
        }
      }
    }
  }
  if (fleet() && s.orb <= 0) {
    s.orb = Math.max(0.21, 0.67 - 0.035 * orb);
    for (let i = 0; i < fleet(); i++) {
      let p = drone(i),
        e = nearest(p, 188);
      if (e) {
        beam(p, e, gold);
        hit(e, d * (0.5 + 0.11 * orb), gold);
      }
    }
  }
  if (((pulse || s.form === 1) && s.pulse <= 0) || s.charge >= 14) {
    let r = Math.min(252, 108 + 14 * pulse + (s.form === 1 ? 60 : 0));
    if (s.charge >= 14) s.charge = 0;
    else s.pulse = Math.max(0.7, 3.1 - 0.23 * pulse);
    area(s, r, d * (1 + pulse * 0.5), cyan);
    if (pulse >= 5) area(s, r * 1.35, d * 1.5, gold);
    if (has(4))
      for (let i = 0; i < 6; i++) bullet(s, (i * TAU) / 6 + s.t, 390, true);
    tone(220, 34, 0.43, 0.25);
    shake = Math.max(3, shake);
  }
  for (let i = 0; i < explosions.length; i++)
    if (explosions[i].detonate) {
      area(explosions[i], 126, d * 1.35, gold);
      sparks(explosions[i], cyan, 12);
    } else area(explosions[i], 74, d * 0.55, gold);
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
  } else area(s, 248, d * 1.55, gold);
}
// Independent weapons keep firing while the main gun is locked on a boss.
function arsenal(dt) {
  const [, , , , , saws, rockets, mines] = s.lv;
  const d = power();
  if (saws) {
    s.spin += dt * (2.55 + saws * 0.36);
    for (let p of blades()) {
      for (let e of s.enemy) {
        if (e.hp <= 0 || s.t < (e.cut || 0) || dist(p, e) > e.r + 16) continue;
        e.cut = s.t + 0.22;
        hit(e, d * (1.05 + 0.36 * saws), cyan);
      }
    }
  }
  if (rockets && s.rocket <= 0) {
    let seen = new Set();
    for (let i = 0; i < Math.min(7, rockets + 1); i++) {
      let e = nearest(s, 385, seen);
      if (!e) break;
      seen.add(e.id);
      s.missiles.push({ x: s.x, y: s.y, id: e.id, tx: e.x, ty: e.y, t: 0.95 });
    }
    if (seen.size) {
      s.rocket = Math.max(0.89, 2.45 - rockets * 0.23);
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
      m.vx = dx / range;
      m.vy = dy / range;
      m.x += m.vx * dt * 465;
      m.y += m.vy * dt * 465;
    }
  }
  s.missiles = s.missiles.filter((m) => m.t > 0);
  if (mines && s.mine <= 0) {
    s.mine = Math.max(0.45, 1.4 - mines * 0.15);
    s.mines.push({ x: s.x, y: s.y, t: 5 });
  }
  for (let m of s.mines) {
    m.t -= dt;
    if (m.t <= 0 || (m.t < 4.75 && nearest(m, 64))) {
      m.t = 0;
      area(m, 117 + 6 * mines, d * (2.2 + mines * 0.55), violet);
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
  if (s.lv[4] >= 5 && s.t >= (s.shield || 0)) {
    s.shield = s.t + 6;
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
    s.nextStrike = s.t + (boss ? 3.8 : Math.max(4.2, 9 - s.stage * 0.6));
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
function enemies(dt) {
  // Grid for local separation. Projectiles and attack queries only scan on fire.
  let cells = new Map();
  for (let e of s.enemy) {
    if (e.hp <= 0) continue;
    e.flash -= dt;
    e.cd -= dt;
    let dx = s.x - e.x,
      dy = s.y - e.y,
      d = Math.hypot(dx, dy) || 1,
      a = Math.atan2(dy, dx);
    if (d > 650) {
      const angle = Math.atan2(dy, dx) + (R() - 0.5) * 1.8;
      e.x = s.x + 435 * Math.cos(angle);
      e.y = s.y + 435 * Math.sin(angle);
      continue;
    }
    if (e.k === 5) a += 0.58 * Math.sin(s.t * 6 + e.id);
    let v = e.speed * (has(5) ? 0.8 : 1) * dt;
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
    if (s.t < e.frozen && e.k !== 8) v = 0;
    e.x += Math.cos(a) * v;
    e.y += Math.sin(a) * v;
    let cell = Math.floor(e.x / 54) + Math.floor(e.y / 54) * 65536;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        let list = cells.get(cell + i + j * 65536);
        if (list)
          for (let b of list) {
            let x = e.x - b.x,
              y = e.y - b.y,
              r = (e.r + b.r) * 0.85,
              q = x * x + y * y;
            if (q < r * r && q) {
              let m = (r / Math.sqrt(q) - 1) * 0.35;
              e.x += x * m;
              e.y += y * m;
              b.x -= x * m;
              b.y -= y * m;
            }
          }
      }
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(e);
    if (d < e.r + 13) {
      hurt(e.k >= 7 ? 16 : s.stage === 1 ? 4 : s.stage < 3 ? 6 : 8);
      e.x -= (dx / d) * 23;
      e.y -= (dy / d) * 23;
    }
  }
  for (let b of s.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.t -= dt;
    if (b.ally) {
      let e = nearest(b, 24);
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
  s.enemy = s.enemy.filter((e) => e.hp > 0);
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
  if (s.moving) s.moved = true;
  if (s.energy >= 1 && s.t >= (s.cooldown || 0) && nearest(s, 250)) {
    s.energy = 0;
    s.cooldown = s.t + 3.8;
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
    s.nextCrate = s.t + 14;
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
