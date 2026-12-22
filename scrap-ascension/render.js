const canvas = $("game"),
  g = canvas.getContext("2d", { alpha: false });
const sprites = [0, 1, 2, 3, 4, 5, 6, 7, 8, "deck"].map((n) => {
  let im = new Image();
  im.src = "assets/" + n + ".webp";
  return im;
});
const grounds = [0, 1, 2, 3].map((i) => {
  let im = new Image();
  im.src = "assets/zone" + i + ".webp";
  return im;
});
const equipment = Array.from({ length: 9 }, (_, i) => {
  let im = new Image();
  im.src = "assets/gear" + i + ".webp";
  return im;
});
let W, H, Z, D, cx, cy, offsetX, offsetY;
// Keep the DOM HUD at native resolution. Only lower the battlefield resolution
// after sustained slow frames, and restore with hysteresis between crowds.
let resolutionLimit = 1.75,
  slow = 0,
  fast = 0;
const units = new Map();
let floorTile;
const damageText = new Map();
function adapt(dt) {
  if (dt <= 0 || dt > 0.15) return;
  slow = dt > 0.029 ? slow + 1 : Math.max(0, slow - 2);
  fast = dt < 0.021 && s.enemy.length < 145 ? fast + 1 : 0;
  if (slow >= 12 && (D > 1.03 || (D > 0.9 && W * H > 750000))) {
    resolutionLimit =
      D > 1.28
        ? Math.max(1, Math.min(1.25, Math.sqrt(940000 / W / H)))
        : W * H > 750000
          ? 0.88
          : 1;
    slow = 0;
    size();
  } else if (fast > 160 && resolutionLimit < 1.75) {
    resolutionLimit = 1.75;
    fast = 0;
    size();
  }
}
function size() {
  W = innerWidth;
  H = innerHeight;
  D = Math.min(devicePixelRatio, resolutionLimit, Math.sqrt(2600000 / W / H));
  units.clear();
  floorTile = null;
  damageText.clear();
  canvas.width = W * D;
  canvas.height = H * D;
  Z = Math.max(0.42, Math.min(W / 642, H / 712, 1.55));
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
// Cache repeated damage values. Discard the least recent batch rather than
// retaining a growing texture collection across an endless run.
function damageLabel(str, x, y, color, n) {
  const key = str + color + n,
    px = D * Z;
  let entry = damageText.get(key);
  if (!entry) {
    entry = document.createElement("canvas");
    const c = entry.getContext("2d");
    c.font = n + "px Barlow";
    entry.width = Math.ceil((c.measureText(str).width + 8) * px);
    entry.height = Math.ceil((n + 10) * px);
    c.scale(px, px);
    c.font = n + "px Barlow";
    c.lineWidth = 3;
    c.strokeStyle = "#07111c";
    c.strokeText(str, 4, n + 2);
    c.fillStyle = color;
    c.fillText(str, 4, n + 2);
    if (damageText.size >= 80) damageText.clear();
    damageText.set(key, entry);
  }
  g.drawImage(
    entry,
    x - entry.width / (px * 2),
    y - n - 2,
    entry.width / px,
    entry.height / px,
  );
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
  // Bake the mirrored sprite and ground shadow once per enemy type and size.
  if (k >= 4 && k <= 7 && r < 63) {
    const lit = flash > 0 && !save.reduced;
    const id = (k * 1000 + Math.round(r) + (lit ? 10000 : 0)) * dir;
    let sheet = units.get(id);
    if (!sheet) {
      sheet = document.createElement("canvas");
      sheet.width = sheet.height = Math.ceil(r * D * Z * 2.4);
      const c = sheet.getContext("2d");
      const scale = sheet.width / (r * 2.4);
      c.translate(sheet.width / 2, sheet.height / 2);
      c.scale(dir * scale, scale);
      c.fillStyle = "#01050aae";
      c.beginPath();
      c.ellipse(0, r * 0.65, r * 0.86, r * 0.36, 0, 0, TAU);
      c.fill();
      const h = (2 * r * im.height) / im.width;
      c.drawImage(im, -r, -h * 0.53, 2 * r, h);
      if (lit) {
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.43;
        c.drawImage(im, -r, -h * 0.53, 2 * r, h);
      }
      units.set(id, sheet);
    }
    // Snap the pre-sized sprite to the backing pixels. No per-unit resampling.
    const px = D * Z,
      half = sheet.width * 0.5;
    g.drawImage(
      sheet,
      (Math.round(x * px + offsetX - half) - offsetX) / px,
      (Math.round((y + bob) * px + offsetY - half) - offsetY) / px,
      sheet.width / px,
      sheet.height / px,
    );
    return;
  }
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
  offsetX = (cx + (R() - 0.5) * q - x * Z) * D;
  offsetY = (cy + (R() - 0.5) * q - y * Z) * D;
  g.setTransform(D * Z, 0, 0, D * Z, offsetX, offsetY);
  let w = W / Z / 2 + 35,
    h = H / Z / 2 + 105;
  // Mirrored terrain and drifting particles keep the deck continuous while kiting.
  const zoneId = zone(),
    tile = 844,
    th = tile * 0.83;
  function terrain(k) {
    let deck = grounds[k];
    if (!deck.naturalWidth) deck = sprites[9];
    if (!deck.naturalWidth) return;
    // Pre-scale and shade a single tile at backing resolution. During a
    // district crossfade draw the outgoing tile directly to avoid thrashing.
    const px = D * Z,
      tw = Math.round(tile * px),
      height = Math.round(th * px);
    if (k === zoneId) {
      if (floorTile?.source !== deck) {
        floorTile = document.createElement("canvas");
        floorTile.source = deck;
        floorTile.width = tw;
        floorTile.height = height;
        const ctx = floorTile.getContext("2d", { alpha: false });
        ctx.drawImage(deck, 0, 0, tw, height);
        ctx.fillStyle = ["#020d1e3a", "#1908034a", "#0b042640", "#06122365"][k];
        ctx.fillRect(0, 0, tw, height);
      }
      deck = floorTile;
    }
    const ox = Math.round(offsetX - 291 * px),
      oy = Math.round(offsetY - 242 * px);
    for (let i = Math.floor(-ox / tw); i * tw + ox < canvas.width; i++) {
      for (
        let j = Math.floor(-oy / height);
        j * height + oy < canvas.height;
        j++
      ) {
        const sx = i % 2 ? -1 : 1,
          sy = j % 2 ? -1 : 1;
        g.setTransform(
          sx,
          0,
          0,
          sy,
          ox + tw * (i + (sx < 0)),
          oy + height * (j + (sy < 0)),
        );
        g.drawImage(deck, 0, 0, tw, height);
      }
    }
    g.setTransform(px, 0, 0, px, offsetX, offsetY);
  }
  const fade = save.reduced ? 1 : Math.min(1, (t - s.arrival) / 2);
  if (fade < 1 && s.stage > 1) {
    terrain((zoneId + 3) % 4);
    g.globalAlpha = fade;
  }
  terrain(zoneId);
  g.globalAlpha = 1;
  if (!save.reduced) {
    let ink = ["#72f9c5", "#ff873b", "#cf9bff", "#cdf3ff"][zoneId];
    for (let i = 0; i < (s.enemy.length > 180 ? 20 : 56); i++) {
      let u = ((i % 4) + 2) * 0.24,
        v = (zoneId === 3 ? 47 : zoneId === 1 ? -59 : -11) * u;
      let a = (cx / Z) * 2 + 90,
        b = (cy / Z) * 2 + 210;
      let px = x - w + ((((i * 433.7 - x * u + t * 13 * u) % a) + a) % a);
      let py = y - h + ((((i * 269.3 - y * u + t * v) % b) + b) % b);
      g.globalAlpha = 0.4 + 0.32 * Math.sin(i * 1.84 + t * 2.2);
      if (zoneId !== 3) glow(px, py, 6 * u, ink);
      line(px, py, px + 1, py + v * 0.065, ink, 2 * u);
    }
    g.globalAlpha = 1;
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
  if (s.frost?.until > t) {
    circle(s.frost.x, s.frost.y, s.frost.r, "#3dbfff26");
    circle(s.frost.x, s.frost.y, s.frost.r, "#83eaff90", 2);
  }
  for (let m of s.mines) {
    glow(m.x, m.y, 52, "#8a1ac0");
    if (equipment[7].naturalWidth) {
      g.globalCompositeOperation = "lighter";
      g.drawImage(equipment[7], m.x - 22, m.y - 22, 44, 44);
      g.globalCompositeOperation = "source-over";
    }
    if (m.t < 4.35) {
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = "#fa83ffac";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(
          m.x,
          m.y,
          120 - ((t * 104 + i * 33) % 95),
          i + t * 2.5,
          i + t * 2.5 + 2.3,
        );
        g.stroke();
      }
    }
  }
  for (let m of s.missiles) {
    g.save();
    g.translate(m.x, m.y);
    g.rotate(Math.atan2(m.vy, m.vx));
    glow(-6, 0, 21, "#ff6600");
    line(-31, 0, 0, 0, gold, 4);
    line(-10, 0, 6, 0, "#fff1bb", 6);
    line(4, 0, 10, 0, red, 5);
    g.restore();
  }
  // Keep larger threats and charge lanes legible over the small crawlers.
  for (let layer = 0; layer < 2; layer++) {
    for (let e of s.enemy) {
      const simple = e.k === 4 && !e.elite && s.mark !== e.id;
      if ((layer === 0) !== simple) continue;
      if (
        e.aim == null &&
        (Math.abs(x - e.x) > cx / Z + e.r * 2.4 ||
          Math.abs(y - e.y) > cy / Z + e.r * 2.4)
      )
        continue;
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
      if ((e.elite && e.hp < e.max) || e.k === 8) {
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
    g.rotate(t * 9 + p.a);
    g.globalCompositeOperation = "lighter";
    if (equipment[5].naturalWidth) g.drawImage(equipment[5], -20, -20, 40, 40);
    g.restore();
    g.strokeStyle = "#68faff99";
    g.lineWidth = 3;
    g.beginPath();
    let r = Math.hypot(p.x - x, (p.y - y) / 0.88);
    g.ellipse(x, y, r, r * 0.88, 0, p.a - 0.7, p.a);
    g.stroke();
  }
  const count = fleet();
  for (let i = 0; i < Math.max(count, s.wasps.length); i++) {
    const p = s.wasps[i] || drone(i);
    if (!p) continue;
    g.save();
    g.translate(p.x, p.y);
    g.rotate((p.angle ?? s.t) + Math.PI * 0.75);
    if (p.cuts) line(0, 0, 25, 25, "#ffae2e9c", 4);
    g.globalCompositeOperation = "lighter";
    if (equipment[3].naturalWidth) g.drawImage(equipment[3], -16, -16, 32, 32);
    g.restore();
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
    if (f.kind === "cut") {
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.angle);
      g.scale(1, 0.92);
      g.globalAlpha = a * 0.84;
      const reach = f.reach * (1 - a * a * 0.4);
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        let mid = reach * (1 - 0.13 * i);
        g.arc(0, 0, mid, -f.half, f.half);
        g.quadraticCurveTo(
          mid * (1.35 - 0.15 * i),
          0,
          Math.cos(f.half) * mid,
          -Math.sin(f.half) * mid,
        );
        g.fillStyle = i === 0 ? f.c + "b0" : f.c + "44";
        g.fill();
        g.strokeStyle = i === 0 ? "#ffffff" : f.c;
        g.lineWidth = i === 0 ? 3 : 1;
        g.stroke();
      }
      g.restore();
    } else if (f.kind === "echo") {
      let p = u ** 3,
        X = f.x + (x - f.x) * p + Math.sin(u * Math.PI) * f.bend,
        Y = f.y + (y - f.y) * p;
      glow(X, Y, 10, cyan);
      line(X, Y, X + (x - X) * 0.05, Y + (y - Y) * 0.05, "#d0fffe", 3);
    } else if (f.kind === "beam") {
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
      damageLabel(f.n, f.x + f.dx, f.y - 22 - u * 42, f.c, f.crit ? 27 : 19);
    }
  }
  g.globalAlpha = 1;
  fx = fx.filter((f) => f.t > 0);
  for (let b of s.bullets) {
    if (Math.abs(x - b.x) > w + 20 || Math.abs(y - b.y) > h) continue;
    let c = b.ally ? gold : "#ff2357";
    glow(b.x, b.y, 20, c);
    line(b.x, b.y, b.x - b.vx * 0.08, b.y - b.vy * 0.08, c, 6);
    circle(b.x, b.y, 4, "#fffbdf");
  }
  g.setTransform(D, 0, 0, D, 0, 0);
  // The edge shading is a static CSS layer. Update only on damage.
  const hurt = s.hurt > 0.29 && !save.reduced;
  if (hurt !== wasHurt) {
    $("hud").classList.toggle("damaged", hurt);
    wasHurt = hurt;
  }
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
let last = 0,
  wasHurt = false;
function frame(now) {
  let dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (mode === "play") {
    if (freeze > 0) freeze -= dt;
    else {
      // Split long frames evenly. Avoid a second full collision pass for
      // the tiny remainder of a 16.7 ms frame.
      const ticks = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < ticks && mode === "play"; i++) step(dt / ticks);
    }
    adapt(dt);
    draw(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
