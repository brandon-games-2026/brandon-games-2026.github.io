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
  if (interior && !front) {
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
      [0, 0.924, player ? 1.233 : 1.008, 1.749, 0.223],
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
