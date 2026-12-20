import * as T from "./three.js";
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  dist = Math.hypot;
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  antialias: true,
  powerPreference: "high-performance",
});
const camera = new T.PerspectiveCamera(68, 1, 0.045, 155);
let quality = 1,
  slow = 0,
  dirty = true;
function resize() {
  dirty = true;
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 82 : 67;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    quality *
      Math.min(
        devicePixelRatio,
        1.45,
        Math.sqrt(1350000 / (innerWidth * innerHeight)),
      ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
resize();
addEventListener("resize", resize);
let seed = 384;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const pick = (a) => a[Math.floor(rnd() * a.length)];
function texture(type, n = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const p = c.getContext("2d"),
    data = p.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    let x = i % n,
      y = (i / n) | 0,
      v = 204 + (rnd() - 0.5) * 60;
    if (type === "road")
      v +=
        44 * (Math.sin(x * 227 + y * 441) * 0.5) +
        12 * Math.cos(x * 0.027) * Math.cos(y * 0.045);
    if (type === "grass")
      v += 90 * (rnd() - 0.5) + 11 * Math.sin(x * 0.025) * Math.sin(y * 0.04);
    if (type === "siding")
      v = 180 + (y % 32) * 2 + (rnd() - 0.5) * 12 - (y % 32 < 2 ? 70 : 0);
    if (type === "roof")
      v -= y % 32 < 3 || (x + (y >> 5) * 36) % 80 < 2 ? 74 : 0;
    if (type === "tile")
      v = 222 + rnd() * 15 - (x % 64 < 2 || y % 64 < 2 ? 96 : 0);
    if (type === "wood")
      v -= x % 24 < 2 ? 80 : Math.sin(x * 3 + y * 0.014) * 17;
    data.data.set([v, v, v, 255], 4 * i);
  }
  p.putImageData(data, 0, 0);
  if (type === "light") {
    p.fillStyle = "#dadcca";
    p.fillRect(190, 254, 132, 68);
    p.shadowColor = "#ffffe5";
    p.shadowBlur = 32;
    p.fillStyle = "white";
    for (let i = 0; i < 4; i++) p.fillRect(193, 257, 126, 62);
  }
  if (type === "shade" || type === "glow") {
    let g = p.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (let [a, b] of [
      [0, 1],
      [0.18, 0.63],
      [0.54, 0.17],
      [1, 0],
    ])
      g.addColorStop(a, "rgba(255,255,255," + b + ")");
    p.clearRect(0, 0, n, n);
    p.fillStyle = g;
    p.fillRect(0, 0, n, n);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const tex = {};
for (let k of [
  "grass",
  "road",
  "siding",
  "roof",
  "tile",
  "wood",
  "shade",
  "glow",
  "light",
])
  tex[k] = texture(k);
await Promise.all(
  Object.entries({
    asphalt: "clean_asphalt",
    lawn: "grass_ground",
    concrete: "white_plaster_02",
    floor: "plank_flooring_02",
  }).map(async ([key, file]) => {
    try {
      const t = await new T.TextureLoader().loadAsync("./" + file + ".jpg");
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      tex[key] = t;
    } catch {
      tex[key] = texture("road");
    }
  }),
);
tex.floor.repeat.set(3, 3);
tex.lawn.repeat.set(175, 175);
const bend = { value: 0 };
function lightMaterial(shader) {
  shader.uniforms.bend = bend;
  shader.vertexShader =
    "uniform float bend; varying vec3 lot;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 p=instanceMatrix*vec4(transformed,1.);
 lot=p.xyz;
 // A continuous change of coordinates keeps fixed lots and streets aligned.
 p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
 vec4 mvPosition=modelViewMatrix*p;
 gl_Position=projectionMatrix*mvPosition;
 `,
    );
  shader.fragmentShader =
    "varying vec3 lot; uniform float bend;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 if(bend>0.){
 float pool=cos(.628318*lot.x)*cos(.628318*lot.z);
 float shade=smoothstep(.0,1.8,lot.y);
 outgoingLight*=.79+.21*shade+.085*pool;
 if(lot.y<.19){
 vec2 uv=abs(mod(lot.xz+36.,72.)-36.);
 float center=min(uv.x,uv.y);
 float gutter=exp(-abs(center-4.95)*2.);
 outgoingLight*=1.24-.62*gutter;
 outgoingLight+=vec3(.04,.034,.027)*pow(max(0.,pool),3.);
 }
 }
 #include <opaque_fragment>
 `,
    );
}
const shapes = {
  box: new T.BoxGeometry(),
  round: new T.SphereGeometry(0.5, 10, 7),
  pole: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  plane: new T.PlaneGeometry(),
};
const tri = new T.BufferGeometry();
tri.setAttribute(
  "position",
  new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3),
);
tri.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
tri.computeVertexNormals();
shapes.tri = tri;
shapes.ring = new T.TorusGeometry(0.46, 0.045, 8, 40);
function siding() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 384;
  const p = c.getContext("2d");
  for (let i = 0; i < 3; i++)
    p.drawImage(tex.siding.image, i * 512, 0, 512, 384);
  const g = p.createLinearGradient(0, 0, 0, 384);
  for (let [a, b] of [
    [0, 0.94],
    [0.1, 0.56],
    [0.3, 0.16],
    [0.69, 0.09],
    [1, 0.64],
  ])
    g.addColorStop(a, "rgba(30,22,17," + b + ")");
  p.fillStyle = g;
  p.fillRect(0, 0, 1536, 384);
  let light = p.createRadialGradient(660, 156, 0, 660, 156, 249);
  light.addColorStop(0, "#fff2bc");
  light.addColorStop(0.23, "#ffbf60ba");
  light.addColorStop(1, "#ff9d2900");
  p.fillStyle = light;
  p.fillRect(0, 0, 1536, 384);
  tex.facade = new T.CanvasTexture(c);
  tex.facade.colorSpace = T.SRGBColorSpace;
  tex.facade.anisotropy = 4;
}
siding();
// Layered leaf cards keep the canopy detailed without thousands of triangles.
function leaves() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const p = c.getContext("2d"),
    oldSeed = seed;
  for (let j = 0; j < 180; j++) {
    const angle = rnd() * 2 * pi,
      r = Math.sqrt(rnd()) * 196;
    const x = 256 + Math.cos(angle) * r,
      y = 256 + Math.sin(angle) * r;
    for (let k = 0; k < 155; k++) {
      let l = rnd() * pi * 2,
        d = Math.sqrt(rnd()) * 49,
        v =
          32 +
          Math.floor(rnd() * 63 + (512 - y) * 0.1 - d * Math.sin(l) * 0.92);
      p.fillStyle = "rgb(" + v + "," + v * 1.13 + "," + v * 0.61 + ")";
      p.beginPath();
      p.ellipse(
        x + Math.cos(l) * d,
        y + Math.sin(l) * d,
        4 + rnd() * 6,
        3 + rnd() * 3,
        l,
        0,
        pi * 2,
      );
      p.fill();
    }
  }
  seed = oldSeed;
  tex.leaves = new T.CanvasTexture(c);
  tex.leaves.colorSpace = T.SRGBColorSpace;
}
leaves();
const mats = {},
  obj = new T.Object3D(),
  white = new T.Color();
