import * as T from "./three.js";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
const { PI: pi, sin, cos, abs, exp, pow } = Math;
const ease = T.MathUtils.smoothstep;
// The same bicycle, house and lighthouse turn up in Evie's pictures and
// the grown-ups' holiday prints. All of the paper is made locally.
function prints(tex) {
  let seed = 304;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function print(name, draw, w = 384, h = 512) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "#fff1ce";
    g.fillRect(0, 0, w, h);
    g.lineCap = g.lineJoin = "round";
    function line(color, width, ...points) {
      g.beginPath();
      for (let i = 0; i < points.length; i += 2)
        g.lineTo(points[i], points[i + 1]);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
    function circle(x, y, r, color, stroke = 0) {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * pi);
      if (stroke) {
        g.lineWidth = stroke;
        g.strokeStyle = color;
        g.stroke();
      } else {
        g.fillStyle = color;
        g.fill();
      }
    }
    function words(t, x, y, s, color = "#303746") {
      g.font = s + "px Hand, cursive";
      g.fillStyle = color;
      g.fillText(t, x, y);
    }
    draw(g, line, circle, words);
    for (let i = 0; i < w * h * 0.12; i++) {
      g.fillStyle = rnd() < 0.5 ? "#fff6d528" : "#452e151b";
      g.fillRect(rnd() * w, rnd() * h, rnd() * 3, 1.5);
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 2;
    tex[name] = t;
  }
  const red = "#bf3934",
    ink = "#383636",
    teal = "#39776e";
  for (const [index, name] of [
    "ourPlace",
    "bikePrint",
    "kitePrint",
  ].entries()) {
    print(name, (g, line, circle, words) => {
      for (let j = 0; j < 28; j++)
        line(
          "#68a6bf63",
          7,
          13 + rnd() * 40,
          24 + j * 3,
          342 + rnd() * 29,
          12 + j * 3,
        );
      circle(296, 80, 43, "#eaaa34");
      for (let j = 0; j < 11; j++) {
        const a = j * 0.57;
        line(
          "#ea9524",
          6,
          296 + 50 * cos(a),
          80 + 50 * sin(a),
          296 + 63 * cos(a),
          80 + 63 * sin(a),
        );
      }
      for (let j = 0; j < 47; j++)
        line(
          "#52804d91",
          6,
          rnd() * 30,
          402 + rnd() * 34,
          340 + rnd() * 35,
          382 + rnd() * 49,
        );
      if (index === 0) {
        g.fillStyle = "#dea252";
        g.fillRect(77, 264, 227, 133);
        line("#8d5232", 8, 76, 395, 76, 253, 302, 254, 303, 396);
        for (let j = 0; j < 29; j++)
          line(red, 6, 48 + 4 * j, 255 - 4 * j, 346 - j * 5, 260 - j * 4);
        line(ink, 7, 44, 257, 176, 134, 345, 260, 41, 257);
        for (const a of [93, 239]) {
          g.fillStyle = "#80b3b9";
          g.fillRect(a, 288, 46, 57);
          line(ink, 5, a, 288, a + 46, 288, a + 46, 345, a, 345, a, 288);
          line(ink, 4, a + 23, 289, a + 23, 346);
          line(ink, 4, a, 315, a + 46, 315);
        }
        g.fillStyle = teal;
        g.fillRect(163, 301, 55, 99);
        circle(207, 350, 5, "#ffd244");
        words("Our house", 66, 487, 55);
      } else if (index === 1) {
        for (const x of [92, 285]) {
          for (let j = 0; j < 7; j++)
            line(
              "#8f755b",
              2,
              x + 57 * sin(j * 0.45),
              339 + 57 * cos(j * 0.45),
              x - 57 * sin(j * 0.45),
              339 - 57 * cos(j * 0.45),
            );
          circle(x, 339, 61, ink, 12);
          circle(x, 339, 9, "#d79244");
        }
        line(
          red,
          14,
          92,
          339,
          146,
          258,
          187,
          338,
          92,
          339,
          187,
          338,
          247,
          245,
          285,
          339,
        );
        line(red, 10, 141, 249, 187, 300, 244, 246, 231, 204, 260, 192);
        line(ink, 13, 119, 239, 163, 240);
        line(ink, 10, 255, 193, 277, 188);
        circle(187, 338, 17, ink, 6);
        for (let i = 0; i < 3; i++)
          line(
            ["#e89913", red, teal][i],
            4,
            275,
            191,
            306 + i * 7,
            205 + i * 4,
            323,
            198 + i * 7,
          );
        words("My bike", 92, 482, 58, red);
      } else {
        line(
          teal,
          4,
          146,
          271,
          168,
          295,
          184,
          309,
          185,
          335,
          164,
          375,
          173,
          409,
        );
        for (let i = 0; i < 3; i++) {
          const x = [163, 186, 172][i],
            y = 296 + i * 33;
          line(red, 8, x - 16, y - 6, x + 14, y + 6);
          line(red, 7, x - 16, y + 6, x + 14, y - 6);
        }
        g.fillStyle = "#db6042";
        g.beginPath();
        g.moveTo(182, 102);
        g.lineTo(240, 195);
        g.lineTo(146, 276);
        g.lineTo(87, 160);
        g.fill();
        line(ink, 5, 182, 102, 146, 276);
        line(ink, 5, 87, 160, 240, 195);
        words("Evie", 221, 478, 60, teal);
      }
    });
  }
  print(
    "seaside",
    (g, line, circle, words) => {
      const sky = g.createLinearGradient(0, 0, 0, 352);
      sky.addColorStop(0, "#447584");
      sky.addColorStop(0.65, "#f3bc7b");
      sky.addColorStop(0.66, "#689699");
      sky.addColorStop(1, "#1c444d");
      g.fillStyle = sky;
      g.fillRect(0, 0, 640, 352);
      circle(402, 146, 51, "#fff1af");
      for (let i = 0; i < 420; i++) {
        const x = rnd() * 640;
        g.fillStyle = abs(x - 400) < 60 ? "#ffe9ab96" : "#b0d0cd58";
        g.fillRect(x, 234 + rnd() * 120, rnd() * 48, 2);
      }
      for (let i = 0; i < 3; i++) {
        g.fillStyle = ["#8b8873", "#3b6666", "#203d45"][i];
        g.beginPath();
        g.moveTo(0, 352);
        for (let x = 0; x < 640; x += 5)
          g.lineTo(
            x,
            170 + i * 39 + x * 0.19 + 19 * sin(x * 0.023 + i) + rnd() * 7,
          );
        g.lineTo(640, 352);
        g.fill();
      }
      g.fillStyle = "#ffefa9";
      g.fillRect(186, 74, 34, 157);
      for (const y of [108, 173]) {
        g.fillStyle = red;
        g.fillRect(186, y, 34, 31);
      }
      line(ink, 9, 176, 87, 230, 87);
      line(ink, 7, 184, 83, 184, 61, 222, 61, 222, 83);
      line(ink, 11, 178, 60, 202, 46, 228, 60);
      line(ink, 5, 202, 46, 202, 27);
      for (let i = 0; i < 4; i++) {
        const x = 340 + i * 35,
          y = 62 + (i % 3) * 17;
        line(ink, 3, x, y, x + 7, y + 4, x + 15, y - 1);
      }
    },
    640,
    352,
  );
  print("wildflowers", (g, line, circle, words) => {
    for (let i = 0; i < 7; i++) {
      const x = 50 + i * 47,
        y = 72 + rnd() * 164;
      line("#536448", 5, 178, 439, 163 + 0.25 * x, 349, x, y);
      for (let j = 0; j < 7; j++) {
        const a = (2 * pi * j) / 7;
        circle(
          x + 16 * cos(a),
          y + 16 * sin(a),
          11,
          i % 2 ? "#c0543d" : "#e4a43c",
        );
      }
      circle(x, y, 10, "#673a23");
      const u = 116 + 0.38 * x,
        v = 270 + rnd() * 74;
      g.beginPath();
      g.ellipse(u, v, 13, 39, x < 171 ? -0.88 : 0.88, 0, 7);
      g.fillStyle = i % 2 ? "#476958" : "#789354";
      g.fill();
    }
    words("Wildflowers", 62, 471, 53, teal);
  });
  print("pickupSlip", (g, line, circle, words) => {
    g.fillStyle = teal;
    g.fillRect(0, 0, 384, 102);
    words("FIELD TRIP", 30, 77, 61, "#fdf1ce");
    words("Friday", 28, 199, 68);
    words("Pick up", 34, 282, 55);
    words("3:15", 80, 411, 113, red);
    line(red, 5, 53, 438, 299, 424);
  });
  print(
    "bagPatch",
    (g, line, circle, words) => {
      line("#b08a58", 7, 9, 9, 374, 9, 374, 181, 9, 181, 9, 9);
      words("Evie", 51, 141, 134, teal);
    },
    384,
    190,
  );
}
// A rumpled duvet with a rolled-back top, hanging edges and narrow
// stitched channels. Fabric is shaped in real space even along the sides.
function cloth(shapes) {
  const geometry = (nx, ny, point) => {
    const g = new T.PlaneGeometry(1, 1, nx, ny),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (i % (nx + 1)) / nx,
        v = Math.floor(i / (nx + 1)) / ny;
      p.setXYZ(i, ...point(u, v));
    }
    g.computeVertexNormals();
    return g;
  };
  shapes.duvet = geometry(44, 32, (u, v) => {
    const x = (u - 0.5) * 2.38,
      side = ease(abs(x), 0.966, 1.19),
      foot = ease(v, 0.87, 1);
    const hem = 0.118 * sin(3 * x) + 0.065 * cos(6 * x);
    const z = -0.904 + v * 1.973 + hem * pow(1 - v, 3) - 0.073 * foot;
    const folds =
      0.033 * sin(12 * x + 2 * sin(z * 5)) +
      0.015 * cos(21 * x - 7 * z) +
      0.012 * sin(28 * z + 5 * x) +
      0.006 * sin(54 * x + 6 * z);
    const crease =
      0.075 * exp(-pow((v - 0.085) * 24, 2)) -
      0.046 * exp(-pow((v - 0.16) * 27, 2));
    return [
      x - Math.sign(x) * 0.142 * side,
      0.802 + folds + crease - 0.41 * side - 0.365 * foot * (1 - side),
      z,
    ];
  });
  for (const k of [0, 1]) {
    const pillow = new T.BoxGeometry(1, 1, 1, 17, 3, 11),
      p = pillow.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2,
        z = p.getZ(i) * 2,
        y = p.getY(i) * 2;
      const loft = Math.sqrt(Math.max(0, (1 - x * x) * (1 - z * z)));
      const seam = 0.027 + 0.108 * loft;
      const dent = k ? 0.091 * exp(-5 * (x * x + z * z)) : 0;
      p.setXYZ(
        i,
        x * (0.45 - 0.037 * z * z),
        y * seam +
          0.048 * (1 - loft) -
          dent +
          0.012 * sin(x * 16 + z * 6) * loft,
        z * (0.32 - 0.04 * x * x),
      );
    }
    pillow.computeVertexNormals();
    shapes["pillow" + k] = pillow;
  }
  shapes.knit = geometry(16, 12, (u, v) => {
    const x = u - 0.5;
    return [
      x * (0.24 + 0.19 * v) + 0.019 * sin(7 * v),
      -0.99 * v + 0.03 * sin(u * 15) * v,
      0.049 + 0.041 * sin(26 * u + 2 * v) + 0.044 * v,
    ];
  });
  shapes.curtainFold = geometry(48, 10, (u, v) => [
    1.35 * u,
    2.214 - 1.91 * v + 0.014 * cos(56 * u) * v,
    0.052 * sin(56.55 * u) + 0.009 * cos(v * 5 + 8 * u),
  ]);
  shapes.cushion = new RoundedBoxGeometry(1, 1, 1, 1, 0.19);
  shapes.brassLoop = new T.TorusGeometry(0.46, 0.05, 5, 14);
  shapes.plate = new T.LatheGeometry(
    [
      [0, 0.01],
      [0.089, 0.01],
      [0.127, 0.026],
      [0.132, 0.024],
      [0.122, 0.013],
      [0.077, 0.002],
      [0, 0.002],
    ].map((a) => new T.Vector2(...a)),
    24,
  );
  shapes.bowl = new T.LatheGeometry(
    [
      [0, 0.013],
      [0.049, 0.013],
      [0.082, 0.052],
      [0.099, 0.106],
      [0.103, 0.107],
      [0.106, 0.103],
      [0.09, 0.043],
      [0.056, 0.002],
      [0, 0],
    ].map((a) => new T.Vector2(...a)),
    24,
  );
  shapes.basin = new T.LatheGeometry(
    [
      [0, -0.021],
      [0.047, -0.021],
      [0.227, -0.011],
      [0.275, 0.004],
      [0.293, 0.023],
      [0.31, 0.023],
      [0.338, 0.008],
      [0.346, -0.017],
    ].map((a) => new T.Vector2(...a)),
    36,
  );
  shapes.faucetArch = new T.TubeGeometry(
    new T.CatmullRomCurve3(
      [
        [0, 0, 0],
        [0, 0.112, 0],
        [0, 0.174, 0.056],
        [0, 0.174, 0.13],
        [0, 0.139, 0.164],
      ].map((a) => new T.Vector3(...a)),
    ),
    15,
    0.019,
    9,
    false,
  );
}
export function familyAssets(shapes, tex) {
  prints(tex);
  cloth(shapes);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#527972";
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 512; j++) {
    g.fillStyle = "rgba(30,32,28," + (0.054 + 0.054 * sin(j * 1.7)) + ")";
    g.fillRect(0, j, 512, 1);
    g.fillRect(j, 0, 1, 512);
  }
  for (let i = 0; i <= 512; i += 32) {
    g.fillStyle = "#24393767";
    g.fillRect(i, 0, 1, 512);
    g.fillStyle = "#b5ccc255";
    g.fillRect(i + 1, 0, 1, 512);
  }
  g.fillStyle = "#f1dfbd";
  g.fillRect(0, 447, 512, 65);
  for (const i of [54, 59, 100, 104, 438, 444]) {
    g.fillStyle = "#dbcba0";
    g.fillRect(0, i, 512, 2);
  }
  g.fillStyle = "#ae5933";
  g.fillRect(0, 61, 512, 36);
  tex.quilt = new T.CanvasTexture(c);
  tex.quilt.colorSpace = T.SRGBColorSpace;
  tex.quilt.anisotropy = 4;
}

