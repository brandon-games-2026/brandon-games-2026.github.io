import * as T from "./three.js";
import { houseNumber } from "./lost.js?v=31";
import { spot, bulb } from "./interior.js?v=24";
import { impossibleView } from "./depth.js?v=31";

const { sin, cos, PI: pi } = Math,
  half = pi / 2,
  S = T.MathUtils.smoothstep;
const wood = 0x855038,
  iron = 0x272d2b,
  brass = 0xd6a559,
  ivory = 0xe7dac2,
  red = 0xaa1b12,
  teal = 0x365454;
const both = [-1, 1];
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// Only the current house owns geometry. Its small story record survives a
// walk around the block. There are no timers running in an unoccupied house.
export function encounters({
  b,
  block: addBlock,
  shadow,
  prop: makeProp,
  bend,
  mats,
  tex,
  lightMaterial,
  tapes,
  getBike,
  replayAlarm,
  television,
  paint,
  tone,
}) {
  const view = impossibleView(bend);
  const additions = [];
  // Some scenes occupy the kitchen instead of the front room. Rotate the
  // whole set, its collision boxes, its light and its point of interest.
  let kitchen = null,
    phantom = null;
  const prop = (x, y, z, draw, parent) =>
    makeProp(x, y, z, draw, parent || kitchen || undefined);
  const block = (x, z, w, d) =>
    kitchen ? addBlock(-x, 3.961 - z, w, d) : addBlock(x, z, w, d);
  function blocked(x, z) {
    return (
      phantom?.visible &&
      Math.abs(x - phantom.position.x) < 0.66 &&
      Math.abs(z - phantom.position.z) < 0.93
    );
  }

  const page = document.createElement("canvas");
  page.width = 1024;
  page.height = 512;
  const ctx = page.getContext("2d"),
    map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  function display(key, texture) {
    const m = new T.MeshBasicMaterial({ map: texture });
    m.defines = { KEEP_LIGHT: 1 };
    m.onBeforeCompile = lightMaterial;
    mats["house-" + key] = m;
    return m;
  }
  display("printBoard", map);
  const reflection = display("reflection", tex.still0);
  const prints = list(7, (i) => display("negative" + i, tex.still0));
  function sign(lines, bg = "#14201f", fg = "#ffc566", font = "monospace") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const h = 450 / lines.length;
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 && lines.length > 1 ? "#f7e8bf" : fg;
      ctx.font = "bold " + Math.min(h * 0.84, 168) + "px " + font;
      ctx.fillText(line, 512, 32 + (i + 0.5) * h, 948);
    });
    ctx.fillStyle = "rgba(0,0,0,.18)";
    for (let j = 0; j < 512; j += 4) ctx.fillRect(0, j, 1024, 1);
    map.needsUpdate = true;
  }
  function clear() {
    kitchen = phantom = null;
    spot.value.set(0, 0, 0, 0);
    additions.length = 0;
    view.reset();
  }
  function mount(room) {
    for (const node of additions) room.add(node);
  }
  function light(x, y, z, c, power) {
    spot.value.set(kitchen ? -x : x, y, kitchen ? 3.961 - z : z, power);
    bulb.value.setHex(c);
  }
  function focus(x, z, animate) {
    return kitchen ? { x: -x, z: 3.961 - z, animate } : { x, z, animate };
  }
  function advance(
    scene,
    state,
    t,
    dt,
    looking,
    x,
    z,
    shoes,
    source,
    noise,
    angle,
    pitch,
  ) {
    const { x: a, z: d } = scene;
    const hit = (k) => t >= k && t - dt < k;
    const at = (u = a, v = d) => source(u, v);
    const play = (index, rate = 0.8, level = 0.45, u = a, v = d, delay = 0) =>
      shoes.play(index, level, rate, at(u, v), delay, 1800);
    const ring = (freq, vol = 0.048, len = 0.42, delay = 0, u = a, v = d) =>
      tone(freq, len, vol, delay, at(u, v));
    const hiss = (vol = 0.12, len = 0.43, hz = 1100) =>
      noise(len, vol, hz, 0, at());
    if (looking) state.seen = true;
    if (!looking && state.seen && t > 1.1) state.turned = true;
    // Sample movement only while the room is occupied. Never count
    // crossing the threshold, remounting or a change of address as a step.
    const distance = scene.last
      ? Math.min(5 * dt, Math.hypot(x - scene.last.x, z - scene.last.z))
      : 0;
    scene.last = { x, z };
    state.walked = (state.walked || 0) + distance;
    state.still = distance > 0.001 ? 0 : (state.still || 0) + dt;
    const gaze =
      ((x - a) * sin(angle) + (z - d) * cos(angle)) /
      Math.max(0.01, Math.hypot(x - a, z - d));
    state.study = looking ? (state.study || 0) + dt : 0;
    view.time.value = t;
    scene.animate({
      t,
      dt,
      hit,
      play,
      ring,
      hiss,
      looking,
      gaze,
      angle,
      pitch,
      distance,
      turn: (condition) => {
        if (condition && state.turnAt == null) state.turnAt = t;
        return state.turnAt == null ? -1 : t - state.turnAt;
      },
      alarm: (u, v) => replayAlarm(at(u, v)),
      x,
      z,
      state,
      range: Math.hypot(x - a, z - d),
    });
  }
  function stand(x, z, w, d, h) {
    b(x, h - 0.047, z, w, 0.094, d, wood, "walnut", "soft");
    for (const i of both)
      for (const j of both)
        b(
          x + i * (w / 2 - 0.085),
          h / 2,
          z + j * (d / 2 - 0.085),
          0.081,
          h - 0.06,
          0.081,
          wood,
          "veneer",
        );
    shadow(x, z, w * 1.64, d * 1.61);
    block(x, z, w, d);
  }
  function lunch(x, y, z) {
    b(x, y + 0.091, z, 0.31, 0.182, 0.238, 0x546e5e, "", "soft");
    b(x, y + 0.197, z, 0.32, 0.032, 0.245, 0x94442a, "", "soft");
    b(x, y + 0.161, z + 0.123, 0.056, 0.077, 0.017, brass);
    b(x, y + 0.22, z, 0.129, 0.025, 0.04, iron, "", "soft");
  }
  // Once both chairs have moved, turning away changes the drawing on
  // the table and its framed twin. The change stays on the return trip.
  function placeSetting(state) {
    const paper = prop(0, 0, 0, () => {
      b(
        -2.35,
        0.835,
        2.256,
        0.35,
        0.249,
        1,
        0xffffff,
        "missed",
        "plane",
        -half,
        0,
        0.132,
      );
      b(-4.37, 1.763, 0.163, 1.605, 1.128, 1, 0xffffff, "missed", "plane");
    });
    paper.visible = !!state.changed;
    return focus(-2.35, 2.13, ({ t, looking, play, turn, hit }) => {
      const q = turn(state.changed && looking);
      if (q >= 0) {
        if (q === 0) play(11, 1.31, 0.58, -3.2, 2.24);
        if (hit(state.turnAt + 0.38)) play(12, 0.84, 0.41, -3.2, 2.24);
        paint.y += 0.51 * S(q, 0, 0.41) * (1 - S(q, 0.47, 1.8));
      }
      if (!state.changed && !looking && t > 1.8) {
        paper.visible = state.changed = true;
        play(10, 0.93, 0.28, -4.37, 0.23);
      }
    });
  }
  function playback() {
    const tape = prop(2.39, 0.372, 1.221, () => {
      b(0, 0, 0, 0.403, 0.043, 0.229, iron);
      b(0, 0.023, 0, 0.232, 0.003, 0.091, ivory);
      for (const s of both)
        b(s * 0.143, 0.023, 0, 0.089, 0.005, 0.089, 0x706852, "", "pole");
      b(0, 0, 0.116, 0.339, 0.032, 0.003, ivory);
    });
    return focus(
      2.57,
      0.985,
      ({ t, hit, play, hiss, state, turn, looking }) => {
        const q = turn(t > 3.24 && looking && (state.turned || t > 6.2));
        tape.position.z = 1.156 + 0.221 * (S(t, 2.72, 3.21) - S(q, 0, 0.18));
        if (q === 0) {
          play(10, 0.7, 0.62);
          hiss(0.22, 0.43, 2900);
        }
        if (q >= 0 && hit(state.turnAt + 1.77)) play(10, 1.63, 0.4);
        // The final frame is a view from this side of the screen, taken
        // from the player's own first look at the set.
        if (q >= 1.77) mats.rewind.map = tapes.photo(4);
        else tapes.play(q >= 0 ? 3.53 - 1.72 * q : Math.min(3.15, t));
        paint.y = 1 - 0.84 * S(t, 2.58, 2.84) + 0.46 * S(q, 1.71, 1.79);
        if (hit(2.72)) {
          play(10, 1.34);
          hiss(0.12, 0.52, 525);
        }
        if (hit(3.21)) play(12, 1.44, 0.32);
      },
    );
  }
  function cycle(x, z, yaw, appears = false) {
    const { bike, wheels } = getBike();
    const copy = bike.clone(true);
    copy.position.set(x, 0.057, z);
    copy.rotation.set(0.052, yaw, 0, "YXZ");
    additions.push(copy);
    if (appears) phantom = copy;
    else block(x, z, 0.83, 1.37);
    return copy.children[bike.children.indexOf(wheels[0])];
  }
  function bicycle() {
    const wheel = cycle(-2.32, 2.12, 1.14);
    // Two muddy tire tracks curl in from the only way out.
    for (const s of both)
      for (let i = 0; i < 35; i++) {
        const a = i * 0.041;
        b(
          -2.37 + 2.31 * cos(a) + s * 0.027,
          0.056,
          4.79 - 2.48 * sin(a),
          0.024,
          0.003,
          0.079,
          0x39261b,
          "",
          "box",
          0,
          a,
          0,
        );
      }
    light(-2.1, 1.23, 2.38, 0xffb05b, 3.6);
    return focus(
      -2.32,
      2.12,
      ({ t, hit, ring, play, state, turn, distance, looking }) => {
        // The freewheel catches on your stride, even when walking backward.
        const caught = turn(
          t > 2.31 && (distance > 0 || state.turned || t > 4),
        );
        if (caught >= 0) {
          const prev = state.spokes || 0;
          state.spokes = prev + distance * 4.4;
          if (Math.floor(prev / 1.6) !== Math.floor(state.spokes / 1.6))
            play(10, 1.48, 0.29);
        }
        const q = Math.max(0, t - 0.62);
        wheel.rotation.z = 26 * (1 - Math.exp(-q * 0.85)) - (state.spokes || 0);
        if (hit(0.6)) {
          ring(1810, 0.038, 0.82);
          ring(2397, 0.023, 0.54, 0.052);
        }
        if (hit(2.31)) play(10, 0.68, 0.5);
        if (state.turned && !state.reply) {
          state.reply = true;
          ring(1810, 0.045, 0.85, 0, -3, -4);
          ring(2397, 0.023, 0.54, 0.044, -3, -4);
        }
        const lean = S(caught, 0, 1);
        wheel.parent.rotation.z =
          lean * (0.19 + 0.058 * sin(state.spokes || 0));
        spot.value.w =
          3.6 - 2.42 * S(t, 2.2, 2.58) + (looking ? 1.6 * lean : 0);
      },
    );
  }
  function telephone() {
    stand(-2.25, 2.19, 1.01, 1.21, 0.89);
    const phone = prop(-2.25, 0.89, 2.19, () => {
      b(0, 0.089, 0, 0.44, 0.172, 0.376, red, "", "soft");
      b(0, 0.01, 0, 0.436, 0.022, 0.369, iron, "", "soft");
      b(0, 0.183, 0.054, 0.251, 0.024, 0.251, brass, "", "pole");
      b(0, 0.201, 0.054, 0.122, 0.013, 0.122, ivory, "", "pole");
      for (let k = 0; k < 10; k++)
        b(
          0.096 * cos(k * 0.56),
          0.197,
          0.054 + 0.096 * sin(k * 0.56),
          0.042,
          0.007,
          0.042,
          iron,
          "",
          "pole",
        );
      for (const s of both)
        b(s * 0.145, 0.21, -0.103, 0.059, 0.133, 0.082, red, "", "soft");
      for (let j = 0; j < 40; j++)
        b(
          -0.242 - 0.27 * sin(j * 0.06),
          0.128 - 0.006 * j,
          -0.09 + 0.01 * j,
          0.046,
          0.046,
          0.05,
          iron,
          "",
          "ring",
          0,
          1.27 - j * 0.04,
        );
    });
    phone.rotation.y = 1.19;
    const handset = prop(
      0,
      0.32,
      -0.096,
      () => {
        b(0, 0, 0, 0.531, 0.081, 0.081, red, "", "soft");
        for (const s of both) {
          b(s * 0.228, -0.046, 0, 0.131, 0.153, 0.131, red, "", "pole");
          b(s * 0.228, -0.124, 0, 0.15, 0.042, 0.15, 0x76170d, "", "pole");
          b(s * 0.228, -0.148, 0, 0.103, 0.008, 0.103, iron, "", "pole");
        }
      },
      phone,
    );
    light(-2, 1.66, 2.17, 0xffaa66, 4);
    return focus(
      -2.25,
      2.19,
      ({ t, hit, ring, play, range, state, distance, turn, angle, x, z }) => {
        if (!state.answer && ((range < 1.69 && t > 0.79) || t > 4.52))
          state.answer = t;
        const u = state.answer ? t - state.answer : -1;
        const ringing = u < 0 && t % 1.9 < 0.84;
        if (ringing && hit(0.12 * Math.floor(t / 0.12))) {
          ring(1160, 0.036, 0.23);
          ring(1461, 0.028, 0.21, 0.051);
        }
        // Footsteps on the other end match yours. When you stop,
        // the next two are on this side of the line.
        const q = turn(u > 1.39 && (state.still > 0.58 || u > 4.6));
        if (u > 0.61 && q < 0) {
          const n = Math.floor(state.walked / 0.61);
          if (distance && n !== state.stride) play(2 + (n % 2), 1.03, 0.34);
          state.stride = n;
        }
        if (q === 0) {
          play(2, 0.83, 0.57, x + sin(angle) * 1.5, z + cos(angle) * 1.5);
          play(3, 0.71, 0.67, x + sin(angle) * 0.6, z + cos(angle) * 0.6, 0.44);
        }
        if (q > 0 && hit(state.turnAt + 0.94)) play(10, 0.77, 0.79);
        const lift = S(u, 0, 0.61) * (1 - S(q, 0.76, 0.94));
        handset.position.y =
          0.32 + 0.36 * lift + (ringing ? 0.007 * sin(t * 85) : 0);
        handset.rotation.z = -1.06 * lift;
        if (u === 0) {
          play(10, 1.19);
          for (let i = 0; i < 3; i++) ring(950, 0.048, 0.19, 0.74 + i * 0.19);
        }
        spot.value.w = 4 - 3.3 * S(u, 0.8, 1.41);
      },
    );
  }
  function morningWindow() {
    // A remembered dawn, on a wall with no window on the outside.
    const blinds = prop(-5.73, 1.67, 2.21, () => {
      b(0, 0, -0.032, 3.35, 1.92, 0.085, ivory, "veneer");
      b(0, 0, 0.019, 3.14, 1.75, 1, 0xffdb92, "lit", "plane");
      b(0, -0.904, 0.072, 3.53, 0.112, 0.36, ivory);
      for (const i of [-1, 0, 1])
        b(i * 1.047, 0, 0.042, 0.052, 1.77, 0.04, wood);
      for (let i = 0; i < 14; i++)
        b(
          0,
          0.806 - i * 0.124,
          0.099,
          3.22,
          0.035,
          0.103,
          ivory,
          "",
          "box",
          -0.27,
        );
    });
    blinds.rotation.y = half;
    const shade = prop(-5.547, 2.57, 2.21, () => {
      b(0, -0.9, 0, 0.037, 1.8, 3.29, 0x382f29, "linen");
      b(0.019, -1.78, 0, 0.056, 0.061, 3.33, brass);
      b(0.021, -0.9, 0, 1.18, 0.488, 1, 0xffffff, "late", "plane", 0, half);
    });
    // Where the shade has pulled away from the glass, a single
    // fold opens at eye level and tracks you across the window.
    const slit = prop(-5.51, 1.638, 2.21, () => {
      b(0, 0, 0, 0.019, 0.059, 0.598, 0xffe2a4, "lit", "soft");
      b(0.018, 0.047, 0, 0.046, 0.034, 0.624, ivory, "", "soft");
      b(0.016, -0.048, 0, 0.053, 0.027, 0.614, ivory, "", "soft");
      b(0.031, 0, 0, 1.55, 0.64, 1, 0xffc667, "glow", "plane", 0, half);
    });
    light(-4.78, 1.8, 2.2, 0xffcd89, 7);
    return focus(
      -5.5,
      2.21,
      ({ t, hit, play, hiss, turn, state, z, gaze, dt }) => {
        const peek = turn(t > 3.5 && (gaze > 0.75 || state.turned || t > 4.9));
        if (peek === 0) play(11, 1.41, 0.28);
        const target = T.MathUtils.clamp(z, 1, 3.42);
        state.slit = T.MathUtils.damp(state.slit ?? 2.21, target, 4, dt);
        slit.position.z = spot.value.z = state.slit;
        slit.scale.y =
          S(peek, 0, 0.56) *
          (1 - 0.94 * S(gaze, 0.958, 1) * S(peek, 0.83, 1.1));
        slit.visible = slit.scale.y > 0.01;
        const q = 0.37 * S(t, 1, 2.3) + 0.63 * S(t, 2.77, 3.07);
        shade.scale.y = 0.01 + 0.99 * q;
        spot.value.w = 7 * (1 - q) + slit.scale.y * 4;
        paint.y = 1 - 0.81 * q;
        if (hit(1)) hiss(0.11, 1, 830);
        if (hit(3.06)) play(12, 0.51, 0.68);
      },
    );
  }
  function bench(x, z) {
    block(x, z, 0.65, 2.47);
    shadow(x, z, 1.35, 3.26);
    for (const s of both) {
      b(x, 0.26, z + s * 0.97, 0.47, 0.47, 0.084, iron);
      b(x - 0.253, 0.62, z + s * 0.97, 0.065, 0.953, 0.061, teal);
    }
    for (let j = 0; j < 6; j++) {
      b(
        x - 0.24 + 0.097 * j,
        0.52,
        z,
        0.088,
        0.046,
        2.45,
        wood,
        "veneer",
        "soft",
      );
      b(x - 0.246, 0.64 + j * 0.089, z, 0.063, 0.081, 2.45, wood, "veneer");
    }
  }
  function shelter() {
    bench(-3.46, 2.31);
    sign(["MAIN ROAD", "NEXT BUS   3:15"]);
    for (const s of both)
      b(-3.96, 1.27, 2.31 + s * 1.56, 0.092, 2.52, 0.092, teal);
    b(-3.62, 2.57, 2.31, 1.21, 0.142, 3.45, teal);
    b(-3.62, 2.487, 2.31, 0.127, 0.025, 2.88, 0xfaffdf, "lit");
    b(-3.932, 1.772, 2.31, 0.11, 1.041, 2.04, iron);
    b(
      -3.87,
      1.772,
      2.31,
      1.926,
      0.947,
      1,
      0xffffff,
      "printBoard",
      "plane",
      0,
      half,
    );
    const box = prop(-3.34, 0.546, 2.66, () => lunch(0, 0, 0));
    const slip = prop(-3.34, 0.547, 2.66, () => {
      b(0, 0, 0, 0.31, 0.238, 1, 0xffffff, "homeNote", "plane", -half, 0, half);
    });
    light(-3.1, 2.02, 2.38, 0xcaf3df, 3);
    let board = 0;
    return focus(
      -3.44,
      2.31,
      ({ t, hit, hiss, play, ring, turn, looking, range }) => {
        const q = turn(t > 4 && (!looking || range < 1.95 || t > 6.7));
        box.visible = q < 0;
        slip.visible = !box.visible;
        if (q === 0) {
          play(10, 1.33, 0.49);
          ring(1400, 0.036, 0.29);
        }
        spot.value.x = -3.1 + 8 * sin(pi * S(t, 1.5, 4.5));
        spot.value.w = 3 + 11 * sin(pi * S(t, 1.5, 4.5));
        if (hit(1.69)) {
          hiss(0.31, 1.7, 528);
          ring(74, 0.12, 1.83);
        }
        if (hit(3.96)) {
          play(10, 0.56);
          hiss(0.22, 0.71, 1680);
        }
        const next = q >= 0 ? 2 : t >= 4 ? 1 : 0;
        if (next !== board) {
          board = next;
          sign(
            next === 1
              ? ["MAIN ROAD", "LAST BUS   3:15"]
              : ["1 CHILD ABOARD", "0 ADULTS"],
            "#170b04",
            "#fa6432",
          );
        }
      },
    );
  }
  function darkroom() {
    for (let i = 0; i < 7; i++) prints[i].map = tapes.photo(i);
    // Suspended prints use the player's earlier views, including this
    // morning's drive and the first four interiors, with no extra render.
    const flash = new T.Color(0xfff5da);
    const rows = list(3, (j) => {
      const y = 2.47 - j * 0.625;
      return prop(-2.93, y, 2.21, () => {
        b(0, 0.041, 0, 3.76, 0.012, 0.012, ivory);
        for (let k = -2; k <= 2; k++) {
          const x = k * 0.713,
            n = (k + 2 + j * 5) % 7,
            r = 0.074 * sin(k * 2 + j * 8);
          b(x, -0.203, 0, 0.68, 0.45, 0.008, ivory, "", "box", 0, 0, r);
          b(
            x,
            -0.176,
            0.009,
            0.629,
            0.359,
            1,
            0xffffff,
            "negative" + n,
            "plane",
            0,
            0,
            r,
          );
          b(
            x + 0.053,
            0.021,
            0.017,
            0.049,
            0.143,
            0.043,
            wood,
            "veneer",
            "box",
            0,
            0,
            r,
          );
        }
      });
    });
    for (const s of both)
      b(-2.93, 1.533, 2.21 + s * 1.87, 0.034, 3, 0.034, iron);
    block(-2.93, 2.15, 0.1, 3.72);
    b(-2.35, 2.91, 2.17, 0.31, 0.206, 0.31, 0xf32b0c, "lit", "pole");
    light(-2.35, 2.2, 2.18, 0xff210c, 7);
    paint.y = 0.082;
    return focus(-2.93, 2.21, ({ t, hit, play, turn, state, looking }) => {
      const develop = turn(t > 2.05 && (state.turned || !looking || t > 4.2));
      // One exposure bleeds through all fifteen prints.
      for (let i = 0; i < prints.length; i++) {
        const f = S(develop, i * 0.24, i * 0.24 + 0.42);
        prints[i].map = f > 0.48 ? tapes.photo(13) : tapes.photo(i);
        prints[i].color.setScalar(0.05 + Math.abs(f - 0.48) * 2.24);
      }
      if (develop === 0) play(10, 0.7, 0.53, -2.93, 2.21);
      for (const [i, row] of rows.entries())
        row.rotation.set(0.16 * sin(t * 2.4 - i), half, 0, "YXZ");
      if (hit(1.66)) play(10, 1.46, 0.73, 0, 4.66);
      bulb.value
        .setHex(0xff210c)
        .lerp(flash, S(t, 1.62, 1.69) * (1 - S(t, 1.74, 2.46)));
      spot.value.w = 7 - 6 * S(t, 2, 3) + 2 * S(develop, 0.8, 2);
    });
  }
  function wrongDoors() {
    const doors = list(3, (i) => {
      const z = 1.06 + 1.22 * i;
      b(-5.63, 1.17, z, 0.19, 2.34, 1.175, ivory, "veneer");
      b(-5.52, 1.119, z, 0.033, 2.238, 1.038, 0xffe5ab, "wick");
      b(-5.46, 1.09, z, 1.049, 2.17, 1, 0xffba61, "glow", "plane", 0, half);
      block(-5.17, z, 0.92, 1.13);
      return prop(-5.476, 0.02, z + 0.52, () => {
        b(0.511, 1.109, 0, 1.023, 2.218, 0.062, 0x772b19, "walnut");
        for (const j of both)
          for (let r = 0; r < 3; r++) {
            const x = 0.511 + j * 0.219,
              y = 0.42 + 0.69 * r;
            b(x, y, 0.044, 0.351, 0.566, 0.041, 0xa75031, "veneer");
            b(x, y, 0.065, 0.279, 0.493, 0.011, 0x702f1e, "veneer");
          }
        b(0.914, 1.003, 0.077, 0.086, 0.203, 0.03, brass);
        b(0.914, 1.001, 0.128, 0.097, 0.097, 0.097, brass, "", "round");
      });
    });
    paint.y = 0.44;
    light(-4.83, 1.19, 2.28, 0xffad51, 3);
    return focus(-5, 2.28, ({ t, play, hit, turn, state, z, range, dt }) => {
      const q = turn(t > 3.21 && (range < 3.8 || state.still > 0.67 || t > 5));
      // An inch of light follows you from one jamb to the next.
      const nearest = Math.round(T.MathUtils.clamp((z - 1.06) / 1.22, 0, 2));
      state.gaps ??= [0, 0, 0];
      if (dt > 0 && q >= 0 && nearest !== state.jamb) {
        play(11, 0.67, 0.37, -5, 1.06 + nearest * 1.22);
        state.jamb = nearest;
      }
      let open = 0;
      doors.forEach((door, i) => {
        const start = 0.64 + i * 1.04,
          q = S(t, start, start + 0.18);
        door.rotation.y = half - (1 - q) * (0.33 + i * 0.24);
        const gap = (state.gaps[i] = T.MathUtils.damp(
          state.gaps[i],
          i === state.jamb ? 0.38 : 0,
          4,
          dt,
        ));
        door.rotation.y -= gap;
        open += 1 - q + gap * 2;
        if (hit(start + 0.17)) {
          play(12, 0.82 - 0.12 * i, 0.7, -5, 1.06 + 1.22 * i);
          play(10, 1.04, 0.45, -5, 1.06 + 1.22 * i, 0.1);
        }
      });
      spot.value.w = 2 * open;
      paint.y = 0.064 + 0.133 * open;
    });
  }
  function audience() {
    const chairs = list(7, (i) => {
      const a = (i - 3) * 0.478,
        x = -2.28 - 2.39 * cos(a),
        z = 2.216 + 1.526 * sin(a);
      block(x, z, 0.5, 0.48);
      return prop(x, 0, z, () => {
        shadow(0, 0, 1.25, 1.36, 0.067);
        for (const j of both)
          for (const k of both)
            b(0.206 * j, 0.269, 0.194 * k, 0.052, 0.479, 0.052, wood, "walnut");
        b(0, 0.51, 0, 0.512, 0.088, 0.52, 0xb66c42, "veneer", "soft");
        for (let k = -2; k <= 2; k++)
          b(
            0.099 * k,
            0.814,
            -0.216,
            0.041,
            0.589,
            0.036,
            wood,
            "walnut",
            "box",
            -0.094,
          );
        b(0, 1.131, -0.247, 0.526, 0.119, 0.062, wood, "walnut", "soft");
        b(0, 0.799, -0.219, 0.445, 0.042, 0.041, wood, "veneer");
      });
    });
    paint.y = 0.21;
    light(-2.9, 1.44, 2.2, 0xeec790, 5.8);
    return focus(-3.42, 2.2, ({ t, x, z, hit, play, turn, state, looking }) => {
      const wait = turn(t > 2.35 && (!looking || t > 5.2));
      if (wait === 0) play(11, 0.47, 0.53);
      chairs.forEach((chair, i) => {
        const p = chair.position,
          q = 0.51 + i * 0.193;
        const pivot = S(wait, 0.06 * i, 0.06 * i + 0.52);
        const target = Math.atan2(
          x * (1 - pivot) - p.x,
          z + (4.98 - z) * pivot - p.z,
        );
        // All seven seats turn toward the latch before it moves.
        chair.rotation.x =
          -0.11 * S(wait, 0.64, 0.87) * (1 - S(wait, 1.54, 1.94));
        chair.rotation.y =
          pi + (target + (target < 0 ? 2 * pi : 0) - pi) * S(t, q, q + 0.582);
        if (hit(q)) play(11, 0.63 + i * 0.08, 0.24, p.x, p.z);
      });
    });
  }
  function flood() {
    additions.push(view.open(10, 0, 0.082, 2.427, 11.78, 4.71, true));
    paint.y = 0.24;
    light(0.1, 0.45, 0.57, 0x86cadd, 2);
    return focus(0, 0.42, ({ t, hit, ring, hiss, play, x, z, turn, state }) => {
      const catchUp = turn(t > 3.31 && (state.still > 0.38 || t > 4.4));
      if (catchUp === 0) {
        state.foothold = [
          T.MathUtils.clamp(x, -5.2, 5.2),
          T.MathUtils.clamp(z, 0.4, 4.17),
        ];
      }
      if (catchUp >= 0) {
        const [a, b] = state.foothold;
        view.phase.value.set(a, b, catchUp);
        for (let i = 0; i < 5; i++)
          if (hit(state.turnAt + i * 0.414)) {
            const f = i / 4;
            play(
              2 + (i % 2),
              0.71 - 0.07 * f,
              0.22 + 0.37 * f,
              a * f,
              2.05 + f * (b - 2.05),
            );
            hiss(0.09 + 0.16 * f, 0.28, 1410 - 630 * f);
          }
      }
      const step = Math.floor(t / 0.6);
      if (step < 5 && hit(step * 0.6)) {
        ring(489 - step * 26, 0.044, 0.33, 0, 0, 0.41 + step * 0.548);
        hiss(0.119, 0.24, 1930);
      }
      spot.value.z = 0.41 + Math.min(4.15, 0.914 * t);
      spot.value.w = 2 - 1.73 * S(t, 4.76, 5.14);
    });
  }
  function lockers() {
    sign(["315"], "#271c0e", "#eee4bd");
    let door;
    const leaves = [];
    for (let i = 0; i < 7; i++) {
      const z = 0.67 + i * 0.515,
        open = i === 3;
      b(-4.91, 1.096, z, 0.56, 2.124, 0.512, teal);
      if (open) {
        b(-4.612, 1.074, z, 0.041, 1.919, 0.453, iron);
        b(-4.474, 0.858, z, 0.412, 0.056, 0.507, teal);
        lunch(-4.428, 0.886, z);
        b(
          -4.573,
          1.52,
          z,
          0.392,
          0.32,
          1,
          0xffffff,
          "pickup",
          "plane",
          0,
          half,
        );
      }
      const leaf = () => {
        b(
          0,
          1.09,
          -0.25,
          0.042,
          2.016,
          0.491,
          i % 2 ? 0x577f79 : 0x738d80,
          "",
          "soft",
        );
        for (let j = 0; j < 5; j++)
          for (const s of both)
            b(
              0.026,
              1.08 + s * (0.593 + 0.045 * j),
              -0.25,
              0.019,
              0.021,
              0.279,
              iron,
            );
        b(0.034, 1.023, -0.418, 0.03, 0.159, 0.088, iron);
        b(0.061, 1.055, -0.418, 0.044, 0.044, 0.044, brass, "", "round");
        b(0.024, 1.51, -0.25, 0.014, 0.108, 0.212, ivory);
        b(
          0.032,
          1.51,
          -0.25,
          0.2,
          0.097,
          1,
          0xffffff,
          "printBoard",
          "plane",
          0,
          half,
        );
      };
      if (open) door = prop(-4.223, 0, z + 0.25, leaf);
      else {
        b(-4.446, 1.08, z, 0.397, 2.12, 0.516, teal);
        leaves.push(prop(-4.223, 0, z + 0.25, leaf));
      }
    }
    block(-4.52, 2.2, 1.02, 3.66);
    block(-4, 2.33, 0.56, 0.63);
    paint.y = 0.21;
    light(-3.79, 1.41, 2.21, 0xb3dfcb, 3.43);
    return focus(
      -4.2,
      2.219,
      ({ t, hit, play, turn, state, range, looking }) => {
        const q = turn(
          t > 3.4 && looking && (range < 2.5 || state.turned || t > 5.5),
        );
        if (q === 0) play(10, 0.85, 0.55);
        // The other doors buckle outwards in pairs, starting at both ends.
        leaves.forEach((leaf, i) => {
          const k = 0.36 * Math.min(i, 5 - i),
            a = Math.max(0, q - k);
          leaf.rotation.y = -0.31 * Math.abs(sin(a * 17)) * Math.exp(-6 * a);
          if (q >= 0 && hit(state.turnAt + k))
            play(12, 0.87 - i * 0.046, 0.39, 4.2, 3.54 - leaf.position.z);
        });
        door.rotation.y =
          -1.65 * S(t, 2.43, 2.84) +
          0.18 *
            sin(Math.max(0, t - 2.84) * 12) *
            Math.exp(-3 * Math.max(0, t - 2.84));
        for (let i = 0; i < 7; i++)
          if (hit(0.18 + i * 0.326))
            play(12, 1.38 - i * 0.081, 0.43, 4, 3.291 - i * 0.515);
        door.rotation.y *= 1 - S(q, 1, 1.16);
        if (q >= 0 && hit(state.turnAt + 1.16)) play(12, 0.56, 0.86);
        if (hit(2.43)) play(11, 1.24);
        spot.value.w = 3.43 - 2.71 * S(t, 2.26, 2.51) + 2.55 * S(t, 2.72, 3.01);
      },
    );
  }
  function model() {
    stand(-2.67, 2.211, 2.06, 2.62, 0.874);
    b(-2.67, 0.906, 2.211, 1.97, 0.052, 2.52, 0x546547, "linen");
    for (const i of both) {
      b(
        -2.67 + i * 0.484,
        0.937,
        2.211,
        0.259,
        0.013,
        2.5,
        0x434749,
        "concrete",
      );
      for (const j of both)
        b(
          -2.67 + i * 0.484 + 0.153 * j,
          0.944,
          2.211,
          0.052,
          0.012,
          2.49,
          0xb6aa8d,
        );
    }
    b(-2.67, 0.939, 2.211, 1.94, 0.013, 0.256, 0x454749, "concrete");
    // Twenty-four roofs including the player's house. Darken a row at
    // a time. A single moving pin of light is left between the houses.
    const rows = list(6, (j) => {
      const z = 2.211 + (j - 2.5) * 0.351 + (j < 3 ? -0.167 : 0.167);
      for (let k = 0; k < 4; k++) {
        const x = -2.67 + (k - 1.5) * 0.493;
        b(
          x,
          1.023,
          z,
          0.243,
          0.181,
          0.244,
          k % 2 ? 0xe4b781 : 0xf0e3c4,
          "veneer",
        );
        for (const s of both) {
          b(
            x + s * 0.071,
            1.144,
            z,
            0.183,
            0.022,
            0.281,
            iron,
            "",
            "box",
            0,
            0,
            -0.503 * s,
          );
          b(
            x,
            1.112,
            z + s * 0.123,
            0.261,
            0.077,
            1,
            ivory,
            "",
            "tri",
            0,
            s === 1 ? 0 : pi,
          );
        }
        b(x + 0.106, 1.005, z + 0.047, 0.042, 0.145, 0.069, red);
        b(x + 0.17, 0.941, z + 0.047, 0.092, 0.012, 0.074, ivory);
      }
      return prop(-2.67, 1.043, z, () => {
        for (let k = 0; k < 4; k++) {
          const x = (k - 1.5) * 0.493;
          b(x, 0, -0.057, 0.251, 0.061, 0.078, 0xffc26a, "lit");
          b(x + 0.025, 0, 0.102, 0.082, 0.061, 0.048, 0xffbd65, "lit");
          b(
            x + 0.13,
            0,
            -0.061,
            0.268,
            0.227,
            1,
            0xffab39,
            "glow",
            "plane",
            0,
            half,
          );
        }
      });
    });
    const dot = prop(-2.186, 1.057, 2.21, () => {
      b(0, 0, 0, 0.041, 0.074, 0.041, 0xff1602, "lit", "pole");
      b(0, 0.031, 0, 0.51, 0.51, 1, 0xff1200, "glow", "plane", -half);
    });
    const tail = prop(-3.154, 0.99, 1.08, () => {
      b(0, 0, 0, 0.056, 0.092, 0.056, 0xffffef, "lit", "pole");
      b(0, 0.06, 0, 0.78, 0.78, 1, 0xfff9dc, "glow", "plane", -half);
    });
    paint.y = 0.23;
    light(-2.54, 1.78, 2.23, 0x99d2df, 2.37);
    return focus(-2.67, 2.21, ({ t, x, z, play, hit, state, turn, dt }) => {
      const chase = turn(t > 2.47 && (state.still > 0.21 || t > 4.6));
      rows.forEach((row, j) => {
        const k = 1.57 + j * 0.512;
        row.visible = t < k;
        if (hit(k)) play(10, 0.61, 0.31, -2.67, row.position.z);
      });
      dot.position.z = 2.21 + 1.18 * Math.tanh((z - 2.21) * 0.46);
      dot.position.x = -2.67 + 0.48 * Math.tanh((x + 2.67) * 1.47);
      state.tail ??= 1.12;
      if (chase >= 0 && state.still > 0.12 && !state.caught) {
        state.tail = T.MathUtils.damp(state.tail, dot.position.z, 2.1, dt);
        if (Math.abs(state.tail - dot.position.z) < 0.043 && chase > 0.76) {
          state.caught = t;
          play(10, 0.76, 0.49);
        }
      }
      tail.position.set(dot.position.x, 1.057, state.tail);
      tail.visible = chase >= 0;
      if (state.caught) {
        const f = S(t - state.caught, 0.02, 0.34);
        tail.position.z = state.tail + f * (dot.position.z - state.tail);
        dot.visible = f < 0.5;
      }
      spot.value.w = 2.37 - 2.13 * S(t, 1.5, 4.53);
    });
  }
  function keys() {
    b(-3.44, 1.58, 2.24, 0.097, 1.881, 3.356, wood, "walnut");
    block(-3.44, 2.24, 0.14, 3.356);
    for (const z of [0.624, 3.856]) b(-3.44, 1.28, z, 0.136, 2.55, 0.11, iron);
    // One slot for every house. The empty spot is the key you took.
    const rows = list(3, (j) => {
      const y = 2.211 - 0.536 * j;
      b(-3.381, y - 0.278, 2.24, 0.05, 0.038, 3.34, brass);
      return prop(-3.298, y, 2.24, () => {
        for (let k = 0; k < 8; k++) {
          const z = (k - 3.5) * 0.399;
          b(-0.067, 0, z, 0.163, 0.028, 0.028, brass);
          b(-0.087, 0.093, z, 0.022, 0.076, 0.227, ivory);
          if (j === 1 && k === 4) continue;
          b(0, -0.055, z, 0.123, 0.123, 0.123, brass, "", "ring", 0, half);
          b(0, -0.178, z, 0.043, 0.155, 0.073, red, "", "soft");
          b(0, -0.257, z + 0.021, 0.024, 0.187, 0.037, brass);
          b(0, -0.329, z + 0.039, 0.023, 0.053, 0.053, brass);
        }
      });
    });
    const missing = prop(-3.298, 1.675, 2.4395, () => {
      b(0, -0.055, 0, 0.123, 0.123, 0.123, brass, "", "ring", 0, half);
      b(0, -0.175, 0, 0.054, 0.164, 0.091, iron, "", "soft");
      b(0, -0.253, 0.021, 0.024, 0.187, 0.037, brass);
      b(0, -0.329, 0.039, 0.023, 0.053, 0.053, brass);
      b(0, -0.189, 0, 0.281, 0.39, 1, 0xffce66, "glow", "plane", 0, half);
    });
    paint.y = 0.32;
    light(-2.38, 1.984, 2.19, 0xffd88d, 3.6);
    return focus(
      -3.44,
      2.24,
      ({ t, ring, hit, turn, state, x, z, range, looking }) => {
        const q = turn(t > 3.63 && looking && (range < 2.9 || t > 4.21));
        if (q === 0) {
          state.pocket = [x, z];
          ring(1534, 0.031, 0.44, 0, x, z);
        }
        missing.visible = q >= 0;
        if (q >= 0) {
          const f = S(q, 0, 0.74);
          missing.position.set(
            state.pocket[0] * (1 - f) - 3.298 * f,
            0.85 + 0.825 * f + 0.43 * sin(pi * f),
            state.pocket[1] * (1 - f) + 2.4395 * f,
          );
          missing.rotation.z =
            2.3 * sin(f * pi) +
            0.65 *
              sin(13 * (q - 0.74)) *
              Math.exp(-3 * Math.max(0, q - 0.74)) *
              f;
          if (hit(state.turnAt + 0.74)) {
            ring(2091, 0.034, 0.59);
            ring(1223, 0.043, 0.71, 0.08);
          }
        }
        rows.forEach((row, i) => {
          const u = Math.max(0, t - i * 0.457);
          row.rotation.z =
            1.49 * S(u, 0.22, 1.48) * (1 - S(u, 2.22, 2.41)) +
            0.26 * sin(u * 13) * Math.exp(-1.52 * u);
          if (hit(2.41 + i * 0.457))
            for (let j = 0; j < 6; j++)
              ring(1200 + 113 * j, 0.018, 0.266, j * 0.035);
        });
      },
    );
  }
  function clocks() {
    // Each packing case holds the same clock. They change in a wave
    // from 8 AM to 3:15 PM, then go out in reverse order.
    const rows = list(5, (j) => {
      const y = 0.289 + 0.512 * j;
      for (let i = 0; i < 5; i++) {
        const z = 0.79 + i * 0.709;
        b(-3.21, y, z, 0.61, 0.497, 0.697, 0xb08254, "linen");
        b(-2.893, y, z, 0.046, 0.398, 0.61, 0x36251c);
        b(-2.854, y, z, 0.086, 0.269, 0.582, wood, "walnut", "soft");
        b(-2.811, y, z, 0.022, 0.238, 0.536, iron);
        b(-2.843, y + 0.127, z, 0.054, 0.059, 0.122, red);
      }
      const bank = (type) =>
        prop(-2.79, y, 2.208, () => {
          for (let k = -2; k <= 2; k++)
            b(
              0,
              0,
              k * 0.709,
              0.503,
              0.212,
              1,
              0xffffff,
              type,
              "plane",
              0,
              half,
            );
        });
      return [bank("time"), bank("late")];
    });
    block(-3.15, 2.21, 0.781, 3.54);
    paint.y = 0.153;
    light(-2.473, 1.35, 2.21, 0xff4816, 3.1);
    return focus(
      -3.11,
      2.21,
      ({ t, hit, ring, play, turn, state, distance }) => {
        // After the last clock dies, walking restores the morning backwards,
        // one bank per half metre. The last click comes from the bedroom.
        const q = turn(t > 4.96 && (distance > 0 || state.still > 1.1));
        if (q >= 0) {
          const n = state.banks || 0;
          state.rewind = (state.rewind || 0) + distance;
          state.banks = Math.min(5, 1 + Math.floor(state.rewind / 0.53));
          if (n !== state.banks) {
            ring(1170 + state.banks * 62, 0.044, 0.31);
            if (state.banks === 5) play(10, 0.9, 0.65, -3, -4);
          }
        }
        rows.forEach(([am, pm], i) => {
          const start = 1 + i * 0.431,
            end = 4.85 - i * 0.202;
          am.visible = t < start || i < (state.banks || 0);
          pm.visible = t >= start && t < end;
          if (hit(start)) ring(950 - i * 13, 0.034, 0.188);
          if (hit(end)) play(10, 0.9, 0.33, 2.79, 2.731 - i * 0.431);
        });
        spot.value.w = 3.1 * (1 - S(t, 4, 4.98)) + 0.48 * (state.banks || 0);
      },
    );
  }
  function swings() {
    b(-3.32, 2.941, 2.22, 0.155, 0.206, 3.53, red, "", "soft");
    const swings = both.map((s) => {
      const z = 2.22 + s * 0.721;
      block(-3.32, z, 1.48, 0.64);
      shadow(-3.32, z, 1.49, 1.06);
      return prop(-3.32, 2.85, z, () => {
        for (const j of both) {
          b(0, 0, 0.281 * j, 0.127, 0.127, 0.127, brass, "", "ring");
          b(0, -1.18, 0.281 * j, 0.021, 2.31, 0.021, 0x918463, "", "pole");
          b(0, -2.128, 0.281 * j, 0.037, 0.41, 0.037, brass, "", "pole");
        }
        b(0, -2.347, 0, 0.303, 0.076, 0.627, 0x191916, "", "soft");
      });
    });
    light(-3, 1.94, 2.22, 0xffdfab, 3.12);
    paint.y = 0.13;
    return focus(
      -3.31,
      2.22,
      ({ t, play, hit, state, looking, turn, range }) => {
        const drop = turn(
          state.frozen && t - state.frozen > 0.8 && (looking || range < 1.4),
        );
        if (!state.frozen && ((state.turned && looking) || t > 5.2))
          state.frozen = t;
        swings.forEach((s, i) => {
          const a = state.frozen || t;
          s.rotation.z =
            (i ? -0.317 : 0.33) * sin(a * (2.13 + i * 0.17) + 0.52 * i);
          if (!state.frozen && hit(0.59 + i * 1.21))
            play(11, 0.78, 0.52, -3.32, s.position.z);
        });
        if (t === state.frozen) play(12, 0.57, 0.56);
        // One chain pays out. The neighbouring swing stays suspended
        // halfway through its arc, even while the first scrapes the rug.
        if (drop >= 0) {
          const sag = S(drop, 0, 0.94),
            s = swings[0];
          s.rotation.z *= 1 - sag;
          s.scale.y = 1 + 0.167 * sag;
          s.rotation.x =
            0.16 * sag + 0.055 * sin(drop * 12) * Math.exp(-2 * drop);
          if (drop === 0) play(11, 0.51, 0.58);
          if (hit(state.turnAt + 0.94)) play(12, 0.56, 0.64, -3.32, 1.5);
        }
        spot.value.w = state.frozen ? 1.36 : 3.12;
      },
    );
  }
  function bus() {
    additions.push(view.open(16, -5.74, 1.77, 2.23, 3.98, 1.415));
    for (let i = 0; i < 5; i++)
      b(-5.68, 1.78, 0.262 + i * 0.984, 0.086, 1.438, 0.081, iron);
    for (const y of [1.04, 2.49]) b(-5.682, y, 2.23, 0.111, 0.097, 4, teal);
    for (const x of [-5.02, -2.52]) {
      b(x, 2.45, 2.2, 0.047, 3.96, 0.047, brass, "", "pole", half);
      b(x, 2.978, 2.21, 0.18, 0.077, 3.7, 0xf6ffe4, "wick");
      for (let i = 0; i < 4; i++) {
        const z = 0.717 + i * 0.923;
        b(x, 0.269, z, 0.181, 0.496, 0.43, iron);
        b(x, 0.557, z, 1.078, 0.162, 0.627, 0x426364, "linen", "soft");
        b(
          x,
          0.986,
          z + 0.295,
          1.078,
          0.88,
          0.164,
          0x466665,
          "linen",
          "soft",
          0.06,
        );
        b(x, 1.27, z + 0.38, 0.768, 0.158, 0.036, iron, "", "soft");
        b(x, 1.292, z + 0.403, 0.671, 0.071, 0.025, ivory);
        b(x + 0.515, 1.723, z + 0.303, 0.045, 1.53, 0.045, brass, "", "pole");
        b(
          x + 0.523,
          2.38,
          z + 0.31,
          0.059,
          1.147,
          0.059,
          brass,
          "",
          "pole",
          0,
          0,
          half,
        );
        shadow(x, z, 1.791, 1.212);
      }
      block(x, 2.139, 1.11, 3.496);
    }
    const straps = list(6, (i) =>
      prop(-3.714, 2.38, 0.59 + i * 0.643, () => {
        b(0, -0.11, 0, 0.042, 0.221, 0.018, 0x996533);
        b(0, -0.289, 0, 0.194, 0.193, 0.357, ivory, "", "ring", 0, half);
      }),
    );
    b(-3.714, 2.399, 2.196, 0.049, 3.96, 0.049, brass, "", "pole", half);
    paint.y = 0.83;
    light(-3.73, 1.77, 2.23, 0xbbecde, 4.33);
    return focus(
      -3.72,
      2.21,
      ({ t, hit, hiss, ring, turn, state, looking }) => {
        const reverse = turn(t > 6.14 && looking && (state.turned || t > 7.2));
        view.phase.value.z = reverse;
        if (reverse === 0) {
          ring(155, 0.07, 0.87);
          hiss(0.18, 1.41, 641);
        }
        if (reverse > 0 && hit(state.turnAt + 2.78)) ring(587, 0.055, 0.61);
        const brake = Math.max(0, t - 5.19);
        for (const [i, s] of straps.entries())
          s.rotation.x =
            -0.69 * sin(2 * pi * S(reverse, 0, 2.78)) +
            0.156 * sin(t * 2 + i * 0.21) +
            0.91 * sin(5.7 * brake) * Math.exp(-1.44 * brake);
        spot.value.z = 2.22 + 1.84 * sin(Math.min(t, 6) ** 2 * 0.922);
        spot.value.w = 4.33 - 4.19 * S(t, 5.45, 6) + 3.16 * S(reverse, 0, 0.31);
        if (reverse >= 0)
          spot.value.z = 2.22 + 1.74 * sin(15 * S(reverse, 0, 2.78));
        paint.y = 0.83 - 0.779 * S(t, 5.57, 6);
        if (hit(4.51)) {
          ring(742, 0.049, 0.38);
          ring(586, 0.047, 0.55, 0.29);
        }
        if (hit(5.18)) {
          hiss(0.25, 1.16, 1392);
          ring(92, 0.086, 1.11);
        }
      },
    );
  }
  function atrium() {
    additions.push(view.open(17, -2.13, 0.087, 2.23, 6.62, 3.64, true));
    for (const s of both) {
      b(-2.13 + s * 3.314, 0.079, 2.23, 0.128, 0.088, 3.78, brass);
      b(-2.13, 0.079, 2.23 + s * 1.821, 6.68, 0.098, 0.129, brass);
    }
    for (let i = 1; i < 5; i++)
      b(-5.44 + i * 1.324, 0.092, 2.23, 0.025, 0.022, 3.6, iron);
    b(-2.13, 0.092, 2.23, 6.62, 0.021, 0.023, iron);
    paint.y = 0.204;
    light(-1, 0.46, 2.32, 0x73b0c4, 2.61);
    return focus(
      -1.5,
      2.23,
      ({
        t,
        play,
        hit,
        x,
        z,
        turn,
        state,
        pitch,
        hiss,
        ring,
        looking,
        range,
      }) => {
        const fall = turn(
          t > 3.91 && (range < 1.55 || looking) && (pitch < -0.4 || t > 6.1),
        );
        if (fall === 0) {
          state.impact = [
            T.MathUtils.clamp(x, -5.2, 0.94),
            T.MathUtils.clamp(z, 0.56, 3.92),
          ];
          ring(102, 0.065, 1.35);
        }
        if (fall >= 0) {
          view.phase.value.set(...state.impact, fall);
          if (hit(state.turnAt + 1.57)) {
            play(12, 0.52, 0.66, x, z);
            hiss(0.31, 0.38, 4050);
          }
        }
        spot.value.w =
          2.61 -
          2.46 * S(t, 1.44, 3.77) +
          6 * S(fall, 1.06, 1.5) * (1 - S(fall, 1.55, 1.91));
        for (let i = 0; i < 6; i++)
          if (hit(1.46 + i * 0.57))
            play(12, 1.1 - 0.13 * i, 0.55 - i * 0.071, x, z);
      },
    );
  }
  function surveillance() {
    const sets = list(12, (i) => {
      const z = 0.85 + (i % 4) * 0.906,
        y = 0.437 + 0.681 * Math.floor(i / 4);
      const tv = television(
        -4.29,
        z,
        y,
        i % 3 === 0 ? "rewind" : "feed" + (i % 3),
        0.674,
        kitchen,
      );
      tv.rotation.y = half;
      return tv;
    });
    block(-4.29, 2.19, 0.55, 3.72);
    b(-4.29, 0.068, 2.21, 0.62, 0.113, 3.674, iron);
    // Turn individual faces over to the opening frame without changing
    // the television textures used in the street outside.
    const masks = list(4, (i) =>
      prop(-4.029, 0, 0.928 + i * 0.906, () => {
        for (let j = 0; j < 3; j++)
          b(
            0,
            0.452 + j * 0.681,
            0,
            0.631,
            0.488,
            1,
            0xffffff,
            "feed0",
            "plane",
            0,
            half,
          );
      }),
    );
    const witness = prop(-4.028, 1.132, 1.834, () => {
      b(0, 0, 0, 0.619, 0.48, 1, 0xffffff, "reflection", "plane", 0, half);
      b(0.012, 0.18, 0.247, 0.03, 0.03, 0.03, 0xff3311, "lit", "round");
    });
    light(-3.59, 1.421, 2.23, 0x6ed9ed, 4.52);
    paint.y = 0.112;
    return focus(
      -4.23,
      2.23,
      ({ t, hit, hiss, play, turn, state, looking }) => {
        const q = turn(t > 4.98 && (state.turned || t > 6.13));
        witness.visible = q >= 0;
        // Each inspection of the screen after looking away advances
        // the evidence. End on the view of these monitors.
        if (q >= 0) {
          if (!looking) state.cut = true;
          if (
            state.cut &&
            looking &&
            state.study > 0.18 &&
            q > 0 &&
            (state.clip || 0) < 3
          ) {
            state.cut = false;
            state.clip = (state.clip || 0) + 1;
            hiss(0.13, 0.17, 1830);
          }
          const slot = [9, 10, 11, 14][state.clip || 0];
          reflection.map = tapes.photo(tapes.has(slot) ? slot : 1);
          if (q === 0) play(10, 1.41, 0.58);
        }
        tapes.play(t);
        masks.forEach((mask, i) => {
          const k = 1.19 + 0.535 * i;
          mask.visible = t > k && t < 4.61;
          if (hit(k)) hiss(0.118, 0.23, 2863);
        });
        for (const tv of sets)
          for (const mesh of tv.children)
            if (mesh.geometry.type === "PlaneGeometry") mesh.visible = t < 4.61;
        spot.value.w = 4.52 * (1 - S(t, 4.47, 4.63)) + 1.5 * S(q, 0, 0.08);
        if (hit(4.61)) play(12, 0.78, 0.79);
      },
    );
  }
  function inversion() {
    const x = -2.61,
      z = 2.13;
    b(x, 3.021, z, 2.68, 0.035, 3.15, 0xdec196, "rug");
    b(x, 2.112, z, 1.17, 0.097, 1.86, wood, "walnut", "soft");
    for (const s of both) {
      for (const j of both)
        b(
          x + s * 0.462,
          2.575,
          z + j * 0.81,
          0.067,
          0.881,
          0.071,
          wood,
          "walnut",
        );
      b(x + s * 0.367, 2.042, z, 0.312, 0.048, 0.312, ivory, "", "pole");
      b(x + s * 0.367, 2.019, z, 0.264, 0.264, 0.056, teal, "", "ring", half);
      const a = x + 0.886 * s;
      b(a, 2.501, z, 0.497, 0.071, 0.506, wood, "walnut", "soft");
      for (const k of both)
        for (const j of both)
          b(
            a + 0.211 * k,
            2.771,
            z + 0.211 * j,
            0.045,
            0.465,
            0.045,
            wood,
            "walnut",
          );
      for (let j = -2; j <= 2; j++)
        b(
          a + 0.211 * s,
          2.218,
          z + 0.101 * j,
          0.047,
          0.552,
          0.036,
          wood,
          "walnut",
        );
      b(a + 0.211 * s, 1.919, z, 0.061, 0.136, 0.521, wood, "walnut");
    }
    const cups = both.map((s) =>
      prop(x + s * 0.344, 0.133, z - 0.403, () => {
        b(0, 0, 0, 0.14, 0.166, 0.14, s > 0 ? red : ivory, "", "pole");
        b(0, 0.084, 0, 0.114, 0.005, 0.114, 0x271608, "", "pole");
        b(
          0.071 * s,
          0,
          0,
          0.107,
          0.121,
          0.108,
          s > 0 ? red : ivory,
          "",
          "ring",
        );
      }),
    );
    const drops = list(10, (i) =>
      prop(
        x + 0.344 + 0.186 * sin(i * 2),
        0.13,
        z - 0.403 + 0.145 * cos(i * 4),
        () => {
          b(0, 0, 0, 0.043, 0.12, 0.043, 0x643012, "", "round");
          b(0.017, 0.019, 0, 0.012, 0.031, 0.012, 0xffc986, "wick", "round");
        },
      ),
    );
    const stain = prop(x + 0.344, 2.056, z - 0.403, () => {
      for (let i = 0; i < 7; i++)
        b(
          0.101 * sin(i * 2.1),
          -i * 0.001,
          0.093 * cos(i * 2.1),
          0.296,
          0.008,
          0.284,
          0x401e14,
          "",
          "pole",
        );
    });
    light(-2.12, 1.57, 2.11, 0xffc276, 3.71);
    paint.y = 0.16;
    return focus(
      x,
      z,
      ({ t, hit, ring, turn, state, play, pitch, range, looking }) => {
        const pour = turn(
          t > 3.66 &&
            (looking || range < 1.5) &&
            (pitch > 0.1 || range < 2 || t > 4.8),
        );
        drops.forEach((drop, i) => {
          const age = pour - i * 0.13;
          drop.visible = age >= 0 && age < 0.95;
          drop.position.y = 0.13 + 1.9 * S(age, 0, 0.95);
          if (pour >= 0 && hit(state.turnAt + i * 0.13 + 0.95))
            play(10, 1.51 - 0.066 * i, 0.18);
        });
        stain.visible = pour > 0.9;
        stain.scale.setScalar(0.02 + S(pour, 0.93, 2.25));
        cups.forEach((cup, i) => {
          const q = 1.11 + i * 0.882,
            f = S(t, q, q + 1.62);
          cup.rotation.z = pi * f + (i ? 0.63 : 0) * sin(pi * S(pour, 0, 2.27));
          cup.position.y = 0.146 + 1.827 * f;
          if (hit(q + 1.62)) {
            ring(893, 0.062, 0.21);
            ring(1612, 0.018, 0.25, 0.05);
          }
        });
        spot.value.y = 0.44 + 1.51 * S(t, 0.92, 3.27);
      },
    );
  }
  function chalk() {
    // Fold the same chalk squares found on the porch up the wall
    // and back over the player's head.
    const marks = list(17, (i) => {
      const wall = i >= 7 && i < 11,
        top = i >= 11;
      const x = wall
        ? -5.735
        : top
          ? -5.349 + (i - 11) * 0.764
          : -0.798 - i * 0.76;
      const y = wall ? 0.489 + (i - 7) * 0.734 : top ? 3.015 : 0.071;
      const square = prop(x, y, 2.236, () => {
        for (const s of both) {
          b(0.348 * s, 0, 0, 0.019, 0.704, 0.009, 0xe3c589, "wick");
          b(0, 0.348 * s, 0, 0.702, 0.019, 0.009, 0xe3c589, "wick");
        }
        b(
          0,
          0,
          0.006,
          0.553,
          0.433,
          1,
          0xffffff,
          i % 4 === 3 ? "homeNote" : "pickup",
          "plane",
        );
      });
      square.rotation.y = half;
      square.rotation.x = wall ? 0 : top ? half : -half;
      square.rotation.order = "YXZ";
      return square;
    });
    // The last square is always under the player, no matter where
    // they waited for the footsteps to get back from the ceiling.
    const last = prop(0, 0.076, 0, () => {
      for (const i of both) {
        b(0.431 * i, 0, 0, 0.027, 0.009, 0.891, 0xffe6a1, "lit");
        b(0, 0, 0.431 * i, 0.891, 0.009, 0.027, 0xffe6a1, "lit");
      }
      b(0, 0.003, 0, 0.72, 0.52, 1, 0xffffff, "homeNote", "plane", -half);
    });
    paint.y = 0.51;
    light(-0.8, 0.38, 2.215, 0xffce77, 3.31);
    return focus(
      -2.61,
      2.23,
      ({ t, play, hit, turn, state, x, z, pitch, ring }) => {
        const q = turn(
          t > 5.95 && z > 0.12 && (pitch > 0 || state.still > 0.51 || t > 7.11),
        );
        if (q === 0) {
          state.square = [x, z];
          play(12, 0.55, 0.74, x, z);
          ring(85, 0.11, 0.73, 0, x, z);
        }
        if (q >= 0) last.position.set(state.square[0], 0.077, state.square[1]);
        last.visible = q >= 0;
        const n = Math.min(16, Math.floor(t / 0.354));
        marks.forEach((mark, i) => {
          mark.visible = i <= n && (q < 0 || q < 0.054 * (16 - i));
          if (hit(i * 0.354))
            play(12, 1.34 - i * 0.044, 0.383, mark.position.x, mark.position.z);
        });
        const p = marks[n].position;
        spot.value.set(p.x, Math.min(2.81, Math.max(0.42, p.y)), 2.23, 3.3);
        if (q >= 0) spot.value.set(last.position.x, 0.43, last.position.z, 4.1);
        paint.y = 0.51 - 0.446 * S(t, 5.8, 6.21);
      },
    );
  }
  function shutter() {
    additions.push(view.open(21, -5.72, 1.42, 2.211, 3.818, 2.688));
    for (const j of both)
      b(-5.589, 1.406, 2.211 + j * 1.91, 0.179, 2.761, 0.102, iron);
    block(-5.691, 2.21, 0.321, 3.821);
    const slats = list(8, (i) =>
      prop(-5.562, 0.244 + i * 0.332, 2.211, () => {
        b(0, 0, 0, 0.052, 0.326, 3.76, 0x928d80, "veneer");
        for (let j = -2; j <= 2; j++) {
          b(0.041, 0, j * 0.724, 0.034, 0.264, 0.632, ivory);
          b(0.058, 0, j * 0.724, 0.021, 0.192, 0.551, 0xa79c89, "", "soft");
        }
        if (!i) b(0.092, 0, 0, 0.052, 0.039, 0.26, iron);
      }),
    );
    light(-4.781, 1.19, 2.132, 0xb8f4d9, 0.13);
    paint.y = 0.27;
    return focus(
      -5.56,
      2.211,
      ({ t, hit, hiss, play, ring, turn, state, range, gaze }) => {
        const q = turn(
          t > 6.04 && gaze > 0.6 && (gaze > 0.91 || range < 3.12 || t > 7.15),
        );
        view.phase.value.z = q;
        const lift =
          0.186 * S(t, 0.71, 1.58) +
          0.814 * S(t, 2.78, 5.89) -
          0.917 * S(q, 1.57, 1.94);
        if (q >= 0 && hit(state.turnAt + 1.94)) {
          play(12, 0.47, 0.76);
          hiss(0.25, 0.55, 490);
        }
        slats.forEach((s, i) => {
          const y = 0.244 + i * 0.332 + lift * 2.62;
          s.position.y = Math.min(2.755, y);
          s.visible = y < 3.07;
        });
        spot.value.x = -4.781 + 4.58 * S(q, 0.47, 1.57);
        spot.value.w =
          0.13 + 4.41 * lift + 9 * S(q, 0.4, 1.57) * (1 - S(q, 1.7, 1.94));
        if (hit(0.71) || hit(2.78)) {
          hiss(0.19, 0.95, 604);
          play(11, 0.56, 0.54);
        }
        if (hit(5.87)) {
          play(12, 0.55, 0.7);
          ring(67, 0.116, 1.41);
        }
      },
    );
  }
  function departures(state) {
    bench(-3.841, 2.243);
    b(-4.74, 1.894, 2.21, 0.174, 1.511, 3.291, iron, "", "soft");
    b(
      -4.639,
      1.894,
      2.21,
      3.114,
      1.412,
      1,
      0xffffff,
      "printBoard",
      "plane",
      0,
      half,
    );
    for (const s of both)
      b(-4.743, 1.346, 2.218 + 1.474 * s, 0.114, 2.69, 0.087, teal);
    block(-4.73, 2.21, 0.2, 3.19);
    light(-4.12, 1.84, 2.21, 0xff9938, 2.785);
    paint.y = 0.16;
    const stops = state.route.map((id) => houseNumber(id));
    let count = -1;
    return focus(
      -4.621,
      2.21,
      ({ t, hit, play, ring, turn, looking, range }) => {
        // The timetable prints the house numbers from this run in order.
        const q = turn(t > 4.94 && (!looking || range < 2.3 || t > 7.1));
        const n = q >= 0 ? 6 : Math.min(5, Math.floor(t / 0.844));
        if (count !== n) {
          count = n;
          const destinations = [
            "08:00   MAIN ROAD",
            "08:15   MAIN ROAD",
            "08:30   MAIN ROAD",
            "08:45   MAIN ROAD",
            "09:00   MAIN ROAD",
          ];
          if (n === 6) {
            sign(
              ["03:15   PICKUP", "EVIE", "SIGNED OUT BY YOU"],
              "#150e0b",
              "#f4a077",
            );
            if (q === 0) play(10, 0.63, 0.58);
          } else
            sign([
              n === 0 ? "DEPARTURES" : "YOUR STOPS",
              ...destinations.map((d, i) =>
                i < n ? "03:15   HOUSE " + stops[i] : d,
              ),
            ]);
          if (n > 0 && n <= 5 && hit(n * 0.844)) play(10, 1.24, 0.45);
        }
        if (hit(4.91)) {
          ring(742, 0.049, 0.38);
          ring(586, 0.047, 0.55, 0.29);
        }
      },
    );
  }
  function home(state, morning) {
    // At the end, the familiar rooms are more important than a new prop.
    // The bicycle appears in the living room only after it leaves view.
    cycle(-1.477, 1.86, half, true);
    const bike = phantom;
    bike.visible = false;
    b(-1.365, 0.908, 4.328, 0.089, 0.089, 0.089, brass, "", "ring", half);
    b(-1.3, 0.914, 4.328, 0.117, 0.027, 0.043, iron, "", "soft");
    b(-1.205, 0.911, 4.328, 0.122, 0.016, 0.021, brass);
    if (morning.has("Pack lunch")) lunch(-2.941, 0.512, 2.509);
    const early = prop(0, 0, 0, () => {
      b(
        -3.033 - 0.105 * sin(0.626),
        0.851,
        -4.023 + 0.105 * cos(0.626),
        0.331,
        0.133,
        1,
        0xffffff,
        "time",
        "plane",
        0,
        -0.626,
      );
    });
    const letter = (type) =>
      prop(-4.28, 1.69, 0.163, () => {
        b(0, 0, 0, 1.312, 1.102, 0.042, wood, "walnut");
        b(0, 0, 0.027, 1.244, 1.024, 1, 0xffffff, type, "plane");
        b(0, 0.512, 0.039, 0.292, 0.081, 0.009, 0xb59162);
      });
    const before = letter("pickup"),
      after = letter("homeNote");
    light(-3.011, 1.21, -3.85, 0xff9248, 0);
    return focus(
      -2.41,
      1.871,
      ({ t, x, z, play, looking, turn, alarm, angle }) => {
        if (!state.returned && t > 1.47 && (!looking || z < 0.09 || t > 6.13)) {
          state.returned = t;
          play(10, 0.69, 0.43, -3, -4);
          alarm(-3, -4);
        }
        const q = state.returned ? t - state.returned : -1;
        // Answer the bedroom alarm at the front door as the player
        // heads back. The final picture now shows waking up again.
        const loop = turn(
          q > 1.56 && (cos(angle) < -0.43 || z < -1.72 || q > 5.92),
        );
        if (loop === 0) alarm(0, 4.7);

        paint.y = 1 - 0.972 * S(q, 0, 0.43) + 0.85 * S(loop, 0.17, 1.45);
        spot.value.w = 2.91 * S(q, 0.31, 1.01);
        early.visible = q < 0.33 || loop > 0.31;
        before.visible = q < 0.33;
        after.visible = q >= 0.33;
        bike.visible =
          q > 0.43 && (bike.visible || Math.hypot(x + 1.477, z - 1.86) > 1.26);
      },
    );
  }
  // An optional second discovery in the back of the house. The player
  // may find it before the front room, or miss it entirely.
  function backRoom(level, state, morning, fixtures) {
    if (level === 7) {
      const mirror = prop(2, 1.828, -4.72, () => {
        b(0, 0, 0, 1.398, 1.19, 1, 0xb4cec6, "reflection", "plane");
      });
      const slot = 3;
      return (dt, x, z, angle, sound) => {
        // Reaching the sink reveals an earlier view instead of a face.
        if (!state.mirror && z < -0.16 && x > 0 && Math.cos(angle) > 0.38) {
          state.mirror = true;
          sound(10, 2, -4.68, 0.84);
        }
        mirror.visible = !!state.mirror;
        reflection.map = tapes.photo(slot);
        if (
          state.mirror &&
          !state.replaced &&
          z < -2.46 &&
          Math.cos(angle) < -0.1
        ) {
          state.replaced = true;
          sound(12, 2, -4.68, 0.58);
        }
        if (state.replaced) reflection.map = tapes.photo(0);
      };
    }
    if (level === 13) {
      // Something filed away with the work clothes.
      makeProp(
        0.18,
        0.009,
        0.181,
        () => {
          b(0, 0, 0, 0.31, 0.01, 0.382, ivory, "", "box", 0, 0.08);
          b(
            0,
            0.008,
            0,
            0.34,
            0.276,
            1,
            0xffffff,
            "homeNote",
            "plane",
            -half,
            0,
            half + 0.08,
          );
        },
        fixtures.drawer,
      );
      return (dt, x, z, angle, sound) => {
        if (!state.opened && z < -0.09 && x < 0) {
          state.opened = 0.001;
          sound(11, -1.12, -3.57, morning.has("Get dressed") ? 0.63 : 1.17);
        }
        if (state.opened) {
          state.opened = Math.min(3, state.opened + dt);
          fixtures.drawer.position.x =
            -1.108 - 0.306 * S(state.opened, 0.04, 0.91);
          if (state.opened >= 0.91 && state.opened - dt < 0.91)
            sound(10, -1.31, -3.57, 0.82);
        }
      };
    }
    if (level === 11) {
      if (morning.has("Pack lunch"))
        b(3.736, 1.04, 4.146, 0.21, 0.081, 0.153, ivory, "", "soft");
      return (dt, x, z, angle, sound) => {
        if (!state.packed && x > 1.29 && z > 1.18 && Math.cos(angle) < -0.18) {
          state.packed = 0.001;
          sound(10, 3.74, 4.14, 0.74);
        }
        if (state.packed) {
          state.packed = Math.min(2, state.packed + dt);
          fixtures.lid.rotation.x = 1.68 * (1 - S(state.packed, 0, 0.47));
          if (state.packed >= 0.47 && state.packed - dt < 0.47)
            sound(12, 3.74, 4.14, 1.26);
        }
      };
    }
  }
  const scenes = [
    placeSetting,
    playback,
    bicycle,
    telephone,
    morningWindow,
    shelter,
    darkroom,
    wrongDoors,
    audience,
    flood,
    lockers,
    model,
    keys,
    clocks,
    swings,
    bus,
    atrium,
    surveillance,
    inversion,
    chalk,
    shutter,
    departures,
    home,
  ];
  function build(level, state, morning, fixtures) {
    const secondary = backRoom(level, state, morning, fixtures);
    secondary?.(0, 0, 4.98, 0, () => {});
    let scene;
    if ([4, 11, 14, 18, 22].includes(level)) {
      kitchen = new T.Group();
      kitchen.position.z = 3.961;
      kitchen.rotation.y = pi;
      additions.push(kitchen);
      prop(0, 0, 0, () => {
        scene = scenes[level - 1](state, morning, fixtures);
      });
    } else scene = scenes[level - 1](state, morning, fixtures);
    scene.secondary = secondary;
    view.time.value = state.elapsed || 0;

    scene.animate({
      t: state.elapsed || 0,
      dt: 0,
      hit: () => false,
      play: () => {},
      ring: () => {},
      hiss: () => {},
      looking: true,
      gaze: 0,
      angle: 0,
      pitch: 0,
      distance: 0,
      turn: () => (state.turnAt == null ? -1 : state.elapsed - state.turnAt),
      alarm: () => {},
      x: 0,
      z: 4.98,
      range: Infinity,
      state,
    });
    return scene;
  }
  return { clear, build, mount, advance, blocked };
}