let world, group, origin, batches, cos, sin, ox, oz, blocks, items;
function scene() {
  world = new T.Scene();
  world.background = new T.Color(0xafa887);
  world.fog = new T.FogExp2(0x928f76, 0.017);
  const sun = new T.DirectionalLight(0xffedce, 1.05);
  sun.position.set(-6, 10, 4);
  world.add(new T.HemisphereLight(0xfffbe3, 0xb8a497, 1.64), sun);
  blocks = [];
  items = [];
  chunk();
}
function chunk(x = 0, z = 0, a = 0) {
  group = new T.Group();
  world.add(group);
  batches = {};
  ox = x;
  oz = z;
  cos = Math.cos(a);
  sin = Math.sin(a);
  origin = new T.Matrix4().makeRotationY(a).setPosition(x, 0, z);
}
function part(
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  type = "",
  shape = "box",
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const key = shape + type;
  if (!mats[type]) {
    let opts = { map: tex[type] || null };
    if (type === "leaves")
      Object.assign(opts, { side: T.DoubleSide, alphaTest: 0.36 });
    if (type === "glow" || type === "shade")
      Object.assign(opts, {
        transparent: true,
        depthWrite: false,
        opacity: type === "shade" ? 0.94 : 0.84,
        blending: type === "glow" ? T.AdditiveBlending : T.NormalBlending,
      });
    mats[type] = ["lit", "glow", "shade", "leaves"].includes(type)
      ? new T.MeshBasicMaterial(opts)
      : new T.MeshLambertMaterial(opts);
    mats[type].onBeforeCompile = lightMaterial;
  }
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  obj.scale.set(w, h, d);
  obj.updateMatrix();
  (batches[key] ??= { shape, type, list: [] }).list.push([
    obj.matrix.clone().premultiply(origin),
    color,
  ]);
}
function flush() {
  for (let { shape, type, list } of Object.values(batches)) {
    const m = new T.InstancedMesh(shapes[shape], mats[type], list.length);
    list.forEach(([matrix, c], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, white.set(c));
    });
    group.add(m);
  }
  batches = {};
}
function point(x, z) {
  return [ox + x * cos + z * sin, oz - x * sin + z * cos];
}
function block(x, z, w, d) {
  blocks.push([
    ...point(x, z),
    Math.abs(cos * w + sin * d) / 2 + 0.29,
    Math.abs(sin * w + cos * d) / 2 + 0.29,
  ]);
}
function item(x, z, label, fn, r = 1.85) {
  items.push([...point(x, z), label, fn, r]);
}
function shadow(x, z, w, d, y = 0.062) {
  part(x, y, z, w, d, 1, 0x140f09, "shade", "plane", -pi / 2);
}
function glow(x, y, z, size) {
  part(x, y, z, size, size, 1, 0xffbc5c, "glow", "plane");
}
function windowPane(x, z, y = 1.7, w = 1.9) {
  part(x, y, z, w + 0.22, 1.65, 0.15, 0xe4dfc9);
  part(
    x,
    y,
    z + 0.085,
    w,
    1.46,
    0.04,
    rnd() < 0.27 ? 0xffd79e : 0x393b35,
    "lit",
  );
  for (let j of [-1, 1]) {
    part(x + j * w * 0.4, y, z + 0.12, w * 0.19, 1.43, 0.04, 0xb5a48a, "wood");
    part(
      x + j * (w / 2 + 0.29),
      y,
      z - 0.04,
      0.35,
      1.64,
      0.12,
      0x505650,
      "siding",
    );
  }
  part(x, y, z + 0.16, 0.055, 1.5, 0.05, 0xeee6d8);
  part(x, y, z + 0.16, w, 0.05, 0.05, 0xeee6d8);
}
function car(x, z, c) {
  block(x, z, 2, 4.5);
  shadow(x, z, 4.6, 8, 0.097);
  part(x, 0.63, z, 1.95, 0.69, 4.53, c);
  part(x, 1, z, 1.92, 0.12, 4.36, c);
  part(x, 1.27, z + 0.18, 1.75, 0.58, 2.35, 0x303539);
  part(x, 0.31, z, 1.88, 0.14, 3.93, 0x222124);
  for (let s of [-1, 1]) {
    part(x + s * 0.99, 0.81, z, 0.035, 0.04, 4.09, 0x292929);
    part(x + s * 0.99, 0.94, z - 0.29, 0.035, 0.054, 0.3, 0xbdb6a8);
    part(x + s * 0.99, 0.94, z + 1.23, 0.035, 0.054, 0.3, 0xbdb6a8);
    part(x + s * 1.04, 1.14, z - 0.91, 0.32, 0.15, 0.25, c, "", "round");
    for (let j of [-1, 1])
      part(x + s * 0.889, 1.28, z + 0.18 + j * 1.12, 0.1, 0.61, 0.13, c);
  }
  part(x, 1.59, z + 0.18, 1.82, 0.1, 2.48, c);
  for (let s of [-1, 1]) {
    part(
      x,
      1.25,
      z + 0.18 + s * 1.32,
      1.76,
      0.7,
      0.09,
      0x384043,
      "",
      "box",
      s * 0.51,
    );
    part(x + s * 0.89, 1.29, z, 0.08, 0.62, 0.12, c);
    part(x, 0.44, z + s * 2.27, 1.91, 0.15, 0.08, 0x969287);
    part(x, 0.72, z + s * 2.28, 0.55, 0.23, 0.05, 0xd2cabb);
    for (let j = -2; j <= 2; j++)
      part(x + j * 0.081, 0.71, z + s * 2.31, 0.044, 0.092, 0.01, 0x33373b);
    part(x, 0.55, z + s * 2.29, 1.86, 0.05, 0.022, 0x343431);
    for (let t of [-1, 1]) {
      part(
        x + s * 0.68,
        0.84,
        z + t * 2.27,
        0.49,
        0.2,
        0.08,
        t > 0 ? 0xa72e1c : 0xe2d8b9,
      );
      for (let [r, dx, col] of [
        [0.76, 0.91, 0x161618],
        [0.43, 1, 0x948f85],
      ])
        part(
          x + s * dx,
          0.43,
          z + t * 1.42,
          r,
          0.2,
          r,
          col,
          "",
          "pole",
          0,
          0,
          pi / 2,
        );
    }
  }
}
function house(id) {
  const home = id === 0,
    wall = pick([0xd6cdb5, 0xb7b5a4, 0xdccfb6, 0xc3c3b4, 0xc6b19c]),
    roof = pick([0x544d49, 0x484747, 0x69554a]);
  block(0, -5, 14, 10);
  shadow(0, -1, 26, 22);
  shadow(0, 0, 22, 10);
  part(0, 1.67, -5, 14, 3.34, 10, wall, "siding");
  part(0, 1.67, 0.009, 14, 3.34, 1, wall, "facade", "plane");
  for (let side of [-1, 1])
    part(side * 6.94, 1.56, 0.04, 0.16, 3.12, 0.14, 0xe7dfcc);
  // Projecting garage with a cross gable and inset panels
  part(-4.28, 1.53, 0.59, 5.38, 3.06, 1.2, wall, "siding");
  block(-4.28, 0.6, 5.38, 1.2);
  part(-4.28, 3, 1.22, 5.64, 1.48, 1, wall, "siding", "tri");
  part(-4.28, 3.52, 1.24, 0.72, 0.37, 0.09, 0x594e42, "siding");
  for (let s of [-1, 1]) {
    part(
      -4.28 + s * 1.49,
      3.77,
      -0.59,
      3.43,
      0.2,
      4.2,
      roof,
      "roof",
      "box",
      0,
      0,
      -s * 0.475,
    );
    part(
      -4.28 + s * 1.49,
      3.77,
      1.54,
      3.43,
      0.17,
      0.12,
      0xe8deca,
      "",
      "box",
      0,
      0,
      -s * 0.475,
    );
    part(-4.28 + s * 2.54, 1.48, 1.23, 0.16, 2.96, 0.16, 0xeae0ce);
  }
  part(-4.28, 2.9, 1.27, 5.15, 0.18, 0.14, 0xd9d1be);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 4; k++) {
      let a = -6.02 + j * 1.15,
        h = 0.45 + k * 0.63;
      part(a, h, 1.245, 1.03, 0.48, 0.05, 0x9f998c);
      part(
        a,
        h,
        1.277,
        0.94,
        0.38,
        0.04,
        k === 3 && id % 3 ? 0x393834 : 0xd6cfbe,
      );
    }
  for (let s of [-1, 1]) {
    part(0, 4.26, -5 + s * 2.7, 15, 0.27, 5.95, roof, "roof", "box", s * 0.38);
    part(s * 7, 3.3, -5, 10.4, 2.05, 1, wall, "siding", "tri", 0, (s * pi) / 2);
  }
  part(2.9, 3.16, 0.45, 9.2, 0.23, 0.17, 0xe5dcc6);
  part(-4.3, 1.43, 1.14, 4.72, 2.86, 0.17, 0xe9e3d4, "siding");
  for (let i = 1; i < 5; i++)
    part(-4.3, i * 0.56, 1.24, 4.7, 0.024, 0.02, 0x8c8578);
  part(0, 1.2, 0.06, 1.44, 2.4, 0.2, 0xeee5d4);
  part(
    0,
    1.14,
    0.18,
    1.21,
    2.28,
    0.1,
    home ? 0x813222 : pick([0x544638, 0x46504b, 0x695543]),
  );
  part(0.45, 1.03, 0.26, 0.11, 0.11, 0.11, 0xd1a05b, "", "round");
  for (let s of [-1, 1]) part(1.4 * s, 1.5, 1.68, 0.15, 3, 0.15, 0xede6cf);
  part(0, 2.98, 1, 3.4, 0.22, 2.25, roof, "roof", "box", 0.15);
  part(0, 0.1, 1, 3.4, 0.2, 2.2, 0xbcb49e);
  part(-1, 1.97, 0.23, 0.21, 0.36, 0.2, 0xffecac, "lit");
  glow(-1, 1.97, 0.37, 4.5);
  for (let s of [-1, 1]) {
    part(-1, 1.97 + s * 0.21, 0.23, 0.3, 0.067, 0.31, 0x2d2418);
    part(0, 1.24 + s * 0.49, 0.23, 0.85, 0.7, 0.05, 0x503d2d);
  }
  for (let j = 0; j < 5; j++)
    part(-0.32 + j * 0.16, 1.74, 0.263, 0.135, 0.51, 0.02, 0xd8b388, "lit");
  part(0, 0.18, 2.23, 1.58, 0.09, 0.5, 0x877868);
  part(0, 0.12, 2.55, 1.63, 0.09, 0.37, 0x968979);
  shadow(0, 2, 5, 4, 0.116);
  for (let x of [2.98, 5.65]) {
    windowPane(x, 0.1, 1.81, 1.57);
    part(x, 0.59, 0.86, 1.84, 0.93, 0.86, 0x465333, "grass", "round");
    shadow(x, 1, 5, 4);
    for (let j = 0; j < 7; j++)
      part(
        x + Math.sin(j * 5) * 0.86,
        0.72 + Math.sin(j * 2) * 0.11,
        1 + Math.cos(j * 5) * 0.4,
        1.56,
        1.37,
        1,
        j % 2 ? 0xbab796 : 0xc5c098,
        "leaves",
        "plane",
        -0.2,
        Math.sin(j * 4),
      );
    block(x, 0.78, 2.2, 1.2);
  }
  part(-4.3, 0.067, 5, 4.9, 0.04, 10, 0xf0ecdf, "concrete");
  part(0, 0.062, 5, 1.48, 0.04, 8, 0xffffff, "concrete");
  if (home) {
    flush();
    chunk(ox, oz, Math.atan2(sin, cos));
    parked = group;
  }
  if (home || rnd() < 0.39)
    car(
      -4.3,
      5.05,
      home ? 0x7e3024 : pick([0x68423f, 0xb3ad97, 0x42515b, 0x413e39]),
    );
  if (home) item(-2.94, 5.38, "Get in", enterCar, 2.4);
  item(0, 1.15, "Open door", () => visit(id), 1.94);
  if (id % 3 === 0) {
    for (let j = 0; j < 6; j++) {
      for (let side of [-1, 1]) {
        part(
          7.64,
          0.77,
          1 + j * 1.42 + side * 0.62,
          2.1,
          1.91,
          1,
          0x989f78,
          "leaves",
          "plane",
          side * 0.2,
          side * 0.2,
        );
        part(
          7.64 + side * 0.61,
          0.75,
          1 + j * 1.42,
          2.01,
          1.83,
          1,
          0x949675,
          "leaves",
          "plane",
          -0.1,
          pi / 2,
        );
      }
      shadow(7.64, 1 + j * 1.42, 4, 5);
      for (let a of [0, 1.5, -0.65, pi / 2 + 0.4])
        part(
          7.64 + 0.44 * Math.cos(a * 4),
          0.81,
          1 + j * 1.42,
          2.36,
          2.1,
          1,
          0xaeac93,
          "leaves",
          "plane",
          0.2,
          a,
        );
    }
    block(7.64, 4.55, 1.24, 8.4);
  }
  if (id % 4 === 2) {
    part(5, 1.84, 5.4, 0.23, 3.7, 0.23, 0x493524, "wood", "pole");
    for (let k of [-1, 1])
      part(
        5 + 0.55 * k,
        2.78,
        5.4,
        0.115,
        2.1,
        0.11,
        0x40372b,
        "wood",
        "pole",
        0,
        0,
        -k * 0.65,
      );
    for (let j = 0; j < 10; j++)
      part(
        5 + Math.sin(j * 4) * 1.22,
        4.36 + Math.sin(j * 2),
        5.4 + Math.cos(j * 4) * 1.19,
        3.75,
        3.84,
        1,
        j % 2 ? 0xaaa992 : 0xc4c1a4,
        "leaves",
        "plane",
        0.18,
        j * 1.48,
      );
    shadow(5, 5.4, 13, 11);
    shadow(5, 5.4, 9, 8);
    shadow(5, 5.4, 2, 2);
    block(5, 5.4, 0.4, 0.4);
  }
  part(1.9, 0.6, 8, 0.1, 1.12, 0.1, 0x544c42);
  part(1.9, 1.16, 8, 0.36, 0.29, 0.55, 0x343332);
}
// A fixed spanning tree with a handful of cross streets.
const N = 7,
  L = 72,
  end = 48,
  edges = [],
  seen = new Set();