export function livedIn(b, shadow) {
  const walnut = 0x714433,
    oak = 0x9b6644,
    brass = 0xc39a62,
    cream = 0xffedd2;
  const soft = (x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) =>
    b(x, y, z, w, h, d, color, "linen", "cushion", rx, ry, rz);
  const wood = (x, y, z, w, h, d) => b(x, y, z, w, h, d, oak, "veneer");
  const print = (x, y, z, w, h, name, angle = pi, roll = 0) =>
    b(x, y, z, w, h, 1, 0xffffff, name, "plane", 0, angle, roll);
  const peg = (x, y, z, d, h, col) => b(x, y, z, d, h, d, col, "", "pole");
  // Bedroom. The near pillow still has a shallow depression.
  for (const i of [0, 1])
    b(
      -5.055 + i * 0.925,
      0.742,
      -4.34,
      1,
      1,
      1,
      cream,
      "linen",
      "pillow" + i,
      0.19,
      i ? 0.112 : -0.03,
      0,
    );
  b(-4.59, 0, -3.34, 1, 1, 1, 0xffffff, "quilt", "duvet");
  shadow(-4.61, -3.56, 3.48, 3.51, 0.04);
  // A low brass rail, yesterday's cardigan, and a row of keepsakes at the
  // foot of the bed. Nothing projects into the route through the doorway.
  wood(-4.238, 1.711, -0.119, 1.97, 0.124, 0.072);
  wood(-4.235, 1.807, -0.209, 2.079, 0.057, 0.268);
  for (let i = 0; i < 5; i++) {
    const x = -5.04 + 0.402 * i;
    b(x, 1.699, -0.199, 0.029, 0.029, 0.122, brass);
    b(x, 1.704, -0.254, 0.058, 0.076, 0.042, brass, "", "round");
  }
  b(-4.24, 1.69, -0.217, 1.26, 1, 1, 0x497271, "linen", "knit", 0, pi);
  for (const s of [-1, 1])
    soft(
      -4.24 + s * 0.173,
      1.301,
      -0.333,
      0.136,
      0.789,
      0.105,
      0x527873,
      0,
      0,
      0.213 * s,
    );
  soft(-4.247, 1.611, -0.25, 0.42, 0.185, 0.17, 0x4d756d);
  soft(-4.278, 1.651, -0.316, 0.29, 0.07, 0.121, 0x92a495);
  b(-3.746, 2.146, -0.167, 0.495, 0.622, 0.049, walnut, "veneer");
  b(-3.746, 2.146, -0.198, 0.458, 0.584, 0.018, cream);
  print(-3.746, 2.146, -0.211, 0.409, 0.536, "kitePrint");
  for (let i = 0; i < 4; i++)
    b(
      -4.93 + 0.068 * i,
      2.023 - 0.019 * i,
      -0.206,
      0.057,
      0.376 - 0.038 * i,
      0.18,
      [0x9d4931, 0x698178, 0xd9b785, 0x3a515d][i],
      "linen",
    );
  b(-4.379, 1.839, -0.207, 0.83, 0.78, 0.83, 0x56776e, "", "vase");
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4;
    b(
      -4.38 + 0.114 * cos(a),
      2.097 + 0.055 * sin(j),
      -0.22 + 0.095 * sin(a),
      0.123,
      0.32,
      0.055,
      j % 2 ? 0x779353 : 0x455636,
      "",
      "round",
      1.11 * sin(a),
      0,
      -1.13 * cos(a),
    );
  }
  // Paneled closet, set flush with the end wall. The handles
  // stay clear of the walking path and of the bedside table.
  for (const sign of [-1, 1]) {
    const z = -1.423 + sign * 0.484;
    b(-5.881, 1.3, z, 0.086, 2.56, 0.961, 0x909582, "veneer");
    for (const y of [0.722, 1.896]) {
      b(-5.83, y, z, 0.031, 1.065, 0.754, 0x677266, "veneer");
      b(-5.81, y, z, 0.023, 1.005, 0.694, 0x8c927c, "veneer");
    }
    b(-5.777, 1.131, z - sign * 0.352, 0.089, 0.117, 0.047, brass, "", "pole");
    b(-5.736, 1.131, z - sign * 0.352, 0.079, 0.081, 0.08, brass, "", "round");
    b(
      -5.84,
      1.351,
      -1.423 + sign * 1.017,
      0.158,
      2.702,
      0.108,
      0xb0ab8f,
      "veneer",
    );
  }
  b(-5.84, 2.636, -1.423, 0.174, 0.144, 2.174, 0xb5b297, "veneer");
  // A small framed print and a watch on the dresser.
  b(
    -0.768,
    1.154,
    -3.592,
    0.234,
    0.309,
    0.019,
    0x57352a,
    "veneer",
    "box",
    0,
    -1.53,
  );
  print(-0.781, 1.154, -3.592, 0.201, 0.277, "bikePrint", -1.53);
  b(-1.003, 1.009, -3.596, 0.046, 0.014, 0.245, 0x563a25);
  peg(-1.003, 1.019, -3.595, 0.074, 0.016, brass);
  peg(-1.003, 1.029, -3.595, 0.061, 0.006, 0x213f41);
  schoolBag(b);
  shadow(-4.77, 2.47, 0.65, 0.8, 0.565);
  // A half-eaten breakfast on the low table.
  b(
    -3.047,
    0.505,
    2.568,
    0.47,
    0.011,
    0.584,
    0x738586,
    "linen",
    "box",
    0,
    0.09,
  );
  b(-3.059, 0.511, 2.682, 1, 1, 1, cream, "", "plate");
  b(-3.052, 0.51, 2.406, 1, 1, 1, 0x629191, "", "bowl");
  peg(-3.052, 0.556, 2.406, 0.149, 0.009, 0xf4dfb9);
  for (let i = 0; i < 11; i++) {
    const x = -3.052 + sin(2.4 * i) * (0.022 + 0.004 * i),
      z = 2.406 + cos(2.4 * i) * (0.022 + 0.004 * i);
    b(x, 0.564, z, 0.022, 0.019, 0.021, 0xd7a156, "", "round");
  }
  b(-3.002, 0.588, 2.39, 0.021, 0.008, 0.26, 0xb7bcb4, "", "box", 0.42, -0.56);
  for (let i = 0; i < 3; i++) {
    b(
      -3.079 - 0.002 * i,
      0.54 + 0.01 * i,
      2.693,
      0.124 - 0.023 * i,
      0.017,
      0.092 - 0.009 * i,
      [0xa16433, 0xe4af60, 0xbb5337][i],
      "",
      "cushion",
      0,
      0.31,
    );
  }
  for (let j = 0; j < 12; j++)
    b(
      -2.994 + 0.027 * sin(j * 31),
      0.527,
      2.674 + 0.06 * cos(j * 14),
      0.008,
      0.007,
      0.009,
      0xd18f41,
    );
  // Hand-set tile behind the counter.
  for (let i = 0; i < 5; i++)
    b(4.116, 1.005 + i * 0.179, 4.703, 3.462, 0.009, 0.009, 0x697268);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 9; i++)
      b(
        2.531 + i * 0.351 + (j % 2) * 0.175,
        1.095 + j * 0.179,
        4.703,
        0.008,
        0.173,
        0.009,
        0x777d70,
      );
  // Hanging cups, tea towels, kitchen rail and a cutting board.
  wood(4.173, 1.399, 4.599, 0.53, 0.89, 0.043);
  b(4.173, 1.68, 4.558, 0.081, 0.081, 0.02, 0x62432c, "", "round");
  b(3.045, 1.632, 4.468, 1.29, 0.037, 0.045, brass);
  for (let j = 0; j < 3; j++) {
    const x = 2.665 + 0.345 * j,
      col = [0xf8e3c7, 0x537d76, 0xda7839][j];
    b(x, 1.566, 4.454, 0.016, 0.139, 0.018, brass);
    b(x, 1.47, 4.421, 0.119, 0.145, 0.12, col, "", "pole");
    b(x - 0.068, 1.471, 4.414, 0.084, 0.087, 0.08, col, "", "brassLoop");
    peg(x, 1.544, 4.421, 0.112, 0.004, 0x553d2b);
  }
  b(5.264, 0.719, 3.574, 0.62, 0.027, 0.045, brass);
  b(5.23, 0.723, 3.557, 0.785, 0.53, 0.48, 0xf2dcc2, "linen", "knit", 0, pi);
  // A shallow oval basin and a tiled return around the shower.
  b(2, 0.951, -4.294, 1, 1, 0.562, 0xf3eee3, "", "basin");
  peg(2, 0.933, -4.294, 0.044, 0.008, 0x524238);
  b(5.883, 1.181, -4.006, 0.073, 2.177, 1.86, 0xb3c5bf, "tile");
  for (let j = 0; j < 6; j++)
    b(5.842, 0.456 + 0.345 * j, -4.006, 0.01, 0.008, 1.855, 0x8d968b);
  for (let j = 0; j < 5; j++)
    b(5.842, 1.184, -4.747 + j * 0.35, 0.011, 2.164, 0.008, 0x88968e);
  b(5.838, 1.398, -4.007, 0.017, 0.082, 1.856, 0x466961);
  b(5.868, 1.151, -3.072, 0.092, 2.256, 0.052, 0xe3e0cb);
  b(5.728, 1.093, -4.217, 0.259, 0.038, 0.664, 0xc4c3ad);
  for (let j = 0; j < 3; j++) {
    const z = -4.423 + j * 0.18,
      h = 0.204 + 0.033 * j;
    peg(5.728, 1.111 + h * 0.5, z, 0.104, h, [0x5f958b, 0xc9965f, 0xe2ddcc][j]);
    peg(5.728, 1.134 + h, z, 0.059, 0.048, 0x3c3530);
    peg(5.728, 1.185, z, 0.106, 0.071, 0xf6e4bb);
  }
  // Porcelain trim, tile joints, detergent and towels visible in the glass.
  for (let i = 0; i < 5; i++)
    b(2.256, 0.276 * (i + 1), -4.854, 4.35, 0.006, 0.008, 0x59706c);
  for (let i = 0; i < 10; i++)
    b(0.248 + i * 0.44, 0.728, -4.854, 0.007, 1.354, 0.009, 0x59706c);
  for (const x of [1.276, 2.724])
    b(x, 1.825, -4.695, 0.023, 1.242, 0.035, brass);
  for (const y of [1.213, 2.443]) b(2, y, -4.695, 1.459, 0.025, 0.035, brass);
  for (let i = 0; i < 2; i++) {
    const x = 3.545 + 0.48 * i;
    b(
      x,
      1.755,
      -4.673,
      0.438,
      0.095,
      0.111,
      i ? 0xc7884d : 0x68948a,
      "linen",
      "cushion",
    );
    b(
      x,
      1.71,
      -0.148,
      0.417,
      0.874,
      0.105,
      i ? 0xc88147 : 0x537677,
      "linen",
      "cushion",
    );
    b(x, 1.43, -0.21, 0.418, 0.054, 0.017, cream, "linen");
  }
  wood(3.93, 2.237, -0.237, 2.088, 0.066, 0.311);
  for (let j = 0; j < 4; j++)
    soft(
      3.415,
      2.321 + 0.096 * j,
      -0.209,
      0.458,
      0.1,
      0.28,
      j % 2 ? cream : 0x7dada3,
    );
  for (let j = 0; j < 3; j++)
    peg(
      4.139 + j * 0.169,
      2.38,
      -0.231,
      0.122,
      0.221,
      [0xa35739, 0x597375, cream][j],
    );
  for (const s of [-1, 1])
    peg(2 + s * 0.175, 0.929, -4.554, 0.094, 0.03, brass);
  peg(2, 0.954, -4.557, 0.095, 0.082, 0x8c8782);
  b(2, 0.988, -4.555, 1, 1, 1, 0xdddcd3, "", "faucetArch");
  b(2.175, 1.002, -4.554, 0.078, 0.123, 0.078, 0xb4b0a9, "", "pole");
  b(2.175, 1.054, -4.5, 0.047, 0.025, 0.154, 0xbdbab6);
}

