const { PI, sin, cos, abs } = Math;
const wood = 0x927257,
  trim = 0xd4cbb6,
  steel = 0x7c8886,
  iron = 0x333934;

// Local +z points away from the wall. Use the actual open ground, including
// neighboring structures, to handle irregular corner lots and the court.
export function backlots({
  doors,
  blocks,
  pavement,
  chunk,
  flush,
  point,
  part,
  block,
  shadow,
  box,
  tube,
  oval,
  rim,
  flowers,
  border,
  planter,
  picnic,
  washing,
  lantern,
}) {
  let turn, near;
  function clear(x, z, w, d) {
    const [a, b] = point(x, z);
    const h = (turn ? d : w) / 2,
      k = (turn ? w : d) / 2;
    if (a + h > 467 || a - h < -35 || b + k > 467 || b - k < -35) return false;
    return !near.some(
      ([u, v, r, s]) => abs(a - u) < r + h && abs(b - v) < s + k,
    );
  }
  function glass(x, lit, w = 1.52, z = 0.21) {
    box(x, 1.813, z, w + 0.193, 1.492, 0.173, trim);
    part(
      x,
      1.813,
      z + 0.098,
      w,
      1.312,
      0.037,
      lit ? 0xe5b371 : 0x273032,
      "paneLight",
      "yardBox",
    );
    box(x, 1.806, z + 0.134, 0.047, 1.356, 0.041, trim);
    box(x, 1.755, z + 0.135, w, 0.051, 0.043, trim);
    box(x, 1.058, z + 0.063, w + 0.26, 0.075, 0.289, trim);
  }
  function side(id, s, end) {
    const n = id * 13 + (s > 0 ? 3 : 2);
    const u = s * (n % 4 === 0 ? -2.88 : 3.132);
    // Only one side owns the stepping stones. A shallow bed under
    // the opposite sill leaves enough room for a sprint between walls.
    if (s > 0 && id % 3 !== 1 && clear(0, 1.886, 9.762, 0.921)) {
      for (let j = -5; j <= 5; j++) {
        const v = 1.89 + 0.072 * sin(n + j * 5);
        part(
          j * 0.879,
          0.051,
          v,
          0.694,
          0.052,
          0.716,
          0xa6a397,
          "concrete",
          "yardBox",
          0,
          0.09 * cos(3 * j),
        );
      }
    }
    if (clear(s * 1.08, 0.684, 1.65, 0.575)) {
      if (n % 3 === 0) {
        planter(s * 1.36, 0.548, 0.454, 0xcead9b);
        planter(s * 0.752, 0.596, 0.34, 0xbbb49b);
      } else {
        shadow(s * 1.08, 0.681, 2.72, 1.91);
        for (let j = -1; j <= 1; j++) {
          const w = 1.03 + 0.23 * sin(n + j * 4);
          for (const a of [0.057, 1.4])
            part(
              s * 1.02 + j * 0.478,
              0.32,
              0.647,
              w,
              0.791,
              1,
              0xb7af8b,
              "leaves",
              "flowers",
              0.08,
              a + j,
            );
        }
      }
    }
    box(s * 4.722, 1.576, 0.102, 0.108, 3.16, 0.128, 0xbab5a3);
    box(s * 4.722, 0.149, 0.284, 0.113, 0.114, 0.418, 0x958f85);
    if (!end) glass(s * 1.05, n % 6 === 0, 1.19, 0.099);
    // Stagger the fittings in the two halves of the alley. Keep
    // a clear line through the middle between facing houses.
    if (!end && clear(-u, 0.769, 1.95, 0.714)) {
      if (n % 4 === 1) {
        // Logs and a rake stowed under the eaves.
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 4 - j; i++) {
            const a = -u + (i - 1.5 + j * 0.5) * 0.233,
              y = 0.159 + j * 0.201;
            tube(a, y, 0.46, 0.23, 0.739, 0x594538, PI / 2);
            tube(a, y, 0.832, 0.176, 0.013, 0xae845c, PI / 2);
          }
        box(-u + 0.628, 0.868, 0.32, 0.041, 1.638, 0.043, wood, -0.196);
        box(-u + 0.628, 0.154, 0.464, 0.45, 0.054, 0.055, steel);
        for (let j = -3; j <= 3; j++)
          box(
            -u + 0.628 + j * 0.064,
            0.107,
            0.507,
            0.014,
            0.113,
            0.019,
            iron,
            -0.52,
          );
        shadow(-u, 0.5, 2.132, 1.669);
        block(-u, 0.46, 0.944, 0.721);
      } else if (n % 2 === 0) {
        border(-u, 0.592, 3, false, n % 4 === 0 ? 0xeab389 : 0xbdc4bb, n);
      } else {
        block(-u, 0.211, 0.416, 0.28);
        box(-u, 1.31, 0.162, 0.451, 0.644, 0.179, 0x6a7374);
        tube(-u, 1.369, 0.276, 0.305, 0.214, 0x484743, PI / 2);
        tube(-u, 1.369, 0.389, 0.24, 0.018, 0xc2b694, PI / 2);
        box(-u, 1.379, 0.41, 0.136, 0.019, 0.014, iron, 0, 0, -0.616);
        box(-u, 0.531, 0.152, 0.065, 0.995, 0.073, steel);
      }
    }
    if (!clear(u, 0.851, 1.86, 0.97)) return;
    if (n % 3 === 0) {
      // Heat pump on a slab, with grille, conduit and a disconnect box.
      box(u, 0.11, 0.59, 1.1, 0.134, 0.97, 0x97948a);
      box(u, 0.548, 0.591, 0.883, 0.774, 0.789, 0x737671);
      box(u, 0.532, 0.992, 0.764, 0.585, 0.024, iron);
      for (let j = -3; j <= 3; j++)
        box(u, 0.54 + j * 0.072, 1.013, 0.762, 0.019, 0.041, steel);
      tube(u, 0.938, 0.59, 0.697, 0.037, iron);
      rim(u, 0.965, 0.59, 0.59, steel);
      for (let k = 0; k < 4; k++)
        box(u, 0.968, 0.59, 0.029, 0.012, 0.65, steel, 0, (k * PI) / 4);
      box(u + 0.224, 1.171, 0.102, 0.044, 0.737, 0.057, steel);
      box(u + 0.224, 1.511, 0.133, 0.219, 0.312, 0.139, 0x887f70);
      shadow(u, 0.663, 2.7, 2.27);
      block(u, 0.59, 0.9, 0.827);
    } else if (n % 3 === 1) {
      const hose = 0x456052;
      box(u, 1.108, 0.196, 0.407, 0.085, 0.301, iron);
      for (let k = 0; k < 4; k++)
        rim(u, 0.813, 0.122 + k * 0.048, 0.603 + 0.034 * cos(k * 4), hose, 0);
      box(u - 0.315, 0.444, 0.252, 0.044, 0.819, 0.048, hose, 0, 0, -0.14);
      tube(u + 0.49, 0.617, 0.177, 0.056, 0.317, 0xb4966a, PI / 2);
      box(u + 0.49, 0.685, 0.243, 0.147, 0.033, 0.072, 0x883524);
      tube(u + 0.493, 0.215, 0.498, 0.351, 0.345, steel);
      tube(u + 0.493, 0.39, 0.498, 0.309, 0.013, iron);
      rim(u + 0.493, 0.354, 0.498, 0.362, steel, 0);
      shadow(u + 0.493, 0.498, 0.991, 1.05);
    } else {
      border(u, 0.55, 3, false, 0xc7c1aa, n);
      for (const j of [-1, 0, 1])
        box(u + j * 0.494, 1.19, 0.167, 0.043, 2.202, 0.058, wood);
      for (let i = 0; i < 6; i++)
        box(u, 1.12 + i * 0.207, 0.188, 1.241, 0.044, 0.049, wood);
      for (let i = 0; i < 4; i++)
        flowers(
          u + 0.287 * sin(4 * i),
          0.46 + i * 0.321,
          0.259,
          0.72,
          0xb6bda0,
          0.19,
        );
    }
  }
  function kitchen(id, x) {
    block(x, 0.257, 1.192, 0.295);
    box(x, 1.247, 0.185, 1.222, 2.332, 0.16, trim);
    box(x, 1.229, 0.281, 1.032, 2.174, 0.059, id % 2 ? 0x475956 : 0x795243);
    box(x, 1.75, 0.314, 0.851, 0.947, 0.025, trim);
    part(
      x,
      1.756,
      0.333,
      0.742,
      0.83,
      0.019,
      id % 5 === 0 ? 0xffcd85 : 0x222321,
      "paneLight",
      "yardBox",
    );
    box(x, 1.742, 0.356, 0.771, 0.041, 0.025, trim);
    box(x, 1.749, 0.356, 0.038, 0.839, 0.025, trim);
    box(x, 0.749, 0.325, 0.781, 0.728, 0.031, 0x47433b);
    oval(x + 0.394, 1.116, 0.388, 0.091, 0.091, 0.097, 0xc79351);
    box(x, 2.507, 0.444, 1.754, 0.087, 0.878, 0x59554a, 0.159);
    box(x, 0.149, 0.662, 1.641, 0.211, 0.998, 0x8e877b);
    box(x, 0.263, 0.692, 0.831, 0.026, 0.529, 0x604531);
    box(x, 0.092, 1.326, 1.461, 0.123, 0.349, 0xa19a8b);
    shadow(x, 1.05, 3.86, 3.43);
    box(x - 0.827, 1.911, 0.243, 0.143, 0.276, 0.216, iron);
    part(
      x - 0.827,
      1.933,
      0.284,
      0.153,
      0.168,
      0.168,
      0xffd19c,
      "porchGlass",
      "yardBox",
    );
    part(x - 0.827, 1.933, 0.4, 1.59, 1.59, 1, 0xffac54, "porchGlow", "plane");
    part(
      x - 0.712,
      0.28,
      1.299,
      3.8,
      3.73,
      1,
      0xffbd78,
      "porchGlow",
      "plane",
      -PI / 2,
    );
  }
  function shed(x, z, c) {
    block(x, z, 2.78, 2.195);
    shadow(x, z, 6.53, 5.85);
    part(x, 1.068, z, 2.78, 2.077, 2.195, c, "siding", "yardBox");
    for (const s of [-1, 1]) {
      part(
        x,
        2.092,
        z + s * 1.094,
        2.78,
        0.61,
        1,
        c,
        "siding",
        "tri",
        0,
        s < 0 ? PI : 0,
      );
      part(
        x + s * 0.741,
        2.408,
        z,
        1.702,
        0.122,
        2.573,
        0x4b423b,
        "roof",
        "yardBox",
        0,
        0,
        -s * 0.421,
      );
      box(x + s * 1.329, 1.05, z + 1.113, 0.108, 2.093, 0.098, trim);
      box(x + s * 0.361, 1.01, z + 1.13, 0.69, 1.895, 0.091, wood);
      box(x + s * 0.716, 1.04, z + 1.172, 0.086, 2.027, 0.102, trim);
      box(
        x + s * 0.357,
        1.034,
        z + 1.199,
        0.077,
        1.853,
        0.044,
        trim,
        0,
        0,
        s * 0.348,
      );
      box(x + s * 0.084, 1.018, z + 1.222, 0.089, 0.142, 0.087, iron);
    }
    for (let i = 0; i < 3; i++)
      box(x, 0.178 + i * 0.867, z + 1.202, 1.427, 0.1, 0.06, trim);
    // A small, high window faces the house.
    box(x, 1.543, z - 1.113, 1.201, 0.741, 0.121, trim);
    box(x, 1.543, z - 1.187, 1.068, 0.616, 0.03, 0x222725);
    box(x, 1.534, z - 1.211, 0.04, 0.674, 0.03, trim);
    box(x, 1.534, z - 1.211, 1.125, 0.04, 0.03, trim);
    box(x, 1.028, z + 1.188, 0.05, 1.902, 0.04, iron);
    box(x, 1.021, z + 1.272, 0.377, 0.071, 0.044, steel);
    box(x + 0.081, 0.929, z + 1.275, 0.121, 0.154, 0.058, 0xb38b50);
  }
  function bench(x, z) {
    for (const s of [-1, 1]) {
      box(x + s * 0.711, 0.29, z, 0.118, 0.531, 0.476, iron);
      box(x + s * 0.711, 0.729, z - 0.254, 0.074, 0.748, 0.072, iron, -0.142);
    }
    for (let i = -1; i <= 1; i++) {
      box(x, 0.557, z + i * 0.174, 1.976, 0.062, 0.157, wood);
      box(
        x,
        0.868 + i * 0.139,
        z - 0.203 - i * 0.018,
        1.997,
        0.122,
        0.052,
        wood,
        -0.142,
      );
    }
    block(x, z, 1.896, 0.554);
    shadow(x, z, 4.42, 1.823);
  }
  function grill(x, z) {
    oval(x, 0.799, z, 0.783, 0.533, 0.782, iron);
    tube(x, 0.86, z, 0.811, 0.047, steel);
    box(x, 1.119, z, 0.231, 0.054, 0.082, wood);
    for (const s of [-1, 1]) {
      box(x + 0.092 * s, 1.083, z, 0.023, 0.084, 0.036, steel);
      box(
        x + 0.247 * s,
        0.397,
        z - 0.163,
        0.036,
        0.612,
        0.038,
        steel,
        0,
        0,
        s * 0.232,
      );
      tube(x + 0.317 * s, 0.146, z - 0.201, 0.203, 0.067, iron, 0, PI / 2);
    }
    box(x, 0.365, z + 0.212, 0.043, 0.65, 0.042, steel, 0.248);
    block(x, z, 0.656, 0.677);
    shadow(x, z, 1.982, 1.951);
  }
  function rear(id) {
    const c = [0xfed8ba, 0xcdc4ea, 0xf6b779, 0xe8ebd0][id % 4];
    const x = sin(id * 611) * 1.45;
    for (const s of [-1, 1]) {
      glass(s * 4.455, (id + s + 1) % 4 === 0);
      box(s * 6.86, 1.638, 0.131, 0.117, 3.253, 0.119, trim);
      if (clear(s * 4.46, 0.721, 3.063, 0.667))
        border(s * 4.46, 0.712, 4, false, c, id + s);
    }
    if (clear(x, 1.121, 2.4, 1.408)) {
      kitchen(id, x);
      if (clear(x, 3.767, 1.002, 4.39)) {
        for (let j = 0; j < 5; j++)
          box(
            x + 0.035 * sin(j * 8),
            0.055,
            1.952 + j * 0.81,
            0.773,
            0.067,
            0.699,
            0x9c988c,
            0,
            0.08 * cos(j * 6),
          );
      }
    }
    const s = id % 2 ? -1 : 1;
    if (clear(-s * 3.88, 3.66, 3.51, 3.294)) {
      const u = -s * 3.88;
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          part(
            u + a * 0.864,
            0.051,
            3.65 + b * 0.804,
            1.712,
            0.05,
            1.591,
            0xb8aa9c,
            "concrete",
            "yardBox",
          );
      if (id % 5 === 2 || id === 0) picnic(u, 3.61, wood);
      else {
        bench(u, 2.822);
        if (id % 3 === 1) grill(u + 0.846, 4.488);
        else planter(u - 1.264, 2.609, 0.54, c);
      }
    }
    if (clear(s * 3.848, 4.136, 3.606, 4.12)) {
      const u = s * 3.848;
      switch (id % 5) {
        case 0:
        case 3:
          shed(u, 4.28, id % 2 ? 0x737b70 : 0x80564a);
          break;
        case 1:
          washing(u, 4.33, 0x718685);
          break;
        case 2:
          for (const k of [-1, 1])
            border(u + k * 0.71, 4.02, 5, true, k > 0 ? c : 0xadc184, id + k);
          lantern(u, 5.956);
          break;
        default:
          grill(u, 3.13);
          bench(u, 4.96);
      }
    }
    // At the far boundary, stagger the planting and leave a walkable
    // gap all the way along the back. Offset the posts from the fence.
    for (const k of [-1, 1]) {
      const u = (5.191 + 0.396 * cos(id * 57 + k)) * k;
      if (!clear(u, 7.697, 2.271, 2.108)) continue;
      if ((id + k) % 4 === 0) {
        border(u, 7.769, 3, false, 0xc1bc94, id + k);
        continue;
      }
      const h = 2.17 + 0.516 * sin(id * 32 + k);
      for (let j = 0; j < 4; j++)
        part(
          u,
          h * 0.45,
          7.712,
          h * 0.89,
          h,
          1,
          j % 2 ? 0x9f9c78 : 0x87946d,
          "leaves",
          "flowers",
          0.04,
          j * 0.807,
        );
      part(
        u + 0.467 * k,
        0.364,
        7.36,
        1.664,
        1.22,
        1,
        0xa79973,
        "leaves",
        "flowers",
        0.119,
        0.15,
      );
      shadow(u, 7.694, 4.36, 4.61);
      block(u, 7.712, 0.813, 0.909);
    }
  }
  // A corner lot can back onto the side of its neighbor. Reserve
  // walking room along the rear walls before placing either garden.
  const passages = doors.map(({ a, b, angle }) => {
    const side = abs(sin(angle)) > 0.5;
    return [
      a - 11.72 * sin(angle),
      b - 11.72 * cos(angle),
      side ? 0.51 : 7.45,
      side ? 7.45 : 0.51,
    ];
  });
  for (const [id, d] of doors.entries()) {
    const { a, b, angle } = d;
    // A short list keeps the one-time clearance tests local.
    near = blocks.filter(
      ([u, v, w, h]) => abs(u - a) < w + 22 && abs(v - b) < h + 22,
    );
    for (const path of passages) {
      if (
        path !== passages[id] &&
        abs(path[0] - a) < 30 &&
        abs(path[1] - b) < 30
      )
        near.push(path);
    }
    for (const [u, v, w, h] of pavement)
      if (abs(u - a) < w + 22 && abs(v - b) < h + 22)
        near.push([u, v, w + 0.4, h + 0.4]);
    for (const s of [-1, 1]) {
      chunk(
        a + s * 7 * cos(angle) - 5 * sin(angle),
        b - s * 7 * sin(angle) - 5 * cos(angle),
        angle + (s * PI) / 2,
        true,
      );
      turn = abs(cos(angle)) > 0.5;
      side(id, s, d.endSide === s);
      flush();
    }
    chunk(a - 10 * sin(angle), b - 10 * cos(angle), angle + PI, true);
    turn = abs(sin(angle)) > 0.5;
    rear(id);
    flush();
  }
}