function maze(i) {
  seen.add(i);
  let near = [i - N, i + N];
  if (i % N) near.push(i - 1);
  if (i % N < N - 1) near.push(i + 1);
  while (near.length) {
    let j = near.splice(Math.floor(rnd() * near.length), 1)[0];
    if (j < 0 || j > end || seen.has(j)) continue;
    edges.push([Math.min(i, j), Math.max(i, j)]);
    maze(j);
  }
}
maze(0);
function pos(i) {
  return [(i % N) * L, Math.floor(i / N) * L];
}
let parked,
  outside,
  doors = [],
  unlocked = [],
  ceiling,
  streetBlocks,
  streetItems;
function fence(x, z, w, vertical) {
  let a = vertical ? 0.19 : w,
    b = vertical ? w : 0.19;
  part(x, 1.65, z, a, 3.3, b, 0x897a63, "wood");
  block(x, z, a, b);
  for (let y of [0.6, 2.86]) part(x, y, z, a + 0.09, 0.16, b + 0.09, 0x675c4b);
}
function street() {
  scene();
  outside = world;
  part(216, 0, 216, 1200, 0.09, 1200, 0xd4ecb1, "lawn");

  flush();
  for (let i = 0; i <= end; i++) {
    const [x, z] = pos(i);
    chunk(x, z);
    part(0, 0.058, 0, 10, 0.02, 10, 0xfdf8f6, "asphalt");
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        part(a * 6, 0.09, b * 6, 2, 0.09, 2, 0xffffff, "concrete");
    part(5.4, 2.4, 5.4, 0.11, 4.8, 0.11, 0x292825, "", "pole");
    part(5.4, 4.87, 5.4, 0.36, 0.56, 0.36, 0xffe8b1, "lit", "pole");
    part(5.4, 5.2, 5.4, 0.5, 0.15, 0.5, 0x272727, "", "pole");
    glow(5.4, 4.88, 5.4, 2);
    if (!x) fence(-36, 0, 72, true);
    if (!z) fence(0, -36, 72, false);
    if (x === 432 && i !== end) fence(36, 0, 72, true);
    if (z === 432) fence(0, 36, 72, false);
    flush();
    for (let step of [1, N]) {
      if (step === 1 ? x === 432 : z === 432) continue;
      const horizontal = step === 1;
      if (!edges.some(([a, b]) => a === i && b === i + step)) {
        if (i % 9 !== 2) {
          chunk(x, z);
          fence(horizontal ? 36 : 0, horizontal ? 0 : 36, 72, horizontal);
          flush();
          continue;
        }
      }
      chunk(x, z, horizontal ? pi / 2 : 0);
      if (i % 4 === 0) car(3.55, 44, 0x792f25);
      if (i % 3 === 1) car(-3.55, 22, 0xaba89c);
      for (let s of [-1, 1]) {
        const t = s > 0 ? 28 : 47;
        part(s * 7.26, 2.31, t, 0.096, 4.6, 0.096, 0x272620, "", "pole");
        part(s * 7.26, 0.49, t, 0.19, 0.91, 0.19, 0x26241e, "", "pole");
        part(s * 7.26, 4.71, t, 0.32, 0.53, 0.32, 0xffe7b0, "lit", "pole");
        part(s * 7.26, 5, t, 0.48, 0.1, 0.48, 0x171711, "", "pole");
        for (let u of [-1, 1])
          part(s * 7.26 + u * 0.14, 4.72, t, 0.036, 0.55, 0.036, 0x282520);
        glow(s * 7.26, 4.71, t + 0.18, 2.35);
        part(s * 7.26, 0.164, t, 8, 8, 1, 0xffba6d, "glow", "plane", -pi / 2);
      }
      for (let k = 0; k < 12; k++) {
        let t = 5 + ((k + 0.5) * 62) / 12;
        part(0, 0.058, t, 10, 0.02, 62 / 12, 0xfdf8f6, "asphalt");
        for (let s of [-1, 1]) {
          part(s * 6, 0.09, t, 2, 0.09, 62 / 12 - 0.035, 0xffffff, "concrete");
          part(s * 5, 0.101, t, 0.22, 0.12, 62 / 12 - 0.02, 0xb7b19f, "road");
          part(s * 4.76, 0.072, t, 0.27, 0.01, 62 / 12, 0x857e73, "road");
          part(
            s * 4.5,
            0.078,
            t,
            1.95,
            9,
            1,
            0x302b28,
            "shade",
            "plane",
            -pi / 2,
          );
        }
      }
      flush();
      for (let k of [18, 36, 54])
        for (let s of [-1, 1]) {
          if (!horizontal && k !== 36) {
            const j = k === 18 ? i : i + 7;
            if (
              (j % 7) + s >= 0 &&
              (j % 7) + s < 7 &&
              (edges.some(
                ([a, b]) =>
                  a === Math.min(j, j + s) && b === Math.max(j, j + s),
              ) ||
                Math.min(j, j + s) % 9 === 2)
            )
              continue;
          }
          let a = horizontal ? x + k : x + s * 16,
            b = horizontal ? z + s * 16 : z + k,
            angle = horizontal ? (s > 0 ? pi : 0) : (-s * pi) / 2;
          chunk(a, b, angle);
          const id = doors.length;
          doors.push({
            a,
            b,
            angle,
            out: point(0, 2.7),
            car: point(-2.94, 5),
            seat: point(-3.89, 5.46),
          });
          if (id % 13 === 4 || id === 2 || id === 10) {
            unlocked.push(id);
            part(0.92, 0.24, 0.77, 0.39, 0.41, 0.36, 0x9f6840, "road");
            part(0.92, 0.45, 0.77, 0.07, 0.02, 0.38, 0xd9c197);
          }
          house(id);
          flush();
        }
    }
  }
  chunk(432, 432);
  fence(63, 0, 320, true);
  part(32, 0.056, 0, 54, 0.02, 10, 0xfdf8f6, "asphalt");
  part(54, 0.055, 0, 18, 0.02, 900, 0x555152, "road");
  for (let i = -40; i < 40; i++)
    part(54, 0.074, i * 9, 0.19, 0.01, 4, 0xd2bc86);
  part(41, 0.088, 0, 8, 0.08, 64, 0xffffff, "concrete");
  part(40, 0.57, -10, 1, 0.15, 3, 0x715138, "wood");
  part(39.55, 1, -10, 0.11, 0.87, 3, 0x755339, "wood");
  for (let s of [-1, 1]) part(40, 0.33, -10 + s, 0.6, 0.5, 0.15, 0x373832);
  for (let j = 0; j < 4; j++)
    part(39.49, 0.74 + j * 0.2, -10, 0.04, 0.16, 3.04, 0x966644, "wood");
  for (let side of [-1, 1])
    part(40, 0.83, -10 + side * 1.46, 1.08, 0.08, 0.077, 0x292725);
  part(38, 2.56, -12, 0.129, 5.1, 0.129, 0x262321, "", "pole");
  part(38, 5.19, -12, 0.44, 0.56, 0.44, 0xffeab4, "lit", "pole");
  part(38, 5.52, -12, 0.58, 0.12, 0.58, 0x211e19, "", "pole");
  part(39, 0.147, -11, 11, 11, 1, 0xffc079, "glow", "plane", -pi / 2);
  shadow(40, -10, 4, 6, 0.155);
  block(40, -10, 1, 3);
  item(41, -10, "Sit and wait", ending, 2.9);
  part(43, 1.66, -8, 0.11, 3.3, 0.11, 0x454541);
  part(43, 3, -8, 0.16, 1.22, 1.2, 0x194784);
  for (let s of [-1, 1]) {
    part(43 + s * 0.1, 3, -8, 0.04, 0.74, 0.77, 0xffffff);
    part(43 + s * 0.14, 3.1, -8, 0.04, 0.31, 0.64, 0x194784);
    for (let t of [-1, 1])
      part(43 + s * 0.11, 2.61, -8 + t * 0.25, 0.06, 0.2, 0.14, 0xffffff);
  }
  flush();
  const mat = new T.MeshBasicMaterial({
    map: tex.tile,
    color: 0x9f9d83,
    side: T.DoubleSide,
  });
  tex.tile.repeat.set(138, 138);
  ceiling = new T.Mesh(new T.PlaneGeometry(1100, 1100), mat);
  ceiling.rotation.x = pi / 2;
  ceiling.position.set(216, 10.2, 216);
  world.add(ceiling);
  const bulbs = tex.light;
  // Preserve the luminous panels while dropping the background.
  const ctx = bulbs.image.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.shadowColor = "#fbffdc";
  ctx.shadowBlur = 27;
  ctx.fillStyle = "#fdffea";
  for (let i = 0; i < 3; i++) ctx.fillRect(180, 248, 152, 80);
  bulbs.repeat.set(138, 138);
  const panels = new T.Mesh(
    ceiling.geometry,
    new T.MeshBasicMaterial({
      map: bulbs,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  panels.rotation.x = pi / 2;
  panels.position.copy(ceiling.position);
  panels.position.y -= 0.025;
  ceiling.addedPanels = panels;
  world.add(panels);
  streetBlocks = blocks;
  streetItems = items;
}
street();
const bins = new Map();
for (const g of [...outside.children]) {
  if (!g.isGroup || g === parked) continue;
  for (const m of g.children) {
    const key = m.material.uuid + m.geometry.uuid;
    if (!bins.has(key)) bins.set(key, { all: [], mesh: null });
    const bin = bins.get(key);
    m.computeBoundingSphere();
    bin.all.push(m);
  }
  outside.remove(g);
}
let cell = "";
function neighborhood() {
  const next = Math.floor(x / 14) + "," + Math.floor(z / 14);
  if (next === cell) return;
  cell = next;
  for (const bin of bins.values()) {
    const near = bin.all.filter((m) => {
      const b = m.boundingSphere;
      return dist(x - b.center.x, z - b.center.z) < 113 + b.radius;
    });
    let n = near.reduce((v, m) => v + m.count, 0);
    if (!bin.mesh || n > bin.mesh.instanceMatrix.count) {
      if (bin.mesh) {
        outside.remove(bin.mesh);
        bin.mesh.dispose();
      }
      const first = bin.all[0];
      bin.mesh = new T.InstancedMesh(
        first.geometry,
        first.material,
        Math.max(2, Math.ceil(n * 1.6)),
      );
      bin.mesh.setColorAt(0, white);
      bin.mesh.frustumCulled = false;
      outside.add(bin.mesh);
    }
    const m = bin.mesh;
    m.count = 0;
    for (let source of near) {
      m.instanceMatrix.array.set(source.instanceMatrix.array, m.count * 16);
      m.instanceColor.array.set(source.instanceColor.array, m.count * 3);
      m.count += source.count;
    }
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
}
function daylight(day) {
  ceiling.visible = ceiling.addedPanels.visible = !day;
  outside.background.set(day ? 0xa4c5dc : 0x686858);
  outside.fog.color.set(day ? 0xe0d7bc : 0x686858);
  outside.children[0].intensity = day ? 2.2 : 1.41;
  outside.children[1].intensity = day ? 2.1 : 0.72;
}
daylight(false);
let x = 0,
  z = 0,
  yaw = 0,
  pitch = 0,
  height = 1.64,
  mode = "title",
  active = false,
  keys = false,
  failed = false,
  houseId = 0,
  visited = [],
  morning = new Set(),
  timer;
function place(a, b, angle = 0, p = 0, h = 1.64) {
  x = a;
  z = b;
  yaw = angle;
  pitch = p;
  height = h;
}
function message(s, ms = 4000) {
  clearTimeout(timer);
  $("note").textContent = s;
  timer = setTimeout(() => ($("note").textContent = ""), ms);
}
function furniture(a, b, w, h, d, c, type = "wood") {
  part(a, h / 2, b, w, h, d, c, type);
  block(a, b, w, d);
  shadow(a, b, w * 1.7, d * 1.65, 0.027);
}
function clock(a, b, h) {
  part(a, h, b, 0.61, 0.26, 0.23, 0x1d1a16);
  for (let j = 0; j < 3; j++) {
    let l = a + [-0.18, 0.043, 0.19][j];
    for (let s of [-1, 1]) {
      part(l, h + s * 0.077, b + 0.12, 0.096, 0.013, 0.01, 0xff5b33, "lit");
      for (let t of [-1, 1])
        part(
          l + t * 0.05,
          h + s * 0.04,
          b + 0.12,
          0.013,
          0.069,
          0.01,
          0xff5b33,
          "lit",
        );
    }
    if (!j) part(l, h, b + 0.12, 0.1, 0.014, 0.01, 0xff5b33, "lit");
  }
  for (let s of [-1, 1])
    part(a - 0.07, h + s * 0.035, b + 0.12, 0.02, 0.02, 0.01, 0xff5b33, "lit");
}
function task(a, b, label, result) {
  item(
    a,
    b,
    () => (morning.has(label) ? null : label),
    () => {
      morning.add(label);
      noise(0.6, 0.09, 1700);
      message(result);
    },
  );
}
function interior(id) {
  scene();
  houseId = id;
  mode = "room";
  let level = id ? visited.indexOf(id) + 1 : 0;
  world.children[0].intensity = 1.08;
  world.children[1].intensity = 0.5;
  function wall(a, b, w, d, c = 0xd5c6ab) {
    part(a, 1.53, b, w, 3.06, d, c, "road");
    part(a, 0.1, b, w + 0.06, 0.2, d + 0.06, 0xf6ecd9);
    block(a, b, w, d);
  }
  part(0, -0.01, 0, 12, 0.06, 10, 0xf4e5d6, "floor");
  part(0, 3.1, 0, 12, 0.1, 10, 0xe2d9cc);
  for (let s of [-1, 1]) {
    wall(s * 6, 0, 0.16, 10);
    wall(0, s * 5, 12, 0.16);
  }
  wall(0, -2.3, 0.15, 5.4);
  wall(-4.45, 0, 3.1, 0.15);
  wall(-0.48, 0, 0.96, 0.15);
  wall(4.15, 0, 3.7, 0.15);
  for (let a of [-3, 3])
    for (let b of [-2.5, 2.5]) {
      part(a, 3, b, 1.1, 0.08, 1.1, 0xffefcb, "lit", "pole");
    }
  let lamp = new T.PointLight(0xffcc82, 9, 7);
  lamp.position.set(-3.25, 1.41, -4);
  world.add(lamp);
  for (let j = 0; j < 3; j++) {
    part(-3.2 + j * 0.78, 1.84, 4.87, 0.65, 0.87, 0.06, 0x513c2b);
    part(-3.2 + j * 0.78, 1.84, 4.82, 0.54, 0.76, 0.04, 0xebe2cd);
    part(
      -3.2 + j * 0.78,
      1.84,
      4.79,
      0.43,
      0.61,
      0.02,
      [0x716e5c, 0xa6815a, 0x686652][j],
      "road",
    );
  }
  part(-1.64, 0.044, 2.1, 4, 0.02, 2.26, 0x843f2e, "siding");
  part(-1.64, 0.06, 2.1, 3.8, 0.02, 2.06, 0xb29169, "road");
  part(-1.64, 0.078, 2.1, 3.6, 0.02, 1.86, 0x83422c, "siding");
  part(-2.89, 1.14, -4.58, 0.065, 0.86, 0.065, 0x674a28);
  part(-2.89, 1.59, -4.58, 0.61, 0.52, 0.61, 0xffdf9f, "lit", "pole");
  part(-2.89, 1.01, -4.13, 0.61, 0.025, 0.23, 0x282320);
  for (let j = 0; j < 4; j++)
    part(-1.02, 0.64 + j * 0.53, -3.57, 0.27, 0.05, 0.25, 0xc99e5d);
  part(0, 1.2, 4.85, 1.5, 2.4, 0.14, 0x734d36, "wood");
  part(0.55, 1, 4.73, 0.13, 0.13, 0.13, 0xd9ac68, "", "round");
  item(0, 4.29, "Go outside", leave);
  windowPane(-2.15, -4.86);
  furniture(-4.63, -3.14, 2.22, 0.55, 3.3, 0x664c3d);
  part(-4.63, 0.69, -3.14, 2.23, 0.36, 3.29, 0xf1e4d1);
  part(-4.63, 0.91, -2.64, 2.29, 0.25, 2.32, 0x797f75, "road");
  part(-4.63, 0.91, -4.27, 1.57, 0.27, 0.75, 0xffefdc, "", "round");
  furniture(-2.89, -4.25, 1, 0.75, 0.93, 0x855838);
  clock(-2.89, -4.13, 0.9);
  furniture(-0.63, -3.57, 1, 2.64, 2.3, 0x88694e);
  furniture(5.25, -3.9, 1.28, 2.2, 1.93, 0xc3d6d0, "tile");
  furniture(2, -4.39, 2.12, 0.96, 1, 0xd5ceb8);
  part(2, 1, -4.3, 1.37, 0.18, 0.83, 0xffffff, "", "round");
  part(2, 1.81, -4.83, 1.45, 1.4, 0.08, 0x889797);
  furniture(4.1, 4.26, 3.43, 1, 1.12, 0x8d694d);
  part(4.1, 1.04, 4.26, 3.5, 0.09, 1.2, 0xe2ddd2);
  for (let j = 0; j < 4; j++) {
    const a = 2.86 + j * 0.82;
    part(a, 0.56, 3.69, 0.77, 0.83, 0.05, 0x8a6341, "wood");
    part(a + 0.24, 0.79, 3.635, 0.06, 0.17, 0.05, 0xd3bb95);
    part(a, 2.31, 4.53, 0.81, 1.09, 0.71, 0x876240, "wood");
    part(a, 2.31, 4.15, 0.75, 0.97, 0.06, 0xa07b56, "wood");
    part(a + 0.23, 2.04, 4.08, 0.04, 0.19, 0.07, 0x332a1d);
  }
  for (let j = 0; j < 3; j++)
    part(3.1, 1.1 + j * 0.037, 4.16, 0.64, 0.048, 0.64, 0xede9d5, "", "pole");
  part(3.7, 1.25, 4.46, 0.47, 0.32, 0.34, 0xbb935b, "road");
  part(2, 1.24, -4.61, 0.066, 0.4, 0.066, 0x989894);
  part(2, 1.43, -4.47, 0.066, 0.066, 0.32, 0xa5a39d);
  part(1.35, 1.14, -4.44, 0.15, 0.26, 0.15, 0x757868, "", "pole");
  part(1.35, 1.36, -4.44, 0.035, 0.32, 0.035, 0xd7e4d9);
  part(5.26, 2.25, -3.21, 1.43, 0.065, 0.09, 0x403a37);
  for (let i = 0; i < 9; i++)
    part(
      4.66 + i * 0.15,
      1.3,
      -3.17 + 0.038 * (i % 2),
      0.16,
      1.83,
      0.054,
      i % 2 ? 0xa4aeaa : 0xe6e9db,
    );
  for (let i = 0; i < 3; i++) {
    part(-4.56, 0.78, 1.42 + i * 1.09, 0.94, 0.26, 1.05, 0x989679, "road");
    part(
      -5.18,
      1.23,
      1.42 + i * 1.09,
      0.4,
      0.85,
      1.05,
      0x909074,
      "road",
      "box",
      0,
      0,
      0.13,
    );
  }
  part(4.8, 1.39, 4.35, 0.46, 0.68, 0.54, 0x262221);
  part(4.8, 1.23, 4.01, 0.22, 0.28, 0.22, 0xe9dbc5, "", "pole");
  furniture(-4.88, 2.5, 1.53, 0.72, 3.44, 0x736e59, "road");
  part(-5.44, 1, 2.5, 0.42, 0.71, 3.44, 0x736e59, "road");
  furniture(-1.47, 4.45, 1.24, 0.88, 0.74, 0x996851);
  if (!id) {
    if (!keys) {
      part(-1.45, 0.91, 4.4, 0.24, 0.04, 0.16, 0xeec262);
      part(-1.31, 0.92, 4.38, 0.22, 0.04, 0.04, 0xc8c4bc);
      item(-1.46, 4, "Take keys", () => {
        keys = true;
        releaseRoom();
        tone(1240, 0.12, 0.06);
        interior(0);
        message("Got my keys.");
      });
    }
    task(-1.22, -3.31, "Get dressed", "Ready for work.");
    task(2, -3.68, "Brush teeth", "Minty.");
    task(4.43, -3, "Shower", "That woke me up.");
    task(4.67, 3.48, "Make coffee", "Still too hot to drink.");
    task(3, 3.48, "Pack lunch", "Lunch packed.");
  } else {
    const count = Math.min(level * 3, 18);
    for (let j = 0; j < count; j++) {
      let a = [-3, -1.86, -0.82, 0.83, 2, 3.17][j % 6],
        b = 0.95 + Math.floor(j / 6) * 1.17;
      furniture(a, b, 0.58, 0.51, 0.56, 0x69462e);
      part(a, 0.84, b - 0.25, 0.58, 0.72, 0.09, 0x775437, "wood");
      if (level >= 3) clock(a, b, 0.66);
    }
    if (level >= 2)
      for (let j = 0; j < Math.min(16, level * 3); j++)
        part(-5 + j * 0.66, 2.54, 4.8, 0.43, 0.43, 0.05, 0x392f26);
    if (level >= 4) world.children[0].intensity = 0.55;
    if (level >= 5)
      for (let j = 0; j < Math.min(level - 4, 9); j++) {
        let a = -4.8 + 1.19 * j;
        part(a, 1.2, -4.84, 1.1, 2.4, 0.08, 0x594131, "wood");
        part(a + 0.37, 1, -4.77, 0.1, 0.1, 0.1, 0xefcb73, "lit", "round");
      }
    if (level >= 6)
      for (let j = 0; j < level - 5; j++) {
        let a = -4 + (j % 5) * 2,
          b = -3 + Math.floor(j / 5) * 2;
        part(a, 2.86, b, 0.69, 0.31, 0.6, 0x513922, "wood");
        part(a, 2.49, b - 0.27, 0.69, 0.61, 0.07, 0x513922, "wood");
      }
    if (level >= 8) lamp.color.set(0xfe5d2a);
    if (level >= 10) world.children[1].intensity = 0.08;
    if (level >= 13) world.fog = new T.FogExp2(0x261e19, level * 0.011);
  }
  flush();
}
let audio,
  master,
  muted = false,
  nextAlarm = 0,
  nextSound = 0;
function sound() {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
  }
  audio.resume();
  master.gain.value = muted ? 0 : 0.65;
}
function envelope(source, length, volume, delay = 0) {
  const g = audio.createGain(),
    t = audio.currentTime + delay;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(g);
  g.connect(master);
  return t;
}
function tone(f, l, v, d = 0) {
  const o = audio.createOscillator();
  o.frequency.value = f;
  let t = envelope(o, l, v, d);
  o.start(t);
  o.stop(t + l);
}
function noise(l, v, f, d = 0) {
  const buf = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * l),
      audio.sampleRate,
    ),
    arr = buf.getChannelData(0);
  for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
  const o = audio.createBufferSource(),
    filter = audio.createBiquadFilter();
  filter.frequency.value = f;
  o.buffer = buf;
  o.connect(filter);
  o.start(envelope(filter, l, v, d));
}
function thump(d = 0) {
  noise(0.3, 0.42, 350, d);
  tone(84, 0.24, 0.12, d);
}
function sounds(t) {
  if ((mode === "bed" || mode === "wake") && t > nextAlarm) {
    nextAlarm = t + 1200;
    for (let i = 0; i < 3; i++) tone(950, 0.19, 0.1, i * 0.19);
  }
  if (mode === "walk" && !failed && t > nextSound) {
    nextSound = t + 3500 + Math.random() * 5500;
    for (let i = 0; i < 3; i++) {
      tone(2310 - i * 130, 0.12, 0.011, 0.17 * i);
      tone(2570 - i * 120, 0.12, 0.009, 0.17 * i + 0.045);
    }
  }
  if (mode === "walk" && failed && t > nextSound) {
    nextSound = t + 18000 + Math.random() * 29000;
    if (Math.random() < 0.5) {
      noise(0.75, 0.12, 1660);
      thump(0.64);
    } else for (let i = 0; i < 4; i++) noise(0.32, 0.19, 590, i * 0.54);
  }
}
function releaseRoom() {
  if (world === outside) return;
  world.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
  });
}
function visit(id) {
  if (id && (!unlocked.includes(id) || !failed)) {
    noise(0.18, 0.14, 1700);
    message("Locked.", 1200);
    return;
  }
  if (id && !visited.includes(id)) visited.push(id);
  thump();
  interior(id);
  place(0, 3.49);
}
function leave() {
  if (!keys) {
    message("My keys…");
    return;
  }
  thump();
  releaseRoom();
  world = outside;
  blocks = streetBlocks;
  items = streetItems;
  mode = "walk";
  const door = doors[houseId];
  place(...door.out, door.angle + pi);
}
const home = doors[0];
let cockpit;
function enterCar() {
  mode = "car";
  thump();
  place(...home.seat, home.angle, -0.14, 1.34);
  parked.visible = false;
  if (!cockpit) {
    chunk(home.a, home.b, home.angle);
    part(-4.3, 1.82, 5, 2, 0.1, 2.85, 0x242423);
    part(-4.3, 0.87, 4.25, 2, 0.42, 0.78, 0x242527);
    for (let s of [-1, 1]) {
      part(
        -4.3 + s * 0.92,
        1.35,
        4.28,
        0.11,
        1.2,
        0.16,
        0x282624,
        "",
        "box",
        0.31,
      );
      part(-4.3 + s * 0.92, 0.67, 5.3, 0.13, 0.7, 2.62, 0x382f29);
      part(-4.3 + s * 0.92, 1.37, 5.8, 0.14, 1.13, 0.22, 0x302f2d);
      part(-4.3 + s * 0.36, 1, 6.07, 0.65, 1.19, 0.26, 0x342e27);
    }
    part(-4.3, 0.86, 3.42, 1.9, 0.16, 1.42, 0x89372b);
    part(-4.3, 1.61, 4.58, 0.48, 0.16, 0.07, 0x66645b);
    part(-3.89, 1.01, 4.82, 0.4, 0.09, 0.08, 0x181819);
    part(-3.89, 1.01, 4.82, 0.48, 0.48, 0.48, 0x141414, "", "ring", -0.22);
    part(-4.3, 0.39, 5.1, 1.95, 0.17, 2.5, 0x211e1c);
    part(-4.44, 0.88, 4.68, 0.4, 0.32, 0.09, 0x101114);
    for (let i = 0; i < 4; i++)
      part(-4.56 + i * 0.08, 0.94, 4.74, 0.05, 0.017, 0.03, 0xc49d5b, "lit");
    for (let s of [-1, 1]) {
      part(
        -3.89 + 0.105 * s,
        1.077,
        4.63,
        0.186,
        0.186,
        0.07,
        0x131415,
        "",
        "round",
      );
      for (let j = 0; j < 11; j++)
        part(
          -3.89 + 0.105 * s + 0.071 * Math.cos(j * 0.31),
          1.077 + 0.071 * Math.sin(j * 0.31),
          4.672,
          0.009,
          0.016,
          0.01,
          0xf0cf8e,
          "lit",
        );
      part(
        -3.93 + 0.105 * s,
        1.091,
        4.678,
        0.08,
        0.009,
        0.012,
        0xef4329,
        "lit",
        "box",
        0,
        0,
        -0.33,
      );
    }
    flush();
    cockpit = group;
  }
  cockpit.visible = true;
}
function crank() {
  if (mode !== "car") return;
  mode = "cranking";
  for (let i = 0; i < 9; i++) {
    noise(0.26, 0.68, 540, 0.18 * i);
    tone(62 + (i % 3) * 6, 0.26, 0.24, 0.18 * i);
  }
}
let elapsed = 0;
function exitCar() {
  thump();
  parked.visible = true;
  cockpit.visible = false;
  place(...home.car, home.angle + pi);
  mode = "walk";
  nextSound = performance.now() + 12000;
}
function ending() {
  mode = "sit";
  place(40.57, -10, -pi / 2, 0, 1.18);
  message("");
  elapsed = 0;
}
function transitions(dt) {
  if (mode === "cranking") {
    elapsed += dt;
    if (elapsed > 0.72) daylight(false);
    if (elapsed > 2) {
      if (!failed)
        message("Guess I’ll catch the bus out on the main road.", 5400);
      failed = true;
      mode = "car";
      elapsed = 0;
    }
  } else if (mode === "sit") {
    elapsed += dt;
    if (elapsed > 2.3) $("veil").style.opacity = 1;
    if (elapsed > 3) {
      interior(0);
      mode = "wake";
      place(-3.69, -3.2, -0.68, -0.19, 1.18);
      $("veil").style.opacity = 0;
      elapsed = 0;
    }
  }
}
function wake() {
  keys = failed = false;
  visited = [];
  morning.clear();
  daylight(true);
  releaseRoom();
  interior(0);
  mode = "bed";
  place(-3.69, -3.2, -0.68, -0.19, 1.18);
  elapsed = 0;
  nextAlarm = 0;
  message("");
}
function options() {
  if (mode === "bed")
    return [
      [
        "Silence alarm",
        () => {
          mode = "up";
          message("Time for work.");
        },
      ],
    ];
  if (mode === "up")
    return [
      [
        "Get up",
        () => {
          mode = "room";
          place(-2.24, -2.63, pi, 0);
          message(
            matchMedia("(pointer:coarse)").matches
              ? "Left thumb to walk · Drag right side to look"
              : "WASD to walk · Drag to look · E to interact",
            5500,
          );
        },
      ],
    ];
  if (mode === "wake")
    return [
      [
        "End",
        () => {
          mode = "title";
          releaseRoom();
          world = outside;
          pause();
        },
      ],
    ];
  if (mode === "car")
    return [
      ["Turn key", crank],
      ["Get out", exitCar],
    ];
  if (!["walk", "room"].includes(mode)) return [];
  let list = [];
  for (let [a, b, label, fn, r] of items) {
    let d = dist(x - a, z - b);
    if (d > r) continue;
    let name = typeof label === "function" ? label() : label;
    if (name) list.push([name, fn, d]);
  }
  return list.sort((a, b) => a[2] - b[2]).slice(0, 2);
}
let last = "",
  held = {},
  move = null,
  look = null,
  mx = 0,
  mz = 0;
