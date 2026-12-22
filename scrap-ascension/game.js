const $ = (id) => document.getElementById(id),
  TAU = 2 * Math.PI,
  R = Math.random,
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cyan = "#54f4ff",
  gold = "#ffb421",
  red = "#ff4e48",
  violet = "#cd87ff";
const forms = ["Mite", "Titan", "Wraith", "Hive"],
  names = ["Blaster", "Arc", "Pulse", "Drones", "Hull"];
const evolved = ["Splitter", "Storm", "Quake", "Swarm", "Magnet"];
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
  "Scrap powers extra shockwaves",
  "Restore 2 HP per 8 kills",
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
  "+25% scrap per drop",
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
    total: 0,
    cash: 0,
    stage: 1,
    count: 0,
    boss: false,
    lv: [1, save.tech[4], 0, save.tech[3], 0],
    parts: [],
    form: 0,
    rank: 0,
    enemy: [],
    loot: [],
    bullets: [],
    spawn: 0.6,
    shot: 0.45,
    pulse: 1,
    orb: 0.6,
    hurt: 0,
    auto: false,
    energy: 0,
    mark: 0,
    id: 0,
    multi: 1,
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
  for (let i = 0; i < 6; i++) spawn(4, 164 + i * 32, i * 2.4);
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
  setShop(false);
  if (s.choice) choose();
}
function die() {
  if (!save.run) return;
  let reward =
    Number(s.kills >= 5) + Math.floor(s.kills / 100) + Math.floor(s.stage / 4);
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
    "<p>1 at 5 kills · +1 per 100 kills · +1 per 4 stages</p>" +
      stats() +
      btn("lab", "Tech lab", "primary") +
      btn("new", "Rebuild Mite") +
      btn("home", "Main menu"),
  );
}
const quota = () => 17 + 12 * s.stage,
  has = (i) => s.parts.includes(i);
