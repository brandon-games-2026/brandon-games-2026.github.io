import { encounters } from "./encounters.js?v=31";
import * as T from "./three.js";
import { passage } from "./threshold.js?v=24";

const smooth = T.MathUtils.smoothstep;
const pi = Math.PI;
export const visitor = { value: new T.Vector4() };

// The paper in the place setting and the picture in the frame are the
// same drawing, including a child's attempt at the red bicycle.
function paper(night) {
  const page = document.createElement("canvas");
  page.width = 768;
  page.height = 540;
  const c = page.getContext("2d");
  c.fillStyle = "#fff3ce";
  c.fillRect(0, 0, 768, 540);
  let seed = 79;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function crayon(color, points, width = 4) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = 0.63;
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x + rand() * 6, y + rand() * 6);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  const red = "#ae3023",
    blue = "#273962",
    brown = "#744027",
    yellow = "#e7a515";
  for (let x = 0; x < 740; x += 9)
    crayon(
      "#769f54",
      [
        [x, 373 + rand() * 9],
        [x - 7, 359 - rand() * 22],
      ],
      2,
    );
  for (let x = 147; x < 392; x += 7)
    crayon(
      "#ecbd70",
      [
        [x, 201],
        [x + 6, 345],
      ],
      5,
    );
  crayon(brown, [
    [143, 346],
    [139, 190],
    [392, 194],
    [398, 346],
    [143, 346],
  ]);
  for (let j = 0; j < 18; j++)
    crayon(
      red,
      [
        [115 + j * 8, 190 - j * 5],
        [415 - j * 7, 195 - j * 5],
      ],
      4,
    );
  crayon(blue, [
    [247, 349],
    [248, 239],
    [311, 239],
    [308, 347],
  ]);
  for (const x of [162, 324]) {
    crayon(blue, [
      [x, 227],
      [x + 53, 229],
      [x + 53, 278],
      [x, 278],
      [x, 227],
    ]);
    crayon(blue, [
      [x, 251],
      [x + 53, 251],
    ]);
    crayon(blue, [
      [x + 26, 229],
      [x + 26, 278],
    ]);
  }
  const circle = (x, y, r, col) =>
    crayon(
      col,
      Array.from({ length: 33 }, (_, i) => [
        x + r * Math.cos((i * pi) / 16),
        y + r * Math.sin((i * pi) / 16),
      ]),
    );
  for (const x of [478, 578]) circle(x, 316, 36, blue);
  crayon(red, [
    [478, 316],
    [522, 310],
    [499, 255],
    [477, 316],
    [555, 264],
    [522, 312],
    [478, 316],
  ]);
  crayon(red, [
    [578, 316],
    [545, 233],
    [566, 226],
  ]);
  crayon(blue, [
    [477, 254],
    [510, 254],
  ]);
  if (!night) {
    circle(668, 126, 48, yellow);
    for (let i = 0; i < 12; i++)
      crayon(
        yellow,
        [57, 84].map((r) => [
          668 + r * Math.cos((pi * i) / 6),
          126 + r * Math.sin((pi * i) / 6),
        ]),
      );
  } else {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        const x = i * 134 + 10,
          y = j * 42 + 8;
        crayon(
          blue,
          [
            [x, y],
            [x + 77, y],
            [x + 74, y + 25],
            [x, y + 25],
            [x, y],
          ],
          3,
        );
      }
    for (let k = 0; k < 24; k++)
      crayon(
        "#232737",
        [
          [245 + rand() * 61, 239],
          [245 + rand() * 61, 342],
        ],
        4,
      );
  }
  c.font = "70px Hand";
  c.fillStyle = blue;
  c.fillText(night ? "you missed me again" : "I saved your seat", 59, 460, 546);
  c.fillStyle = red;
  c.font = "58px Hand";
  c.fillText("Evie", 606, 493);
  for (let i = 0; i < 17000; i++) {
    c.fillStyle = "rgba(60,37,11,.07)";
    c.fillRect(rand() * 768, rand() * 540, 2, 2);
  }
  const t = new T.CanvasTexture(page);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function visits({
  traces,
  tex,
  mats,
  shapes,
  part: b,
  block,
  shadow,
  prop,
  bend,
  lightMaterial,
  tapes,
  replayAlarm,
  getBike,
  tone,
}) {
  const passageway = passage(tex, bend);
  tex.savedSeat = paper(false);
  tex.missed = paper(true);
  shapes.pendant = new T.CylinderGeometry(0.115, 0.332, 0.249, 36, 1, true);
  shapes.dish = new T.CylinderGeometry(0.148, 0.102, 0.036, 32);
  const glowing = new T.MeshBasicMaterial();
  glowing.onBeforeCompile = (shader) => {
    lightMaterial(shader);
    shader.uniforms.intoHouse = visitor;
    shader.fragmentShader =
      "uniform vec4 intoHouse;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     outgoingLight*=.009+.99*intoHouse.y;
     #include <opaque_fragment>`,
      );
  };
  glowing.defines = { KEEP_LIGHT: 1 };
  mats["house-wick"] = glowing;
  const seats = [],
    seen = new Map();
  let lamp,
    stage,
    clock,
    story,
    watching,
    nearDoor,
    inside,
    slide,
    fixtures,
    waterAt,
    showerTime;
  const paint = visitor.value;
  const scenes = encounters({
    b,
    block,
    shadow,
    prop,
    bend,
    mats,
    tex,
    lightMaterial,
    tapes,
    replayAlarm,
    getBike,
    television,
    paint,
    tone,
  });
  let scene;
  function reset() {
    traces.clear();
    scenes.clear();
    scene = null;
    paint.set(0, 0, 0, 0);
    passageway.pane.removeFromParent();
    passageway.pane.visible = false;
    seats.length = 0;
    story = fixtures = null;
    lamp = null;
  }
  function wake() {
    reset();
    traces.reset();
    seen.clear();
  }
  function dining(morning) {
    const wood = 0x804632,
      cream = 0xfff1da;
    const top = 0.815;
    const x = -2.35,
      z = 2.13;
    const height = 1.59;
    b(x, 0.779, z, 1.19, 0.084, height, wood, "veneer", "soft");
    b(x, 0.713, z, 1.074, 0.08, height - 0.126, 0x582c19, "veneer");
    block(x, z, 1.15, height);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b(
          x + i * 0.486,
          0.385,
          z + j * (height / 2 - 0.12),
          0.076,
          0.718,
          0.078,
          wood,
          "veneer",
          "soft",
        );
      }
    shadow(x, z, 2.86, 3.6, 0.061);
    b(x, 0.824, z, 0.4, 0.008, height, 0xbdb49d, "linen");
    const chairs = 2;
    for (let j = 0; j < chairs; j++) {
      const side = j % 2 === 0 ? 1 : -1;
      const dz = 0.11;
      const cx = x + side * 0.813,
        cz = z + dz;
      const chair = prop(cx, 0, cz, () => {
        b(0, 0.497, 0, 0.49, 0.076, 0.48, wood, "veneer", "soft");
        b(
          0,
          0.543,
          0,
          0.461,
          0.058,
          0.44,
          j % 2 ? 0x485b50 : 0x9a4329,
          "linen",
          "soft",
        );
        for (const i of [-1, 1])
          for (const k of [-1, 1])
            b(
              i * 0.19,
              0.259,
              k * 0.185,
              0.049,
              0.461,
              0.046,
              wood,
              "veneer",
              "soft",
            );
        for (const t of [-1, 1])
          b(
            t * 0.217,
            0.781,
            -0.194,
            0.051,
            0.65,
            0.051,
            wood,
            "veneer",
            "soft",
            -0.11,
          );
        for (let t = -2; t <= 2; t++)
          b(
            t * 0.071,
            0.795,
            -0.194,
            0.03,
            0.535,
            0.032,
            0x693620,
            "veneer",
            "pole",
            -0.11,
          );
        b(0, 1.057, -0.224, 0.493, 0.129, 0.065, wood, "veneer", "soft", -0.11);
        shadow(0, 0, 0.98, 1.13, 0.066);
      });
      chair.rotation.y = (-side * pi) / 2;
      seats.push({ chair, cx, side });
      block(cx + side * 0.158, cz, 0.81, 0.48);
      const px = x + side * 0.356;
      b(px, top + 0.025, cz, 0.96, 1, 0.96, cream, "", "dish");
      b(px, top + 0.046, cz, 0.209, 0.01, 0.209, 0xd8d4bf, "", "pole");
      b(px, top + 0.052, cz, 0.208, 0.208, 0.042, 0x276069, "", "ring", pi / 2);
      const mug = j === 0 ? 0xb93721 : 0xf1dfb5;
      b(px, 0.897, cz - 0.255, 0.115, 0.15, 0.115, mug, "", "pole");
      b(
        px,
        0.976,
        cz - 0.255,
        0.097,
        0.005,
        0.097,
        morning.has("Make coffee") ? 0x2d150b : 0xbba998,
        "",
        "pole",
      );
      b(
        px + side * 0.061,
        0.9,
        cz - 0.255,
        0.085,
        0.119,
        0.085,
        mug,
        "",
        "ring",
      );
      b(px, 0.832, cz + 0.179, 0.215, 0.009, 0.014, 0xd4cec3);
      b(
        px - side * 0.096,
        0.835,
        cz + 0.179,
        0.054,
        0.011,
        0.04,
        0xc6b8a2,
        "",
        "round",
      );
    }
    b(
      x,
      0.833,
      z + 0.126,
      0.35,
      0.249,
      1,
      0xffffff,
      "savedSeat",
      "plane",
      -pi / 2,
      0,
      0.132,
    );
    for (let k = 0; k < 3; k++)
      b(
        x + k * 0.047 - 0.074,
        0.845,
        z - 0.179,
        0.014,
        0.145,
        0.014,
        [0xcc4124, 0xe3aa21, 0x425585][k],
        "",
        "pole",
        pi / 2,
        0,
        0.25,
      );
    if (morning.has("Pack lunch")) {
      // The same green lunch box the player latched at home.
      b(x, 0.933, z - 0.482, 0.281, 0.183, 0.224, 0x546e5e, "", "soft");
      b(x, 1.029, z - 0.482, 0.29, 0.032, 0.231, 0x94442a, "", "soft");
      b(x + 0.144, 0.998, z - 0.482, 0.013, 0.074, 0.051, 0xb69758);
    }
    lamp = prop(x, 3.053, z, () => {
      b(0, -0.337, 0, 0.013, 0.69, 0.013, 0x141a18, "", "pole");
      b(0, -0.668, 0, 0.087, 0.115, 0.087, 0xab8864, "", "pole");
      b(0, -0.836, 0, 1, 1, 1, 0x486254, "", "pendant");
      b(0, -0.961, 0, 0.673, 0.673, 0.196, 0xaaa081, "", "ring", pi / 2);
      b(0, -0.931, 0, 0.155, 0.166, 0.155, 0xffda85, "wick", "round");
      b(0, -0.966, 0, 0.616, 0.011, 0.616, 0xffd28a, "wick", "pole");
    });
  }
  function television(x, z, y, channel, scale, parent) {
    const tv = prop(
      x,
      y,
      z,
      () => {
        b(0, 0, 0, 1.32, 0.94, 0.594, 0x683720, "walnut", "soft");
        b(0, 0, 0.283, 1.276, 0.885, 0.055, 0x27241c, "", "soft");
        b(-0.116, 0.021, 0.317, 0.978, 0.787, 0.08, 0x16171a, "", "soft");
        b(-0.116, 0.021, 0.36, 0.929, 0.716, 1, 0xffffff, channel, "plane");
        for (let k = 0; k < 2; k++) {
          b(
            0.483,
            0.289 - k * 0.176,
            0.332,
            0.137,
            0.137,
            0.052,
            0xbb9463,
            "",
            "pole",
            pi / 2,
          );
          b(
            0.483,
            0.289 - k * 0.176,
            0.367,
            0.112,
            0.112,
            0.033,
            0x302821,
            "",
            "pole",
            pi / 2,
          );
          b(
            0.483,
            0.289 - k * 0.176,
            0.388,
            0.012,
            0.072,
            0.01,
            0xf1ba71,
            "",
            "box",
            0,
            0,
            k - 0.42,
          );
        }
        for (let k = 0; k < 13; k++)
          b(0.475, -0.071 - k * 0.022, 0.32, 0.191, 0.01, 0.032, 0x0e1111);
        b(0.541, -0.393, 0.326, 0.019, 0.019, 0.01, 0xff2911, "lit");
      },
      parent,
    );
    tv.scale.setScalar(scale);
    tv.rotation.y = -0.496;
    return tv;
  }
  function den() {
    const x = 2.57,
      z = 0.985;
    b(x, 0.677, z, 1.856, 0.072, 0.891, 0x623820, "veneer", "soft");
    b(x, 0.23, z, 1.802, 0.048, 0.838, 0x603525, "veneer");
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b(x + i * 0.783, 0.387, z + j * 0.317, 0.053, 0.604, 0.053, 0x34342e);
        b(
          x + i * 0.783,
          0.102,
          z + j * 0.317,
          0.098,
          0.116,
          0.132,
          0x191816,
          "",
          "round",
        );
      }
    block(x, z, 1.85, 0.9);
    shadow(x, z, 3.8, 2, 0.046);
    for (let i = 0; i < 4; i++) {
      b(x + 0.5, 0.28 + 0.049 * i, z + 0.2, 0.249, 0.041, 0.164, 0x121615);
      b(x + 0.5, 0.28 + 0.049 * i, z + 0.283, 0.173, 0.023, 0.003, 0xffecd0);
    }
    b(x - 0.18, 0.355, z, 0.716, 0.173, 0.56, 0x282422, "", "soft");
    b(x - 0.18, 0.375, z + 0.279, 0.45, 0.062, 0.015, 0x111117);
    b(x + 0.146, 0.389, z + 0.282, 0.01, 0.017, 0.016, 0xff381b, "lit");
    television(x, z, 1.223, "rewind", 1.084);
  }
  function build(id, level, morning, props, visited) {
    reset();
    stage = level;
    fixtures = props;
    fixtures.brush.scale.setScalar(0.57);
    waterAt = morning.has("Shower") ? 0.64 : 2.83;
    showerTime = 0;
    story = seen.get(id) || { id, played: false, door: false };
    if (level === 22) story.route ??= visited.slice(-4).concat(id);
    inside = false;
    watching = false;
    clock = story.elapsed || 0;
    slide = story.slide || 0;
    nearDoor = -1;
    if (level === 1) dining(morning);
    if (level === 2) den();
    paint.set(level, story.played ? 0.375 : 1, 0, 0);
    scene = scenes.build(level, story, morning, fixtures);
    if (story.played && stage === 1) restoreMeal();
    showerTime = story.showerTime || 0;
    if (showerTime)
      fixtures.curtain.scale.x = 1 - 0.82 * smooth(showerTime, 0.07, 0.51);
    if (stage === 2 && !story.played) tapes.play(-1);
  }
  function restoreMeal() {
    for (const [index, s] of seats.entries()) {
      const t = clock - 0.69 * index;
      // When you catch the drawing changing, the child's seat tucks
      // itself in. Your chair stays pulled out.
      const tuck =
        index === 1 && story.turnAt
          ? smooth(clock - story.turnAt, 0.11, 0.38)
          : 0;
      const reach = smooth(t, 0.73, 1.37) - 0.12 * smooth(t, 1.34, 1.51) - tuck;
      s.chair.position.x = s.cx + s.side * 0.433 * reach;
      s.chair.rotation.y = s.side * (-pi / 2 + 0.28 * reach);
    }
    if (lamp) {
      const t = Math.max(0, clock - 1.01);
      lamp.rotation.z = 0.356 * Math.sin(t * 3.28) * Math.exp(-0.29 * t);
      paint.z = Math.sin(lamp.rotation.z) * 1.69;
    }
    paint.y =
      1 - 0.945 * smooth(clock, 2.54, 2.76) + 0.32 * smooth(clock, 4.81, 6.7);
  }
  function mount(room) {
    if (story) {
      room.add(passageway.pane);
      scenes.mount(room);
      traces.mount(room, story.id, stage, story);
    }
  }
  function tick(dt, entered, u, v, angle, pitch, shoes, source, noise) {
    if (!story) return;
    const depth = -v;
    const p = passageway,
      was = clock;
    if (!entered) {
      traces.leave();
      fixtures.spray.visible = false;
      inside = false;
      watching = false;
      nearDoor = -1;
      p.pane.visible = false;
      paint.w = 0;
      return;
    }
    if (!inside) {
      inside = true;
      scene.last = null;
      story.study = story.still = 0;
      seen.set(story.id, story);
      if (!story.played) clock = 0;
    }
    clock += dt;
    const at = (x, z) => source(x, z);

    scene.secondary?.(dt, u, 4.98 + v, angle, (index, x, z, rate) =>
      shoes.play(index, 0.45, rate, at(x, z), 0, 1530),
    );
    // Leave the place setting still until it is in peripheral vision.
    const aimX = scene.x - u,
      aimZ = scene.z - (4.98 + v);
    const looking =
      -(aimX * Math.sin(angle) + aimZ * Math.cos(angle)) >
        0.48 * Math.hypot(aimX, aimZ) && Math.abs(pitch) < 1.14;
    if (
      !story.played &&
      clock > 0.39 &&
      depth > 0.51 &&
      (looking || Math.hypot(aimX, aimZ) < 1.35 || (stage <= 2 && clock > 3.2))
    ) {
      story.played = true;
      clock = 0;
      if (stage === 1) shoes.play(10, 0.56, 0.66, at(1.14, -0.1), 0, 870);
    }
    if (story.played && stage === 1) {
      // The small sound is made by the first chair, then the others pull
      // away from the table in order. A return visit keeps them pulled out.
      for (const [index, s] of seats.entries()) {
        const t = clock - 0.69 * index;
        if (t >= 0.73 && slide <= index) {
          const side = at(s.cx, s.chair.position.z);
          shoes.play(11, 0.49, 0.53, side, 0, 1290);
          shoes.play(12, 0.36, 0.68, side, 0.43, 710);
          slide = index + 1;
        }
      }
      restoreMeal();
      if (was < 2.54 && clock >= 2.54)
        shoes.play(10, 0.51, 0.81, at(-2, -3.1), 0, 1500);
    }
    if (story.played) {
      story.elapsed = clock;
      story.slide = slide;
      if (
        (stage <= 4 || stage === 7 || stage === 18) &&
        !story.recorded &&
        clock > 0.98 &&
        looking
      ) {
        tapes.remember(stage === 7 ? 13 : stage === 18 ? 14 : stage + 2);
        story.recorded = true;
      }
      scenes.advance(
        scene,
        story,
        clock,
        dt,
        looking,
        u,
        4.98 + v,
        shoes,
        source,
        noise,
        angle,
        pitch,
      );
    }
    traces.inside(
      dt,
      u,
      4.98 + v,
      angle,
      pitch,
      looking,
      story.played,
      clock,
      shoes,
      source,
      noise,
    );
    // Water runs where the player cannot quite see it. When they
    // step into the bathroom it stops, and the rings catch on the rail.
    if (story.played && !story.shower && stage === 2) {
      const inBath = depth > 5.08 && u > 0;
      if (clock > waterAt && showerTime === 0) {
        fixtures.spray.visible = true;
        if (clock >= waterAt && was < waterAt)
          shoes.play(10, 0.57, 0.93, at(5.15, -3.46), 0, 1470);
        if (
          Math.floor((clock - waterAt) / 0.32) !==
          Math.floor((was - waterAt) / 0.32)
        )
          noise(0.94, 0.166, inBath ? 2800 : 940, 0, at(5.15, -3.46));
        if (inBath) showerTime = 0.001;
      }
      if (showerTime > 0) {
        fixtures.spray.visible = false;
        const facing =
          -(5.23 - u) * Math.sin(angle) + (8.11 - depth) * Math.cos(angle);
        if (facing > 0.25 || showerTime > 0.06) showerTime += dt;
        if (showerTime > 0.06 && showerTime - dt <= 0.06) {
          const rail = at(5.15, -3.17);
          for (const delay of [0, 0.063, 0.147, 0.23, 0.392])
            shoes.play(10, 0.4, 1.18 - delay, rail, delay, 2640);
        }
        fixtures.curtain.scale.x = 1 - 0.82 * smooth(showerTime, 0.07, 0.51);
        story.showerTime = showerTime;
        if (showerTime > 0.51) story.shower = true;
      }
    }
    // Arm only after crossing the threshold. A glance back starts the
    // returning darkness. Keep the walking surface and the exit unchanged.
    // This is the only visit with a hallway instead of the street.
    if (depth > 1.39 && !story.door && stage === 1) watching = true;
    const d = Math.hypot(u, depth);
    const glance =
      (u * Math.sin(angle) - depth * Math.cos(angle)) / Math.max(0.1, d);
    if (watching && nearDoor < 0 && glance > 0.58 && Math.abs(pitch) < 1.09) {
      nearDoor = 0;
      shoes.play(11, 0.34, 0.7, at(0, 4.6), 0, 1200);
    }
    const prior = nearDoor;
    if (nearDoor >= 0) nearDoor += dt;
    p.distance.value = stage;
    const shut = Math.max(
      smooth(nearDoor, 1.12, 3.33 + 0.14 * Math.min(stage, 6)),
      1 - smooth(depth, 0.58, 1.47),
    );
    if (watching && nearDoor >= 0 && prior < 1.31 && nearDoor >= 1.31)
      for (const delay of [0, 0.59, 1.07, 1.39])
        shoes.play(
          12,
          0.18 + delay * 0.167,
          0.84 - delay * 0.12,
          at(0, 4.61),
          delay,
          1180,
        );
    if (watching && (shut >= 1 || depth < 0.6)) {
      watching = false;
      story.door = true;
    }
    p.pane.visible = watching;
    p.phase.set(27 * (1 - shut), shut - 0.95, 1 - smooth(shut, 0.85, 1));
    paint.w = watching ? p.phase.z * (1 - shut) : 0;
  }
  return { reset, wake, build, mount, tick, blocked: scenes.blocked };
}