function ui() {
  const list = options(),
    key = list.map((a) => a[0]).join();
  if (last === key) return;
  last = key;
  $("actions").replaceChildren();
  for (let [i, [name]] of list.entries()) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      if (active) options()[i]?.[1]();
      ui();
    };
    $("actions").append(b);
  }
}
function reset() {
  held = {};
  move = look = null;
  mx = mz = 0;
  $("stick").firstChild.style.transform = "";
}
function pause() {
  dirty = true;
  active = false;
  reset();
  $("play").hidden = true;
  $("menu").hidden = false;
  $("begin").textContent = mode === "title" ? "BEGIN" : "RESUME";
  audio?.suspend();
}
$("pause").onclick = pause;
$("begin").onclick = () => {
  sound();
  active = true;
  $("menu").hidden = true;
  $("play").hidden = false;
  if (mode === "title") wake();
  ui();
};
$("sound").onclick = () => {
  muted = !muted;
  $("waves").style.display = muted ? "none" : "";
  if (active) sound();
};
addEventListener("blur", () => {
  if (active) pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && active) pause();
});
addEventListener("keydown", (e) => {
  if (!active || e.repeat) return;
  held[e.code] = true;
  if (e.code === "Escape") pause();
  if (e.code === "KeyE" || e.code === "Space") {
    e.preventDefault();
    options()[0]?.[1]();
    ui();
  }
});
addEventListener("keyup", (e) => delete held[e.code]);
const pad = $("play");
pad.onpointerdown = (e) => {
  if (e.target.closest("button")) return;
  pad.setPointerCapture(e.pointerId);
  let p = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (
    (e.pointerType !== "mouse" && p.x < innerWidth * 0.45) ||
    dist(p.x - innerWidth * 0.08 - 54, p.y - innerHeight * 0.9 + 54) < 60
  )
    move = p;
  else look = p;
};
pad.onpointermove = (e) => {
  if (move?.id === e.pointerId) {
    let a = e.clientX - move.x,
      b = e.clientY - move.y,
      s = Math.max(39, dist(a, b));
    mx = a / s;
    mz = b / s;
    $("stick").firstChild.style.transform =
      "translate(" + mx * 35 + "px," + mz * 35 + "px)";
  } else if (look?.id === e.pointerId) {
    yaw -= (e.clientX - look.x) * 0.005;
    pitch = T.MathUtils.clamp(
      pitch - (e.clientY - look.y) * 0.005,
      -1.56,
      1.56,
    );
    look.x = e.clientX;
    look.y = e.clientY;
  }
};
pad.onlostpointercapture =
  pad.onpointercancel =
  pad.onpointerup =
    (e) => {
      if (move?.id === e.pointerId) {
        move = null;
        mx = mz = 0;
        $("stick").firstChild.style.transform = "";
      }
      if (look?.id === e.pointerId) look = null;
    };
