import * as T from "./three.js";
import { immersion, lights } from "./sky.js?v=10";

const pi = Math.PI,
  signs = [-1, 1],
  paint = -1,
  rubber = 0x16171a,
  alloy = 0xc5c2b9,
  black = 0x0b0d12,
  seam = 0x281a20,
  cloth = 0x403c3a;
const lerp = T.MathUtils.lerp;

// Each part is made from joined cross sections. A whole parked car uses
// a single instanced mesh, including its trim, lenses, glass and wheels.
class Surface {
  constructor(distant = false) {
    this.distant = distant;
  }
  xyz = [];
  pigment = [];
  index = [];
  strip(sections, c, finish = 0) {
    const n = sections[0].length,
      offset = this.xyz.length / 3;
    const color = new T.Color(c === paint ? 0 : c);
    const tag = c === paint ? 1 : finish;
    for (let i = 0; i < sections.length; i++)
      for (let j = 0; j < n; j++) {
        this.xyz.push(...sections[i][j]);
        this.pigment.push(color.r, color.g, color.b, tag);
        const k = offset + i * n + j;
        if (i && j) this.index.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
      }
  }
  // Rounded rectangular cross sections swept along Z.
  shell(sections, c, r = 0.02, finish = 0) {
    const rings = sections.map(([x, y, z, w, h]) => {
      const d = Math.min(w / 2, h / 2, r),
        ring = [];
      for (let k = 0; k < 4; k++)
        for (let j = 0; j <= 2; j++) {
          const a = ((k + 0.5 * j) * pi) / 2;
          ring.push([
            x + (k === 0 || k === 3 ? 1 : -1) * (w / 2 - d) + d * Math.cos(a),
            y + (k < 2 ? 1 : -1) * (h / 2 - d) + d * Math.sin(a),
            z,
          ]);
        }
      ring.push(ring[0]);
      return ring;
    });
    this.strip(rings, c, finish);
    for (const i of [0, sections.length - 1]) {
      const p = sections[i].slice(0, 3);
      this.strip([rings[i], rings[i].map(() => p)], c, finish);
    }
  }
  box(x, y, z, w, h, d, c, r = 0, finish = 0) {
    if (this.distant) {
      if (w * h + h * d + w * d < 0.018) return;
      r = 0;
    }
    if (r > 0) {
      const bevel = Math.min(d * 0.42, w * 0.32, h * 0.32, r);
      this.shell(
        [
          [-d / 2, 1],
          [-d / 2 + bevel, 0],
          [d / 2 - bevel, 0],
          [d / 2, 1],
        ].map(([dz, b]) => [x, y, z + dz, w - bevel * b, h - bevel * b]),
        c,
        r,
        finish,
      );
      return;
    }
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      u = y + h / 2,
      f = z - d / 2,
      g = z + d / 2;
    const one = [
        [a, l, f],
        [b, l, f],
        [b, u, f],
        [a, u, f],
      ],
      two = one.map(([i, j]) => [i, j, g]);
    this.strip(
      [
        [one[0], one[1]],
        [one[3], one[2]],
      ],
      c,
      finish,
    );
    this.strip(
      [
        [two[0], two[1]],
        [two[3], two[2]],
      ],
      c,
      finish,
    );
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.strip(
        [
          [one[i], one[j]],
          [two[i], two[j]],
        ],
        c,
        finish,
      );
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("finish", new T.Float32BufferAttribute(this.pigment, 4));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}
const arc = (n, fn) =>
  Array.from({ length: n + 1 }, (_, i) => fn((2 * pi * i) / n, i / n));

function wheel(m, s, z) {
  const section = (profile, col, shine = 0, n = 24) => {
    m.strip(
      arc(n, (a) =>
        profile.map(([x, r]) => [
          s * x,
          0.414 + r * Math.sin(a),
          z + r * Math.cos(a),
        ]),
      ),
      col,
      shine,
    );
  };
  if (m.distant) {
    section(
      [
        [0.67, 0.331],
        [0.896, 0.331],
        [0.896, 0.205],
      ],
      rubber,
      0,
      12,
    );
    section(
      [
        [0.896, 0.205],
        [0.91, 0],
      ],
      0x979594,
      0.5,
      12,
    );
    return;
  }
  section(
    [
      [0.657, 0.18],
      [0.66, 0.303],
      [0.69, 0.331],
      [0.84, 0.331],
      [0.879, 0.318],
      [0.899, 0.28],
      [0.895, 0.211],
    ],
    rubber,
  );
  section(
    [
      [0.898, 0.28],
      [0.903, 0.271],
      [0.902, 0.266],
    ],
    0x252527,
  );
  section(
    [
      [0.893, 0.223],
      [0.904, 0.214],
      [0.906, 0.199],
      [0.891, 0.188],
    ],
    alloy,
    0.65,
  );
  section(
    [
      [0.89, 0.2],
      [0.89, 0],
    ],
    0x262425,
  );
  section(
    [
      [0.895, 0.075],
      [0.917, 0.057],
      [0.919, 0],
    ],
    0xa7a9aa,
    0.58,
    12,
  );
  for (let j = 0; j < 10; j++) {
    const a = (j * pi) / 5;
    const bar = (radius, b, x) => [
      s * x,
      0.414 + radius * Math.sin(a + b),
      z + radius * Math.cos(a + b),
    ];
    m.strip(
      [
        [bar(0.06, -0.33, 0.913), bar(0.198, -0.13, 0.899)],
        [bar(0.06, 0, 0.92), bar(0.198, 0, 0.91)],
        [bar(0.06, 0.33, 0.913), bar(0.198, 0.13, 0.899)],
      ],
      0xb9babb,
      0.62,
    );
    if (!(j % 2)) {
      const [, y, b] = bar(0.042, 0, 0);
      m.box(s * 0.92, y, b, 0.006, 0.015, 0.015, 0x45464a);
    }
  }
}

// The lower edge of the fender follows the tire, including a recessed lip.
function body(m, s, a, b) {
  const zs = [a, b];
  for (const i of signs) {
    const center = 1.46 * i;
    for (let k = 0; k <= 16; k += m.distant ? 2 : 1) {
      const z = center + 0.385 * Math.cos((pi * k) / 16);
      if (z > a && z < b) zs.push(z);
    }
    for (const n of [-0.39, 0.39])
      if (center + n > a && center + n < b) zs.push(center + n);
  }
  const side = zs
    .sort((u, v) => u - v)
    .map((z) => {
      const edge = Math.abs(Math.abs(z) - 1.46);
      const h =
        edge > 0.3851
          ? 0.288
          : 0.414 + Math.sqrt(Math.max(0, 0.385 ** 2 - edge ** 2));
      const end = Math.max(0, Math.abs(z) - 1.8);
      const trim = 0.086 * end + 0.136 * end * end;
      const top = 0.995 + z * 0.024 - 0.22 * end * end;
      const point = (x, y) => [s * (x - trim), y, z];
      return [
        point(0.83, h),
        point(0.929, h),
        point(0.94, h + 0.024),
        point(0.952, lerp(h, top, 0.59)),
        point(0.949, top - 0.084),
        point(0.937, top - 0.039),
        point(0.906, top - 0.012),
        point(0.864, top),
      ];
    });
  m.strip(side, paint);
  m.strip(
    side.map((row) => [row[0], [s * 0.79, 0.3, row[0][2]]]),
    rubber,
  );
  if (a > -1.1 && b < 1.1) {
    m.box(s * 0.952, 0.541, (a + b) / 2, 0.019, 0.042, b - a, 0x201f22);
    m.box(s * 0.964, 0.552, (a + b) / 2, 0.006, 0.012, b - a, 0x7b7975);
  }
}
function door(m, s, front, interior) {
  const a = front ? -0.91 : 0.491,
    b = front ? 0.474 : 1.05;
  body(m, s, a, b);
  const y = front ? 0.902 : 0.921,
    z = front ? 0.294 : 0.914;
  m.box(s * 0.951, y, z, 0.018, 0.067, 0.222, 0x272128, 0.019);
  m.box(s * 0.969, y + 0.008, z, 0.041, 0.028, 0.177, alloy, 0.012, 0.7);
  if (front) {
    m.box(s * 0.923, 1.034, -0.766, 0.186, 0.057, 0.105, black, 0.022);
    m.box(s * 1.039, 1.084, -0.763, 0.243, 0.126, 0.166, paint, 0.059);
    m.box(s * 1.039, 1.082, -0.681, 0.218, 0.111, 0.022, rubber, 0.044);
    m.box(s * 1.039, 1.083, -0.67, 0.19, 0.087, 0.015, 0x647478, 0.039, 0.74);
  }
  if (interior) {
    const x = s * 0.838;
    m.box(x, 0.687, (a + b) / 2, 0.115, 0.553, b - a, 0x363436, 0.04);
    m.box(x, 0.948, (a + b) / 2, 0.147, 0.089, b - a, 0x232429, 0.025);
    m.box(
      x * 0.933,
      0.799,
      (a + b) / 2,
      0.034,
      0.186,
      b - a - 0.076,
      0x53473d,
      0.025,
    );
    m.box(x * 0.916, 0.876, (a + b) / 2, 0.03, 0.013, b - a - 0.08, 0xb69d74);
    if (front) {
      m.box(s * 0.733, 0.697, -0.008, 0.173, 0.094, 0.802, 0x222226, 0.038);
      m.box(s * 0.773, 0.85, 0.17, 0.051, 0.11, 0.293, 0x100f12, 0.034);
      m.box(s * 0.74, 0.852, 0.164, 0.049, 0.034, 0.19, alloy, 0.014, 0.56);
      for (const i of signs)
        m.box(
          s * 0.704,
          0.747,
          -0.187 + i * 0.05,
          0.063,
          0.022,
          0.067,
          rubber,
          0.008,
        );
    }
  }
}
function sideWindow(m, g, s, corners) {
  const [p, q, r, t] = corners;
  const path = (u, v) => {
    const z = lerp(lerp(p[0], q[0], u), lerp(t[0], r[0], u), v);
    const y = lerp(lerp(p[1], q[1], u), lerp(t[1], r[1], u), v);
    return [s * (0.882 - (y - 0.986) * 0.259 + 0.015 * Math.sin(v * pi)), y, z];
  };
  const rect = (u, v, U, V, mat, color, finish = 0) =>
    mat.strip(
      [v, lerp(v, V, 0.5), V].map((j) => [path(u, j), path(U, j)]),
      color,
      finish,
    );
  rect(0, 0.0, 1, 0.06, m, alloy, 0.62);
  rect(0, 0.06, 1, 0.1, m, rubber);
  rect(0, 0.923, 1, 1, m, rubber);
  rect(0, 0.1, 0.046, 0.923, m, rubber);
  rect(0.954, 0.1, 1, 0.923, m, rubber);
  rect(0.046, 0.1, 0.954, 0.923, g, 0x17232b, 0.83);
}
function canopy(m, g, s, wagon) {
  const back = wagon ? 1.55 : 0.895;
  // The windshield is crowned across the car, with separate rubber seals.
  const glassPoint = (u, v) => {
    const span = lerp(0.867, 0.73, v);
    const z =
      s < 0 ? lerp(-1.123, -0.407, v) : lerp(wagon ? 2.06 : 1.697, back, v);
    const y = lerp(s < 0 ? 0.976 : 1.054, 1.551, v);
    return [u * span, y + (1 - u * u) * 0.033, z + s * (1 - u * u) * 0.052];
  };
  const pane = (mat, a, b, c, d, col, f) =>
    mat.strip(
      Array.from({ length: 11 }, (_, i) => {
        const u = lerp(a, b, i / 10);
        return [glassPoint(u, c), glassPoint(u, d)];
      }),
      col,
      f,
    );
  pane(g, -0.97, 0.97, 0.045, 0.968, 0x1d2831, 0.83);
  pane(m, -1, 1, 0, 0.045, rubber);
  pane(m, -1, 1, 0.968, 1, rubber);
  for (const sign of signs) {
    pane(m, sign * 0.97, sign, 0, 1, rubber);
    const edge = [glassPoint(sign, 0), glassPoint(sign, 1)];
    const base = s < 0 ? -0.904 : wagon ? 1.81 : 1.31;
    const pillar = [
      [sign * 0.882, s < 0 ? 0.974 : 1.026, base],
      [sign * 0.741, 1.549, s < 0 ? -0.288 : back - 0.139],
    ];
    m.strip([edge, pillar], paint);
    m.strip(
      [pillar, pillar.map(([x, y, z]) => [x * 0.936, y - 0.027, z])],
      0x272427,
    );
  }
}
function fascia(m, s) {
  const front = s < 0;
  const h = front ? 0.774 : 0.833;
  m.shell(
    [
      [0, 0.581, 2.237 * s, 1.79, 0.57],
      [0, 0.584, 2.318 * s, 1.736, 0.501],
    ],
    paint,
    0.094,
  );
  m.shell(
    [
      [0, 0.446, 2.011 * s, 1.833, 0.231],
      [0, 0.45, 2.272 * s, 1.843, 0.238],
      [0, 0.449, 2.369 * s, 1.765, 0.219],
      [0, 0.447, 2.417 * s, 1.607, 0.177],
    ],
    paint,
    0.075,
  );
  m.box(0, 0.517, 2.414 * s, 1.681, 0.037, 0.031, rubber, 0.014);
  for (const side of signs)
    m.box(side * 0.914, 0.518, 2.113 * s, 0.025, 0.038, 0.351, rubber, 0.012);
  m.box(0, 0.339, 2.315 * s, 1.655, 0.059, 0.143, rubber, 0.016);
  if (front) {
    m.box(0, 0.727, -2.321, 0.884, 0.237, 0.071, alloy, 0.029, 0.62);
    m.box(0, 0.727, -2.359, 0.828, 0.196, 0.012, black);
    for (let j = -2; j <= 2; j++)
      m.box(
        0,
        0.727 + j * 0.034,
        -2.369,
        0.798,
        0.011,
        0.013,
        0x949493,
        0,
        0.57,
      );
    m.box(0, 0.728, -2.384, 0.132, 0.066, 0.031, alloy, 0.029, 0.6);
    m.box(0, 0.727, -2.4, 0.089, 0.039, 0.005, 0x253347);
    m.box(0, 0.421, -2.417, 1.074, 0.078, 0.025, black);
  } else {
    m.box(0, 0.91, 2.317, 1.357, 0.023, 0.028, alloy, 0, 0.58);
    m.box(0, 0.71, 2.325, 0.687, 0.239, 0.018, seam, 0.04);
    m.box(0, 0.831, 2.35, 0.47, 0.033, 0.052, 0x363233);
    m.box(-0.572, 0.287, 2.32, 0.142, 0.074, 0.2, alloy, 0.034, 0.6);
    m.box(-0.572, 0.287, 2.425, 0.113, 0.05, 0.012, black, 0.02);
  }
  for (let t of signs) {
    const x = t * 0.663;
    m.box(x, h, s * 2.308, 0.44, 0.192, 0.096, black, 0.034);
    for (let i = 0; i < 3; i++) {
      const col = front
        ? [0x918979, 0xc6c7b6, 0xabae9a][i]
        : [0x791219, 0xd12621, 0xad1016][i];
      m.box(
        x - 0.031 * t,
        h + 0.049 * (i - 1),
        s * 2.358,
        0.324,
        0.046,
        0.028,
        col,
        0.011,
        0.46,
      );
    }
    for (let i = 0; i < 9; i++)
      m.box(
        x + t * (i * 0.034 - 0.17),
        h,
        2.375 * s,
        0.006,
        0.133,
        0.006,
        front ? 0xe4e0cd : 0xc34732,
        0,
        0.5,
      );
    m.box(
      x + 0.174 * t,
      h,
      s * 2.347,
      0.071,
      0.153,
      0.057,
      front ? 0xd58330 : 0xbe2a17,
      0.02,
      0.48,
    );
    if (!front) m.box(0.49 * t, h - 0.027, 2.38, 0.093, 0.051, 0.006, 0xd5cdb4);
    if (front)
      m.box(0.679 * t, 0.429, -2.41, 0.173, 0.062, 0.019, 0xbeb9a8, 0.014, 0.5);
  }
  const y = front ? 0.49 : 0.699,
    z = s * (front ? 2.453 : 2.359);
  m.box(0, y, z, 0.416, 0.203, 0.017, black);
  m.box(0, y, z + 0.013 * s, 0.389, 0.18, 0.014, 0xe6e1c8);
  m.box(0, y + 0.063, z + 0.022 * s, 0.38, 0.028, 0.01, 0x778592);
  for (let i = -3; i <= 3; i++)
    m.box(
      i * 0.044,
      y - 0.01,
      z + 0.023 * s,
      i % 2 ? 0.025 : 0.014,
      0.077,
      0.009,
      0x26323e,
    );
}
function buildBody(player = false, wagon = false, distant = false) {
  const car = new Surface(distant),
    windows = player ? new Surface() : car;
  const moving = new Surface(),
    pane = new Surface();
  // Sills, underbody, hood, deck lid and the rolled edge of the roof.
  car.box(0, 0.318, 0, 1.63, 0.142, 4.46, rubber, 0.052);
  if (!player) car.box(0, 0.602, 0, 1.747, 0.596, 2.125, black);
  car.shell(
    [
      [0, 0.779, -2.33, 1.686, 0.17],
      [0, 0.81, -2.172, 1.766, 0.22],
      [0, 0.844, -1.69, 1.789, 0.251],
      [0, 0.861, -1.084, 1.769, 0.3],
    ],
    paint,
    0.079,
  );
  car.shell(
    [
      [0, 0.924, 1.008, 1.749, 0.223],
      [0, 0.95, 1.68, 1.78, 0.218],
      [0, 0.94, 2.17, 1.754, 0.192],
      [0, 0.904, 2.319, 1.641, 0.159],
    ],
    paint,
    0.06,
  );
  const back = wagon ? 1.55 : 0.895;
  car.shell(
    [
      [0, 1.562, -0.445, 1.464, 0.062],
      [0, 1.579, -0.291, 1.508, 0.088],
      [0, 1.595, 0.247, 1.516, 0.1],
      [0, 1.584, back - 0.13, 1.498, 0.092],
      [0, 1.562, back + 0.043, 1.455, 0.068],
    ],
    paint,
    0.044,
  );
  for (const s of signs) {
    const movable = player && s === 1;
    const d = movable ? moving : car;
    body(car, s, -2.26, -0.924);
    body(car, s, 1.059, 2.26);
    door(d, s, true, player);
    door(car, s, false, player);
    car.box(0.926 * s, 0.626, 0.482, 0.026, 0.656, 0.031, seam);
    car.box(0.926 * s, 0.626, -0.917, 0.026, 0.656, 0.031, seam);
    car.box(0.926 * s, 0.606, 1.057, 0.026, 0.63, 0.023, seam);
    car.box(0.89 * s, 0.293, 0, 0.108, 0.075, 2.128, paint, 0.031);
    sideWindow(d, movable ? pane : windows, s, [
      [-0.915, 0.97],
      [0.471, 1.005],
      [0.466, 1.552],
      [-0.285, 1.545],
    ]);
    sideWindow(car, windows, s, [
      [0.504, 1.005],
      [1.313, 1.026],
      [0.765, 1.549],
      [0.514, 1.552],
    ]);
    if (wagon)
      sideWindow(car, windows, s, [
        [1.282, 1.024],
        [1.827, 1.035],
        [1.415, 1.541],
        [0.751, 1.549],
      ]);
    car.strip(
      [
        [
          [0.876 * s, 1, 0.44],
          [0.734 * s, 1.56, 0.44],
        ],
        [
          [0.876 * s, 1, 0.55],
          [0.734 * s, 1.56, 0.55],
        ],
      ],
      rubber,
    );
    for (let t of signs) wheel(car, s, t * 1.46);
    canopy(car, windows, s, wagon);
    fascia(car, s);
    if (wagon) {
      car.box(s * 0.568, 1.683, 0.607, 0.049, 0.04, 1.716, rubber, 0.018);
      for (let z of [-0.134, 1.279])
        car.box(s * 0.568, 1.633, z, 0.064, 0.096, 0.1, rubber);
    }
  }
  return player
    ? {
        body: car.geometry(),
        windows: windows.geometry(),
        moving: moving.geometry(),
        pane: pane.geometry(),
      }
    : car.geometry();
}

function coating(lightMaterial, glass = false) {
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    transparent: glass,
    depthWrite: !glass,
  });
  mat.forceSinglePass = true;
  mat.customProgramCacheKey = () => (glass ? "clear-window" : "lacquer");
  mat.onBeforeCompile = (shader) => {
    lightMaterial(shader);
    shader.uniforms.immersion = immersion;
    shader.vertexShader =
      `attribute vec4 finish; varying float polish; varying vec3 normalWorld;
    ` +
      shader.vertexShader.replace(
        "#include <color_vertex>",
        `
      #include <color_vertex>
      polish=finish.w;
      if(polish<.99) vColor.rgb=finish.rgb;
      normalWorld=mat3(modelMatrix*instanceMatrix)*normal;
    `,
      );
    shader.fragmentShader =
      lights +
      `
    varying float polish; varying vec3 normalWorld;
    // Approximate adjacent roofs and the sky in the clear coat without
    // rendering a cube map for each car on a phone.
    vec3 street(vec3 ray,vec3 location){
      vec3 r=ray;
      float angle=atan(r.z,r.x);
      float roof=.15+.104*abs(fract(angle*1.9)*2.-1.)+.018*sin(angle*41.);
      float f=smoothstep(roof-.035,roof+.035,r.y);
      vec3 sky=mix(vec3(.89,.84,.74),vec3(.26,.51,.78),smoothstep(.16,.85,r.y));
      float sun=max(dot(r,normalize(vec3(-.8,.55,.46))),0.);
      sky+=vec3(1.,.88,.72)*pow(sun,58.)*2.;
      vec2 uv=location.xz+r.xz*(10.2-location.y)/max(.12,r.y);
      float blur=clamp(.62*length(fwidth(uv)),.095,2.);
      float lamps=panel(uv,blur)*(1.-smoothstep(.39,1.6,blur))*smoothstep(.16,.32,r.y);
      sky=mix(sky,vec3(.21,.214,.148),smoothstep(.0,.69,immersion));
      sky+=vec3(1.5,1.6,1.38)*lamps;
      vec3 ground=mix(vec3(.123,.116,.09),vec3(.022,.027,.024),smoothstep(-.3,0.,r.y));
      ground+=.082*smoothstep(.04,.1,r.y)*step(.53,fract(angle*6.));
      return mix(ground,sky,f);
    }
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      if(polish>.0){
        vec3 eye=normalize(cameraPosition-lot);
        vec3 n=normalize(normalWorld);
        float grazing=pow(1.-abs(dot(n,eye)),3.);
        vec3 r=reflect(-eye,n);
        vec3 ref=street(r,lot);
        float strength=polish>.98?.098:polish>.79?.44:polish>.55?.55:.21;
        outgoingLight*=polish>.98?.8:.68;
        outgoingLight+=ref*(strength+.45*grazing);
        ${
          glass
            ? `
        float outsideGlass=smoothstep(.94,1.48,length(cameraPosition-lot));
        // The view from the seat stays clear, even looking into the sun.
        diffuseColor.a=(.054+.38*outsideGlass)+grazing*.29;
        outgoingLight=ref*(.22+.47*outsideGlass)+vec3(.017,.031,.034);
        `
            : ""
        }
      }
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

export function vehicles(shapes, mats, lightMaterial) {
  mats.lacquer = coating(lightMaterial);
  mats.glazing = coating(lightMaterial, true);
  shapes.sedan = buildBody();
  shapes.wagon = buildBody(false, true);
  shapes.sedan.userData.distant = buildBody(false, false, true);
  shapes.wagon.userData.distant = buildBody(false, true, true);
  Object.assign(shapes, buildBody(true));
}

// The instruments are drawn at high resolution once. Only the warning lights
// and the ignition need to move when the starter is engaged.
function panelTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function instruments(ctx) {
  ctx.fillStyle = "#111317";
  ctx.fillRect(0, 0, 1024, 400);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [x, limit, unit, step, angle] of [
    [302, 8, "RPM x 1000", 1, 2.44],
    [722, 14, "MPH", 10, 2.44],
  ]) {
    ctx.save();
    ctx.translate(x, 201);
    const dial = ctx.createRadialGradient(0, 0, 13, 0, 0, 194);
    for (const [stop, color] of [
      [0, "#242527"],
      [0.84, "#101114"],
      [0.94, "#161719"],
      [0.96, "#797776"],
      [1, "#1a1916"],
    ])
      dial.addColorStop(stop, color);
    ctx.fillStyle = dial;
    ctx.beginPath();
    ctx.arc(0, 0, 194, 0, 2 * pi);
    ctx.fill();
    for (let i = 0; i <= 5 * limit; i++) {
      const a = angle + (i / (limit * 5)) * 4.53;
      ctx.fillStyle = x < 400 && i > 32 ? "#ee5d32" : "#f2dfb9";
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(i % 5 ? 154 : 143, -2, i % 5 ? 10 : 22, i % 5 ? 3 : 5);
      ctx.restore();
      ctx.font = "bold 25px sans-serif";
      if (i % 5 === 0)
        ctx.fillText((i / 5) * step, 120 * Math.cos(a), 120 * Math.sin(a));
    }
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#dfc7a5";
    ctx.fillText(unit, 0, -59);
    ctx.fillStyle = "#bbb18c";
    ctx.fillRect(-72, 68, 144, 38);
    ctx.fillStyle = "#29282b";
    ctx.font = "bold 28px monospace";
    ctx.fillText(x > 400 ? "138044" : "  P R N D ", 0, 88);
    ctx.rotate(angle);
    ctx.fillStyle = "#ff5025";
    ctx.fillRect(-27, -4, 167, 8);
    ctx.fillStyle = "#474439";
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, pi * 2);
    ctx.fill();
    ctx.restore();
  }
}
function stereo(ctx) {
  ctx.fillStyle = "#181719";
  ctx.fillRect(0, 0, 512, 392);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#070709";
  ctx.fillRect(88, 35, 336, 19);
  ctx.fillStyle = "#302923";
  ctx.fillRect(86, 91, 340, 69);
  ctx.fillStyle = "#f1ac4c";
  ctx.font = "43px monospace";
  ctx.fillText("FM  96.3   8:01", 256, 128);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = "#343439";
    ctx.fillRect(24 + 78 * i, 192, 69, 41);
    ctx.fillStyle = "#eedbbb";
    ctx.font = "22px sans-serif";
    ctx.fillText(i + 1, 58 + 78 * i, 212);
  }
  for (let i = 0; i < 3; i++) {
    const x = 97 + i * 159;
    ctx.fillStyle = "#333134";
    ctx.beginPath();
    ctx.arc(x, 318, 49, 0, pi * 2);
    ctx.fill();
    for (let k = 0; k <= 21; k++) {
      ctx.save();
      ctx.translate(x, 318);
      ctx.rotate(2.55 + k * 0.208);
      ctx.fillStyle = i === 2 ? (k > 11 ? "#bd6337" : "#5272a6") : "#c0babb";
      ctx.fillRect(53, -2, 10, 4);
      if (k === 5 + i * 3) ctx.fillRect(14, -4, 30, 8);
      ctx.restore();
    }
  }
}

function cabin() {
  const m = new Surface(),
    vinyl = 0x28272a,
    trim = 0x7b5133;
  m.box(0, 0.378, 0.32, 1.7, 0.154, 2.42, rubber);
  m.box(0, 1.522, 0.239, 1.472, 0.033, 1.345, 0x514c47, 0.018);
  m.box(0, 0.725, 1.211, 1.62, 0.593, 0.27, cloth, 0.086);
  m.box(0, 0.635, 0.963, 1.566, 0.192, 0.573, cloth, 0.068);
  for (const s of signs) {
    // Cloth bolsters, stitched center panel, separate head restraints.
    const x = s * 0.417;
    m.box(x, 0.578, 0.352, 0.659, 0.203, 0.635, cloth, 0.085);
    m.shell(
      [
        [x, 0.873, 0.51, 0.48, 0.511],
        [x, 0.9, 0.569, 0.607, 0.6],
        [x, 0.921, 0.731, 0.574, 0.633],
      ],
      cloth,
      0.12,
    );
    m.box(x, 0.903, 0.504, 0.396, 0.463, 0.07, 0x514c48, 0.033);
    for (let i = -2; i <= 2; i++)
      m.box(x + 0.065 * i, 0.914, 0.466, 0.004, 0.347, 0.006, 0x352e29);
    m.box(x, 1.298, 0.662, 0.356, 0.231, 0.175, 0x393535, 0.065);
    m.box(x, 1.1, 1.256, 0.342, 0.21, 0.15, cloth, 0.068);
    for (let t of signs) {
      m.box(x + t * 0.101, 1.187, 0.655, 0.015, 0.125, 0.019, alloy);
      m.box(x + t * 0.25, 0.885, 0.512, 0.115, 0.529, 0.18, cloth, 0.057);
    }
    m.box(s * 0.41, 1.481, -0.265, 0.54, 0.047, 0.242, 0x635d56, 0.022);
    m.box(s * 0.841, 1.014, 0.498, 0.069, 0.101, 0.085, vinyl, 0.018);
    m.box(s * 0.801, 0.715, -0.898, 0.095, 0.536, 0.291, vinyl);
  }
  // Dashboard, binnacle, wood strip, vents and center console.
  m.shell(
    [
      [0, 0.796, -1.11, 1.59, 0.415],
      [0, 0.863, -0.854, 1.656, 0.413],
      [0, 0.864, -0.549, 1.611, 0.401],
      [0, 0.818, -0.431, 1.574, 0.374],
    ],
    vinyl,
    0.073,
  );
  m.box(0, 0.933, -0.422, 1.56, 0.099, 0.039, trim, 0.014);
  m.box(0, 0.98, -0.417, 1.524, 0.008, 0.04, 0xb09b81);
  m.box(-0.451, 0.791, -0.417, 0.578, 0.151, 0.023, 0x343336, 0.015);
  m.box(-0.451, 0.829, -0.402, 0.161, 0.027, 0.015, rubber);
  m.box(0.406, 0.986, -0.527, 0.475, 0.268, 0.276, 0x1f1e21, 0.086);
  m.box(0.406, 0.999, -0.372, 0.417, 0.186, 0.053, black, 0.024);
  m.box(0.417, 1.106, -0.415, 0.427, 0.037, 0.18, 0x1b191c, 0.018);
  for (const x of [-0.702, -0.083, 0.078, 0.71]) {
    m.box(x, 0.969, -0.39, 0.134, 0.112, 0.075, 0x131416, 0.011);
    for (let i = -2; i <= 2; i++)
      m.box(x, 0.969 + i * 0.017, -0.349, 0.111, 0.005, 0.026, 0x4d4b48);
  }
  m.box(0, 0.803, -0.399, 0.342, 0.264, 0.109, 0x191a1c, 0.026);
  m.box(0, 0.589, -0.026, 0.282, 0.154, 0.753, 0x2b2929, 0.05);
  m.box(0, 0.655, -0.067, 0.173, 0.041, 0.273, 0x141214, 0.017);
  m.box(0, 0.728, -0.078, 0.031, 0.174, 0.033, alloy, 0.007, 0.58);
  m.box(0, 0.812, -0.078, 0.069, 0.082, 0.102, 0x272224, 0.027);
  m.box(0, 0.692, 0.298, 0.265, 0.157, 0.34, cloth, 0.064);
  // Ignition bezel and steering column, control stalks and padded horn.
  m.box(0.649, 0.898, -0.356, 0.14, 0.129, 0.08, 0x18191a, 0.024);
  m.box(0.41, 0.894, -0.315, 0.132, 0.118, 0.206, 0x171619, 0.038);
  for (let i of signs) {
    m.box(0.41 + i * 0.137, 0.907, -0.274, 0.219, 0.02, 0.022, 0x212124);
    m.box(
      0.41 + i * 0.224,
      0.909,
      -0.274,
      0.068,
      0.037,
      0.034,
      0x171619,
      0.013,
    );
  }
  m.box(0.41, 0.943, -0.201, 0.354, 0.044, 0.044, 0x1f1e21, 0.019);
  m.box(0.41, 0.9, -0.197, 0.055, 0.148, 0.036, 0x1d1d1e, 0.016);
  m.box(0.41, 0.951, -0.193, 0.178, 0.119, 0.066, 0x222224, 0.036);
  m.box(0.41, 0.953, -0.155, 0.044, 0.018, 0.01, alloy, 0.008, 0.61);
  // Rear-view mirror.
  m.box(0, 1.446, -0.446, 0.026, 0.163, 0.035, rubber);
  m.box(0, 1.387, -0.44, 0.28, 0.085, 0.055, rubber, 0.021);
  // Windshield wipers and lower window seals.
  for (const s of signs) {
    m.box(0.39 * s, 1.022, -1.043, 0.617, 0.013, 0.022, black, 0.006);
    m.box(
      0.39 * s + 0.173,
      1.014,
      -1.025,
      0.332,
      0.017,
      0.024,
      0x222326,
      0.006,
    );
  }
  return m.geometry();
}

export function cockpit({ part, shapes, tex }) {
  shapes.cabin = cabin();
  tex.dials = panelTexture(1024, 400, instruments);
  tex.stereo = panelTexture(512, 392, stereo);
  part(0, 0, 0, 1, 1, 1, 0xffffff, "lacquer", "cabin");
  part(0.406, 0.999, -0.343, 0.409, 0.16, 1, 0xffffff, "dials", "plane");
  part(0, 0.799, -0.341, 0.298, 0.222, 1, 0xffffff, "stereo", "plane");
  for (const x of [-0.123, 0.123])
    part(x, 0.84, -0.327, 0.035, 0.035, 0.034, rubber, "", "pole", pi / 2);
  part(0.41, 0.995, -0.209, 0.403, 0.403, 0.413, 0x17171a, "", "ring", -0.259);
  part(0.649, 0.898, -0.305, 0.081, 0.081, 0.026, 0x888885, "", "pole", pi / 2);
  part(0.649, 0.898, -0.289, 0.061, 0.061, 0.02, 0x232321, "", "pole", pi / 2);
  part(0, 1.387, -0.41, 0.257, 0.064, 1, 0xc6cbc9, "mirror", "rearGlass");
}