// Local placement on the sofa, also used to build the lost-property rows.
export function schoolBag(b) {
  const brass = 0xc39a62;
  const soft = (x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) =>
    b(x, y, z, w, h, d, color, "linen", "cushion", rx, ry, rz);
  const print = (x, y, z, w, h, name, angle = pi, roll = 0) =>
    b(x, y, z, w, h, 1, 0xffffff, name, "plane", 0, angle, roll);
  // Woven bag on the arm of the sofa. A stitched patch, two-way zip
  // and hanging straps pick up the red and cream of the bicycle.
  const red = 0xb63d2a;
  for (const s of [-1, 1]) {
    soft(
      -4.967,
      0.831,
      2.47 + s * 0.153,
      0.12,
      0.46,
      0.052,
      0x762e24,
      s * 0.18,
    );
    soft(
      -4.69,
      0.68,
      2.47 + s * 0.192,
      0.28,
      0.041,
      0.044,
      0x8d3424,
      s * 0.275,
      0.27 * s,
    );
  }
  b(
    -4.823,
    1.079,
    2.47,
    0.174,
    0.137,
    0.13,
    0x703522,
    "",
    "brassLoop",
    0,
    pi / 2,
  );
  soft(-4.811, 0.814, 2.47, 0.236, 0.542, 0.435, red, 0, 0, -0.106);
  soft(-4.771, 0.816, 2.47, 0.033, 0.545, 0.439, 0x642929);
  soft(-4.663, 0.701, 2.47, 0.109, 0.225, 0.353, 0xca5739);
  soft(-4.609, 0.756, 2.47, 0.012, 0.011, 0.293, 0x733424);
  b(-4.599, 0.737, 2.592, 0.017, 0.059, 0.018, brass);
  print(-4.676, 0.921, 2.47, 0.153, 0.071, "bagPatch", pi / 2);
}
