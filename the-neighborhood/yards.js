import { backlots } from "./backlots.js?v=34";
import * as T from "./three.js";

const { sin, cos, PI } = Math;
const cream = 0xdfd7bc,
  red = 0xb43726,
  faded = 0x638986,
  iron = 0x393939,
  timber = 0x976845,
  steel = 0xa9aca3,
  soil = 0x4b392c;

// One alpha-tested spray per pair of planes. The leaves and the little
// clusters of flowers share a texture, with a different tint per garden.
function borderTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  let n = 148;
  const random = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  function leaf(x, y, dx, dy, w, l) {
    const fill = ctx.createLinearGradient(x, y, x + dx, y + dy);
    fill.addColorStop(0, "#182016");
    fill.addColorStop(1, "hsl(" + (67 + random() * 34) + ",34%," + l + "%)");
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.46 - w, y + dy * 0.9, x + dx, y + dy);
    ctx.quadraticCurveTo(x + dx * 0.4 + w, y + dy * 0.65, x, y);
    ctx.fill();
    ctx.strokeStyle = "#d6df9038";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.46, y + dy * 0.76, x + dx, y + dy);
    ctx.stroke();
  }
  for (let i = 0; i < 185; i++) {
    const x = 86 + random() * 210,
      dx = (random() - 0.5) * 153;
    leaf(
      x,
      256,
      dx,
      -44 - random() * (145 - Math.abs(dx)),
      8 + random() * 34,
      22 + random() * 28,
    );
  }
  for (let i = 0; i < 10; i++) {
    const x = 45 + i * 31 + random() * 23,
      y = 31 + random() * 98;
    ctx.strokeStyle = "#546630";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x * 0.7 + 61, 248);
    ctx.stroke();
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        r = 4 * Math.sqrt(j);
      const px = x + r * cos(a),
        py = y + r * sin(a);
      ctx.fillStyle = "hsl(42,19%," + (75 - 16 * sin(a) + random() * 10) + "%)";
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(px + cos(k * 1.57) * 3, py + sin(k * 1.57) * 3, 3.7, 0, PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ab7f41";
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
  }
  for (let i = 0; i < 80; i++)
    leaf(
      73 + random() * 234,
      256,
      (random() - 0.5) * 136,
      -15 - random() * 90,
      16 + random() * 20,
      26 + random() * 22,
    );
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Painted slat chairs. A chair can change its bearing, but its seat,
// collision footprint and shadow never leave the same patch of lawn.
function gardenChairs(world, geometry, lightMaterial) {
  const chairs = [],
    boards = [],
    obj = new T.Object3D(),
    matrix = new T.Matrix4();
  function board(x, y, z, w, h, d, angle = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(angle, 0, 0);
    obj.updateMatrix();
    boards.push(obj.matrix.clone());
  }
  for (const s of [-1, 1]) {
    board(s * 0.264, 0.302, 0.204, 0.055, 0.61, 0.06);
    board(s * 0.264, 0.457, -0.219, 0.055, 0.93, 0.055, -0.139);
    board(s * 0.264, 0.61, 0, 0.095, 0.043, 0.606);
    board(s * 0.264, 0.359, 0, 0.044, 0.069, 0.539);
  }
  for (let i = -2; i <= 2; i++) {
    board(i * 0.1, 0.691, -0.236, 0.089, 0.61 - i * i * 0.017, 0.033, -0.139);
    board(0, 0.407, i * 0.096, 0.5, 0.038, 0.085);
  }
  board(0, 0.822, -0.288, 0.556, 0.065, 0.037, -0.139);
  const mat = new T.MeshLambertMaterial();
  mat.onBeforeCompile = lightMaterial;
  const mesh = new T.InstancedMesh(geometry, mat, boards.length * 32);
  mesh.frustumCulled = false;
  mesh.count = 0;
  world.add(mesh);
  function add([x, z], a, s, c) {
    chairs.push({ x, z, a, s, c: new T.Color(c), angle: a });
  }
  function reset() {
    for (const chair of chairs) {
      chair.angle = chair.a;
      chair.seen = chair.turned = false;
    }
    dirty = true;
  }
  let dirty = true,
    near = [],
    lastX = Infinity,
    lastZ = Infinity;
  function update(hidden, x, z, yaw, awake) {
    mesh.visible = !hidden;
    if (hidden) return;
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) > 3) {
      lastX = x;
      lastZ = z;
      near = chairs.filter((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < 43 ** 2);
      dirty = true;
    }
    if (awake)
      for (const c of near) {
        if (c.turned) continue;
        const dx = x - c.x,
          dz = z - c.z,
          range = Math.hypot(dx, dz);
        if (range < 1.3 || range > 13) continue;
        const facing = (dx * sin(yaw) + dz * cos(yaw)) / range;
        if (facing > 0.82) c.seen = true;
        // Leave the whole seat well behind the player before turning it.
        if (
          c.seen &&
          facing < -0.56 &&
          dx * sin(c.a) + dz * cos(c.a) < 0.38 * range
        ) {
          c.angle = Math.atan2(dx, dz);
          c.turned = dirty = true;
        }
      }
    if (!dirty) return;
    dirty = false;
    mesh.count = 0;
    if (!near.length) return;
    for (const c of near) {
      obj.position.set(c.x, 0.045, c.z);
      obj.rotation.set(0, c.angle, 0);
      obj.scale.setScalar(c.s);
      obj.updateMatrix();
      for (const b of boards) {
        mesh.setMatrixAt(mesh.count, matrix.multiplyMatrices(obj.matrix, b));
        mesh.setColorAt(mesh.count++, c.c);
      }
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return { add, reset, update };
}

export function gardens({
  part,
  point,
  shadow,
  block,
  shapes,
  mats,
  lightMaterial,
  world,
}) {
  // Reuse the street's material batches and frustum tests. Keep the
  // smaller fittings local even on long unobstructed sight lines.
  for (const [name, shape] of Object.entries({
    yardBox: new T.BoxGeometry(),
    yardTube: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    yardRound: new T.SphereGeometry(0.5, 10, 6),
    yardRim: new T.TorusGeometry(0.466, 0.034, 5, 20),
    flowers: new T.PlaneGeometry(),
  })) {
    shape.userData.range = 43;
    shapes[name] = shape;
  }
  mats.border = new T.MeshLambertMaterial({
    map: borderTexture(),
    side: T.DoubleSide,
    alphaTest: 0.35,
  });
  mats.border.onBeforeCompile = lightMaterial;
  const chairs = gardenChairs(world, shapes.yardBox, lightMaterial);
  const box = (x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) =>
    part(x, y, z, w, h, d, c, "", "yardBox", rx, ry, rz);
  const tube = (x, y, z, w, h, c, rx = 0, rz = 0) =>
    part(x, y, z, w, h, w, c, "", "yardTube", rx, 0, rz);
  const oval = (x, y, z, w, h, d, c) =>
    part(x, y, z, w, h, d, c, "", "yardRound");
  const rim = (x, y, z, d, c, rx = PI / 2, ry = 0) =>
    part(x, y, z, d, d, d, c, "", "yardRim", rx, ry);
  function flowers(x, y, z, size, c, a) {
    for (const r of [a, a + PI * 0.49])
      part(
        x,
        y + 0.31 * size,
        z,
        size,
        0.65 * size,
        1,
        c,
        "border",
        "flowers",
        0,
        r,
      );
  }
  function planter(x, z, size, c) {
    tube(x, 0.045 + size * 0.37, z, size * 0.84, size * 0.74, 0x99513a);
    tube(x, 0.045 + size * 0.71, z, size, size * 0.18, 0xb86d4b);
    tube(x, 0.045 + size * 0.81, z, size * 0.85, 0.014, soil);
    flowers(x, 0.045 + size * 0.77, z, size * 1.55, c, 0.39);
    shadow(x, z, size * 2.4, size * 2.4);
  }
  function border(x, z, n, along, c, seed) {
    const len = n * 0.66,
      dx = along ? 0 : 1,
      dz = 1 - dx;
    box(x, 0.058, z, dx ? len : 0.61, 0.037, dx ? 0.61 : len, soil);
    for (const s of [-1, 1]) {
      box(
        x + s * dz * 0.31,
        0.109,
        z + s * dx * 0.31,
        dx ? len : 0.085,
        0.134,
        dx ? 0.085 : len,
        0x88674c,
      );
      box(
        x + (s * dx * len) / 2,
        0.109,
        z + (s * dz * len) / 2,
        dx ? 0.085 : 0.71,
        0.134,
        dx ? 0.71 : 0.085,
        0x76523c,
      );
    }
    for (let j = 0; j < n; j++) {
      const t = (j - (n - 1) / 2) * 0.66;
      flowers(
        x + dx * t,
        0.077,
        z + dz * t,
        1 + 0.17 * cos(j * 8 + seed),
        c,
        j * 3.86 + seed,
      );
    }
    shadow(x, z, dx ? len * 1.7 : 1.96, dx ? 1.96 : len * 1.7);
  }
  function lantern(x, z) {
    tube(x, 0.28, z, 0.041, 0.49, iron);
    tube(x, 0.54, z, 0.126, 0.122, iron);
    part(x, 0.546, z, 0.128, 0.085, 0.128, 0xffdb95, "lit", "yardTube");
    tube(x, 0.61, z, 0.178, 0.036, iron);
    part(x, 0.081, z, 1.34, 1.421, 1, 0xe6ab61, "glow", "plane", -PI / 2);
    part(x, 0.55, z, 0.515, 0.515, 1, 0xf8a859, "glow", "plane");
  }
  function ball(x, z, r = 0.141) {
    oval(x, 0.045 + r, z, r * 2, r * 2, r * 2, r < 0.14 ? 0xb73623 : 0xb45025);
    for (const [rx, ry] of [
      [0, 0],
      [PI / 2, 0],
      [0, PI / 2],
    ])
      rim(x, 0.045 + r, z, r * 2.02, 0x4f2d21, rx, ry);
    shadow(x, z, r * 4, r * 4);
  }
  function cup(x, y, z, c) {
    tube(x, y + 0.055, z, 0.105, 0.11, c);
    tube(x, y + 0.111, z, 0.089, 0.002, 0x412719);
    rim(x + 0.057, y + 0.055, z, 0.071, c, 0);
  }
  function tea(x, z, angle, small) {
    const h = small ? 0.566 : 0.767;
    tube(x, h - 0.027, z, 0.94, 0.054, cream);
    tube(x, h - 0.08, z, 0.856, 0.061, faded);
    tube(x, h / 2, z, 0.104, h - 0.094, cream);
    tube(x, 0.076, z, 0.529, 0.06, cream);
    for (const s of [-1, 1]) {
      const size = small ? 0.745 : 1;
      const a = s * (0.85 + 0.07 * s),
        b = s * 0.197;
      chairs.add(
        point(x + a, z + b),
        angle - s * 1.77 + (s === 1 ? 0.24 : 0),
        size,
        s === 1 ? red : cream,
      );
      block(x + a, z + b, 0.49 * size, 0.49 * size);
      shadow(x + a, z + b, 1.66 * size, 1.66 * size);
      tube(x + s * 0.28, h + 0.009, z + s * 0.064, 0.187, 0.016, 0xc8bba2);
      cup(x + s * 0.28, h + 0.017, z + s * 0.064, s === 1 ? red : faded);
    }
    oval(x, h + 0.114, z - 0.135, 0.196, 0.192, 0.196, cream);
    rim(x - 0.113, h + 0.123, z - 0.135, 0.137, cream, 0);
    tube(x + 0.109, h + 0.148, z - 0.135, 0.049, 0.145, cream, 0, -0.72);
    tube(x, h + 0.209, z - 0.135, 0.131, 0.025, red);
    tube(x, h + 0.235, z - 0.135, 0.039, 0.037, iron);
    block(x, z, 0.71, 0.7);
    shadow(x, z, 2.13, 1.68);
  }
  function mower(x, z, c) {
    // The cut and its two wheel tracks stop at the mower.
    for (const s of [-1, 1]) {
      part(
        x + s * 0.307,
        0.072,
        z - 1.596,
        0.111,
        2.723,
        1,
        0x382e1c,
        "shade",
        "plane",
        -PI / 2,
      );
    }
    part(
      x,
      0.065,
      z - 1.536,
      0.584,
      2.496,
      1,
      0x433d21,
      "glow",
      "plane",
      -PI / 2,
    );
    oval(x, 0.228, z, 0.693, 0.125, 0.821, c);
    box(x, 0.233, z, 0.513, 0.104, 0.641, c);
    tube(x, 0.297, z, 0.422, 0.097, iron);
    tube(x, 0.392, z, 0.354, 0.121, c);
    tube(x, 0.459, z, 0.279, 0.027, iron);
    for (let i = -2; i <= 2; i++)
      box(x, 0.477, z + i * 0.04, 0.187, 0.013, 0.017, 0x181817);
    box(x + 0.211, 0.36, z - 0.046, 0.134, 0.154, 0.221, iron);
    tube(x + 0.214, 0.454, z, 0.079, 0.054, red);
    box(x, 0.282, z - 0.488, 0.429, 0.285, 0.407, 0x565543, 0.152);
    for (const s of [-1, 1]) {
      box(x + s * 0.233, 0.637, z - 0.641, 0.029, 1.064, 0.029, steel, -0.808);
      for (const t of [-1, 1]) {
        tube(x + s * 0.309, 0.154, z + t * 0.262, 0.22, 0.076, iron, 0, PI / 2);
        tube(
          x + s * 0.349,
          0.154,
          z + t * 0.262,
          0.124,
          0.014,
          cream,
          0,
          PI / 2,
        );
      }
    }
    tube(x, 1.005, z - 1.024, 0.048, 0.522, iron, 0, PI / 2);
    block(x, z - 0.235, 0.634, 1.17);
    shadow(x, z - 0.14, 1.69, 2.04);
  }
  function kennel(x, z, c) {
    block(x, z, 1.29, 1.15);
    shadow(x, z, 2.97, 2.96);
    box(x, 0.344, z, 1.266, 0.603, 1.172, c);
    box(x, 0.659, z, 1.25, 0.121, 1.16, c);
    box(x, 0.835, z, 0.771, 0.331, 1.16, c);
    box(x, 1.015, z, 0.287, 0.093, 1.16, c);
    for (const s of [-1, 1]) {
      box(
        x + s * 0.36,
        0.893,
        z,
        0.91,
        0.093,
        1.45,
        0x534940,
        0,
        0,
        -s * 0.568,
      );
      box(
        x + s * 0.36,
        0.893,
        z + 0.725,
        0.91,
        0.109,
        0.061,
        cream,
        0,
        0,
        -s * 0.568,
      );
      box(x + s * 0.579, 0.357, z + 0.6, 0.074, 0.61, 0.053, cream);
      box(x + s * 0.242, 0.255, z + 0.601, 0.063, 0.414, 0.049, cream);
    }
    tube(x, 0.45, z + 0.6, 0.546, 0.046, cream, PI / 2);
    tube(x, 0.45, z + 0.626, 0.431, 0.023, 0x120e0b, PI / 2);
    box(x, 0.252, z + 0.61, 0.431, 0.411, 0.056, 0x120e0b);
    box(x, 0.85, z + 0.594, 0.375, 0.143, 0.044, timber);
    // A collar hangs on the nail. The bowl is still full.
    tube(x - 0.412, 0.424, z + 0.619, 0.038, 0.08, iron, PI / 2);
    rim(x - 0.412, 0.311, z + 0.655, 0.233, red, 0);
    tube(x - 0.412, 0.181, z + 0.66, 0.046, 0.013, 0xdfb35e, PI / 2);
    tube(x + 0.537, 0.115, z + 0.953, 0.314, 0.139, red);
    tube(x + 0.537, 0.186, z + 0.953, 0.268, 0.011, 0x5d5143);
    shadow(x + 0.537, z + 0.953, 0.682, 0.654);
  }
  function wagon(x, z, c) {
    box(x, 0.293, z, 0.551, 0.111, 1.049, c);
    for (const s of [-1, 1]) {
      box(x + s * 0.26, 0.425, z, 0.039, 0.225, 1.043, c);
      box(x, 0.425, z + s * 0.507, 0.535, 0.225, 0.044, c);
      box(x + s * 0.282, 0.461, z, 0.012, 0.033, 0.878, cream);
      for (const k of [-1, 1]) {
        tube(
          x + s * 0.256,
          0.162,
          z + k * 0.358,
          0.239,
          0.079,
          iron,
          0,
          PI / 2,
        );
        tube(
          x + s * 0.296,
          0.162,
          z + k * 0.358,
          0.144,
          0.012,
          cream,
          0,
          PI / 2,
        );
        tube(x + s * 0.31, 0.162, z + k * 0.358, 0.065, 0.023, c, 0, PI / 2);
      }
    }
    tube(x, 0.218, z + 0.449, 0.068, 0.187, iron, PI / 2);
    tube(x, 0.614, z + 0.754, 0.041, 0.924, iron, 0.493);
    rim(x, 1.096, z + 1.018, 0.216, iron, 0.493);
    oval(x - 0.049, 0.522, z - 0.232, 0.36, 0.36, 0.36, cream);
    box(x + 0.017, 0.467, z + 0.133, 0.309, 0.216, 0.243, faded, 0, 0.11);
    box(x + 0.017, 0.57, z + 0.133, 0.323, 0.039, 0.255, cream, 0, 0.11);
    shadow(x, z, 1.42, 2.33);
    block(x, z, 0.512, 1.007);
  }
  function sandpit(x, z) {
    const sand = 0xc1a476;
    box(x, 0.104, z, 1.89, 0.118, 1.82, sand);
    for (const s of [-1, 1]) {
      box(x + s * 0.958, 0.149, z, 0.079, 0.211, 1.967, timber);
      box(x, 0.149, z + s * 0.941, 1.846, 0.211, 0.079, timber);
      box(x + s * 0.951, 0.257, z, 0.185, 0.037, 1.997, 0xc9925b);
    }
    oval(x + 0.327, 0.167, z + 0.22, 0.938, 0.423, 0.885, sand);
    for (const s of [-1, 1]) {
      tube(x + s * 0.172 + 0.327, 0.341, z + 0.23, 0.261, 0.351, sand);
      tube(x + s * 0.172 + 0.327, 0.532, z + 0.23, 0.226, 0.069, sand);
    }
    tube(x - 0.474, 0.296, z - 0.317, 0.257, 0.263, red);
    tube(x - 0.474, 0.43, z - 0.317, 0.227, 0.018, 0x5b271b);
    rim(x - 0.474, 0.376, z - 0.317, 0.275, cream, 0);
    box(x - 0.456, 0.266, z + 0.522, 0.151, 0.203, 0.047, faded, 0, 0, -0.44);
    box(x - 0.355, 0.494, z + 0.522, 0.041, 0.313, 0.039, timber, 0, 0, -0.44);
    rim(x - 0.272, 0.665, z + 0.522, 0.129, faded, 0);
    shadow(x, z, 4.11, 4.06);
  }
  function picnic(x, z, c) {
    for (let i = -3; i <= 3; i++)
      box(x, 0.816, z + i * 0.133, 1.929, 0.07, 0.122, c);
    for (const s of [-1, 1]) {
      box(x + s * 0.652, 0.744, z, 0.083, 0.082, 0.865, timber);
      box(x + s * 0.652, 0.419, z, 0.072, 0.112, 1.646, timber);
      for (const t of [-1, 1]) {
        box(
          x + s * 0.652,
          0.408,
          z + t * 0.441,
          0.097,
          0.849,
          0.124,
          timber,
          -t * 0.492,
        );
        box(x, 0.499, z + s * 0.713 + t * 0.083, 1.936, 0.063, 0.157, c);
      }
    }
    // A lunch box, with the thermos beside it.
    box(x + 0.378, 0.966, z, 0.357, 0.227, 0.251, red);
    box(x + 0.378, 1.076, z, 0.365, 0.036, 0.266, cream);
    box(x + 0.378, 1.113, z, 0.137, 0.051, 0.036, iron);
    tube(x - 0.03, 1.015, z + 0.061, 0.134, 0.333, steel);
    tube(x - 0.03, 1.202, z + 0.061, 0.143, 0.061, iron);
    cup(x - 0.541, 0.851, z - 0.271, cream);
    block(x, z, 1.818, 1.607);
    shadow(x, z, 4.333, 3.846);
  }
  function pool(x, z) {
    const w = 2.04;
    for (let i = 0; i < 3; i++) {
      tube(
        x,
        0.111 + i * 0.131,
        z,
        w - 0.104,
        0.129,
        [faded, cream, 0x5a879c][i],
      );
      rim(x, 0.111 + i * 0.131, z, w, [faded, cream, 0x5a879c][i]);
    }
    tube(x, 0.438, z, 1.795, 0.012, 0x3e6168);
    // The little float is caught against the far side.
    rim(x + 0.389, 0.477, z - 0.304, 0.635, 0xe6ae49);
    oval(x + 0.426, 0.592, z - 0.53, 0.174, 0.22, 0.181, 0xe6ae49);
    oval(x + 0.36, 0.585, z - 0.447, 0.088, 0.047, 0.106, 0xd66d2b);
    shadow(x, z, 4.51, 4.51);
    block(x, z, 1.586, 1.586);
  }
  function feeder(x, z, c) {
    tube(x, 0.943, z, 0.085, 1.807, timber);
    tube(x, 0.234, z, 0.164, 0.391, 0x65523f);
    box(x, 1.443, z, 0.561, 0.058, 0.513, cream);
    box(x, 1.671, z, 0.378, 0.425, 0.356, c);
    box(x, 1.895, z, 0.213, 0.149, 0.34, c);
    for (const s of [-1, 1]) {
      box(
        x + s * 0.137,
        1.901,
        z,
        0.355,
        0.044,
        0.544,
        0x423d37,
        0,
        0,
        -s * 0.627,
      );
      tube(x, 1.709, z + s * 0.183, 0.137, 0.018, 0x1d1916, PI / 2);
      tube(x, 1.577, z + s * 0.224, 0.021, 0.126, timber, PI / 2);
    }
    shadow(x, z, 1.416, 1.496);
    block(x, z, 0.084, 0.084);
  }
  function washing(x, z, c) {
    for (const s of [-1, 1]) {
      tube(x + s * 1.295, 1.005, z, 0.061, 1.951, steel);
      tube(x + s * 1.295, 1.98, z, 0.084, 0.07, iron);
      shadow(x + s * 1.295, z, 1, 1);
    }
    box(x, 1.907, z, 2.624, 0.012, 0.012, 0xb6a891);
    for (let i = 0; i < 3; i++) {
      const u = x + [-0.829, 0.042, 0.868][i],
        w = [0.701, 0.924, 0.599][i],
        h = [1.15, 1.489, 0.881][i];
      for (let j = -2; j <= 2; j++) {
        const a = sin(j * 31 + i) * 0.237,
          px = u + (j * w) / 5;
        box(
          px,
          1.916 - h / 2,
          z + 0.016 * cos(j * 3),
          w / 5 + 0.009,
          h,
          0.036,
          i === 1 ? cream : c,
          0,
          a,
        );
        for (const k of [0, 0.057])
          box(
            px,
            2.006 - h + k,
            z + 0.016 * cos(j * 3),
            w / 5 + 0.01,
            0.019,
            0.039,
            i === 1 ? faded : cream,
            0,
            a,
          );
      }
      for (const s of [-1, 1])
        box(
          u + s * w * 0.403,
          1.924,
          z,
          0.033,
          0.122,
          0.048,
          timber,
          0,
          0,
          s * 0.14,
        );
    }
    shadow(x, z, 4.849, 1.738);
    block(x, z, 2.66, 0.114);
  }
  function hoops(x, z) {
    box(x, 0.131, z, 0.727, 0.178, 1.125, iron);
    tube(x, 1.504, z - 0.246, 0.089, 2.933, iron);
    box(x, 2.664, z - 0.09, 0.058, 0.071, 0.329, steel);
    box(x, 2.81, z + 0.099, 1.316, 0.898, 0.052, cream);
    for (const s of [-1, 1]) {
      box(x + s * 0.278, 2.712, z + 0.13, 0.042, 0.395, 0.015, red);
      box(x, 2.712 + s * 0.184, z + 0.13, 0.526, 0.038, 0.015, red);
      box(x + s * 0.625, 2.81, z + 0.13, 0.029, 0.861, 0.013, iron);
      box(x, 2.81 + s * 0.412, z + 0.13, 1.232, 0.027, 0.013, iron);
    }
    box(x, 2.55, z + 0.182, 0.15, 0.038, 0.121, red);
    rim(x, 2.554, z + 0.445, 0.506, red);
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      box(
        x + sin(a) * 0.201,
        2.382,
        z + 0.445 + cos(a) * 0.201,
        0.013,
        0.343,
        0.013,
        cream,
        0.201 * cos(a),
        0,
        -0.201 * sin(a),
      );
    }
    rim(x, 2.228, z + 0.445, 0.356, cream);
    ball(x + 0.724, z + 1.37);
    shadow(x, z, 1.932, 2.46);
    block(x, z, 0.649, 1);
  }
  function mailbox(id, tint, seed) {
    const x = 1.9,
      z = 8;
    const c = [0x394344, 0x824839, 0x536763, 0x404357][id % 4];
    const wood = id % 3 === 2 ? 0xb7afa1 : 0x876549;
    box(x, 0.506, z - 0.073, 0.106, 0.929, 0.111, wood);
    box(x, 0.928, z, 0.146, 0.083, 0.548, wood);
    box(x, 0.782, z + 0.065, 0.072, 0.339, 0.066, wood, 0.793);
    box(x, 1.052, z, 0.284, 0.174, 0.511, c);
    tube(x, 1.137, z, 0.284, 0.511, c, PI / 2);
    box(x, 1.053, z + 0.257, 0.29, 0.182, 0.019, iron);
    tube(x, 1.14, z + 0.257, 0.29, 0.019, iron, PI / 2);
    box(x, 1.061, z + 0.268, 0.262, 0.151, 0.016, c);
    tube(x, 1.137, z + 0.268, 0.262, 0.016, c, PI / 2);
    box(x, 1.269, z + 0.263, 0.056, 0.033, 0.106, steel);
    const up = !id || (seed >>> 6) % 5 === 2;
    box(x + 0.151, 1.104, z + 0.067, 0.025, 0.067, 0.061, steel);
    box(
      x + 0.162,
      1.104 + (up ? 0.127 : 0),
      z + (up ? 0.067 : -0.061),
      0.017,
      up ? 0.278 : 0.028,
      up ? 0.027 : 0.278,
      red,
    );
    box(
      x + 0.162,
      up ? 1.338 : 1.143,
      z + (up ? 0.034 : -0.161),
      0.018,
      0.078,
      0.096,
      red,
    );
    if (id % 3 !== 1) flowers(x, 0.034, z - 0.089, 0.694, tint, 0.57);
    shadow(x, z, 1.459, 1.479);
    block(x, z, 0.106, 0.11);
  }
  function fence(x, id) {
    const z = 4.396;
    for (const y of [0.251, 0.718]) box(x, y, z, 0.066, 0.067, 4.226, 0x9c8f77);
    for (let j = -9; j <= 9; j++) {
      const v = z + j * 0.221,
        h = 0.816 + 0.116 * (j / 9) ** 2;
      const c = j % 3 === 2 ? 0xbeb6a3 : 0xd1c8ac;
      const tilt = j === (id % 7) - 4 ? -0.139 : 0;
      box(x - 0.056, h / 2 + 0.035, v, 0.044, h, 0.143, c, tilt);
      box(
        x - 0.056,
        h + 0.031,
        v + 0.5 * h * sin(tilt),
        0.041,
        0.099,
        0.099,
        c,
        PI / 4 + tilt,
      );
    }
    shadow(x, z, 1.491, 7.416);
    block(x, z, 0.074, 4.124);
  }
  // The curb is already occupied from z=7 onward. Tree lots have a
  // second constraint at (5,5.4). Layouts stay on the grass beside the
  // porch, away from the front walk, car door, and Evie's bicycle.
  const large = [
    kennel,
    picnic,
    washing,
    pool,
    sandpit,
    tea,
    hoops,
    feeder,
    wagon,
    mower,
  ];
  const compact = [wagon, feeder, mower, hoops];
  const opening = [
    tea,
    washing,
    wagon,
    kennel,
    picnic,
    hoops,
    feeder,
    mower,
    pool,
    sandpit,
    mower,
  ];
  const recent = [];
  function add(id, angle) {
    const tree = id % 4 === 2;
    // Mix independently of the street seed so a new planting doesn't
    // move an existing car, facade or intersection.
    const seed = Math.imul(id + 5, 0x9e3779b1) >>> 0;
    const palette = [0xffe4bf, 0xffad88, 0xcfc3ff, 0xe0e7bf, 0xf2c663];
    const tint = palette[(seed >>> 11) % palette.length];
    const paint = [red, faded, 0x926953, 0x577080][(seed >>> 15) % 4];
    // Doors are generated down both sides of a street. Keep the last
    // three activities out of the draw, including across intersections.
    const choices = (tree ? compact : large).filter(
      (scene) => !recent.includes(scene),
    );
    const scene = opening[id] || choices[(seed >>> 10) % choices.length];
    recent.push(scene);
    if (recent.length > 3) recent.shift();
    const x = tree
      ? 2.753
      : 3.99 + (scene === washing ? 0.355 : 0.625) * sin(seed);
    const z = 4.667 + 0.332 * cos(seed * 2);
    if (scene === tea) tea(x, z, angle, !id);
    else scene(x, z, paint);

    if (!id || id % 3 === 1) {
      border(4.218, 2.055, id % 2 ? 5 : 7, false, tint, id);
    } else if (id % 3 === 2) {
      border(1.284, 4.612, 5, true, tint, id);
    } else {
      border(6.145, 4.358, 5, true, tint, id);
    }
    // Isolated points of warm light low down in the cold wash.
    if (!id || (seed >>> 7) % 5 < 2) {
      for (const v of [3.16, 5.197, 7.21]) {
        lantern(-1.07, v);
        if (id % 3 !== 2 && (!id || id % 2 === 0)) lantern(1.082, v);
      }
    } else if (id % 3 !== 2) {
      for (const s of [-1, 1]) planter(s * 1.219, 3.133, 0.419, tint);
    }
    if (!id || (id % 5 === 1 && scene !== hoops))
      ball(tree ? 5.827 : 2.083, 6.324, 0.119);
    mailbox(id, tint, seed);
    // Break up the long gaps between driveways. Leave both ends of
    // each short fence open, even where two lots meet at a corner.
    if (id % 3 !== 0 && (seed >>> 5) % 3 === 1) fence(7.186, id);
    if ((seed >>> 16) % 4 === 1) border(-7.38, 3.68, 5, true, tint, id * 3);
    else if (id % 3 === 0 && id) planter(-7.185, 2.37, 0.628, cream);
    if (tree) {
      if (id % 3 !== 0) planter(5.471, 5.292, 0.482, tint);
      if (id % 8 === 2 && id % 3 !== 0) {
        // A tire beneath the actual fork in the tree.
        box(5.565, 2.929, 5.4, 1.643, 0.105, 0.121, 0x51402e);
        tube(6.212, 2.01, 5.4, 0.023, 1.865, 0xb7a584);
        for (const offset of [-0.044, 0, 0.044])
          rim(6.212, 0.855, 5.4 + offset, 0.69, 0x292626, 0);
      }
    } else if (scene !== feeder && (id % 5 === 0 || id % 5 === 3)) {
      feeder(5.878, 6.476, paint);
    } else if (id % 3 !== 0) {
      planter(6.098, 3.942, 0.516, tint);
      planter(6.318, 4.479, 0.359, cream);
    }
  }
  function finish(layout) {
    backlots({
      ...layout,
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
    });
  }
  return { add, finish, update: chairs.update, reset: chairs.reset };
}
