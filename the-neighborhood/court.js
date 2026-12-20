import * as T from "./three.js";
const pi = Math.PI;
const smooth = T.MathUtils.smoothstep;

export function court({
  chunk,
  flush,
  part,
  block,
  car,
  shadow,
  glow,
  house,
  doors,
  shapes,
  pavement,
  airEffects,
}) {
  // A permanent side street. Append its addresses after generating the maze
  // so new scenery doesn't change which neighbors have unlocked doors.
  chunk();
  shapes.bulbRoad = new T.CircleGeometry(0.5, 56);
  part(-10, 0.059, 0, 10.05, 0.019, 10, 0xfdf8f6, "asphalt");
  part(-14, 0.071, 0, 16.6, 16.6, 1, 0xfdf8f6, "asphalt", "bulbRoad", -pi / 2);
  pavement.push([-10, 0, 5, 4.8, 0.073], [-15, 0, 5, 5.75, 0.076]);
  // Close the two gaps between the old corner slabs and the court.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++)
      part(
        -4.166 + j * 1.666,
        0.089,
        s * 6,
        1.652,
        0.09,
        1.97,
        0xd9d6c9,
        "concrete",
      );
    part(0, 0.09, s * 5, 10, 0.105, 0.218, 0xc3bca8);
    pavement.push([0, s * 6, 4.98, 0.87, 0.14]);
    for (let j = 0; j < 2; j++) {
      part(
        -5.79 - 1.58 * j,
        0.089,
        s * 6,
        1.565,
        0.09,
        1.97,
        0xd9d6c9,
        "concrete",
      );
    }
    part(-7, 0.09, 5 * s, 4, 0.105, 0.22, 0xc3bca8);
  }
  for (let j = 0; j < 28; j++) {
    const a = pi * 0.237 + (pi * 1.526 * (j + 0.5)) / 28;
    for (const [radius, width, color] of [
      [8.31, 0.215, 0xc6beb3],
      [9.27, 1.76, 0xe3dbcc],
    ]) {
      part(
        -14 + radius * Math.cos(a),
        0.096,
        -radius * Math.sin(a),
        width,
        0.103,
        radius * 0.174,
        color,
        "concrete",
        "box",
        0,
        a,
      );
    }
  }
  // One older sedan on the turn.
  flush();
  chunk(-18.94, -3.3, -0.49);
  car(0, 0, 0x413e39);
  flush();
  for (const [a, b, angle] of [
    [0.45, -16, 0],
    [-16.65, -18, 0],
    [-31.8, 0, pi / 2],
    [-16.65, 18, pi],
  ]) {
    chunk(a, b, angle);
    const id = doors.push({ a, b, angle }) - 1;
    house(id);
    flush();
  }
  chunk();
  for (const [x, z] of [
    [-10, -10],
    [-10, 10],
    [6.8, -7.42],
  ]) {
    part(x, 2.43, z, 0.117, 4.84, 0.117, 0x2e2d27, "", "pole");
    part(x, 4.79, z, 0.307, 0.461, 0.307, 0xffdfaa, "lit", "pole");
    for (const s of [-1, 1])
      part(x, 4.79 + s * 0.272, z, 0.433, 0.091, 0.433, 0x252720, "", "pole");
    airEffects.addLamp([x, z], 4.79);
    glow(x, 4.79, z, 2.24);
    part(x, 0.164, z, 9, 9, 1, 0xffba72, "glow", "plane", -pi / 2);
    block(x, z, 0.15, 0.15);
  }
  for (let i = 0; i < 3; i++)
    part(0, 0.066, 7.589 + i * 1.177, 1.84, 0.057, 1.16, 0xd6cdba, "concrete");
  // A small fenced green across from the drive.
  for (const [x, z] of [
    [-5, 17],
    [6.8, 13],
    [3.5, 21],
    [-5.4, -11.7],
    [-26, 11.6],
    [-26, -12],
  ]) {
    part(x, 2.1, z, 0.25, 4.1, 0.26, 0x594335, "wood", "pole");
    for (let j = 0; j < 14; j++) {
      const a = 2.4 * j;
      part(
        x + 1.25 * Math.sin(a),
        4.55 + Math.cos(j * 1.7),
        z + 1.3 * Math.cos(a),
        3.45,
        3.72,
        1,
        0xb2b69d,
        "leaves",
        "plane",
        0.04 + a * 0.006,
        a,
      );
    }
    block(x, z, 0.3, 0.3);
    shadow(x, z, 10.7, 10.7, 0.064);
  }
  for (const z of [8.65, 18.55]) {
    for (let j = 0; j < 48; j++) {
      const x = -6.4 + 0.263 * j;
      if (z < 10 && Math.abs(x) < 1.18) continue;
      part(x, 0.54, z, 0.147, 1, 0.081, 0xc5c0a6, "wood");
      part(x, 1.024, z, 0.102, 0.102, 0.083, 0xaca68d, "", "box", 0, 0, pi / 4);
    }
    for (const s of [-1, 1]) {
      for (const y of [0.26, 0.83])
        part(s * 3.79, y, z + 0.045, 5.23, 0.076, 0.074, 0x756350);
      block(s * 3.79, z, 5.23, 0.1);
    }
    if (z > 10) {
      part(0, 0.55, z, 2.5, 1, 0.118, 0xada688, "wood");
      block(0, z, 2.5, 0.1);
    }
  }
  // A weathered two-seat swing. The second seat hangs still for comparison.
  part(0, 0.063, 12.36, 5.69, 0.046, 3.76, 0xb69a7b, "concrete");
  shadow(0, 12.36, 8, 4, 0.091);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      part(
        s * 2.38,
        1.545,
        12.36 + k * 0.64,
        0.091,
        3.22,
        0.091,
        0x8c402f,
        "",
        "pole",
        k * 0.41,
      );
      block(s * 2.38, 12.36 + k * 1.26, 0.15, 0.15);
    }
    part(s * 2.38, 1.46, 12.36, 0.094, 0.087, 1.47, 0xb58c50);
    block(s * 1.13, 12.36, 0.66, 0.29);
  }
  part(0, 3.01, 12.36, 0.129, 5.03, 0.129, 0xb04e34, "", "pole", 0, 0, pi / 2);
  flush();
}

