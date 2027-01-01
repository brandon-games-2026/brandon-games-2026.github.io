import * as T from "./three.js";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";

const pi = Math.PI;
// Keep procedural detail independent of the seeded street generator.
let seed = 7402;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvas(w, h, paint) {
  const paper = document.createElement("canvas");
  paper.width = w;
  paper.height = h;
  const c = paper.getContext("2d");
  paint(c, w, h);
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function dial(c, w, h, late) {
  const lens = c.createLinearGradient(0, 0, 0, h);
  lens.addColorStop(0, "#383031");
  lens.addColorStop(0.55, "#160f14");
  lens.addColorStop(1, "#241814");
  c.fillStyle = lens;
  c.fillRect(0, 0, w, h);
  c.scale(2, 2);
  c.shadowColor = "#ff321c";
  function segment(x, y, angle, on) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = on ? "#ff643a" : "#411e1b";
    c.shadowBlur = on ? 12 : 0;
    c.beginPath();
    for (const [a, b] of [
      [-27, 0],
      [-21, -6],
      [21, -6],
      [27, 0],
      [21, 6],
      [-21, 6],
    ])
      c.lineTo(a, b);
    c.closePath();
    c.fill();
    if (on) c.fill();
    c.restore();
  }
  const digits = late
    ? ["abcdg", "bc", "acdfg"]
    : ["abcdefg", "abcdef", "abcdef"];
  for (const [i, x] of [141, 263, 350].entries()) {
    c.save();
    c.translate(x, 108);
    c.transform(1, 0, -0.085, 1, 0, 0);
    for (const [k, [u, v, a]] of [
      [0, -62, 0],
      [31, -31, 1],
      [31, 31, 1],
      [0, 62, 0],
      [-31, 31, 1],
      [-31, -31, 1],
      [0, 0, 0],
    ].entries())
      segment(u, v, pi * 0.5 * a, digits[i].includes("abcdefg"[k]));
    c.restore();
  }
  c.fillStyle = "#ff6945";
  c.shadowBlur = 18;
  for (const y of [82, 137]) c.fillRect(195, y, 12, 12);
  c.font = "bold 16px sans-serif";
  c.fillText(late ? "PM" : "AM", 44, 63);
  c.shadowBlur = 0;
  c.fillStyle = "#aa9b83";
  c.font = "bold 11px sans-serif";
  c.fillText("ALARM", 33, 165);
  c.fillStyle = "#ff4920";
  c.beginPath();
  c.arc(52, 140, 6, 0, 2 * pi);
  c.fill();
  c.fillStyle = "#121216";
  c.fillRect(415, 18, 77, 185);
  for (let j = 0; j < 11; j++) {
    c.fillStyle = "#554b45";
    c.fillRect(422, 25 + j * 16, 63, 5);
    c.fillStyle = "#090807";
    c.fillRect(422, 27 + j * 16, 63, 5);
  }
  c.fillStyle = "rgba(255,245,224,.043)";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(415, 0);
  c.lineTo(0, 107);
  c.fill();
}
function letter(c, w, h, late, second = false, mark = null) {
  c.fillStyle = "#ffedbf";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 36000; i++) {
    c.fillStyle = "rgba(123,83,23," + random() * 0.12 + ")";
    c.fillRect(random() * w, random() * h, 2, 2);
  }
  c.fillStyle = "#debfa1";
  for (let j = 0; j < 6; j++) c.fillRect(0, 102 + 110 * j, w, 2);
  c.save();
  c.translate(0, 16);
  c.rotate(-0.048);
  c.fillStyle = "#1c2e50";
  c.textAlign = "center";
  c.font = "125px Hand, cursive";
  c.fillText(
    second ? "I saved you" : late ? "I walked" : "Pick me up",
    339,
    165,
    648,
  );
  c.font = "157px Hand, cursive";
  c.fillText(second ? "a seat." : late ? "home." : "at 3:15!", 328, 351, 605);
  c.fillStyle = "#ae272d";
  c.font = "116px Hand, cursive";
  c.fillText("Evie", 451, 522);
  if (mark) {
    const signature = document.createElement("canvas");
    signature.width = signature.height = 182;
    const g = signature.getContext("2d");
    g.drawImage(mark, 0, 0, 182, 182);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = c.fillStyle;
    g.fillRect(0, 0, 182, 182);
    c.drawImage(signature, 114, 363);
  } else {
    c.beginPath();
    c.moveTo(216, 517);
    c.bezierCurveTo(25, 373, 190, 355, 217, 432);
    c.bezierCurveTo(286, 340, 356, 415, 216, 517);
    c.fill();
  }
  c.restore();
}
// A second ink heart records the promise. Only the player's deliberate
// action changes the paper. Starting a new morning restores the print.
export function pledge(tex, paired) {
  const c = tex.pickup.image.getContext("2d");
  if (!paired) {
    if (tex.pickup.userData.clean)
      c.putImageData(tex.pickup.userData.clean, 0, 0);
  } else {
    tex.pickup.userData.clean ??= c.getImageData(0, 0, 720, 600);
    addHeart(c);
  }
  tex.pickup.needsUpdate = true;
}
function addHeart(c) {
  c.save();
  c.translate(117, 459);
  c.rotate(-0.16);
  c.scale(1.17, 1.17);
  c.fillStyle = "#234c69";
  c.beginPath();
  c.moveTo(0, 56);
  c.bezierCurveTo(-95, -12, -26, -72, 0, -25);
  c.bezierCurveTo(32, -72, 81, -11, 0, 56);
  c.fill();
  c.restore();
}
export function signedNote(tex, mark, paired) {
  const paper = tex.seatNote.image;
  letter(paper.getContext("2d"), paper.width, paper.height, true, true, mark);
  if (paired) addHeart(paper.getContext("2d"));
  tex.seatNote.needsUpdate = true;
}
export async function details(shapes, tex) {
  try {
    document.fonts.add(await new FontFace("Hand", "url(./note.woff)").load());
  } catch {}
  for (const late of [false, true]) {
    tex[late ? "late" : "time"] = canvas(1024, 440, (...args) =>
      dial(...args, late),
    );
    tex[late ? "homeNote" : "pickup"] = canvas(720, 600, (...args) =>
      letter(...args, late),
    );
  }
  tex.seatNote = canvas(720, 600, (...args) => letter(...args, true, true));
  shapes.soft = new RoundedBoxGeometry(1, 1, 1, 3, 0.095);
  shapes.trim = new RoundedBoxGeometry(1, 1, 1, 2, 0.032);
  // Turned ceramic and a pleated linen shade.
  shapes.vase = new T.LatheGeometry(
    [
      [0, 0],
      [0.085, 0],
      [0.09, 0.01],
      [0.086, 0.018],
      [0.115, 0.065],
      [0.122, 0.104],
      [0.118, 0.136],
      [0.097, 0.17],
      [0.056, 0.198],
      [0.038, 0.223],
      [0.038, 0.26],
      [0.043, 0.263],
      [0.043, 0.275],
      [0, 0.275],
    ].map(([r, y]) => new T.Vector2(r, y)),
    48,
  );
  shapes.shadeCloth = new T.CylinderGeometry(0.149, 0.208, 0.296, 96, 1, true);
  tex.lampsilk = canvas(1024, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#b98252");
    g.addColorStop(0.23, "#ffdca2");
    g.addColorStop(0.52, "#ffebbf");
    g.addColorStop(1, "#e2ae71");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      c.fillStyle =
        "rgba(70,30,4," + (0.1 * random() + (0.23 * (i % 16)) / 16) + ")";
      c.fillRect(i, 0, 1, h);
    }
    for (let y = 0; y < h; y++) {
      c.fillStyle = "rgba(134,62,15," + random() * 0.11 + ")";
      c.fillRect(0, y, w, 1);
    }
  });
  tex.snooze = canvas(512, 128, (c, w, h) => {
    c.fillStyle = "#383233";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ebdabe";
    c.textAlign = "center";
    c.font = "bold 48px sans-serif";
    c.fillText("S N O O Z E", 256, 81);
  });
  const folds = new T.PlaneGeometry(0.494, 1.985, 68, 14);
  const a = folds.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i),
      y = a.getY(i),
      wave = 58 * x + 0.47 * Math.sin(2.85 * y + 4 * x);
    a.setXYZ(
      i,
      x * (1 - 0.12 * y),
      y + 0.01 * Math.cos(wave),
      0.059 * Math.sin(wave) + 0.012 * Math.sin(2 * wave),
    );
  }
  folds.computeVertexNormals();
  shapes.drape = folds;
  tex.walnut = canvas(1024, 512, (c, w, h) => {
    c.fillStyle = "#aa7755";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3900; i++) {
      const y = random() * 560 - 24;
      c.strokeStyle =
        (random() < 0.56 ? "rgba(64,22,10," : "rgba(255,205,144,") +
        random() * 0.32 +
        ")";
      c.lineWidth = 0.2 + random() * 1.5;
      c.beginPath();
      for (let x = 0; x <= w; x += 5)
        c.lineTo(
          x,
          y +
            2 * Math.cos(x / 85 + y * 0.031) +
            7 * Math.cos(x / 177 + y * 0.043) +
            20 * Math.exp(-((x - 620) ** 2 + (y - 131) ** 2) / 29000) +
            random(),
        );
      c.stroke();
    }
    const vignette = c.createRadialGradient(498, 264, 65, 490, 260, 572);
    vignette.addColorStop(0, "#48180b00");
    vignette.addColorStop(1, "#30190e61");
    c.fillStyle = vignette;
    c.fillRect(0, 0, w, h);
  });
}
export function bedside(part, prop, shadow, late, level) {
  const wood = 0xe5cab2,
    brass = 0xbc915b;
  part(-2.89, 0.731, -4.25, 1.031, 0.063, 0.93, wood, "walnut", "trim");
  part(-2.89, 0.693, -4.25, 1.004, 0.018, 0.908, 0x3c241d);
  const x = -3.114,
    z = -4.474;
  shadow(x, z, 0.53, 0.45, 0.764);
  part(x, 0.764, z, 1, 1, 1, 0x496664, "", "vase");
  for (const [y, r] of [
    [0.773, 0.191],
    [1.036, 0.096],
    [1.056, 0.061],
  ])
    part(x, y, z, r, 0.014, r, brass, "", "pole");
  part(x, 1.096, z, 0.032, 0.134, 0.032, 0x674529, "", "pole");
  part(x, 1.275, z, 1, 1, 1, 0xffffff, "lampsilk", "shadeCloth");
  for (const [y, d] of [
    [1.127, 0.416],
    [1.423, 0.299],
  ])
    part(x, y, z, d, 0.028, d, 0x7d5433, "", "ring", pi / 2);
  part(x + 0.087, 1.05, z + 0.052, 0.003, 0.212, 0.003, brass, "", "pole");
  part(x + 0.087, 0.944, z + 0.052, 0.019, 0.038, 0.019, brass, "", "round");
  // Two worn paperbacks and the note propped against them.
  for (let j = 0; j < 2; j++) {
    const y = 0.787 + 0.047 * j,
      u = -2.595 - 0.014 * j,
      a = j ? 0.13 : -0.085;
    part(u, y, -4.39, 0.268, 0.041, 0.338, 0xe1cba5, "", "trim", 0, a);
    for (const k of [-1, 1])
      part(
        u,
        y + k * 0.021,
        -4.39,
        0.28,
        0.006,
        0.352,
        j ? 0x384e49 : 0x854034,
        "",
        "trim",
        0,
        a,
      );
  }
  const angle = -0.94;
  let promiseCard;
  if (!level) {
    part(
      -2.575,
      0.775,
      -3.989,
      0.248,
      0.024,
      0.095,
      0x7f532d,
      "",
      "trim",
      0,
      angle,
    );
    promiseCard = prop(-2.565, 0.902, -3.945, () => {
      part(0, 0, 0, 0.302, 0.251, 0.01, 0xc59a60);
      part(
        0,
        0,
        0.006,
        0.3,
        0.25,
        1,
        0xd6bda6,
        late ? "homeNote" : "pickup",
        "plane",
      );
      part(
        0,
        0.124,
        0.009,
        0.091,
        0.027,
        0.003,
        0xc9b078,
        "",
        "trim",
        0,
        0,
        -0.075,
      );
    });
    promiseCard.rotation.set(-0.24, angle, 0, "YXZ");
    shadow(-2.57, -3.94, 0.68, 0.304, 0.764);
  }
  shadow(-3.033, -4.023, 0.73, 0.415, 0.765);
  const radio = prop(-3.033, 0.763, -4.023, () => {
    for (const x of [-0.123, 0.123])
      part(x, 0.008, 0, 0.041, 0.016, 0.115, 0x211819, "", "soft");
    part(0, 0.088, 0, 0.362, 0.155, 0.173, 0xac805b, "walnut", "soft");
    part(0, 0.088, 0.081, 0.354, 0.15, 0.023, 0xc19464, "", "soft");
    part(0, 0.088, 0.087, 0.349, 0.144, 0.024, 0x231d1b, "", "soft");
    part(
      0,
      0.088,
      0.1,
      0.33,
      0.133,
      1,
      0xffffff,
      late ? "late" : "time",
      "plane",
    );
    for (let j = 0; j < 13; j++)
      part(
        -0.135 + j * 0.02,
        0.165,
        -0.04,
        0.01,
        0.004,
        0.049,
        0x201e20,
        "",
        "box",
      );
    for (let j = 0; j < 3; j++)
      part(
        0.056 + j * 0.038,
        0.17,
        0.036,
        0.031,
        0.014,
        0.039,
        j === 2 ? 0xbb4228 : 0x645950,
        "",
        "cushion",
      );
    part(-0.057, 0.165, 0.036, 0.165, 0.009, 0.061, 0x191413, "", "soft");
  });
  radio.rotation.y = -0.626;
  const button = prop(
    -0.057,
    0.178,
    0.036,
    () => {
      part(0, 0, 0, 0.152, 0.021, 0.051, 0x514847, "", "soft");
      part(0, 0.0108, 0, 0.137, 0.039, 1, 0xffffff, "snooze", "plane", -pi / 2);
    },
    radio,
  );
  button.userData.promiseCard = promiseCard;
  return button;
}