function clear(a, b) {
  if (world === outside && (a < -35 || b < -35 || b > 467 || a > 494))
    return false;
  return !blocks.some(
    ([u, v, w, d]) => Math.abs(u - a) < w && Math.abs(v - b) < d,
  );
}
let travel = 0;
function walk(dt) {
  yaw += dt * 1.9 * ((held.ArrowLeft || 0) - (held.ArrowRight || 0));
  let mobile = mode === "walk" || mode === "room";
  $("stick").hidden = !mobile;
  if (!mobile) return;
  let a = mx + (held.KeyD || 0) - (held.KeyA || 0),
    b =
      mz +
      (held.KeyS || held.ArrowDown || 0) -
      (held.KeyW || held.ArrowUp || 0);
  if (!a && !b) return;
  let s = (dt * (mode === "walk" ? 1.94 : 1.83)) / Math.max(1, dist(a, b)),
    u = x,
    v = z;
  let dx = (a * Math.cos(yaw) + b * Math.sin(yaw)) * s,
    dz = (b * Math.cos(yaw) - a * Math.sin(yaw)) * s;
  if (clear(x + dx, z)) x += dx;
  if (clear(x, z + dz)) z += dz;
  travel += dist(x - u, z - v);
  if (travel > 0.97) {
    travel = 0;
    noise(0.28, 0.19, mode === "room" ? 420 : 810);
    tone(97, 0.11, 0.033);
  }
}
let prev = 0;
// A single depth-aware finishing pass for contact shading, highlights and grain.
const target = new T.WebGLRenderTarget(1, 1, {
  depthTexture: new T.DepthTexture(1, 1),
});
const screen = new T.Scene(),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const finish = new T.ShaderMaterial({
  uniforms: {
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    px: { value: new T.Vector2() },
  },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v;
 uniform sampler2D colorMap,depthMap;
 uniform vec2 px;
 float depth(vec2 u){return .045/(1.-texture2D(depthMap,u).r*.99970968);}
 void main(){
 vec2 q=v-.5,uv=.5+q*(.973+.05*dot(q,q));
 vec3 c=texture2D(colorMap,uv).rgb;
 float z=depth(uv);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float ao=0.;
 vec3 bloom=vec3(0.);
 float a=grain*6.28;
 vec2 r=vec2(cos(a),sin(a));
 for(int i=0;i<10;i++){
 r=mat2(-.737,.675,-.675,-.737)*r;
 float f=float(i)*.1+.1;
 vec2 offset=px*r*f;
 float dz=z-depth(uv+offset*clamp(190./z,3.,48.));
 ao+=smoothstep(.015,.13,dz)*(1.-smoothstep(.2,1.4,dz));
 vec3 nearColor=texture2D(colorMap,uv+offset*14.).rgb;
 bloom+=max(nearColor-.54,0.);
 }
 c=c*(1.-.063*ao)+bloom*.067;
 c=pow(c,vec3(.96,.962,.984));
 c=mix(c,vec3(dot(c,vec3(.25,.65,.1))),.11);
 c+=vec3(.004,.004,.003);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(grain-.5)*.032;
 }`,
});
screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), finish));
function render() {
  const { width, height } = renderer.domElement;
  if (width !== target.width || height !== target.height) {
    target.setSize(width, height);
    finish.uniforms.px.value.set(1 / width, 1 / height);
  }
  renderer.setRenderTarget(target);
  renderer.render(world, camera);
  renderer.setRenderTarget(null);
  renderer.render(screen, flat);
}

function frame(t) {
  const dt = Math.min(0.08, (t - prev) / 1000);
  prev = t;
  if (!dirty && !active) {
    requestAnimationFrame(frame);
    return;
  }
  dirty = false;
  if (active && dt > 0.039) slow++;
  else slow = Math.max(0, slow - 1);
  if (slow > 32 && quality > 0.66) {
    quality *= 0.82;
    slow = 0;
    resize();
  }
  if (mode === "title") place(9, 4.35, -pi / 2 + 0.105, 0.1, 1.63);
  if (active) {
    walk(dt);
    transitions(dt);
    sounds(t);
    ui();
  }
  camera.position.set(x, height + 0.019 * Math.sin(travel * 2 * pi), z);
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  bend.value = world === outside ? 3.45 : 0;
  if (world === outside) neighborhood();
  render();
  requestAnimationFrame(frame);
}
$("begin").disabled = false;
$("begin").textContent = "BEGIN";
requestAnimationFrame(frame);
