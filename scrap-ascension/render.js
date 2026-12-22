const canvas = $("game"),
  g = canvas.getContext("2d", { alpha: false });
const sprites = [0, 1, 2, 3, 4, 5, 6, 7, 8, "deck"].map((n) => {
  let im = new Image();
  im.src = "assets/" + n + ".webp";
  return im;
});
let W, H, Z, D, cx, cy;
function size() {
  W = innerWidth;
  H = innerHeight;
  D = Math.min(devicePixelRatio, 1.75, Math.sqrt(2600000 / W / H));
  canvas.width = W * D;
  canvas.height = H * D;
  Z = Math.max(0.42, Math.min(W / 590, H / 664, 1.55));
  cx = W / 2;
  cy = H / 2;
}
size();
addEventListener("resize", size);
function circle(x, y, r, c, w = 0) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  if (w) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  } else {
    g.fillStyle = c;
    g.fill();
  }
}
function line(x, y, tx, ty, c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(tx, ty);
  g.stroke();
}
function label(str, x, y, color, n) {
  g.font = n + "px Barlow";
  g.textAlign = "center";
  g.lineWidth = 3;
  g.strokeStyle = "#07111c";
  g.strokeText(str, x, y);
  g.fillStyle = color;
  g.fillText(str, x, y);
}
const halos = {};
function glow(x, y, r, c) {
  if (!halos[c]) {
    let h = (halos[c] = document.createElement("canvas"));
    h.width = h.height = 100;
    let b = h.getContext("2d"),
      f = b.createRadialGradient(50, 50, 0, 50, 50, 50);
    f.addColorStop(0, c);
    f.addColorStop(1, c + "00");
    b.fillStyle = f;
    b.fillRect(0, 0, 100, 100);
  }
  g.drawImage(halos[c], x - r, y - r, r * 2, r * 2);
}
function sprite(k, x, y, r, dir, bob, flash) {
  let im = sprites[k];
  if (!im.naturalWidth) return;
  g.save();
  g.translate(x, y);
  g.fillStyle = "#01050aae";
  g.beginPath();
  g.ellipse(0, r * 0.65, r * 0.86, r * 0.36, 0, 0, TAU);
  g.fill();
  g.scale(dir, 1);
  g.translate(0, bob);
  let h = (2 * r * im.height) / im.width;
  g.drawImage(im, -r, -h * 0.53, 2 * r, h);
  if (flash > 0 && !save.reduced) {
    g.globalAlpha = flash * 5;
    g.globalCompositeOperation = "lighter";
    g.drawImage(im, -r, -h * 0.53, 2 * r, h);
  }
  g.restore();
}