function power() {
  return (
    (10 + 6 * s.lv[0]) *
    (1 + save.tech[0] * 0.35) *
    (has(3) ? 1.35 : 1) *
    (1 + s.rank * 0.42) *
    (s.boost > 0 ? 1.65 : 1)
  );
}
function price(i, bulk = s.multi > 1) {
  let l = s.lv[i],
    cost = 0,
    n = 0;
  do {
    let p = Math.ceil([7, 22, 24, 32, 14][i] * 1.49 ** (l + n));
    if (n && cost + p > s.cash) break;
    cost += p;
    n++;
  } while (bulk && n < 100);
  return [cost, n];
}
function buy(i, automatic = false) {
  let [cost, n] = price(i, !automatic && s.multi > 1);
  if (cost > s.cash) {
    hint(
      names[i] +
        " · " +
        [
          "More damage & fire rate",
          "Chain to nearby targets",
          "Radial blast",
          "Orbiting auto-turrets",
          "Repair, speed & pickup range",
        ][i],
    );
    tone(130, 70);
    return;
  }
  let l = s.lv[i];
  s.lv[i] += n;
  s.cash -= cost;
  if (i === 4) {
    s.max += 18 * n;
    s.hp = Math.min(s.max, s.hp + 45 * n);
  }
  if (i === 2) s.pulse = 0;
  let up = l < 5 && s.lv[i] >= 5;
  if (up || !automatic) chord(up);
  else tone(470, 720, 0.11, 0.05);
  if (up) {
    s.banner = evolved[i] + " online";
    s.bannerT = 1.35;
    s.shot = s.pulse = s.orb = 0;
    for (let b of s.loot) b.pull = true;
  }
  ring(s, up ? 220 : 95, up ? gold : cyan);
  if (up || !automatic)
    hint(
      up
        ? evolved[i] +
            " evolved! · " +
            [
              "Triple shot",
              "Lightning forks",
              "Double ring",
              "Double fleet",
              "Global pickup",
            ][i]
        : names[i] + " +" + n + " installed",
    );
  updateUI();
  persist();
}
function spawn(k, r = 410, a = R() * TAU, elite = false) {
  let hp =
    [20, 14, 32, 76, 870][k - 4] *
    (1 +
      0.32 * (s.stage - 1) +
      0.098 * (s.stage - 1) ** 2 +
      0.19 * Math.max(0, s.stage - 6) ** 3) *
    (elite ? 3 : 1);
  let e = {
    x: s.x + Math.cos(a) * r,
    y: s.y + Math.sin(a) * r * 0.83,
    k,
    id: ++s.id,
    hp,
    max: hp,
    r: [15, 13, 19, 25, 48][k - 4] * (elite ? 1.35 : 1),
    speed:
      [43, 104, 47, 44, 73][k - 4] *
      (1 + Math.min(2, s.stage * 0.045)) *
      (0.8 + R() * 0.4),
    cd: 1 + R(),
    flash: 0,
    elite,
  };
  s.enemy.push(e);
  return e;
}
function wave() {
  let st = s.stage;
  if (
    s.count >= quota() &&
    (s.stage % 4 !== 0 ||
      (s.boss && !s.enemy.some((e) => e.k === 8 && e.hp > 0)))
  ) {
    s.stage++;
    s.count = 0;
    s.boss = false;
    s.hp = Math.min(s.max, s.hp + 14);
    s.banner = "Stage " + s.stage;
    s.bannerT = 1.4;
    chord();
    for (let d of s.loot) d.pull = true;
    if ([3, 8, 14].includes(s.stage)) s.choice = "form";
    else if (
      (s.stage === 2 || s.stage % 4 === 1) &&
      s.parts.length < parts.length
    ) {
      let pool = parts.map((_, i) => i).filter((i) => !has(i));
      s.choice = [];
      while (pool.length && s.choice.length < 3)
        s.choice.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
    }
    if (s.choice) {
      updateUI();
      choose();
      persist();
    }
    return;
  }
  if (st % 4 === 0 && !s.boss) {
    spawn(8, 285, -0.95);
    s.boss = true;
    s.banner = "Drill lord";
    s.bannerT = 1.6;
    tone(125, 40, 1, 0.4, "triangle");
  }
  if (s.spawn > 0) return;
  let surge = st === 1 && s.enemy.length < 9 && power() >= 20;
  s.spawn += Math.max(
    0.14,
    (st === 1 ? (surge ? (save.tech[0] ? 0.28 : 0.41) : 0.61) : 0.46) /
      (1 + 0.125 * st),
  );
  if (s.enemy.length >= 310) return;
  if (st >= 2 && s.t > (s.rush || 0)) {
    s.rush = s.t + 6 + R() * 2;
    let side = R() < 0.5 ? 1 : -1;
    for (let i = 0; i < Math.min(30, 5 + st); i++) {
      let e = spawn(i % 5 === 0 ? 5 : 4, 370, side * 1.57 + (R() - 0.5) * 1.2);
      e.speed *= 1.45;
    }
  }
  let a = R() * TAU;
  for (
    let i = 0;
    i < Math.min(6, 1 + Math.floor(st / 5) + (R() < 0.16 && st > 1 ? 2 : 0));
    i++
  ) {
    let u = R(),
      k =
        u < 0.13 && st >= 3
          ? 7
          : u < 0.23 && st >= 2
            ? 6
            : u < 0.48 && st >= 2
              ? 5
              : 4;
    spawn(k, 315 + 100 * R(), a + i * 0.22, st >= 3 && R() < 0.045);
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
  if (has(2) && s.kills % 8 === 0) s.hp = Math.min(s.max, s.hp + 2);
  let big = e.k === 8 || e.elite;
  if (big) {
    shake = 9;
    freeze = 0.06;
    ring(e, 174, gold);
    if (e.k === 8) {
      chord(true);
      s.bullets = s.bullets.filter((b) => b.ally);
      for (let b of s.loot) b.pull = true;
      s.banner = "Drill lord down";
      s.bannerT = 1.2;
    }
    s.hp = Math.min(s.max, s.hp + 18);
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
  let value = Math.round(
    (e.k === 8 ? 65 : e.elite ? 20 : e.k === 7 ? 6 : 2) *
      (1 + 0.16 * s.stage) *
      (1 + save.tech[2] * 0.25),
  );
  s.loot.push({
    x: e.x,
    y: e.y,
    value: crit ? Math.ceil(value * 1.5) : value,
    t: 0,
    pull: big || crit,
  });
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
function hurt(n) {
  if (s.hurt > 0) return;
  s.hurt = 0.55;
  s.hp -= Math.ceil(n * (1 + s.stage * 0.12) * (s.form === 1 ? 0.63 : 1));
  shake = 6;
  tone(165, 44, 0.32, 0.3, "triangle");
  sparks(s, red, 9);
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
      e.x = s.x - (370 * dx) / d;
      e.y = s.y - (370 * dy) / d;
      continue;
    }
    if (e.k === 5) a += 0.58 * Math.sin(s.t * 6 + e.id);
    let v = e.speed * (has(5) ? 0.8 : 1) * dt;
    if (e.k === 6 && d < 195) v *= d < 137 ? -0.6 : 0;
    if (e.k === 7 || e.k === 8) {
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
      for (let j = 0; j < 12; j++) bullet(e, a + (j * TAU) / 12, 115);
      e.volley = 2.1;
    }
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
    (dt * (164 + Math.min(75, s.lv[4] * 10)) * (s.form === 2 ? 1.45 : 1)) /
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
    for (let b of s.loot) b.pull = true;
    tone(320, 45, 0.42, 0.29);
    tone(165, 650, 0.25, 0.12, "triangle");
    shake = Math.max(4, shake);
  }
  weapons();
  enemies(dt);
  for (let b of s.loot) {
    b.t += dt;
    let d = dist(b, s) || 0.1;
    if (d < 225 + s.lv[4] * 35 || s.lv[4] >= 5 || b.t > 2.6) b.pull = true;
    if (b.pull && b.t > 0.18) {
      let f = Math.min(1, (dt * (370 + d * 2.4)) / d);
      b.x += (s.x - b.x) * f;
      b.y += (s.y - b.y) * f;
      if (d < 24) {
        s.cash += b.value;
        s.total += b.value;
        b.gone = true;
        if (has(1)) s.charge++;
        if (s.t > (s.ping || 0)) {
          tone(600 + (s.kills % 5) * 75, 1100, 0.11, 0.074);
          s.ping = s.t + 0.19;
          effect("number", s, gold, 0.48, { n: "+" + b.value, dx: 26 });
        }
      }
    }
  }
  s.loot = s.loot.filter((b) => !b.gone);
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
    for (let b of s.loot) b.pull = true;
    area(s, 230, power() * 2, cyan);
    chord(true);
    hint("Overdrive · +65% damage & repair");
  }
  if (s.auto && !shopOpen && s.t >= (s.autoTime || 0)) {
    let best = 0;
    for (let i = 1; i < 5; i++)
      if (price(i, false)[0] < price(best, false)[0]) best = i;
    if (s.cash >= price(best, false)[0]) buy(best, true);
    s.autoTime = s.t + 0.28;
  }
  wave();
  if (s.t - lastSave >= 2) {
    persist();
    lastSave = s.t;
  }
  if (s.t >= uiTime) {
    updateUI();
    uiTime = s.t + 0.12;
  }
}
