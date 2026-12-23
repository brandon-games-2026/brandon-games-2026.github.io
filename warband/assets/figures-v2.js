// Sprite coordinates are 64 × 80. The existing texture cache holds each expression.
const ink = "#493452",
  gold = "#ffcf65",
  light = "#fff4cd";
function shape(g, d, fill, stroke = ink, width = 1) {
  const path = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(path);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(path);
  }
}
function spot(g, x, y, a, b, color, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}
function star(g, x, y, size, color = light) {
  g.save();
  g.translate(x, y);
  g.scale(size / 5, size / 5);
  shape(g, "M0 -6 Q1 -1 5 0 Q1 1 0 6 Q-1 1 -5 0 Q-1 -1 0 -6", color, null);
  g.restore();
}
export function face(g, x, y, k, pose, options, original) {
  if (options.glowEyes || pose === "spark" || k < 0.68) return original();
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (let d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    g.translate(4.4, 0);
    if (options.blush !== false && pose !== "hurt")
      spot(g, 2.5, 3.1, 2.45, 1.32, "#ff83889c");
    if (pose === "blink") shape(g, "M-1.5 .2 Q0 1.6 1.6 0", null, ink, 1.4);
    else if (pose === "hurt")
      shape(g, "M1.6 -1.7 L-1.4 0 1.6 1.7", null, ink, 1.35);
    else {
      spot(g, 0, 0, 1.95, 2.55, options.eye || "#382a45");
      spot(g, 0, 1.15, 1.15, 0.78, "#84617a");
      spot(g, -d * 0.58, -0.94, 0.82, 0.8, "#fff");
      if (pose === "mad") shape(g, "M-2 -1.2 L2.1 -3.2", null, ink, 1.6);
      if (pose === "worry") shape(g, "M-1.6 -4 Q-.5 -3 1.6 -3", null, ink, 1.1);
    }
    g.restore();
  }
  if (pose === "mad" || pose === "hurt")
    spot(g, 0, 3.45, 1.45, 1.23, "#8c4e60");
  else if (pose === "worry") shape(g, "M-1.5 4 Q0 2 1.5 4", null, ink, 1.1);
  else shape(g, "M-1.65 2.8 Q0 5 1.65 2.8", null, "#793f56", 1.05);
  g.restore();
}
function details(g, id, rank, pose) {
  const trim = rank === 3 ? gold : rank === 2 ? "#d7efff" : "#f8c07c";
  const gem = rank === 3 ? "#ff7576" : "#6edbd6";
  const blade = rank === 3 ? "#ffdd76" : "#bfd8f7";
  const strike = pose === "mad";
  switch (id) {
    case "firework":
      for (const i of [0, 1, 2])
        shape(
          g,
          `M${40 + 5 * i} ${40 - 7 * i}l7 5`,
          null,
          i === 1 ? "#fe777b" : light,
          2.8,
        );
      star(g, 33, 22, 4, gold);
      star(g, 56, 25, strike ? 7 : 3, "#ffe693");
      break;
    case "frostling":
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(32, 56);
        g.rotate((i * Math.PI) / 3);
        shape(
          g,
          "M0 -7V7 M-2 -6L0 -4 2 -6 M-2 6L0 4 2 6",
          null,
          "#508fcb",
          1.35,
        );
        g.restore();
      }
      break;
    case "gnome":
      shape(g, "M21 26Q32 29 43 26", null, "#913957", 2.6);
      star(g, 36, 27, 3.8, gold);
      break;
    case "rogue":
      shape(g, "M21 44 Q32 35 43 44", null, "#a185bd", 1.6);
      for (let d of [-1, 1]) spot(g, 32 + 3.8 * d, 48, 1.65, 1.5, "#86f9d2");
      shape(g, "M24 53Q34 56 43 50", null, "#ea6872", 2.7);
      break;
    case "beekeeper":
      for (const x of [26, 38]) {
        spot(g, x, 58, 4, 3.3, "#f6b841");
        shape(g, `M${x} 55v6`, null, "#795845", 1.6);
      }
      star(g, 38, 28, 3);
      break;
    case "storm":
      shape(g, "M34 49L26 60H31L29 68 39 56H34L37 49Z", gold, "#664e86", 0.8);
      shape(g, "M19 11Q24 6 29 7", null, "#f0e6ff", 1.6);
      break;
    case "drummer":
      shape(
        g,
        "M18 57L23 66 28 57 33 66 38 57 43 66 46 57",
        null,
        "#db665b",
        1.9,
      );
      star(g, 32, 26, 4, gold);
      break;
    case "giant":
      for (const x of [29, 35]) spot(g, x, 38, 1.95, 1.55, "#a6ffe0");
      shape(g, "M26 50L32 45 38 50 32 59Z", "#527875", ink);
      star(g, 32, 51, 4.5, "#a6ffe0");
      break;
    case "ram":
      shape(g, "M23 53Q32 59 44 51L42 59 32 64 25 60Z", "#db707e");
      star(g, 32, 59, 3.7, light);
      break;
    case "mime":
      shape(g, "M25 44L32 47 39 44V51L32 48 25 51Z", "#e86877");
      star(g, 48, 39, 4, "#fff");
      break;
    case "wolf":
      shape(g, "M23 43L35 44 31 54Z", "#6d98df");
      star(g, 30, 47, 3);
      break;
    case "tinker":
      for (const x of [27, 37]) {
        spot(g, x, 41, 4.2, 3.8, "#90503e");
        spot(g, x, 41, 3, 2.8, "#7cd0e2");
        spot(g, x - 1, 40, 1, 1, "white");
      }
      break;
    case "bard":
      shape(g, "M15 57Q22 52 29 57 M20 54L44 39", null, "#ffe2a2", 1.3);
      star(g, 30, 27, 3, gold);
      break;
    case "falconer":
      shape(g, "M20 47L37 45 34 51 22 51Z", "#d96947");
      star(g, 30, 48, 3, light);
      spot(g, 46, 18, 1.4, 1.6, ink);
      break;
    case "duelist":
      shape(g, "M17 45L35 44 31 50 21 49Z", "#fcdec2");
      star(g, 15, 49, 4, gold);
      break;
    case "golem":
      shape(g, "M32 48L38 55 32 62 26 55Z", "#72cbc4");
      star(g, 32, 55, 4.5);
      break;
    case "dragonling":
      shape(g, "M24 52Q32 57 40 52 M24 58Q32 63 40 58", null, "#e4b583", 1.4);
      star(g, 32, 25, 3.7, gold);
      break;
    case "prism":
      shape(g, "M20 33L32 12 44 33 32 25Z", "#fff9", null);
      star(g, 37, 24, 4, "#fff");
      star(g, 25, 46, 3, "#fff");
      break;
    case "paladin":
      shape(g, "M23 29L22 21 28 24 32 17 36 24 42 21 41 29Z", gold, "#a56944");
      star(g, 32, 25, 3, "#fff");
      star(g, 24, 56, 6, light);
      break;

    case "squire":
      shape(g, "M22 25Q23 11 37 15L43 20Q34 16 29 25Z", "#ed7176", "#944860");
      shape(g, "M25 22Q29 14 36 17", null, "#ffd6ab", 1.8);
      shape(g, "M18.5 35 Q31 31 45.4 35", null, "#695576", 1.3);
      shape(g, "M20 33.6 Q31 30 44 33.6", null, "#fff4dc", 1.35);
      shape(g, "M34 51L42 47 45 50 37 56Z", "#e96168", "#9a4c5a");
      g.save();
      g.translate(45, 59);
      g.rotate(strike ? 0.98 : 0.27);
      shape(g, "M-2 -5L-3 -20 0 -27 3 -20 2 -5Z", blade);
      shape(g, "M0 -25L-2 -20 -1 -6 0 -6Z", "#fff", null);
      shape(g, "M-5 -5H5L4 -2H-4Z", gold);
      spot(g, 0, 0.5, 2.8, 2.7, "#815369");
      g.restore();
      spot(g, 22, 58, 13.4, 13.8, "#665373");
      spot(g, 22, 58, 12, 12.4, trim);
      spot(g, 22, 58, 10.6, 11, "#b25469");
      spot(g, 22, 56.5, 9.7, 9.4, "#eb7174");
      star(g, 22, 57, 8, light);
      spot(g, 22, 57, 2, 2, gold);
      for (const d of [-1, 1]) spot(g, 22 + d * 9, 58, 1, 1, light);
      break;
    case "knight":
      shape(g, "M20 30 Q32 28 43 30L42 33H21Z", "#433653");
      for (let d of [-1, 1]) spot(g, 32 + 5 * d, 31, 1.2, 1.2, "#8befff");
      shape(g, "M22 45L32 48 42 45 40 50 32 53 24 50Z", "#6698dc");
      star(g, 32, 54, 4, light);
      g.save();
      if (strike) {
        g.translate(46, 54);
        g.rotate(0.33);
        g.translate(-46, -54);
      }
      shape(g, "M43 52L42 22 46 13 50 22 49 52Z", blade);
      shape(g, "M46 16L43 22 44 51 46 51Z", "#fff", null);
      shape(g, "M39 51L46 53 53 51 52 55 46 57 40 55Z", gold);
      star(g, 46, 54, 2.5, gem);
      g.restore();
      break;
    case "archer":
      shape(g, "M35 25Q39 8 53 10 Q51 22 35 25Z", "#ee777a", "#a75155");
      shape(g, "M35 26L48 14", null, light, 1.2);
      shape(g, "M21 34Q31 29 42 34", null, "#8e674d", 2.4);
      shape(g, "M24 48L39 49 36 54 26 52Z", "#56b9a1");
      shape(g, "M39 50L47 57 43 59 36 52Z", "#65c6a2");
      star(g, 36, 50, 3, gold);
      shape(g, "M17 18Q-1 46 17 73", null, "#875057", 3.2);
      shape(g, "M17 19Q2 46 17 72", null, trim, 1.3);
      for (let y of [19, 72]) spot(g, 17, y, 2, 2, gold);
      if (!strike) {
        shape(g, "M5 48H34", null, "#5b4051", 1.4);
        shape(g, "M3 48L10 45V51Z", blade);
      }
      break;
    case "apprentice":
      shape(g, "M19 34Q31 37 43 34L45 39H18Z", "#af6094");
      star(g, 30, 35, 5, gold);
      star(g, 36, 22, 3);
      star(g, 43, 15, 1.7);
      shape(g, "M25 59L32 62 39 59", null, gold, 1.5);
      spot(g, 50, 51, 5, 5, "#8756c8");
      star(g, 50, 51, strike ? 8 : 4.8, "#ffe5a0");
      break;
    case "cleric":
      shape(g, "M21 35 Q32 18 43 35Q32 26 21 35Z", "#e49eaf", "#b6728b", 0.7);
      shape(g, "M25 49L32 53 39 49 39 54 32 58 25 54Z", "#ef8c9e", null);
      star(g, 32, 54, 4, gold);
      spot(g, 48, 42, 4.8, 5.8, "#eda14c");
      star(g, 48, 42, 4.3);
      break;
    case "sprout":
      for (let i = 0; i < 5; i++)
        spot(
          g,
          32 + Math.cos(i * 1.257) * 3,
          36 + Math.sin(i * 1.257) * 3,
          2.45,
          2.4,
          "#ff94a5",
        );
      spot(g, 32, 36, 2.4, 2.4, light);
      break;
    case "warden":
      spot(g, 51, 14, 6.3, 6.3, "#72d5d2");
      star(g, 51, 14, 5);
      shape(g, "M16 64Q32 77 48 64", null, trim, 1.6);
      star(g, 32, 48, 4, gold);
      break;
    case "scrapper":
      for (const x of [13, 51]) {
        spot(g, x, 58, 5.4, 5.4, "#e67665");
        star(g, x, 58, 4.4);
      }
      break;
    case "bear":
      shape(g, "M18 44Q32 51 46 44L42 51 32 54 21 51Z", "#d9576f", "#864259");
      star(g, 32, 50, 4, gold);
      break;
  }
}
export function finish(c, id, level, pose) {
  const g = c.getContext("2d"),
    scale = c.width / 64;
  g.save();
  details(g, id, level, pose);
  g.restore();
  const silhouette = document.createElement("canvas");
  silhouette.width = c.width;
  silhouette.height = c.height;
  const mask = silhouette.getContext("2d");
  mask.drawImage(c, 0, 0);
  mask.globalCompositeOperation = "source-in";
  mask.fillStyle = "#604369";
  mask.fillRect(0, 0, c.width, c.height);
  g.save();
  g.resetTransform();
  g.globalCompositeOperation = "destination-over";
  g.globalAlpha = 0.6;
  for (let i = 0; i < 8; i++)
    g.drawImage(
      silhouette,
      Math.cos((i * Math.PI) / 4) * scale * 1.03,
      (Math.sin((i * Math.PI) / 4) * 1.03 + 0.3) * scale,
    );
  g.restore();
  return c;
}
// Transient graphics live inside Pixi's world so zoom, pause and slow motion
// stay aligned. Only the replay is decorated. No writes to simulation data.
function paintEffect(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d");
  g.translate(96, 96);
  g.scale(2, 2);
  if (kind === "slash") {
    shape(g, "M-42 17 Q-20 -35 40 -10 Q-13 -19 -42 17", "#ffbb62", null);
    shape(g, "M-42 17 Q-10 -32 43 -8 Q-9 -20 -42 17", "#fffbe2", null);
    shape(g, "M-27 21 Q-7 -4 26 -5 Q-8 0 -27 21", "#fff9dd", null);
    star(g, 29, -12, 6);
  } else if (kind === "wake") {
    shape(g, "M-45 0 L-4 -2.5 0 0 -4 2.5Z", "#fff5c9", null);
  } else if (kind === "ring") {
    for (const r of [27, 32]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.lineWidth = r === 27 ? 3 : 1.5;
      g.strokeStyle = "#fff";
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      star(g, 32, 0, 6, "white");
      g.rotate(Math.PI / 3);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      star(g, 24 + (i % 2) * 6, 0, i % 2 ? 5 : 8, "#fff");
      g.rotate(Math.PI / 3);
    }
  }
  return c;
}
export function effects({ texture, Sprite, layer, tween, linear }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function pulse(kind, point, size, tint, turn = 0, duration = 0.27) {
    const sprite = new Sprite(texture("twFx" + kind, () => paintEffect(kind)));
    sprite.anchor.set(0.5);
    sprite.tint = tint;
    sprite.position.set(point.x, point.y);
    layer().addChild(sprite);
    const frame = (t) => {
      const slash = kind === "slash";
      sprite.rotation = turn + (slash ? 1.6 * (t - 0.5) : t * 0.47);
      sprite.alpha = Math.min(1, (1 - t) * 1.6);
      sprite.scale.set(
        (size / 192) *
          (slash
            ? 0.65 + 0.45 * Math.sin(t * 2.7)
            : 0.26 + 0.8 * (1 - (1 - t) ** 3)),
      );
    };
    frame(0);
    tween(duration, frame, { ease: linear, done: () => sprite.destroy() });
  }
  function cue(event, unit, source, target, center) {
    if (reduced.matches || !unit || unit.kind !== "unit" || !source || !target)
      return;
    const id = unit.id,
      hand = center(source),
      p = center(target);
    const dir = Math.sign(p.x - hand.x) || 1;
    const color = unit.tag === "moon" ? 0xb699ff : 0xffc156;
    if (event.k === "lunge") {
      source.twLean = dir;
      pulse("slash", p, event.big ? 116 : 86, 0xffffff, dir * -0.5, 0.23);
    } else if (event.k === "shoot") {
      source.twLean = dir;
      if (id === "archer" || id === "falconer")
        pulse("stars", hand, 41, 0xffec9b, 0, 0.18);
      else
        pulse("ring", hand, 60, event.s === "heal" ? 0x64ebbf : color, 0, 0.27);
    } else if (
      event.k === "hit" &&
      event.s !== "melee" &&
      event.s !== "thorns"
    ) {
      pulse(
        "stars",
        p,
        event.big ? 104 : 67,
        id === "frostling" ? 0x84deff : color,
        0,
        0.3,
      );
    } else if (event.k === "heal") pulse("ring", p, 86, 0x72e0ae, 0, 0.38);
  }
  function pose(actor) {
    if (actor.dead || !actor.unit) return;
    let t = actor.atkT;
    if (reduced.matches || t < 0 || !actor.twLean) {
      actor.body.rotation = 0;
      return;
    }
    // Weight shift, follow-through, then a damped return.
    const wind = Math.sin(Math.min(1, t / 0.08) * Math.PI);
    const drive = Math.sin(
      Math.max(0, Math.min(1, (t - 0.045) / 0.295)) * Math.PI,
    );
    actor.body.rotation =
      actor.twLean * (actor.atkShoot ? -0.13 : 0.19) * (drive - 0.48 * wind);
    if (!actor.atkShoot) actor.body.y -= 5 * drive;
  }
  function arrow(projectile, x, y, t, angle) {
    if (reduced.matches || !projectile.feather) return;
    if (!projectile.wake) {
      const wake = new Sprite(texture("twFxwake", () => paintEffect("wake")));
      wake.anchor.set(0.5);
      wake.scale.set(0.51);
      wake.alpha = 0.82;
      projectile.wake = wake;
      layer().addChild(wake);
      projectile.s.once("destroyed", () => {
        if (!wake.destroyed) wake.destroy();
      });
    }
    projectile.wake.position.set(x, y);
    projectile.wake.rotation = angle;
    projectile.wake.alpha = Math.sin(t * Math.PI) * 0.9;
  }
  return { cue, pose, arrow };
}
