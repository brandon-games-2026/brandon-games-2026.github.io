import * as T from "./three.js";
const { sin, cos, PI } = Math,
  ease = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;
// The shirt is cut in metres. u runs across the chest, v down from the yoke.
// Every seam follows the same surface as the fabric on either side of it.
export function tailor(shapes, tex) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 1024;
  const p = c.getContext("2d");
  p.fillStyle = "#c0d5df";
  p.fillRect(0, 0, 768, 1024);
  for (let x = 0; x < 768; x++) {
    p.fillStyle =
      x % 16 < 2
        ? "#7394a9"
        : x % 16 === 3
          ? "#ecf2f1"
          : x % 2
            ? "#a4bdca"
            : "#b2cad8";
    p.fillRect(x, 0, 1, 1024);
  }
  for (let y = 0; y < 1024; y += 2) {
    p.fillStyle = "rgba(44,80,97,.12)";
    p.fillRect(0, y, 768, 1);
  }
  // A double stitched placket, horn buttons, pocket with a turned lip.
  const line = (verts, color, w, dash = []) => {
    p.beginPath();
    for (const [x, y] of verts) p.lineTo(x, y);
    p.strokeStyle = color;
    p.lineWidth = w;
    p.setLineDash(dash);
    p.stroke();
  };
  const stitch = (points) => {
    line(points, "#486782", 4);
    line(points, "#dae8ed", 2, [6, 3]);
  };
  p.fillStyle = "#60819b55";
  p.fillRect(355, 0, 60, 1024);
  for (const x of [359, 408])
    stitch([
      [x, 0],
      [x, 1024],
    ]);
  line(
    [
      [415, 0],
      [415, 1024],
    ],
    "#304f6966",
    7,
  );
  const pocket = [
    [482, 313],
    [488, 472],
    [579, 514],
    [672, 472],
    [678, 313],
  ];
  line(pocket, "#35567799", 11);
  stitch(pocket);
  line(
    [
      [480, 312],
      [680, 312],
    ],
    "#39566b",
    8,
  );
  stitch([
    [480, 342],
    [680, 342],
  ]);
  for (const y of [178, 322, 466, 610, 754, 898]) {
    line(
      [
        [384, y - 16],
        [384, y + 15],
      ],
      "#354957",
      6,
    );
    for (const [d, r, color] of [
      [4, 13, "#415766"],
      [0, 12, "#f1edcf"],
      [0, 9, "#c9be9d"],
      [-1, 8, "#e9e5d1"],
    ]) {
      p.fillStyle = color;
      p.beginPath();
      p.arc(384, y + d, r, 0, 2 * PI);
      p.fill();
    }
    for (const a of [-3, 3])
      for (const b of [-3, 3]) {
        p.fillStyle = "#4f5e65";
        p.fillRect(382 + a, y + b - 2, 4, 4);
      }
  }
  const map = (tex.oxford = new T.CanvasTexture(c));
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const geo = (shapes.shirt = new T.BufferGeometry()),
    uv = [],
    rgb = [],
    faces = [],
    parts = [];
  function patch(w, h, fn, color, coord) {
    const start = uv.length / 2;
    parts.push({ w, h, fn });
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const a = i / w,
          b = j / h,
          k = start + j * (w + 1) + i;
        const shade = new T.Color(color(a, b));
        rgb.push(shade.r, shade.g, shade.b);
        const [u, v] = coord(a, b);
        uv.push(u, 1 - v);
        if (i < w && j < h)
          faces.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2);
      }
  }
  const at = (a, b) => [a, b],
    plain = (a, b) => [0.022 + 0.39 * a, 0.04 + 0.21 * b];
  let open, fall;
  const shoulder = (a) => 0.145 - 0.034 * Math.pow(Math.abs(a), 2);
  function surface(a, b) {
    const spread = 0.155 + 0.072 * open;
    const grip = Math.exp(-14 * (Math.abs(a) - 1) ** 2 - 46 * (b - 0.1) ** 2);
    const seam = 0.004 * cos(21 * a + 5 * b) + 0.003 * sin(37 * a - 7 * b);
    // As the shoulders spread the lower half falls away from the folded back.
    const hem = Math.max(0, b - 0.48) * 0.64;
    const angle = PI * (1 - fall);
    const tension =
      Math.cos(12 * (Math.abs(a) + 0.45 * b) + 3 * b) * 0.01 * open;
    const x =
      shoulder(a) -
      0.64 * Math.min(b, 0.48) -
      hem * cos(angle) -
      0.033 * (1 - a * a) * open;
    const z =
      a * spread * (1 - 0.076 * b + 0.035 * sin(6 * b)) +
      0.008 * open * sin(7 * b) * a * a;
    const y =
      0.027 +
      0.008 * cos(5 * a) -
      0.02 * a * a +
      0.007 * sin(11 * b + 5 * a) +
      seam +
      tension +
      0.01 * grip -
      0.048 * ease(b, 0.47, 0.56) * (1 - fall) -
      hem * sin(angle) +
      0.015 * open * sin(4 * b);
    return [x, y, z];
  }
  patch(
    46,
    48,
    (u, v) => surface(2 * u - 1, v),
    (u, v) => {
      const a = Math.abs(2 * u - 1);
      const shade =
        1 -
        0.2 * a ** 5 -
        0.16 * ease(v, 0.38, 0.49) * (1 - ease(v, 0.48, 0.58)) -
        0.34 * (1 - ease(a, 0.12, 0.54)) * (1 - ease(v, 0.13, 0.23));
      return new T.Color(0xf1faff).multiplyScalar(shade);
    },
    at,
  );
  for (const side of [-1, 1]) {
    // Folded side seam and a long sleeve hanging behind the forearm.
    patch(
      8,
      28,
      (u, v) => {
        const [x, y, z] = surface(side, v);
        return [x, y - 0.042 * u, z + side * 0.01 * sin(PI * u)];
      },
      () => 0x98afbd,
      plain,
    );
    patch(
      16,
      27,
      (u, v) => {
        const [x, y, z] = surface(side, 0.015 + v * 0.903);
        const width = 0.106 - 0.049 * v;
        return [
          x - 0.063 * u * (1 - v),
          y -
            0.017 -
            0.025 * sin(PI * u) -
            0.008 * cos(9 * u + 11 * v) -
            0.03 * v * open,
          z +
            side *
              (width * u * (2 * open - 1) - 0.014 + 0.026 * open * sin(PI * v)),
        ];
      },
      (u, v) => (v > 0.89 ? 0xc6d7e0 : 0xb7c5ce),
      (u, v) => [0.029 + 0.34 * u, 0.95 * v],
    );
  }
  // Recessed neck and arched stand, with two curved pointed collar leaves.
  patch(
    24,
    8,
    (u, v) => {
      const a = u * 2 - 1;
      return [
        0.146 - 0.088 * v * Math.sqrt(1 - a * a) - 0.026 * open,
        0.049 + 0.012 * v,
        a * 0.078,
      ];
    },
    () => 0x283e4b,
    plain,
  );
  patch(
    32,
    7,
    (u, v) => {
      const a = (u - 0.5) * PI;
      return [
        0.115 - 0.025 * open + 0.039 * cos(a) - 0.024 * v,
        0.048 + 0.048 * v,
        0.078 * sin(a),
      ];
    },
    (u, v) => (v > 0.83 ? 0xf1efea : 0x7990a2),
    plain,
  );
  for (const s of [-1, 1])
    patch(
      18,
      14,
      (u, v) => {
        const x = mix(0.141 - 0.021 * u, 0.038 + 0.032 * u, v) - open * 0.025;
        const z = mix(0.024 + 0.052 * u, 0.039 + 0.078 * u, v);
        const y =
          0.067 +
          0.03 * sin(PI * (0.36 + 0.57 * u)) * (1 - v) +
          0.008 * sin(PI * v) -
          0.019 * v -
          0.005 * u;
        return [x, y, s * z];
      },
      (u, v) => (u < 0.08 || u > 0.94 || v > 0.9 ? 0xb2c7d4 : 0xf8ffff),
      plain,
    );
  const pos = new T.BufferAttribute(new Float32Array(rgb.length), 3).setUsage(
    T.DynamicDrawUsage,
  );
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(faces);
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 0.85);
  let previous = -1;
  function fold(t) {
    if (previous === t) return;
    previous = t;
    open = ease(t, 0.3, 0.67);
    fall = ease(t, 0.39, 0.71);
    let n = 0;
    for (const { w, h, fn } of parts)
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) pos.setXYZ(n++, ...fn(i / w, j / h));
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  fold(0);
  return { fold, grip: (side) => surface(side, 0.084) };
}