const labelCells = new Set();
function draw(dt) {
  let x = s.x,
    y = s.y,
    t = s.t,
    q = save.reduced ? 0 : shake;
  shake = Math.max(0, shake - dt * 32);
  g.setTransform(D, 0, 0, D, 0, 0);
  g.translate(cx + (R() - 0.5) * q, cy + (R() - 0.5) * q);
  g.scale(Z, Z);
  g.translate(-x, -y);
  let w = W / Z / 2 + 35,
    h = H / Z / 2 + 105;
  let deck = sprites[9],
    tile = 680;
  g.fillStyle = "#152531";
  g.fillRect(x - w, y - h, 2 * w, 2 * h);
  if (deck.naturalWidth)
    for (let i = Math.floor((x - w) / tile); i <= (x + w) / tile; i++)
      for (
        let j = Math.floor((y - h) / (tile * 0.8));
        j <= (y + h) / (tile * 0.8);
        j++
      )
        g.drawImage(
          deck,
          (i - 0.0) * tile,
          j * tile * 0.8,
          tile + 1,
          tile * 0.8 + 1,
        );
  g.fillStyle = ["#02111f66", "#2e0c0866", "#14102f77"][
    Math.floor((s.stage - 1) / 4) % 3
  ];
  g.fillRect(x - w, y - h, 2 * w, 2 * h);
  // Furnace grates and running lights share world coordinates with the plates.
  let zone = Math.floor((s.stage - 1) / 4) % 3;
  for (let i = Math.floor((x - w) / tile) - 1; i <= (x + w) / tile; i++) {
    for (
      let j = Math.floor((y - h) / (tile * 0.8)) - 1;
      j <= (y + h) / (tile * 0.8);
      j++
    ) {
      let X = i * tile + 201,
        Y = j * tile * 0.8 + 26;
      g.save();
      g.translate(X, Y);
      g.scale(1, 0.44);
      g.globalAlpha = 0.35 + 0.08 * Math.sin(t * 5);
      glow(0, 0, 142, zone === 2 ? violet : "#ff700f");
      g.restore();
      if (!save.reduced)
        for (let n = 0; n < 8; n++) {
          let l = (t * 0.53 + n * 0.135) % 1;
          g.globalAlpha = 1 - l;
          g.fillStyle = n % 2 ? "#ffd988" : "#ff7f13";
          g.fillRect(X + Math.sin(n * 4 + i) * 54 + 19 * l, Y - l * 90, 2, 3);
        }
      g.globalAlpha = 1;
      glow(X - 187, Y + 60, 15, cyan);
      if (zone === 1) {
        g.globalAlpha = 0.17;
        glow(X + 290, Y + 190, 240, "#f94a12");
        g.globalAlpha = 1;
      }
    }
  }
  if (s.crate) {
    let X = s.crate.x,
      Y = s.crate.y;
    circle(X, Y, 24 + Math.sin(t * 4) * 3, cyan, 1.5);
    glow(X, Y, 44, cyan);
    g.fillStyle = "#0f3043";
    g.fillRect(X - 14, Y - 14, 28, 28);
    g.fillStyle = cyan;
    g.fillRect(X - 10, Y - 3, 20, 6);
    g.fillRect(X - 3, Y - 10, 6, 20);
    label("OVERDRIVE", X, Y - 32, cyan, 15);
  }
  for (let p of s.strikes) {
    circle(p.x, p.y, p.r, "#ff311644");
    circle(p.x, p.y, p.r, "#ff6555", 2);
    circle(p.x, p.y, (p.r * p.t) / p.life, "#ffb177", 3);
    for (let i = 0; i < 4; i++) {
      let a = (i * TAU) / 4;
      line(
        p.x + Math.cos(a) * (p.r + 6),
        p.y + Math.sin(a) * (p.r + 6),
        p.x + Math.cos(a) * (p.r - 12),
        p.y + Math.sin(a) * (p.r - 12),
        red,
        5,
      );
    }
  }
  for (let m of s.mines) {
    circle(m.x, m.y, 18, violet, 2);
    circle(m.x, m.y, 11, "#221638");
    glow(m.x, m.y, 10 + Math.sin(t * 7) * 3, violet);
  }
  for (let m of s.missiles) {
    glow(m.x, m.y, 16, gold);
    line(m.x, m.y, m.x - m.vx * 26, m.y - m.vy * 26, gold, 3);
    circle(m.x, m.y, 4, "#fffad5");
  }
  for (let e of s.enemy) {
    if (Math.abs(x - e.x) > w + 60 || Math.abs(y - e.y) > h) continue;
    if (e.aim != null && e.cd > 0)
      line(
        e.x,
        e.y,
        e.x + Math.cos(e.aim) * 211,
        e.y + Math.sin(e.aim) * 211,
        "#ff4f4666",
        12,
      );
    if (e.queen) {
      glow(e.x, e.y, 118, violet);
      circle(e.x, e.y, e.r * 1.44, violet, 2);
      for (let i = 0; i < 4; i++) {
        let a = (e.theta || 0) + (TAU * i) / 4;
        sprite(
          5,
          e.x + Math.cos(a) * 80,
          e.y + Math.sin(a) * 80,
          22,
          e.x > x ? 1 : -1,
          0,
          0,
        );
      }
    }
    if (e.frozen > t) circle(e.x, e.y, e.r + 6, cyan, 3);
    if (e.elite) circle(e.x, e.y, e.r + 4, gold, 2);
    sprite(
      e.queen ? 6 : e.k,
      e.x,
      e.y,
      e.r * 1.67,
      e.x > x ? 1 : -1,
      Math.sin(t * 9 + e.id) * (e.k === 6 ? 5 : 2),
      e.flash,
    );
    if (e.hp < e.max || e.k === 8) {
      g.fillStyle = "#220709";
      g.fillRect(e.x - e.r, e.y - e.r * 1.55, 2 * e.r, 4);
      g.fillStyle = red;
      g.fillRect(e.x - e.r, e.y - e.r * 1.55, (2 * e.r * e.hp) / e.max, 4);
    }
    if (s.mark === e.id) {
      let r = e.r + 14 + Math.sin(t * 8) * 2;
      circle(e.x, e.y, r, gold, 2);
      for (let i = 0; i < 4; i++) {
        let a = (i * TAU) / 4 + t;
        line(
          e.x + Math.cos(a) * (r - 6),
          e.y + Math.sin(a) * (r - 6),
          e.x + Math.cos(a) * (r + 8),
          e.y + Math.sin(a) * (r + 8),
          gold,
          4,
        );
      }
    }
  }
  let r = s.form ? 39 + s.rank * 9 : 34 + Math.min(6, s.lv[4]),
    bob = Math.sin(t * (s.moving ? 16 : 5)) * 2;
  circle(x, y + 4, r + 3, "#4bedff80", 1.8);
  if (s.energy) {
    g.beginPath();
    g.arc(x, y + 4, r + 4, -Math.PI * 0.5, TAU * s.energy - Math.PI * 0.5);
    g.strokeStyle = gold;
    g.lineWidth = 3.5;
    g.stroke();
  }
  if (s.assembly > 0 && !save.reduced) {
    for (let i = 0; i < 12; i++) {
      let a = (i * TAU) / 12 + t,
        l = r + 170 * s.assembly ** 3;
      line(
        x + Math.cos(a) * l,
        y + Math.sin(a) * l,
        x + Math.cos(a) * (l + 17),
        y + Math.sin(a) * (l + 17),
        i % 2 ? cyan : gold,
        7,
      );
    }
  }
  if (s.boost > 0) {
    g.globalAlpha = 0.35;
    glow(x, y, 110, cyan);
    g.globalAlpha = 1;
    label("BOOST " + Math.ceil(s.boost), x, y - r - 14, cyan, 17);
  }
  if (s.lv[4] || s.rank > 1)
    for (let j of [-1, 1]) {
      let m = x + j * r * 0.95;
      line(m, y - 10, m, y + 11, "#192630", 11);
      line(m, y - 9, m, y + 10, gold, 6);
      if (s.rank > 1) {
        line(m, y, m, y - 43, "#101925", 15);
        line(m, y - 40, m, y - 44, cyan, 12);
      }
    }
  sprite(s.form, x, y, r, s.face, bob, s.hurt - 0.44);
  if (!s.form && t > 0.23) glow(x + s.face * (-0.09 * r), y + bob, 12, cyan);
  if (s.lv[4] >= 5 && t >= (s.shield || 0)) circle(x, y, r + 12, cyan, 2);
  for (let p of blades()) {
    g.save();
    g.translate(p.x, p.y);
    g.rotate(t * 11 + p.a);
    glow(0, 0, 26, cyan);
    for (let j = 0; j < 7; j++) {
      g.rotate(TAU / 7);
      g.fillStyle = "#e0faff";
      g.fillRect(-2, -15, 6, 10);
    }
    circle(0, 0, 10, "#204661");
    circle(0, 0, 7, cyan, 2);
    circle(0, 0, 3, gold);
    g.restore();
  }
  for (let i = 0; i < fleet(); i++) {
    let p = drone(i);
    glow(p.x, p.y, 16, cyan);
    circle(p.x, p.y, 8, "#182836");
    circle(p.x, p.y, 6, gold, 2.5);
    circle(p.x, p.y, 3, cyan);
  }
  labelCells.clear();
  let blasts = 0,
    smallRings = 0;
  for (let f of fx) {
    f.t -= dt;
    if (f.t <= 0) continue;
    if (
      f.kind !== "beam" &&
      f.kind !== "ring" &&
      (Math.abs(f.x - x) > w || Math.abs(f.y - y) > h)
    )
      continue;
    let a = f.t / f.life,
      u = 1 - a;
    g.globalAlpha = Math.min(1, a * 2);
    if (f.kind === "beam") {
      let X = f.x,
        Y = f.y,
        j = f.arc ? 6 : 1;
      for (let i = 1; i <= j; i++) {
        let xx = f.x + ((f.tx - f.x) * i) / j + (i < j ? R() * 18 - 9 : 0),
          yy = f.y + ((f.ty - f.y) * i) / j + (i < j ? R() * 18 - 9 : 0);
        line(X, Y, xx, yy, f.c + "50", 10 * a);
        line(X, Y, xx, yy, f.c, 4 * a);
        line(X, Y, xx, yy, "#fff", 1.7 * a);
        X = xx;
        Y = yy;
      }
    } else if (f.kind === "wreck") {
      let im = sprites[f.k],
        r = 7 * a + 2;
      if (!im.naturalWidth) continue;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += dt * 440;
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.angle + u * 9);
      g.drawImage(
        im,
        im.width * 0.35,
        im.height * 0.42,
        im.width * 0.27,
        im.height * 0.21,
        -r,
        -r * 0.7,
        r * 2,
        r * 1.4,
      );
      g.restore();
    } else if (f.kind === "spark") {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += dt * 370;
      line(
        f.x,
        f.y,
        f.x + f.vx * 0.052,
        f.y + f.vy * 0.052,
        f.chip ? "#8795a4" : a > 0.65 ? "#fff4ad" : f.c,
        f.chip ? 5 : 2,
      );
    } else if (f.kind === "blast") {
      if (f.r < 65 && ++blasts > 14) continue;
      glow(f.x, f.y, f.r * (1 + u), gold);
      circle(f.x, f.y, f.r * 0.74 * u, "#fff8cd", 4 * a);
    } else if (f.kind === "ring") {
      if (f.r < 100 && ++smallRings > 10) continue;
      let l = f.r * (1 - a * a);
      circle(f.x, f.y, l, f.c + "33", 14);
      circle(f.x, f.y, l, f.c, 3 * a);
    } else if (f.kind === "number") {
      const cell = Math.floor(f.x / 52) + 65536 * Math.floor(f.y / 36);
      if (
        !f.crit &&
        typeof f.n === "number" &&
        (labelCells.has(cell) || labelCells.size >= 12)
      )
        continue;
      labelCells.add(cell);
      label(f.n, f.x + f.dx, f.y - 22 - u * 42, f.c, f.crit ? 27 : 19);
    }
  }
  g.globalAlpha = 1;
  fx = fx.filter((f) => f.t > 0);
  for (let b of s.bullets) {
    let c = b.ally ? gold : "#ff2357";
    glow(b.x, b.y, 20, c);
    line(b.x, b.y, b.x - b.vx * 0.08, b.y - b.vy * 0.08, c, 6);
    circle(b.x, b.y, 4, "#fffbdf");
  }
  g.setTransform(D, 0, 0, D, 0, 0);
  let v = g.createRadialGradient(
    cx,
    cy,
    H * 0.16,
    cx,
    cy,
    Math.hypot(cx, H - cy),
  );
  v.addColorStop(0, "#01081200");
  v.addColorStop(1, s.hurt > 0.29 && !save.reduced ? "#de251bbb" : "#000510db");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  if (s.bannerT > 0 && s.banner !== "Drill lord") {
    g.globalAlpha = Math.min(1, s.bannerT * 2);
    label(
      s.banner.toUpperCase(),
      cx,
      Math.max(74, H * 0.2),
      gold,
      Math.min(30, W / 14, H / 17),
    );
    g.globalAlpha = 1;
  }
  if (s.chain > 0 && s.combo >= 5 && H > 510)
    label("×" + s.combo + " COMBO", W - 62, Math.max(92, H * 0.132), gold, 16);
  if (stick?.moved) {
    let b = stick,
      m = Math.min(1, 42 / (Math.hypot(b.x - b.ox, b.y - b.oy) || 1));
    circle(b.ox, b.oy, 43, "#07142066");
    circle(b.ox, b.oy, 43, "#ffffff88", 2);
    circle(b.ox + (b.x - b.ox) * m, b.oy + (b.y - b.oy) * m, 19, "#96efffa6");
  }
}
let last = 0;
function frame(now) {
  let dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (mode === "play") {
    if (freeze > 0) freeze -= dt;
    else
      for (let left = dt; left > 0 && mode === "play"; left -= 1 / 60)
        step(Math.min(left, 1 / 60));
    draw(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
