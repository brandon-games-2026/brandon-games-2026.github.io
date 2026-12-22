import * as T from "./three.js";
import { studio, drawing, heart, rand, PI, half } from "./ward-art.js?v=41";
import { restraint } from "./restraint.js?v=41";

const { abs, hypot, cos, sin, min, max } = Math,
  S = T.MathUtils.smoothstep;
const green = 0x36524f,
  metal = 0x57625c,
  bone = 0xe2decb,
  black = 0x101816;
const white = 0xf7f6eb;
export const wardActions = {
  Left: ["left", "Work left arm loose", 0.65],
  Right: ["right", "Pull right arm free", 0.65],
  Shed: ["up", "Slip out", 0.78],
  Push: ["up", "Push open", 0.62],
  Pass: ["up", "Go through", 0.61],
  Take: ["up", "Take Evie’s transfer", 0.52],
  Knock: ["hold", "knock", 0.28],

  Leave: ["hold", "lift the note", 0.88],
  End: ["hold", "close eyes", 0.55],
};
export function visitingHours({
  memory,
  place,
  tone,
  noise,
  shoes,
  say,
  attach,
  close,
}) {
  let scene,
    art,
    jacket,
    stage = 0,
    pulls = 0,
    released = -1,
    time = 0,
    slit = 0,
    entrance,
    leaving = null,
    blink = 0;
  let loop = 0,
    wrong = 0,
    taken = false,
    gate,
    card,
    breath = 0,
    answered = -1,
    knocks = 0;
  let seen = new Set(),
    bounds = [],
    solid = [],
    objects = [],
    lamps = [],
    drawings = [];
  const random = rand(1919);
  const { address, signature, ticket } = memory;

  const once = (k, fn) => {
    if (!seen.has(k)) {
      seen.add(k);
      fn();
      return true;
    }
  };
  const block = (x, z, w, d) => solid.push([x, z, w / 2 + 0.25, d / 2 + 0.25]);
  function walkable(x, z) {
    if (
      stage === 0 &&
      slit === 1 &&
      x < -0.53 &&
      x > -1.1 &&
      z < -6.18 &&
      z > -7.81
    )
      return false;
    if (released === -1 || leaving || time - released < 0.52) return false;
    return (
      bounds.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) &&
      !solid.some(([u, v, w, h]) => abs(x - u) < w && abs(z - v) < h)
    );
  }
  function resetStage(n) {
    if (scene) {
      attach(null);
      jacket?.dispose();
      art.dispose();
    }
    stage = n;
    scene = new T.Scene();
    bounds = [];
    solid = [];
    objects = [];
    lamps = [];
    drawings = [];
    scene.background = new T.Color([0x596561, 0x43534f, 0x202b32, 0xffdaa0][n]);
    if (n === 3 && wrong) scene.background.setHex(0x858d86);
    scene.fog = new T.FogExp2(
      scene.background,
      [0.023, 0.027, 0.039, wrong ? 0.076 : 0.021][n],
    );
    art = studio(scene);
    art.zone.value = n;
    // Only the player's skin and clothes use the dynamic lights.
    const fill = new T.HemisphereLight(0xfff9ef, 0xc0c8b7, 1.1);
    const key = new T.DirectionalLight(
      n === 3 && !wrong ? 0xffd59b : 0xfaf9ef,
      n === 2 ? 1.3 : 2.6,
    );
    key.position.set(1, 4, 2);
    scene.add(fill, key);
    jacket = null;
    time = 0;
    entrance = null;
    gate = null;
    card = null;
    if (n === 0) cell();
    if (n === 1) waiting();
    if (n === 2) street();
    if (n === 3) road();
    art.flush();
    attach(scene);
  }
  function group(x, y, z, ry = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    return g;
  }
  // Local +Z points out into the room, allowing either end of the hall to be a portal.
  function at(x, z, ry, u, v) {
    return [x + cos(ry) * u + sin(ry) * v, z - sin(ry) * u + cos(ry) * v];
  }
  function panel(x, z, ry) {
    function box(u, y, v, w, h, d, col, kind = "normal", g) {
      const [a, b] = at(x, z, ry, u, v);
      art.box(a, y, b, w, h, d, col, ry, null, kind, g);
    }
    function print(u, y, v, w, h, map, kind = "normal", rz = 0) {
      const [a, b] = at(x, z, ry, u, v);
      art.plane(a, y, b, w, h, map, ry, kind, null, 0, rz);
    }
    return { box, print };
  }
  function contact(label, x, y, z, r, extra = {}) {
    const o = { label, a: x, b: z, y, r, ward: true, ...extra };
    objects.push(o);
    return o;
  }
  function sign(words, w = 512, h = 128) {
    return art.label([words], "#1b302a", "#f4efd7", false, w, h);
  }
  function mark() {
    return art.texture(256, 256, (c) => {
      c.fillStyle = "#af2817";
      if (signature) {
        c.drawImage(signature, 0, 0, 256, 256);
        c.globalCompositeOperation = "source-in";
        c.fillRect(0, 0, 256, 256);
      } else heart(c, 125, 128, 112);
    });
  }
  function seal(x, z, ry, title, go, style = "ward") {
    const { box, print } = panel(x, z, ry);
    const wood = style === "house";
    const width = wood ? 1.38 : 1.56;
    box(0, 1.33, 0.055, width + 0.23, 2.66, 0.16, wood ? bone : green);
    box(0, 1.26, 0.15, width, 2.52, 0.08, 0x151c19);
    const door = title ? group(x, 0, z, ry) : null;
    const pivot = new T.Group();
    pivot.position.set(-width / 2, 0, 0.21);
    door?.add(pivot);
    const local = (a, y, v, w, h, d, col, kind = "normal", geom) =>
      door
        ? art.box(a + width / 2, y, v, w, h, d, col, 0, pivot, kind, geom)
        : box(a, y, v + 0.21, w, h, d, col, kind, geom);
    const fill = wood ? 0x793d27 : 0xb2bcad;
    local(0, 1.25, 0, width - 0.045, 2.462, 0.11, fill);
    if (wood) {
      for (const j of [-1, 1])
        for (const k of [0.42, 1.19, 2]) {
          local(j * 0.303, k, 0.06, 0.51, 0.654, 0.041, 0x512d20);
          local(j * 0.303, k, 0.083, 0.445, 0.585, 0.033, 0x82482f);
        }
      local(0, 1.58, 0.102, 0.05, 0.05, 0.04, metal);
    } else {
      local(0, 0.2, 0.063, width - 0.085, 0.34, 0.02, metal);
      local(0, 1.79, 0.061, 0.66, 0.51, 0.055, green);
      local(0, 1.79, 0.096, 0.56, 0.403, 0.014, 0x273837);
      for (let j = -3; j <= 3; j++)
        local(j * 0.065, 1.79, 0.11, 0.009, 0.392, 0.021, metal);
      local(0, 1.962, 0.109, 0.55, 0.027, 0.016, 0x899891);
    }
    local(width * 0.34, 1.09, 0.064, 0.168, 0.392, 0.032, 0x5b6058);
    local(width * 0.34, 1.07, 0.125, 0.06, 0.064, 0.113, bone);
    local(
      width * 0.34 - 0.084,
      1.07,
      0.19,
      0.225,
      0.043,
      0.051,
      0xbdab8a,
      "normal",
      art.round,
    );
    for (const y of [0.21, 1.23, 2.16])
      box(-width / 2, y, 0.222, 0.058, 0.19, 0.06, metal);
    if (title) print(0, 2.914, 0.15, 2.1, 0.4, sign(title), "glow");
    const [u, v] = at(x, z, ry, width * 0.34, 0.405);
    const item = { door, pivot, width, go, x, z, ry };
    if (go !== null)
      contact("Pass", u, 1.07, v, 1.88, {
        item,
        point: () =>
          pivot.localToWorld(new T.Vector3(width * 0.84 - 0.07, 1.07, 0.195)),
      });
    return item;
  }
  function clock(x, y, z, ry, late = false) {
    const map = art.texture(384, 384, (c) => {
      c.translate(192, 192);
      c.fillStyle = "#27372f";
      c.beginPath();
      c.arc(0, 0, 190, 0, 7);
      c.fill();
      c.fillStyle = "#f4ecd9";
      c.beginPath();
      c.arc(0, 0, 173, 0, 7);
      c.fill();
      c.strokeStyle = "#252824";
      c.fillStyle = c.strokeStyle;
      c.font = "bold 31px sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let j = 1; j <= 60; j++) {
        c.rotate(PI / 30);
        c.fillRect(-2, -168, j % 5 ? 2 : 5, j % 5 ? 7 : 13);
        if (j % 5 === 0) {
          c.save();
          c.translate(0, -128);
          c.rotate((-j * PI) / 30);
          c.fillText(j / 5, 0, 0);
          c.restore();
        }
      }
      c.rotate(half + 0.137);
      c.fillRect(-5, -103, 10, 126);
      c.rotate(-0.137 + (late ? 0.105 : 0));
      c.fillRect(-3, -153, 6, 178);
      c.rotate(2.1);
      c.fillStyle = "#bf2d20";
      c.fillRect(-2, -155, 4, 182);
      c.beginPath();
      c.arc(0, 0, 9, 0, 7);
      c.fill();
    });
    art.plane(x, y, z, 0.86, 0.86, map, ry, "ink");
  }
  function bench(x, z, count, ry = 0, red = -1) {
    const { box } = panel(x, z, ry);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 0.695,
        color = i === red ? 0xb0442c : 0x426260;
      box(u, 0.52, 0, 0.63, 0.117, 0.603, color, "normal", art.round);
      box(u, 0.864, -0.255, 0.627, 0.64, 0.124, color, "normal", art.round);
      for (let j = -1; j <= 1; j++)
        box(u + j * 0.134, 0.972, -0.189, 0.085, 0.019, 0.015, black);
      box(u - 0.337, 0.58, 0.05, 0.034, 0.32, 0.04, metal);
      box(u - 0.337, 0.741, 0.055, 0.055, 0.046, 0.39, 0x222c28);
    }
    box(0, 0.397, 0, count * 0.66, 0.095, 0.102, metal);
    for (const k of [-1, 1]) {
      box(k * (count * 0.311 - 0.22), 0.205, 0, 0.065, 0.412, 0.092, metal);
      box(k * (count * 0.311 - 0.22), 0.048, 0, 0.095, 0.072, 0.61, metal);
    }
    const w = count * 0.695,
      d = 0.77;
    block(
      x,
      z,
      abs(cos(ry)) * w + abs(sin(ry)) * d,
      abs(sin(ry)) * w + abs(cos(ry)) * d,
    );
    art.shadow(
      x,
      z,
      abs(cos(ry)) * w * 1.41 + 1.2,
      abs(sin(ry)) * w * 1.41 + 1.2,
    );
  }
  function note(lines) {
    return art.texture(568, 384, (c, w, h) => {
      c.fillStyle = "#fff2bd";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#486b8e48";
      for (let j = 0; j < 5; j++) c.fillRect(0, 60 + 71 * j, w, 2);
      c.fillStyle = "#22335d";
      c.font = "75px Hand, cursive";
      c.textAlign = "center";
      lines.forEach((s, i) => c.fillText(s, 284, 101 + i * 91, 529));
      c.fillStyle = "#9d2216";
      c.font = "62px Hand, cursive";
      c.fillText("Evie", 389, 339);
      heart(c, 183, 311, 37);
    });
  }
  function cell() {
    const { stamp, material, pad, fabricMap, box, plane, lamp, shadow } = art;
    jacket = restraint(scene);
    bounds.push([-5.63, 5.63, -5.62, 5.62]);
    for (let side = 0; side < 4; side++) {
      const ry = side * half,
        x = -sin(ry) * 6,
        z = -cos(ry) * 6;
      const { box: b, print } = panel(x, z, ry);
      if (side === 0) {
        for (const s of [-1, 1]) b(s * 3.52, 2.5, -0.093, 5, 5, 0.17, bone);
        b(0, 3.83, -0.09, 2, 2.35, 0.16, bone);
        for (const s of [-1, 1])
          b(s * 0.88, 1.34, 0.011, 0.264, 2.68, 0.2, green);
        b(0, 2.69, 0.035, 2, 0.17, 0.18, green);
      } else b(0, 2.5, -0.093, 12, 5, 0.17, bone);
      for (let u = 0; u < 12; u++)
        for (let j = 0; j < 5; j++) {
          if (!side && abs(u - 5.5) < 1 && j < 3) continue;
          const [a, d] = at(x, z, ry, u - 5.5, 0);
          stamp(pad, material(fabricMap), a, j + 0.5, d, 1, 1, 1, 0xffffff, ry);
        }
      const map = drawing(signature, address, side);
      art.own.add(map);
      if (!side) {
        // Split at the doorway, so pencil never floats over the opening.
        for (let s = 0; s < 2; s++) {
          const m = map.clone();
          m.repeat.x = 5 / 12;
          m.offset.x = (s * 7) / 12;
          art.own.add(m);
          print(s ? 3.5 : -3.5, 2.5, 0.086, 5, 5, m, "ink");
        }
      } else print(0, 2.5, 0.086, 12, 5, map, "ink");
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const x = i - 5.5,
          z = j - 5.5;
        stamp(
          pad,
          material(fabricMap),
          x,
          -0.047,
          z,
          1,
          1,
          0.58,
          0xe7e5dc,
          0,
          -half,
        );
      }
    art.floor(0, 5, 0, 12, 12, true);
    for (const a of [-4, 0, 4])
      for (const b of [-4, 0, 4]) lamp(a, 5, b, 0, a === 4 && b === 0);
    for (const x of [-2.4, 2.4]) {
      box(x, 4.972, 2, 0.69, 0.058, 0.63, metal);
      for (let j = 0; j < 12; j++)
        box(x, 4.937, 1.73 + j * 0.05, 0.629, 0.025, 0.025, 0xaaa89a);
    }
    const { box: b, print } = panel(0, -6, 0);
    b(0, 2.861, 0.022, 2, 0.293, 0.184, green);
    print(
      0,
      2.838,
      0.132,
      1.74,
      0.236,
      sign("OBSERVATION    /    " + address),
      "glow",
    );
    const leak = group(0, 0, -6);
    box(0, 1.31, -0.124, 1.61, 2.67, 0.04, 0xffd18c, 0, leak, "lamp");
    // The light block retracts with the latch. The corridor is real beyond it.
    const barrier = group(0, 0, -6);
    entrance = barrier;
    art.box(0, 1.29, 0.067, 1.583, 2.61, 0.168, 0xbac5bc, 0, barrier);
    art.box(0, 1.72, 0.159, 0.731, 0.461, 0.05, green, 0, barrier);
    art.box(0, 1.72, 0.195, 0.644, 0.345, 0.042, 0x121e1b, 0, barrier);
    for (let k = -3; k <= 3; k++)
      art.box(k * 0.078, 1.72, 0.22, 0.012, 0.348, 0.02, metal, 0, barrier);
    art.box(0.57, 1.077, 0.176, 0.17, 0.366, 0.043, metal, 0, barrier);
    art.box(0.49, 1.086, 0.249, 0.27, 0.044, 0.083, bone, 0, barrier);
    art.box(0, 0.231, 0.17, 1.56, 0.384, 0.022, metal, 0, barrier);
    art.plane(
      -0.13,
      1.18,
      0.176,
      0.57,
      0.39,
      note(["Dad, follow", signature ? "your marks." : "my hearts."]),
      0,
      "normal",
      barrier,
      0,
      -0.095,
    );
    for (const y of [0.32, 1.33, 2.22])
      b(-0.818, y, 0.167, 0.08, 0.164, 0.073, metal);
    const spill = art.texture(256, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#fff5abf5");
      g.addColorStop(1, "#ffd68800");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(132, 0);
      c.lineTo(158, 0);
      c.lineTo(245, h);
      c.lineTo(0, h);
      c.fill();
    });
    const wedge = group(0.46, 0.047, -3.95);
    plane(0, 0, 0, 2.8, 4, spill, 0, "halo", wedge, -half);
    wedge.scale.x = 0.001;
    entrance.userData = { wedge, leak };
    shadows();
    function shadows() {
      for (const s of [-1, 1]) {
        shadow(s * 5.87, 0, 1.44, 20, 0.044);
        shadow(0, s * 5.87, 20, 1.44, 0.044);
      }
    }
    corridor();
  }
  function corridor() {
    const { box, plane, floor, lamp } = art;
    bounds.push([-1.68, 1.68, -33.65, -6.55], [-18.48, 18.48, -33.64, -30.36]);
    floor(0, 0, -18, 4, 24);
    floor(0, 3.42, -18, 4, 24, true);
    floor(0, 0, -32, 38, 4);
    floor(0, 3.42, -32, 38, 4, true);
    const stripe = 0x405f58;
    const run = (x, z, ry, w) => {
      const p = panel(x, z, ry);
      p.box(0, 1.7, -0.08, w, 3.44, 0.16, 0xdddaca);
      p.box(0, 0.66, 0.006, w, 1.32, 0.016, 0x749087);
      p.box(0, 0.11, 0.034, w, 0.22, 0.053, green);
      p.box(0, 1.32, 0.018, w, 0.052, 0.024, stripe);
      p.box(0, 0.876, 0.075, w, 0.086, 0.139, 0x98734a);
      return p;
    };
    const placards = [
      sign("315", 160),
      sign(String(address), 160),
      sign("316", 160),
    ];
    for (const s of [-1, 1]) {
      const p = run(2 * s, -18, -s * half, 24);
      run(10.5 * s, -30, PI, 17);
      for (let j = 0; j < 6; j++) {
        const u = s * (10 - j * 4);
        p.box(u, 1.22, 0.098, 1.42, 2.44, 0.086, green);
        p.box(u, 1.18, 0.156, 1.24, 2.36, 0.048, 0x876b4e);
        p.box(u, 1.712, 0.19, 0.622, 0.438, 0.026, 0x354038);
        p.box(u, 1.712, 0.21, 0.55, 0.361, 0.015, 0x141e1d);
        p.box(u + 0.473, 1.071, 0.224, 0.14, 0.38, 0.061, metal);
        p.box(u + 0.397, 1.073, 0.287, 0.23, 0.058, 0.071, 0xc6c6ae);
        p.print(u - 0.871, 1.66, 0.035, 0.293, 0.197, placards[j % 3]);
        p.box(u, 2.731, 0.036, 0.14, 0.055, 0.157, metal);
        p.box(
          u,
          2.81,
          0.074,
          0.087,
          0.127,
          0.072,
          j % 3 === 0 ? 0xedb052 : 0x714a36,
          j % 3 === 0 ? "lamp" : "normal",
        );
      }
      const cross = run(19 * s, -32, -s * half, 4);
      const right = s === 1;
      seal(
        19 * s,
        -32,
        -s * half,
        right ? "VISITING HOURS" : "EXIT",
        right ? 1 : 0,
      );
      if (right) {
        cross.print(1.352, 1.47, 0.167, 0.59, 0.59, mark(), "ink", 0.18);
        cross.print(
          -1.36,
          1.5,
          0.195,
          0.78,
          0.75,
          note(["I saved you", "a seat."]),
          "normal",
          0.11,
        );
      }
      for (let j = 1; j <= 3; j++) bench(5.6 * s * j, -33.24, 3);
    }
    run(0, -34, 0, 38);
    clock(0, 2.52, -33.8, 0);
    plane(
      0,
      1.787,
      -33.894,
      3.38,
      0.502,
      sign("←   EXIT           VISITING   →", 1024, 150),
      0,
      "glow",
    );
    plane(
      0,
      1.422,
      -33.871,
      2.37,
      0.176,
      art.label(
        ["ONE WAY    /    DOORS LOCK BEHIND YOU"],
        "#61291f",
        "#f7e4c2",
        false,
        1024,
        80,
      ),
      0,
      "glow",
    );
    plane(1.46, 1.12, -33.888, 0.36, 0.36, mark(), 0, "ink", null, 0, -0.17);
    for (let i = 0; i < 6; i++)
      lamp(0, 3.42, -8 - i * 4, half, i === 1 || i === 4);
    for (let i = -4; i <= 4; i++)
      lamp(i * 4, 3.42, -32, 0, i === -2 || i === 2);
    for (const s of [-1, 1]) {
      box(s * 0.99, 0.005, -18, 0.055, 0.009, 24, green);
      box(
        9.5 * s,
        0.006,
        -32 + s * 0.5,
        19,
        0.011,
        0.053,
        s > 0 ? 0x9b4632 : green,
      );
    }
    const print = mark();
    for (let j = 0; j < 5; j++)
      plane(
        1.5 + 3.5 * j,
        0.016,
        -31.89,
        0.37,
        0.37,
        print,
        0,
        "ink",
        null,
        -half,
        -0.3 + j * 0.3,
      );
  }
  function waiting() {
    const { box, floor, lamp, plane, label, shadow, round } = art;
    bounds.push([-20.62, 20.62, -41.62, 5.56]);
    floor(0, 0, -18, 42, 48);
    floor(0, 4.6, -18, 42, 48, true);
    const coating = 0x79948e,
      closed = sign("NOT IN SERVICE");
    for (const s of [-1, 1]) {
      const a = panel(21 * s, -18, -s * half),
        b = panel(0, s > 0 ? -42 : 6, s > 0 ? 0 : PI);
      for (const [q, w] of [
        [a, 48],
        [b, 42],
      ]) {
        q.box(0, 2.31, -0.086, w, 4.64, 0.17, bone);
        q.box(0, 0.8, 0.015, w, 1.6, 0.043, coating);
        q.box(0, 1.65, 0.05, w, 0.067, 0.03, green);
        q.box(0, 0.093, 0.05, w, 0.185, 0.089, green);
      }
      for (let j = -3; j <= 3; j++) {
        a.box(j * 6, 2, 0.09, 4.77, 1.88, 0.135, green);
        a.box(j * 6, 2, 0.18, 4.582, 1.68, 0.085, 0x162324);
        a.box(j * 6, 1.056, 0.282, 5.1, 0.108, 0.65, bone);
        for (let k = -1; k <= 1; k++)
          a.box(j * 6 + 1.17 * k, 2, 0.232, 0.05, 1.698, 0.023, green);
        a.box(j * 6, 2.72, 0.242, 4.43, 0.063, 0.01, 0x889e90);
      }
      for (let j = 1; j <= 3; j++) {
        b.box(6 * j, 1.4, 0.09, 1.5, 2.8, 0.176, green);
        b.box(-6 * j, 1.4, 0.09, 1.5, 2.8, 0.176, green);
        for (const d of [-1, 1])
          b.print(d * 6 * j, 1.91, 0.183, 1.24, 0.304, closed, "normal");
      }
    }
    const seatNumber = sign("315", 192);
    const clockPanel = art.label(
      ["NEXT SERVICE", "3:15   MAIN ROAD"],
      "#181f1b",
      "#ffc077",
      false,
      768,
      230,
    );
    for (let j = -6; j <= 0; j++) {
      const z = j * 6;
      for (let i = -3; i <= 3; i++) {
        const x = i * 6;
        lamp(x, 4.6, z, 0, (i + 3 * j) % 5 === 1);
        if (!i) continue;
        box(x, 2.3, z, 0.71, 4.6, 0.71, bone);
        box(x, 0.85, z, 0.73, 1.7, 0.73, coating);
        box(x, 0.1, z, 0.76, 0.2, 0.76, green);
        box(x, 1.69, z, 0.74, 0.081, 0.74, green);
        box(x, 4.42, z, 1.11, 0.36, 1.11, bone);
        plane(x, 2.07, z + 0.362, 0.565, 0.35, seatNumber);
        block(x, z, 0.73, 0.73);
        shadow(x, z, 3, 3);
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const a = s * (3.61 + i * 6);
          if (j > -6 && !(j === -4 && i === 0)) {
            bench(a, z - 2.25, 5, 0);
            bench(a, z - 3.19, 5, PI);
          }
        }
        box(1.35 * s, 0.006, -18, 0.083, 0.009, 47, green);
      }
    }
    for (const z of [-6, -18, -30]) {
      for (const s of [-1, 1])
        box(1.21 * s, 4.11, z, 0.024, 0.993, 0.024, metal);
      box(0, 3.337, z, 3.89, 1.083, 0.21, green);
      plane(0, 3.337, z + 0.115, 3.69, 0.987, clockPanel, 0, "glow");
    }
    seal(0, 6, PI, "OBSERVATION", null);
    // The player's punched bus transfer is waiting on one seat in a sea of identical ones.
    bench(0, -26.28, 5, 0, 2);
    const bag = group(0.71, 0.58, -26.26);
    art.bags(0, 0, 0, bag);
    plane(
      0.71,
      0.597,
      -26.26,
      0.67,
      0.58,
      art.texture(64, 64, (c) => {
        c.fillStyle = "#0a090640";
        c.fillRect(0, 0, 64, 64);
      }),
      0,
      "ink",
      null,
      -half,
    );
    const m = mark();
    for (let j = 0; j < 6; j++)
      plane(
        0.29 * sin(j * 1.6),
        0.013,
        -1 - 4.5 * j,
        0.43,
        0.43,
        m,
        0,
        "ink",
        null,
        -half,
        sin(j) * 0.36,
      );
    const paper =
      ticket ||
      label(
        ["315  MAIN ROAD", "3:15 PM"],
        "#edd8aa",
        "#472813",
        false,
        512,
        205,
      );
    card = group(0, 0.607, -26.172);
    plane(0, 0, 0, 0.429, 0.183, paper, 0, "glow", card, -half, -0.083);
    contact("Take", 0, 0.64, -26.14, 2.22, {
      point: () => card.localToWorld(new T.Vector3(0.171, 0, 0.063)),
    });
    gate = seal(0, -42, 0, "PICK UP    /    315", 2);
    clock(0, 3.748, -41.87, 0);
    gate.light = group(0, 0, -41.5);
    box(0, 3.24, 0, 0.26, 0.093, 0.109, 0xff972b, 0, gate.light, "lamp");
    plane(0, 3.24, 0.09, 1.5, 0.96, art.flare, 0, "halo", gate.light);
    gate.light.visible = false;
    const wall = panel(0, -42, 0);
    for (const s of [-1, 1]) {
      wall.print(
        s * 3.94,
        2.337,
        0.08,
        3.74,
        0.53,
        sign("TRANSFER REQUIRED"),
        "normal",
      );
      wall.box(s * 3.94, 1.43, 0.079, 3.47, 1.027, 0.061, green);
      wall.box(s * 3.94, 1.43, 0.114, 3.36, 0.923, 0.019, black);
      for (let i = 0; i < 12; i++)
        wall.box(
          s * 3.94 + i * 0.271 - 1.49,
          1.43,
          0.142,
          0.017,
          0.923,
          0.031,
          metal,
        );
    }
    // The first five rows of departures light up from the far end, one at a time.
    for (let j = 0; j < 6; j++) {
      const g = group(0, 0, -6 - j * 6);
      for (const s of [-1, 1]) {
        plane(
          0,
          3.345,
          0.134 * s,
          3.72,
          0.982,
          art.label(
            ["LAST SERVICE", "315   HOME"],
            "#100d08",
            "#ffae55",
            false,
            768,
            230,
          ),
          s > 0 ? 0 : PI,
          "glow",
          g,
        );
        box(s * 1.19, 4.067, 0, 0.025, 1.05, 0.025, metal, 0, g);
      }
      box(0, 3.333, 0, 3.86, 1.059, 0.193, 0x272d27, 0, g);
      g.visible = false;
      lamps.push(g);
    }
  }
  function street() {
    const { box, plane, floor, shadow, lamp } = art;
    bounds.push([-4.93, 4.93, -65.55, 3.48]);
    floor(0, 0, -31, 12, 70, false, 0x595c55);
    floor(0, 6, -31, 12, 70, true);
    box(0, 3, 4.09, 12, 6, 0.18, 0x968f77);
    box(0, 3, -66.09, 12, 6, 0.18, 0xa19e86);
    seal(0, 4, PI, "VISITING ROOM", null);
    const numbered = sign(String(address), 218, 106),
      m = mark();
    const pattern = art.texture(128, 256, (c, w, h) => {
      c.fillStyle = "#d1c6a8";
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++) {
        c.fillStyle = "#746753";
        c.fillRect(0, j * 32, w, 3);
        c.fillStyle = "#eeeece";
        c.fillRect(0, 3 + j * 32, w, 2);
      }
    });
    pattern.repeat.set(8, 3);
    const pane = art.texture(256, 256, (c) => {
      c.fillStyle = "#574b33";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 256; i += 8) {
        c.fillStyle = i % 16 ? "#efbc6e" : "#dc9f59";
        c.fillRect(0, i, 256, 5);
      }
      for (let x = 0; x < 256; x += 51) {
        c.fillStyle = "#a368287c";
        c.fillRect(x, 0, 30, 256);
      }
    });
    const streetSign = sign("MAIN ROAD");
    const digits = art.label(["315"], "#191b11", "#eda75c", false, 256, 120);
    for (const s of [-1, 1]) {
      box(4.12 * s, 0.061, -31, 2.38, 0.127, 70, 0xbcb8a3);
      box(s * 2.996, 0.144, -31, 0.14, 0.055, 70, bone);
      box(s * 5.72, 3, -31, 0.29, 6, 70, 0x413d32);
      for (let j = 0; j < 9; j++) {
        const z = -7.5 * j,
          ry = -s * half;
        const p = panel(s * 5.53, z, ry);
        p.print(0, 1.87, 0, 7.51, 3.74, pattern);
        p.box(0, 3.68, 0.23, 7.51, 0.171, 0.73, white);
        p.box(0, 3.804, 0.34, 7.51, 0.165, 0.233, green);
        for (const u of [-2.36, 2.36]) {
          p.box(u, 1.662, 0.068, 1.68, 1.858, 0.126, bone);
          p.print(
            u,
            1.662,
            0.137,
            1.52,
            1.696,
            pane,
            j % 3 ? "normal" : "glow",
          );
          p.box(u, 1.662, 0.153, 0.056, 1.756, 0.061, white);
          p.box(u, 1.662, 0.153, 1.56, 0.05, 0.061, white);
          p.box(u, 0.764, 0.171, 1.874, 0.077, 0.278, white);
          for (const d of [-1, 1])
            p.box(u + d * 0.992, 1.686, 0.057, 0.282, 1.774, 0.086, green);
        }
        seal(s * 5.51, z, ry, null, null, "house");
        p.print(-1.056, 1.67, 0.124, 0.487, 0.23, numbered);
        p.box(1.048, 1.95, 0.169, 0.217, 0.381, 0.225, 0xffbc61, "lamp");
        p.print(1.048, 1.97, 0.344, 1.83, 2.24, art.flare, "halo");
        for (const y of [1.73, 2.177])
          p.box(1.048, y, 0.172, 0.276, 0.066, 0.296, black);
        if (j % 3 === 1) {
          const post = group(s * 3.43, 0.14, z - 1.71, -s * half);
          box(0, 0.573, 0, 0.088, 1.146, 0.088, black, 0, post);
          box(
            0,
            1.207,
            0,
            0.411,
            0.269,
            0.469,
            green,
            0,
            post,
            "normal",
            art.round,
          );
          plane(0, 1.213, 0.243, 0.3, 0.147, digits, 0, "glow", post);
          block(s * 3.43, z - 1.71, 0.46, 0.55);
          shadow(s * 3.43, z - 1.71, 0.86, 0.91, 0.137);
        }
      }
      for (let j = 0; j < 7; j++) {
        const g = group(s * 5.2, 0, -8 * j - 3.4, -s * half);
        plane(0, 1.546, 0, 0.513, 0.513, m, 0, "ink", g);
        g.visible = false;
        drawings.push(g);
      }
    }
    for (let j = 0; j < 17; j++)
      for (const s of [-1, 0, 1])
        lamp(s * 4, 6, -j * 4, half, s === 0 && j % 4 === 0);
    for (let j = 0; j < 21; j++)
      box(0, 0.012, -j * 3, 0.094, 0.012, 1.17, 0xe9c37e);
    for (const z of [-11, -30, -46, -59]) {
      box(0, 4.02, z, 2.63, 0.78, 0.123, green);
      plane(0, 4.02, z + 0.065, 2.44, 0.71, streetSign, 0, "glow");
      for (const s of [-1, 1]) box(0.967 * s, 5, z, 0.042, 2, 0.042, metal);
    }
    const finish = panel(0, -66, 0);
    finish.print(0, 1.86, 0.007, 7.51, 3.72, pattern);
    finish.box(0, 3.666, 0.23, 7.51, 0.171, 0.73, white);
    gate = seal(0, -66, 0, "315    /    HOME", null, "house");
    finish.print(
      -1.38,
      1.46,
      0.175,
      0.87,
      0.607,
      note(["Three taps.", "Like we do."]),
      "glow",
      0.03,
    );
    finish.print(1.22, 1.51, 0.16, 0.622, 0.622, m, "ink");
    contact("Knock", 0.09, 1.42, -65.671, 1.96, { kind: "knob" });
    for (const d of [-1, 1]) {
      finish.box(2.55 * d, 1.676, 0.067, 1.42, 2.013, 0.11, bone);
      finish.print(2.55 * d, 1.676, 0.13, 1.27, 1.88, pane, "glow");
      finish.box(2.55 * d, 1.676, 0.165, 0.059, 1.87, 0.052, white);
      finish.box(2.55 * d, 1.676, 0.165, 1.27, 0.062, 0.067, white);
    }
    // Same hallway behind all the porches. Doors answer the player's three taps in sequence.
    for (let j = 0; j < 8; j++) {
      const g = group(0, 0, -j * 7.5);
      for (const s of [-1, 1]) {
        plane(
          s * 5.121,
          1.519,
          0,
          1.39,
          2.967,
          art.flare,
          -s * half,
          "halo",
          g,
        );
        box(s * 5.179, 0.223, 0, 0.064, 0.113, 1.386, 0xffcb82, 0, g, "lamp");
      }
      g.visible = false;
      lamps.push(g);
    }
  }
  function road() {
    const { box, plane, shadow } = art;
    // Daylight through a missing fourth wall. The room is the bus shelter.
    bounds.push([-6.95, 6.95, -23, 5.5]);
    const sky = art.texture(128, 512, (c, w, h) => {
      const gradient = c.createLinearGradient(0, 0, 0, h);
      for (const [at, col] of [
        [0, "#477996"],
        [0.55, "#94b6b8"],
        [0.88, "#fee4b1"],
        [1, "#f6bb7c"],
      ])
        gradient.addColorStop(at, col);
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
    });
    const dome = new T.Mesh(
      new T.SphereGeometry(90, 42, 28),
      new T.MeshBasicMaterial({ side: T.BackSide, map: sky, fog: false }),
    );
    if (wrong) dome.material.color.setHex(0x545868);
    dome.position.y = 34;
    scene.add(dome);
    art.own.add(dome.geometry);
    art.own.add(dome.material);
    box(0, -0.154, -12, 144, 0.252, 149, 0x777744);
    box(0, -0.046, -33, 156, 0.089, 12, 0x514e48);
    box(0, -0.01, -10.2, 14.72, 0.093, 32.26, 0xc3b8a0);
    for (let z = -25; z <= 5; z += 1.8)
      box(0, 0.04, z, 14.67, 0.006, 0.026, 0x706549);
    for (let i = -20; i <= 20; i++)
      box(i * 3.2, 0.006, -33, 1.828, 0.014, 0.088, bone);
    const pole = new T.CylinderGeometry(0.143, 0.202, 1, 7),
      leaf = new T.IcosahedronGeometry(1, 0);
    art.own.add(pole);
    art.own.add(leaf);
    for (let i = 0; i < 146; i++) {
      let x = random() * 120 - 60,
        z = random() * 87 - 67;
      if (z > -40 && z < -26) continue;
      if (z > -26 && abs(x) < 9) continue;
      let h = 5 + random() * 10;
      box(x, h / 2, z, 1.67, h, 1.7, 0x514734, 0, null, "normal", pole);
      for (let j = 0; j < 6; j++) {
        const a = random() * PI * 2,
          r = j === 0 ? 0 : random() * 1.89 + 0.34;
        box(
          x + r * sin(a),
          h + 0.7 - r * 1.42,
          z + r * cos(a),
          1.05 + random(),
          h * 0.19 + random(),
          1.76,
          random() > 0.5 ? 0x536040 : 0x273f35,
          a,
          null,
          "normal",
          leaf,
        );
      }
    }
    for (let i = -3; i <= 3; i++)
      for (let s of [-1, 1]) {
        box(i * 2.17, 0.457, -23.8, 0.218, 0.895, 0.238, green);
        box(i * 2.17, 0.922, -23.8, 0.24, 0.123, 0.25, bone);
        box(s * 7.29, 0.452, i * 3.8 - 7.7, 0.221, 0.905, 0.242, green);
      }
    box(0, 0.554, -23.78, 14.73, 0.136, 0.18, green);
    for (const s of [-1, 1])
      box(s * 7.29, 0.55, -10, 0.155, 0.124, 28.2, green);
    box(0, 1.8, 5.89, 15, 3.6, 0.33, 0x99765a);
    seal(0, 5.631, PI, "315", null, "house");
    for (const s of [-1, 1]) {
      box(s * 2.57, 1.692, -18, 0.119, 3.38, 0.119, green);
      box(s * 2.57, 1.692, -20, 0.119, 3.38, 0.119, green);
      block(s * 2.57, -18, 0.12, 0.12);
      block(s * 2.57, -20, 0.12, 0.12);
    }
    box(0, 3.46, -19, 5.69, 0.17, 2.58, green);
    box(0, 3.06, -17.922, 5.51, 0.665, 0.126, green);
    plane(
      0,
      3.06,
      -17.851,
      5.41,
      0.612,
      sign(
        wrong
          ? "315     MAIN ROAD     3:15 PM"
          : "315     MAIN ROAD     3:16 PM",
        1000,
        126,
      ),
      0,
      "glow",
    );
    bench(0, -19.72, 5, 0, 2);
    shadow(0, -19, 9, 4, 0.06);
    const bag = group(0.69, 0.581, -19.64);
    if (!wrong) art.bags(0, 0, 0, bag);
    card = group(0, 0.62, -19.58);
    plane(
      0,
      0,
      0,
      0.386,
      0.257,
      note(wrong ? ["I waited.", "I walked home."] : ["I found you."]),
      0,
      "normal",
      card,
      -half,
      0.035,
    );
    clock(-1.82, 2.186, -19.966, 0, !wrong);
    box(-1.82, 1.47, -20.046, 0.098, 2.882, 0.114, green);
    const m = mark();
    for (let i = 0; i < 15; i++) {
      const g = group(0.33 * sin(i * 0.61), 0.052, 1.511 - i * 1.39);
      plane(0, 0, 0, 0.481, 0.481, m, 0, "ink", g, -half);
      drawings.push(g);
      g.visible = false;
    }
    contact("Leave", 0, 0.68, -19.54, 1.98, {
      point: () => card.localToWorld(new T.Vector3(0.171, 0, 0.063)),
    });
  }
  function tap(delay = 0, level = 0.38) {
    for (const d of [0, 0.35, 1.17])
      shoes.play(12, level, 0.87, undefined, d + delay, 1040);
  }
  const fixed = (label, u, v) => ({ label, ward: true, fixed: true, u, v });
  function contacts(x, z) {
    if (leaving) return [];
    if (pulls < 3) return [fixed(["Left", "Right", "Shed"][pulls], 0.5, 0.715)];
    if (answered >= 0)
      return time - answered > 4 ? [fixed("End", 0.74, 0.664)] : [];
    if (time - released < 0.62) return [];
    if (!stage && slit < 1 && hypot(x, z + 6) < 2.29 && z > -6)
      return [
        {
          label: "Push",
          ward: true,
          a: 0.426,
          b: -5.937,
          y: 1.086,
          point: () => entrance.localToWorld(new T.Vector3(0.48, 1.086, 0.25)),
        },
      ];
    return objects.filter((o) => {
      if (o.label === "Take" && (taken || z < -26.45)) return false;
      if (o.label === "Pass" && stage === 1 && !taken) return false;
      if (o.label === "Leave" && z < -19.74) return false;
      return hypot(x - o.a, z - o.b) < o.r;
    });
  }
  function action(o, t) {
    if (o.label === "Push") {
      setSlit(t);
    } else if (o.label === "Pass")
      o.item.pivot.rotation.y = 1.36 * S(t, 0.18, 1);
    else if (o.label === "Take" || o.label === "Leave") {
      card.position.y = 0.61 + 0.71 * S(t, 0, 1);
      card.rotation.x = S(t, 0, 1) * 1.24;
    }
  }
  function setSlit(t) {
    const angle = 0.197 * S(time - released, 0.55, 1.55) + 1.36 * S(t, 0.13, 1);
    entrance.rotation.y = angle;
    entrance.position.set(-0.79 + 0.79 * cos(angle), 0, -6 - 0.79 * sin(angle));
    entrance.userData.wedge.scale.x = min(1, angle * 5);
    entrance.userData.leak.visible = t < 0.47;
    entrance.userData.wedge.visible = t < 0.83;
  }
  let push = null;
  function complete(o, x, z, yaw, pitch) {
    switch (o.label) {
      case "Left":
      case "Right":
      case "Shed":
        pulls++;
        noise(0.42, 0.23, 1170);
        shoes.play(10, 0.34, 1.31);
        if (pulls === 1) say("strap");
        if (pulls === 3) {
          released = time;
          tap(0.61, 0.49);
          noise(0.68, 0.174, 649, 0.4);
        }
        break;
      case "Push":
        slit = 1;
        setSlit(1);
        shoes.play(10, 0.3, 0.63);
        bounds.push([-0.411, 0.475, -6.94, -5.31]);
        break;
      case "Take":
        taken = true;
        card.visible = false;
        noise(0.27, 0.21, 1800);
        gate.light.visible = true;
        push = time;
        tap(0.67, 0.48);
        break;
      case "Pass":
        // Both doors commit before the blink. Nothing on the far side can undo a crossing.
        if (stage === 0) wrong = o.item.go === 0;
        leaving = {
          next: wrong ? 3 : o.item.go,
          t: 0,
          x,
          z,
          yaw,
          pitch,
          item: o.item,
        };
        shoes.play(11, 0.37, 0.58);
        break;
      case "Knock":
        knocks++;
        shoes.play(12, 0.63, 0.92, undefined, 0, 1350);
        if (knocks === 3) {
          push = time;
          tap(0.55, 0.53);
          objects = [];
        }
        break;
      case "Leave":
        answered = time;
        noise(0.13, 0.14, 830);
        if (!wrong) say("answer");
        else tap(1.4, 0.25);
        break;
      case "End":
        close();
        break;
    }
  }
  function tick(dt, x, z, yaw, pitch, grab) {
    time += dt;
    breath += dt;
    blink = 1 - S(time, 0, 0.59);
    if (leaving) {
      const q = leaving;
      q.t += dt;
      const u = S(q.t, 0, 0.63);
      blink = S(q.t, 0.09, 0.48);
      const face = q.item.ry;
      place(
        q.x - 0.34 * sin(face) * u,
        q.z - 0.34 * cos(face) * u,
        q.yaw,
        q.pitch,
        1.66 - 0.05 * sin(u * PI),
      );
      if (q.t > 0.64) {
        leaving = null;
        released = -10;
        push = null;
        resetStage(q.next);
        place(0, 1.74, 0, -0.068, 1.66);
        blink = 1;
        shoes.play(10, 0.61, 0.77, undefined, 0.28, 1250);
      }
      return;
    }
    if (stage === 0) {
      if (pulls < 3 && grab?.target.o.fixed) {
        if (grab.value > 0.13 && grab.age > grab.next) {
          noise(0.23, 0.103, 1204);
          grab.next = grab.age + 0.18;
        }
      }
      if (released >= 0 && slit === 0) {
        setSlit(0);
        if (time - released > 0.96)
          once("latch", () => noise(0.225, 0.35, 1467));
        if (time - released > 2.3 && z > -5.31)
          once("wall", () => say("marks"));
      }
      if (z < -9.8 && slit === 1) {
        slit = 2;
        entrance.rotation.y = 0;
        entrance.position.set(0, 0, -6);
        bounds = bounds.filter((b) => b[3] !== -5.31);
        once("shut", () => {
          shoes.play(10, 0.624, 0.63);
          tone(69, 0.61, 0.125);
        });
      }
      if (z < -21.99 && !loop) {
        // Both sides repeat on a twelve-metre period. Preserve stride and gaze.
        loop++;
        place(x, z + 12, yaw, pitch, 1.66);
        tone(93, 0.48, 0.044);
        art.outage.value = 1;
        breath = 0;
        tap(0.24, 0.41);
      }
      if (loop) {
        art.band.value = -6 - breath * 13;
        if (breath > 2.8) art.outage.value = 0;
      }
      if (z < -27)
        once("direction", () =>
          shoes.play(11, 0.41, 0.74, undefined, 0.2, 1070),
        );
    }
    if (stage === 1) {
      if (z < -9.6) once("bag", () => say("behind"));
      if (z < -15)
        once("empty", () => {
          art.outage.value = 1;
          breath = 0;
          noise(0.15, 0.29, 1440);
        });
      if (art.outage.value) {
        art.band.value = 3 - breath * 15;
        if (breath > 3.41) art.outage.value = 0;
      }
      if (taken) {
        lamps.forEach((g, i) => (g.visible = time - push > 0.24 * (5 - i)));
        if (time - push > 1.61 && time - push < 1.71)
          once("gate", () => noise(0.38, 0.33, 682));
      }
    }
    if (stage === 2) {
      // When the address repeats, the ceiling darkens in the direction you came from.
      if (z < -25 && !seen.has("return")) {
        once("return", () => {
          place(x, z + 15, yaw, pitch, 1.66);
          breath = 0;
          tap(0.24, 0.41);
        });
      }
      if (seen.has("return")) {
        art.band.value = 6 - breath * 13;
        art.outage.value = 1;
        for (let i = 0; i < lamps.length; i++) {
          const lit = breath > i * 0.54;
          if (lit && !lamps[i].visible) tone(92, 0.19, 0.036);
          lamps[i].visible = lit;
        }
        for (const m of drawings) if (m.position.z > z + 2.2) m.visible = true;
      }
      if (z < -46) once("hear", () => tap(0.07, 0.48));
      if (z < -50) once("know", () => say("listen"));
      if (z < -61) once("reply", () => tap(0.24, 0.5));
      if (knocks === 3) {
        const t = time - push;
        gate.pivot.rotation.y = S(t, 1.89, 2.81) * 1.5;
        if (t > 2.25) leaving = { next: 3, t: 0, x, z, yaw, pitch, item: gate };
      }
    }
    if (stage === 3) {
      if (!wrong)
        drawings.forEach((g, i) => {
          if (z < g.position.z + 4 && !g.visible) {
            g.visible = true;
            if (i % 2) shoes.step(4, 0, i % 4 === 1 ? -1 : 1, undefined, 0.18);
          }
        });
      if (answered >= 0) {
        const t = time - answered;
        if (t < 1.35) {
          const a = S(t, 0, 1.32);
          place(
            x + (0 - x) * a,
            z + (-18.36 - z) * a,
            yaw + Math.atan2(-sin(yaw), cos(yaw)) * a,
            pitch + (-0.212 - pitch) * a,
            1.66 - 0.13 * a,
          );
        }

        if (!wrong && t > 1.81)
          once("two", () => {
            tone(1378, 1.06, 0.035);
            tone(2202, 0.82, 0.019, 0.115);
            noise(0.52, 0.13, 510);
          });
      }
    }
  }
  function cameraPose(cam, grab) {
    if (answered >= 0) {
      // The player can still look around while holding the message.
      const t = S(time - answered, 0, 1.18);
      card.position
        .set(0.005, -0.019, -0.54)
        .applyQuaternion(cam.quaternion)
        .add(cam.position);
      card.position.lerp(new T.Vector3(0, 1.32, -19.58), 1 - t);
      card.quaternion.copy(cam.quaternion);
      card.rotateX(half - 0.04);
      card.rotateZ(-0.018);
    }
    if (jacket) {
      const p = grab?.target.o.fixed ? grab.value : 0;
      const fall = released < 0 ? 0 : S(time - released, 0, 0.67);
      cam.rotation.z += 0.036 * sin(p * PI) * (pulls === 0 ? -1 : 1);
      cam.position.y -= 0.08 * sin(p * PI) + 0.09 * sin(fall * PI);
      jacket.pose(cam, time, pulls, p, fall);
    }
  }
  function hint(x, z, aimed) {
    if (pulls < 3 || leaving) return "";
    if (stage === 2 && knocks > 0 && knocks < 3)
      return knocks === 1 ? "•  ○  ○" : "•  •  ○";
    if (!aimed && answered < 0) {
      if (
        (stage === 1 && !taken && hypot(x, z + 26.26) < 2.22) ||
        (stage === 3 && hypot(x, z + 19.54) < 2.32)
      )
        return "Check the red seat";
      if (contacts(x, z).some((o) => o.label === "Push" || o.label === "Pass"))
        return "Look at the door handle";
    }
    if (stage === 1 && !taken && !aimed && time > 42)
      return "Find the seat Evie saved";
    return "";
  }
  function dispose() {
    attach(null);
    jacket?.dispose();
    art.dispose();
  }
  resetStage(0);
  place(0, 2.88, 0, -0.116, 1.66);
  return {
    contacts,
    action,
    complete,
    walkable,
    tick,
    cameraPose,
    dispose,
    hint,
    get reading() {
      return answered >= 0 && time - answered > 1.18;
    },
    get scene() {
      return scene;
    },
    get blink() {
      return blink;
    },
    get mobile() {
      return (
        pulls === 3 && !leaving && answered < 0 && (knocks !== 3 || stage === 3)
      );
    },
    get floor() {
      return stage === 3 ? 0 : 8;
    },
    get stage() {
      return stage;
    },
    get wrong() {
      return !!wrong;
    },
  };
}