export function ride({ part, prop, shadow, glow, tex, shapes, home }) {
  const seats = [-1, 1].map((s) =>
    prop(1.13 * s, 3.005, 12.36, () => {
      for (const t of [-1, 1]) {
        part(0.317 * t, -1.226, 0, 0.023, 2.434, 0.024, 0x928570, "", "pole");
        part(0.317 * t, -1.79, 0, 0.039, 0.68, 0.039, 0xbab057, "", "pole");
      }
      part(0, -2.451, 0, 0.738, 0.073, 0.313, 0x202325, "", "soft");
      part(0, -2.49, 0, 0.688, 0.029, 0.246, 0x161617);
    }),
  );
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.font = "123px Hand, cursive";
  ctx.fillStyle = "#ffedbe";
  ctx.textAlign = "center";
  ctx.fillText("Evie", 250, 171);
  ctx.strokeStyle = "#ff9897";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(376, 151);
  ctx.bezierCurveTo(271, 46, 360, 61, 376, 98);
  ctx.bezierCurveTo(414, 2, 488, 69, 376, 151);
  ctx.stroke();
  tex.nameTag = new T.CanvasTexture(c);
  tex.nameTag.colorSpace = T.SRGBColorSpace;
  const red = 0xe33023,
    cream = 0xffedc6,
    metal = 0xb3ae9e,
    tire = 0x1f2021;
  // Wheel and frame share a local axle. Rims and spokes stay aligned while
  // the back wheel coasts to rest.
  function rod(x, y, u, v, d, color, z = 0) {
    part(
      (x + u) / 2,
      (y + v) / 2,
      z,
      d,
      Math.hypot(x - u, y - v),
      d,
      color,
      "",
      "pole",
      0,
      0,
      Math.atan2(x - u, v - y),
    );
  }
  const bike = prop(0, 0, 0, () => {
    shadow(0, 0, 2.12, 0.79, 0.008);
    for (const a of [-0.438, 0.438]) {
      part(a, 0.254, 0, 0.51, 0.51, 0.66, tire, "", "ring");
      part(a, 0.254, 0, 0.448, 0.448, 0.39, cream, "", "ring");
      part(a, 0.254, 0, 0.417, 0.417, 0.46, metal, "", "ring");
      part(a, 0.254, 0, 0.061, 0.106, 0.061, metal, "", "pole", pi / 2);
      shadow(a, 0, 0.371, 0.25, 0.009);
    }
    rod(-0.438, 0.254, -0.168, 0.586, 0.03, red);
    rod(-0.438, 0.254, -0.059, 0.263, 0.032, red);
    rod(-0.059, 0.263, -0.183, 0.66, 0.048, red);
    rod(-0.059, 0.263, 0.325, 0.581, 0.062, red);
    rod(-0.145, 0.476, 0.107, 0.425, 0.039, red);
    rod(0.107, 0.425, 0.34, 0.632, 0.039, red);
    rod(0.438, 0.254, 0.305, 0.705, 0.044, red);
    rod(0.305, 0.69, 0.263, 0.815, 0.031, metal);
    part(0.261, 0.811, 0, 0.026, 0.5, 0.026, metal, "", "pole", pi / 2);
    rod(-0.183, 0.635, -0.196, 0.708, 0.034, metal);
    part(-0.18, 0.717, 0, 0.232, 0.069, 0.147, 0x593c2d, "", "soft");
    part(-0.072, 0.26, 0, 0.188, 0.188, 0.129, 0xb82318, "", "round");
    for (const s of [-1, 1]) {
      part(
        0.242,
        0.811,
        0.22 * s,
        0.044,
        0.128,
        0.044,
        cream,
        "",
        "pole",
        pi / 2,
      );
      rod(
        -0.072,
        0.26,
        -0.072 + s * 0.091,
        0.26 + s * 0.084,
        0.018,
        metal,
        s * 0.078,
      );
      part(
        -0.072 + s * 0.091,
        0.26 + s * 0.084,
        0.102 * s,
        0.073,
        0.028,
        0.098,
        0xd69747,
      );
      part(
        -0.288,
        0.698,
        0.07 * s,
        0.053,
        0.049,
        0.025,
        0xff2411,
        "lit",
        "round",
      );
    }
    part(0.196, 0.845, -0.117, 0.065, 0.052, 0.065, 0xebcc86, "", "round");
    part(0.479, 0.619, 0, 0.223, 0.047, 0.308, 0xb8763e, "", "soft");
    for (let i = 0; i < 7; i++)
      part(
        0.478,
        0.625 + i * 0.023,
        0,
        0.228 + i * 0.008,
        0.018,
        0.32 + i * 0.007,
        0xffda89,
        "",
        "ring",
        pi / 2,
      );
    for (const s of [-1, 1]) {
      part(0.476, 0.695, 0.173 * s, 0.186, 0.1, 0.026, red, "", "soft");
      part(
        0.476,
        0.695,
        0.188 * s,
        0.17,
        0.087,
        1,
        0xffffff,
        "nameTag",
        "plane",
        0,
        s < 0 ? pi : 0,
      );
    }
    part(-0.285, 0.149, 0.132, 0.023, 0.32, 0.023, metal, "", "pole", 0.75);
  });
  const wheels = [-1, 1].map((s) =>
    prop(
      0.438 * s,
      0.254,
      0,
      () => {
        for (let j = 0; j < 9; j++) {
          const a = (pi * j) / 9;
          part(0, 0, 0, 0.006, 0.416, 0.006, metal, "", "pole", 0, 0, a);
        }
        part(0.142, 0, 0, 0.044, 0.081, 0.016, 0xf5b755, "", "soft");
      },
      bike,
    ),
  );
  const tail = prop(
    -0.29,
    0.702,
    0,
    () => {
      for (const s of [-1, 1])
        part(
          0,
          0,
          0.088 * s,
          0.66,
          0.66,
          1,
          0xff2d0f,
          "glow",
          "plane",
          0,
          s < 0 ? pi : 0,
        );
      part(0, -0.69, 0, 1.18, 0.82, 1, 0xc6260d, "glow", "plane", -pi / 2);
    },
    bike,
  );
  const ribbons = [-1, 1].map((s) =>
    prop(
      0.245,
      0.811,
      0.27 * s,
      () => {
        for (let j = 0; j < 3; j++)
          part(
            j * 0.019,
            -0.114,
            0.012 * j,
            0.012,
            0.23,
            0.008,
            [0xffc246, 0xff5037, 0x88bfc1][j],
            "",
            "box",
            0.08 * j,
            0,
            0.18 * j,
          );
      },
      bike,
    ),
  );
  const porch = [home.a - 1.56, 0.096, home.b + 3.1, -0.18];
  const lever = prop(
    0.186,
    0.842,
    -0.117,
    () => {
      part(-0.028, 0, 0.013, 0.06, 0.017, 0.029, 0x252323, "", "soft");
    },
    bike,
  );
  // Remember only the intervals between the last few rings this morning.
  const pattern = [];
  let clock = 0;
  let reply, answered;
  let time, phase, noticed, ring, atStop;
  function park([x, y, z, a]) {
    bike.position.set(x, y, z);
    bike.rotation.set(0.067, a, 0, "YXZ");
  }
  function reset() {
    park(porch);
    pattern.length = clock = 0;
    time = phase = 0;
    reply = 0;
    answered = false;
    lever.rotation.z = 0;
    wheels[0].rotation.z = 0;
    for (const r of ribbons) r.rotation.z = 0;
    noticed = ring = atStop = tail.visible = false;
    seats[0].rotation.x = seats[1].rotation.x = 0;
  }
  function beside(x, z) {
    const p = bike.position,
      c = Math.cos(bike.rotation.y),
      s = Math.sin(bike.rotation.y);
    return (
      Math.abs((x - p.x) * c - (z - p.z) * s) < 0.78 &&
      Math.abs((x - p.x) * s + (z - p.z) * c) < 0.3
    );
  }
  function contact(x, z) {
    const p = bike.position;
    if (Math.hypot(p.x - x, p.z - z) > 1.92) return;
    const q = lever.localToWorld(new T.Vector3(-0.043, 0.012, 0.011));
    return { a: q.x, b: q.z, y: q.y, label: "Bell" };
  }
  function ringBell(bell, failed) {
    const p = bike.position;
    bell(p.x, p.z);
    if (!failed) {
      if (clock - pattern.at(-1) > 2.6) pattern.length = 0;
      pattern.push(clock);
      if (pattern.length > 4) pattern.shift();
    }
    if (failed && !answered) {
      answered = true;
      reply = 2.08;
    }
  }
  function tick(dt, x, z, yaw, free, bell, thought) {
    clock += dt;
    if (!free) return;
    time += dt;
    // The bike can only leave the porch when the player is facing away.
    const p = bike.position;
    const view = (a, b) => -(a - x) * Math.sin(yaw) - (b - z) * Math.cos(yaw);
    const range = (a, b) => Math.hypot(a - x, b - z);
    if (reply > 0) {
      reply -= dt;
      if (reply <= 0) bell(x + 9 * Math.sin(yaw), z + 9 * Math.cos(yaw));
    }
    // Both sites must be outside the view, even on a wide phone.
    if (
      !phase &&
      range(p.x, p.z) > 2 &&
      view(p.x, p.z) < -0.4 &&
      view(29.85, -5.86) < 0.34 * range(29.85, -5.86) &&
      range(29.85, -5.86) > 8
    ) {
      park([29.85, 0.143, -5.86, -0.23]);
      phase = 1;
    }
    if (phase === 1) {
      const d = range(p.x, p.z);
      const looking = view(p.x, p.z);
      if (!ring && d < 11) {
        bell(p.x, p.z);
        for (let j = 1; j < pattern.length; j++)
          bell(p.x, p.z, pattern[j] - pattern[0]);
        ring = true;
      }
      if (!noticed && d < 9.4 && looking > 0.49 * d && time > 2.85) {
        thought("Evie’s bike. I left it by the porch.", 3300);
        noticed = true;
      }
      if (((ring || d > 49) && d > 8 && looking < 0) || x > 148) {
        park([475, 0.131, 420.83, 1.21]);
        phase = 2;
      }
    }
    if (phase === 2 && !atStop && range(p.x, p.z) < 7) {
      bell(p.x, p.z);
      atStop = true;
    }
    const d = range(p.x, p.z);
    tail.visible = phase >= 1 && Math.sin(time * 3.45) > 0.15;
    if (phase >= 1) {
      const spin = 2.6 * smooth(d, 2.2, 10);
      wheels[0].rotation.z += dt * spin;
      for (const [j, r] of ribbons.entries())
        r.rotation.z = 0.16 + 0.09 * Math.sin(time * 4 + j) + spin * 0.12;
    }
    const away = smooth(range(-1.13, 12.36), 2.6, 7);
    seats[0].rotation.x = away * 0.57 * Math.sin(2.04 * time);
  }
  reset();
  return { reset, tick, beside, contact, lever, ringBell };
}
