import {
  furnish,
  houseTextures,
  intoRoom,
  roomLight,
  daylightThroughBlinds,
} from "./interior.js";
import * as T from "./three.js";
import { morningRoutine } from "./morning.js?v=5";
import { makeHands } from "./hands.js?v=5";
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
houseTextures(tex);
let buildingRoom = false;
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
 vec4 p=modelMatrix*instanceMatrix*vec4(transformed,1.);
 lot=p.xyz;
 // A continuous change of coordinates keeps fixed lots and streets aligned.
 p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
 vec4 mvPosition=viewMatrix*p;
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
  ceramic: new T.CylinderGeometry(0.5, 0.5, 1, 32, 1, true),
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
  const inside = buildingRoom && !["lit", "glow", "shade"].includes(type);
  const material = inside ? "house-" + type : type;
  const key = shape + material;
  if (!mats[material]) {
    let opts = { map: tex[type] || null };
    if (type === "cup") opts.side = T.DoubleSide;
    if (type === "leaves")
      Object.assign(opts, { side: T.DoubleSide, alphaTest: 0.36 });
    if (type === "glow" || type === "shade")
      Object.assign(opts, {
        transparent: true,
        depthWrite: false,
        opacity: type === "shade" ? 0.94 : 0.84,
        blending: type === "glow" ? T.AdditiveBlending : T.NormalBlending,
      });
    mats[material] = ["lit", "glow", "shade", "leaves"].includes(type)
      ? new T.MeshBasicMaterial(opts)
      : new T.MeshLambertMaterial(opts);
    mats[material].onBeforeCompile = inside
      ? (shader) => {
          lightMaterial(shader);
          roomLight(shader);
        }
      : lightMaterial;
  }
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  obj.scale.set(w, h, d);
  obj.updateMatrix();
  (batches[key] ??= { shape, type: material, list: [] }).list.push([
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
function prop(a, h, b, draw, parent = world) {
  const saved = [group, origin, batches, cos, sin, ox, oz];
  chunk();
  draw();
  flush();
  const node = group;
  parent.add(node);
  node.position.set(a, h, b);
  [group, origin, batches, cos, sin, ox, oz] = saved;
  return node;
}
function item(x, z, label, fn, r = 1.85, y = 1.1, id) {
  const [a, b] = point(x, z);
  const entry = { a, b, label, fn, r, y, id };
  items.push(entry);
  return entry;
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
  const door = doors[id],
    live = home || unlocked.includes(id);
  block(0, -5, 14, 10);
  door.solid = blocks.at(-1);

  shadow(0, -1, 26, 22);
  shadow(0, 0, 22, 10);
  if (live) {
    for (let s of [-1, 1]) {
      part(6.5 * s, 1.67, -5, 1, 3.34, 10, wall, "siding");
      part(3.89 * s, 1.67, -0.05, 6.24, 3.34, 0.11, wall, "siding");
      part(0.75 * s, 1.22, 0.07, 0.14, 2.44, 0.21, 0xeee5d4);
    }
    part(0, 2.89, 0, 1.6, 0.92, 0.13, wall, "siding");
    part(0, 2.43, 0.07, 1.66, 0.13, 0.21, 0xeee5d4);
    part(0, 1.67, -10, 14, 3.34, 0.24, wall, "siding");
    part(0, 3.29, -5, 13, 0.1, 10, wall);
  } else {
    part(0, 1.67, -5, 14, 3.34, 10, wall, "siding");
    part(0, 1.67, 0.009, 14, 3.34, 1, wall, "facade", "plane");
  }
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
      live ? 0.66 : -0.59,
      3.43,
      0.2,
      live ? 1.7 : 4.2,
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
  const paint = home ? 0x813222 : pick([0x544638, 0x46504b, 0x695543]);
  if (live) {
    const [hx, hz] = point(-0.7, 0.05);
    door.pivot = prop(hx, 0.16, hz, () => {
      part(0.7, 1.12, 0, 1.41, 2.26, 0.105, paint);
      for (let t of [-1, 1]) {
        for (let u of [0.52, 1.58])
          part(0.7, u, 0.064 * t, 1.09, 0.77, 0.034, 0x60402d, "wood");
        part(1.22, 1, 0.118 * t, 0.125, 0.125, 0.125, 0xd1a05b, "", "round");
      }
      for (let j = 0; j < 5; j++)
        part(0.3 + j * 0.2, 1.63, 0, 0.16, 0.49, 0.19, 0xd8b388, "lit");
    });
    door.pivot.rotation.y = door.angle;
    door.pivot.userData.dynamic = true;
  } else {
    part(0, 1.2, 0.06, 1.44, 2.4, 0.2, 0xeee5d4);
    part(0, 1.14, 0.18, 1.21, 2.28, 0.1, paint);
    part(0.45, 1.03, 0.26, 0.11, 0.11, 0.11, 0xd1a05b, "", "round");
  }
  for (let s of [-1, 1]) part(1.4 * s, 1.5, 1.68, 0.15, 3, 0.15, 0xede6cf);
  part(0, 2.98, 1, 3.4, 0.22, 2.25, roof, "roof", "box", 0.15);
  part(0, 0.1, 1, 3.4, 0.2, 2.2, 0xbcb49e);
  part(-1, 1.97, 0.23, 0.21, 0.36, 0.2, 0xffecac, "lit");
  glow(-1, 1.97, 0.37, 4.5);
  if (!live) {
    for (let s of [-1, 1]) {
      part(-1, 1.97 + s * 0.21, 0.23, 0.3, 0.067, 0.31, 0x2d2418);
      part(0, 1.24 + s * 0.49, 0.23, 0.85, 0.7, 0.05, 0x503d2d);
    }
    for (let j = 0; j < 5; j++)
      part(-0.32 + j * 0.16, 1.74, 0.263, 0.135, 0.51, 0.02, 0xd8b388, "lit");
  }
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
  if (home) item(-3.31, 5.35, "Driver door", null, 2.55, 0.94);
  item(0.5, 0.08, "Front door", null, 2.65, 1.15, id);
  if (home) {
    flush();
    chunk(ox, oz, Math.atan2(sin, cos));
  }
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
  item(40, -10, "Sit and wait", ending, 2.9, 0.72);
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
  if (!g.isGroup || g === parked || g.userData.dynamic) continue;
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
  outside.fog.density = 0.017;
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
function task(a, b, label, result, y) {
  item(
    a,
    b,
    label,
    () => {
      morning.add(label);
      message(result, 1800);
    },
    2.3,
    y,
  );
}
const morningSteps = new Map();
let routine = {},
  props = {},
  room = null,
  passable = false;
function interior(id) {
  buildingRoom = true;
  scene();
  houseId = id;
  props = {};
  routine = {};
  let level = id ? visited.indexOf(id) + 1 : 0;
  world.children[0].intensity = 1.08;
  world.children[1].intensity = 0.5;
  function wall(a, b, w, d, c = 0xd5c6ab) {
    part(
      a,
      1.53,
      b,
      w,
      3.06,
      d,
      level ? [0x969986, 0xc19c7f, 0xaaa78b][level % 3] : c,
      "concrete",
    );
    part(a, 0.1, b, w + 0.06, 0.2, d + 0.06, 0xf6ecd9);
    block(a, b, w, d);
  }
  part(0, -0.01, 0, 12, 0.06, 10, 0xf4e5d6, "floor");
  part(0, 3.1, 0, 12, 0.1, 10, 0xe2d9cc);
  for (let s of [-1, 1]) {
    wall(s * 6, 0, 0.16, 10, s < 0 ? 0x7b9187 : 0x9ca798);
    if (s < 0) wall(0, -5, 12, 0.16, 0x82958d);
    wall(3.41 * s, 4.87, 5.26, 0.16);
  }
  wall(0, -2.3, 0.15, 5.4);
  wall(-4.45, 0, 3.1, 0.15);
  wall(-0.48, 0, 0.96, 0.15);
  wall(4.15, 0, 3.7, 0.15);
  for (let a of [-3, 3])
    for (let b of [-2.5, 2.5]) {
      part(a, 3, b, 0.58, 0.08, 0.58, 0xffefcb, "lit", "pole");
    }
  let lamp = new T.PointLight(0xffcc82, 2.2, 7);
  lamp.position.set(-3.25, 1.41, -4);
  world.add(lamp);
  furnish({ part, block, shadow, level });
  part(-1.733, 0.039, 2.23, 4.33, 0.021, 2.791, 0xffffff, "rug");
  part(-2.89, 1.14, -4.58, 0.065, 0.86, 0.065, 0x674a28);
  part(-2.89, 1.401, -4.58, 0.405, 0.326, 0.405, 0xffdf9f, "lit", "pole");

  // Three drawers in a 96 cm chest. The top drawer slides toward the bed.
  for (let j = 0; j < 3; j++) {
    const drawer = prop(-1.108, 0.241 + j * 0.274, -3.57, () => {
      part(0, 0, 0, 0.052, 0.251, 1.172, 0x91583a, "veneer");
      part(-0.035, 0, 0, 0.021, 0.193, 1.094, 0x78462e, "veneer");
      part(-0.092, 0, 0, 0.021, 0.023, 0.167, 0xc7a266);
      for (let s of [-1, 1]) {
        part(-0.062, 0, s * 0.074, 0.067, 0.023, 0.021, 0xbb904d);
        part(0.274, 0, s * 0.563, 0.517, 0.188, 0.027, 0x915e3c, "veneer");
      }
      part(0.266, -0.105, 0, 0.496, 0.021, 1.127, 0x5d3927, "veneer");
      part(0.246, -0.052, -0.293, 0.327, 0.079, 0.365, 0xe0cfa7, "linen");
      part(0.246, 0.003, -0.293, 0.327, 0.037, 0.365, 0x56655f, "linen");
    });
    if (j === 2) props.drawer = drawer;
  }
  block(-0.818, -3.57, 0.646, 1.304);
  for (let s of [-1, 1])
    part(
      -0.815,
      0.491,
      -3.57 + s * 0.62,
      0.622,
      0.907,
      0.06,
      0x67402c,
      "veneer",
    );
  part(-0.815, 0.959, -3.57, 0.72, 0.081, 1.34, 0x976344, "veneer");
  part(-0.567, 0.492, -3.57, 0.116, 0.921, 1.198, 0x503529, "veneer");
  part(-0.815, 0.054, -3.57, 0.636, 0.108, 1.282, 0x563725, "veneer");
  props.alarm = prop(-2.89, 0.938, -4.11, () =>
    part(0, 0, 0, 0.32, 0.059, 0.11, 0x883a2a),
  );

  part(0, 2.65, 4.86, 1.65, 0.8, 0.13, 0xd5c6ab);
  for (const side of [-1, 1])
    part(0.737 * side, 1.17, 4.89, 0.11, 2.34, 0.36, 0xeee6d3);
  part(0, 0.021, 4.96, 1.55, 0.064, 0.48, 0x7d5f4e);
  part(0, 2.25, 4.89, 1.61, 0.135, 0.36, 0xeee6d3);
  furniture(-4.59, -3.65, 1.926, 0.405, 2.142, 0x623827, "veneer");
  part(-4.59, 0.51, -3.65, 1.93, 0.226, 2.142, 0xe2dacd, "linen");
  part(-4.59, 0.641, -3.34, 1.973, 0.162, 1.542, 0x6e857e, "linen");
  furniture(-2.89, -4.25, 1, 0.72, 0.93, 0x724528, "veneer");
  const alarmBody = prop(-2.89, 0.847, -4.13, () => clock(0, 0, 0));
  alarmBody.scale.setScalar(0.613);
  props.alarm.scale.setScalar(0.613);
  // A recessed shower with a low tray, tiled side wall and a sliding curtain.
  furniture(5.25, -3.9, 1.28, 0.14, 1.93, 0xc3d6d0, "tile");
  part(4.56, 1.14, -4, 0.08, 2.28, 1.89, 0xc3d6d0, "tile");
  part(5.25, 1.14, -4.89, 1.38, 2.28, 0.04, 0xd1dcd9, "tile");
  part(5.25, 0.165, -3.03, 1.28, 0.14, 0.087, 0xebe4dc);
  for (let j = 0; j < 5; j++)
    part(5.25, 0.47 + j * 0.4, -4.86, 1.38, 0.012, 0.015, 0x88847a);
  furniture(2, -4.39, 2.12, 0.851, 1, 0x3f5850, "veneer");
  part(2, 0.918, -4.298, 0.715, 0.068, 0.418, 0xf6f6ef, "", "round");
  part(2, 0.95, -4.298, 0.622, 0.015, 0.342, 0xc2ccc3, "", "round");
  part(2, 0.96, -4.298, 0.058, 0.009, 0.058, 0x544c40, "", "pole");
  furniture(4.1, 4.26, 3.43, 0.876, 1.12, 0x405750, "veneer");
  part(4.1, 0.902, 4.26, 3.5, 0.066, 1.2, 0xe2ddd2);
  for (let j = 0; j < 4; j++) {
    const a = 2.86 + j * 0.82;
    part(a, 0.45, 3.69, 0.77, 0.768, 0.05, 0x41544e, "veneer");
    part(a + 0.24, 0.638, 3.615, 0.03, 0.152, 0.041, 0xd3bb95);
    part(a, 2.356, 4.53, 0.81, 0.88, 0.71, 0x876240, "wood");
    part(a, 2.356, 4.15, 0.75, 0.78, 0.06, 0xa07b56, "wood");
    part(a + 0.23, 2.125, 4.08, 0.04, 0.19, 0.07, 0x332a1d);
  }
  part(3.332, 0.955, 4.1, 1.426, 0.04, 0.65, 0xad7e4e, "veneer");
  for (let j of [-1, 1]) {
    part(3.736 + j * 0.133, 1.051, 4.145, 0.011, 0.152, 0.22, 0x627b76);
    part(3.736, 1.051, 4.145 + j * 0.11, 0.277, 0.152, 0.011, 0x6c8880);
  }
  props.lid = prop(3.736, 1.127, 4.255, () => {
    part(0, 0, -0.11, 0.286, 0.016, 0.231, 0x5f3930);
    part(0, 0.01, -0.11, 0.253, 0.006, 0.192, 0x914f37);
  });
  props.lid.rotation.x = 1.68;
  part(3.736, 0.982, 4.145, 0.271, 0.015, 0.217, 0x374b41);
  part(2, 1.039, -4.579, 0.041, 0.248, 0.041, 0xbbbcb2, "", "pole");
  part(2, 1.162, -4.489, 0.044, 0.043, 0.217, 0xc3c0b8);
  part(2, 1.144, -4.39, 0.038, 0.04, 0.036, 0x9b988f);
  part(2.492, 0.973, -4.391, 0.087, 0.115, 0.087, 0x4a7068, "", "pole");
  props.brush = prop(2.492, 1.061, -4.391, () => {
    part(0, 0, 0, 0.027, 0.33, 0.027, 0x448d89);
    for (let i = 0; i < 7; i++)
      part(
        0.024,
        0.094 + i * 0.012,
        0,
        0.039,
        0.009,
        0.035,
        i % 3 ? 0xfff9ee : 0x9cc5c0,
      );
    part(0, -0.056, 0, 0.041, 0.122, 0.041, 0xe3f2eb);
    for (let i = 0; i < 5; i++)
      part(0, -0.108 + i * 0.018, 0.021, 0.035, 0.006, 0.004, 0x266667);
  });
  props.water = prop(2, 1.044, -4.39, () =>
    part(0, 0, 0, 0.013, 0.179, 0.013, 0x9dcdd8),
  );
  props.water.visible = false;

  part(5.26, 2.25, -3.21, 1.43, 0.065, 0.09, 0x403a37);
  props.curtain = prop(4.66, 0, 0, () => {
    for (let i = 0; i < 9; i++)
      part(
        i * 0.15,
        1.3,
        -3.17 + 0.038 * (i % 2),
        0.16,
        1.83,
        0.054,
        i % 2 ? 0xa4aeaa : 0xe6e9db,
      );
  });
  props.spray = prop(5.2, 1.18, -3.62, () => {
    for (let j = 0; j < 17; j++)
      part(
        Math.sin(j) * 0.18,
        0,
        Math.cos(j) * 0.14,
        0.008,
        1.54,
        0.008,
        0xa8c0c3,
      );
  });
  props.spray.visible = false;
  for (let i = 0; i < 3; i++) {
    part(
      -4.838,
      0.461,
      1.69 + i * 0.81,
      0.806,
      0.194,
      0.796,
      0x8a9b83,
      "linen",
    );
    part(
      -5.31,
      0.767,
      1.69 + i * 0.81,
      0.324,
      0.74,
      0.798,
      0x7e9183,
      "linen",
      "box",
      0,
      0,
      0.13,
    );
  }
  part(4.8, 1.134, 4.264, 0.282, 0.397, 0.21, 0x282926);
  part(4.8, 1.295, 4.09, 0.28, 0.101, 0.216, 0x333332);
  part(4.8, 1.241, 4.076, 0.069, 0.043, 0.071, 0x87795f, "", "pole");
  part(4.8, 0.955, 4.11, 0.278, 0.036, 0.304, 0x3a3834);
  for (let i = 0; i < 6; i++)
    part(4.714 + 0.034 * i, 0.975, 4.058, 0.016, 0.005, 0.143, 0x93928a);
  if (!id) routine = morningRoutine(props, part, prop);
  furniture(-5.013, 2.5, 1.16, 0.382, 2.67, 0x485951, "linen");
  part(-5.459, 0.67, 2.5, 0.282, 0.718, 2.67, 0x4e6059, "linen");
  furniture(-1.47, 4.45, 1.24, 0.88, 0.74, 0x996851);
  if (!id) {
    if (!keys) {
      props.keys = prop(-1.45, 0.91, 4.36, () => {
        part(-0.085, 0, 0, 0.13, 0.12, 0.13, 0xd9ab63, "", "ring", pi / 2);
        part(-0.012, 0, 0, 0.111, 0.043, 0.093, 0x232327);
        part(0.11, 0, 0, 0.145, 0.016, 0.035, 0xe8c57d);
        for (let k = 0; k < 3; k++)
          part(0.12 + k * 0.023, 0, 0.021, 0.012, 0.017, 0.027, 0xf7cb83);
        part(-0.084, 0, 0.115, 0.059, 0.018, 0.16, 0xa03024);
      });
      props.keys.scale.setScalar(0.65);
      item(
        -1.45,
        4.36,
        "Take keys",
        () => {
          keys = true;
          props.keys.visible = false;
        },
        2.52,
        0.91,
      );
    }
    task(-1.27, -3.57, "Get dressed", "Ready for work.", 1.04);
    task(1.35, -4.39, "Brush teeth", "Minty.", 1.41);
    task(5.04, -3.13, "Shower", "That woke me up.", 1.53);
    task(4.8, 4.01, "Make coffee", "Just how I like it.", 1.31);
    task(3.11, 4.15, "Pack lunch", "Lunch packed.", 1.29);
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
        part(-5 + j * 0.66, 2.54, 4.73, 0.43, 0.43, 0.05, 0x392f26);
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
  buildingRoom = false;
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
function envelope(source, length, volume, delay = 0, destination = master) {
  const g = audio.createGain(),
    t = audio.currentTime + delay;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(g);
  g.connect(destination);
  return t;
}
function tone(f, l, v, d = 0) {
  const o = audio.createOscillator();
  o.frequency.value = f;
  let t = envelope(o, l, v, d);
  o.start(t);
  o.stop(t + l);
}
function noise(l, v, f, d = 0, destination = master) {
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
  o.start(envelope(filter, l, v, d, destination));
}
function thump(d = 0) {
  noise(0.3, 0.42, 350, d);
  tone(84, 0.24, 0.12, d);
}
let distant = null;
let nextWater = 0;
function sounds(t) {
  if (mode === "room" && !houseId && props.spray.visible && t > nextWater) {
    const d = props.spray
      .getWorldPosition(new T.Vector3())
      .distanceTo(camera.position);
    noise(0.74, 0.19 / (1 + 0.4 * d * d), 3000);
    nextWater = t + 206;
  }
  if (distant) {
    distant.node.pan.value = Math.sin(distant.angle + yaw);
    if (t > distant.until) {
      distant.node.disconnect();
      distant = null;
    }
  }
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
    const pan = audio.createStereoPanner();
    pan.connect(master);
    distant = {
      angle: (Math.random() < 0.5 ? -2.26 : 2.26) - yaw,
      node: pan,
      until: t + 4800,
    };
    pan.pan.value = Math.sin(distant.angle + yaw);
    if (Math.random() < 0.5) {
      noise(0.75, 0.12, 1660, 0, pan);
      noise(0.38, 0.34, 350, 0.64, pan);
    } else
      for (let i = 0; i < 4; i++)
        noise(0.31, 0.17 - i * 0.018, 590, i * 0.54, pan);
  }
}
// Interior geometry and collision boxes share the street coordinate system.
function localPoint(id, a, b) {
  const { angle, a: u, b: v } = doors[id],
    c = Math.cos(angle),
    s = Math.sin(angle);
  return [u + c * a + s * b, v - s * a + c * b];
}
function offset(id, a, b) {
  const d = doors[id],
    c = Math.cos(d.angle),
    s = Math.sin(d.angle);
  return [(a - d.a) * c - (b - d.b) * s, (a - d.a) * s + (b - d.b) * c];
}
function releaseRoom() {
  if (!room) return;
  if (!houseId) hands.reset();
  room.removeFromParent();
  room.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
  });
  doors[houseId].pivot.rotation.y = doors[houseId].angle;
  passable = false;
  room = null;
  blocks = streetBlocks;
  items = streetItems;
}
function mountRoom(id) {
  if (room && houseId === id) return;
  releaseRoom();
  if (id && !visited.includes(id)) visited.push(id);
  interior(id);
  room = new T.Group();
  room.userData.light = world.children[0].intensity;
  room.userData.sun = world.children[1].intensity;
  room.userData.mist = world.fog.density;
  const door = doors[id];
  const [u, v] = localPoint(id, 0, -4.98);
  room.position.set(u, 0.18, v);
  room.rotation.y = door.angle;
  room.updateMatrix();
  intoRoom.value.copy(room.matrix).invert();
  for (const node of [...world.children].slice(2)) room.add(node);
  const localBlocks = blocks.map(([a, b, w, d]) => [
    ...localPoint(id, a, b - 4.98),
    ...(Math.abs(Math.cos(door.angle)) > 0.5 ? [w, d] : [d, w]),
  ]);
  blocks = streetBlocks.filter((b) => b !== door.solid).concat(localBlocks);
  items = streetItems.concat(
    items.map((o) => {
      const [a, b] = localPoint(id, o.a, o.b - 4.98);
      return { ...o, a, b, y: o.y + 0.18 };
    }),
  );
  world = outside;
  world.add(room);
  if (!id) {
    for (const [label, count] of morningSteps) {
      for (const step of routine[label].slice(0, count)) step.pose(1);
      routine[label][count - 1].carry?.(0);
    }
  }
}
function threshold() {
  if (!room) return;
  const [a, b] = offset(houseId, x, z);
  if (b < 0 && mode === "walk") mode = "room";
  else if (b >= 0 && mode === "room") mode = "walk";
  if (mode === "walk" && dist(a, b) > 8) {
    if (passable) thump();
    releaseRoom();
  }
}
const home = doors[0];
let cockpit;
let ignition, driverDoor, lamps;
function buildCar() {
  parked.visible = false;
  if (!cockpit) {
    chunk(home.a, home.b, home.angle);
    const red = 0x7e3024;
    part(-4.3, 1.7, 5.06, 1.92, 0.18, 2.73, red);
    part(-4.3, 1.04, 6.42, 1.89, 0.27, 0.44, red);
    for (let s of [-1, 1]) {
      part(-4.3 + s * 0.94, 0.78, 6.22, 0.12, 0.64, 0.88, red);
      part(
        -4.3 + s * 0.86,
        1.35,
        6.38,
        0.22,
        0.88,
        0.26,
        red,
        "",
        "box",
        -0.44,
      );
      part(
        -4.3 + s * 0.905,
        1.38,
        4.14,
        0.095,
        0.89,
        0.155,
        red,
        "",
        "box",
        0.44,
      );
      part(-4.3 + s * 0.93, 1.36, 5.81, 0.12, 0.8, 0.15, red);
      part(-4.3 + s * 0.44, 1.4, 6.04, 0.46, 0.32, 0.21, 0x352e26, "", "round");
    }
    part(-4.3, 0.42, 5.05, 1.94, 0.28, 4.5, red);
    for (let s of [-1, 1]) {
      part(-4.3, 0.72, 5.05 + s * 1.57, 1.97, 0.52, 1.37, red);
      part(-4.3, 0.5, 5.05 + s * 2.27, 1.97, 0.15, 0.08, 0xa49d91);
      part(-4.3, 0.72, 5.05 + s * 2.27, 0.5, 0.2, 0.04, 0xd8ceb9);
      for (let t of [-1, 1]) {
        part(
          -4.3 + 0.68 * t,
          0.85,
          5.05 + s * 2.26,
          0.5,
          0.19,
          0.06,
          s === 1 ? 0xa62319 : 0xffedbc,
        );
        part(
          -4.3 + 0.94 * t,
          0.43,
          5.05 + s * 1.45,
          0.78,
          0.23,
          0.78,
          0x19191b,
          "",
          "pole",
          0,
          0,
          pi / 2,
        );
        part(
          -4.3 + 1.04 * t,
          0.43,
          5.05 + s * 1.45,
          0.43,
          0.08,
          0.43,
          0xb7ad9e,
          "",
          "pole",
          0,
          0,
          pi / 2,
        );
      }
      part(-4.3 + s * 0.92, 1.29, 6.33, 0.1, 0.99, 0.11, red, "", "box", -0.37);
      part(-4.3 + s * 0.46, 0.72, 5.43, 0.77, 0.34, 0.99, 0x41352d);
    }
    part(-4.3, 1.79, 5, 2.02, 0.14, 2.87, red);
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
      if (s < 0) part(-4.3 + s * 0.92, 0.67, 5.3, 0.13, 0.7, 2.62, 0x382f29);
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
    const [a, b] = localPoint(0, -3.36, 4.25);
    driverDoor = prop(a, 0.55, b, () => {
      part(0, 0.22, 0.76, 0.12, 0.5, 1.56, red);
      part(-0.08, 0.23, 0.76, 0.05, 0.45, 1.56, 0x423633);
      part(0.08, 0.41, 1.09, 0.05, 0.055, 0.3, 0xbdb6a8);
      part(-0.12, 0.4, 1.05, 0.05, 0.046, 0.23, 0xc2ac87);
      part(0, 0.81, 1.48, 0.09, 0.82, 0.08, red);
      part(0, 1.2, 0.7, 0.08, 0.065, 1.55, red);
      part(0.14, 0.61, 0.1, 0.32, 0.15, 0.22, red, "", "round");
    });
    const [k, l] = localPoint(0, -3.56, 4.71);
    ignition = prop(k, 0.953, l, () => {
      part(0, 0, 0, 0.125, 0.125, 0.14, 0xa6a49d, "", "ring");
      part(0, 0, 0, 0.039, 0.083, 0.116, 0x2b2925);
      part(0, -0.068, 0.06, 0.067, 0.083, 0.066, 0xd5ae64, "", "ring");
      part(0, -0.131, 0.06, 0.041, 0.074, 0.01, 0xae3822);
    });
    lamps = prop(k - 0.27, 1.04, l, () => {
      for (let j of [-1, 1])
        part(
          0.093 * j,
          0,
          0,
          0.036,
          0.016,
          0.02,
          j === 1 ? 0xff3121 : 0xee9827,
          "lit",
        );
    });
    lamps.visible = false;
  }
  cockpit.visible = true;
}
// The pointer stays attached to the object until the player lets go.
const clamp = (v) => T.MathUtils.clamp(v, 0, 1);
const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = T.MathUtils.lerp;
const shortest = (t) => Math.atan2(Math.sin(t), Math.cos(t));
let grab = null,
  motion = null,
  elapsed = 0,
  jitter = 0,
  stride = 0,
  targets = [];
let held = {},
  move = null,
  look = null,
  mx = 0,
  mz = 0;
const coarse = matchMedia("(pointer:coarse)").matches;
function pose() {
  return [x, z, yaw, pitch, height];
}
function between(from, to, t) {
  const p = from.map((n, i) => mix(n, to[i], t));
  p[2] = from[2] + shortest(to[2] - from[2]) * t;
  return p;
}
function animate(duration, step, done = () => {}) {
  motion = { duration, step, done, time: 0 };
}
function stand() {
  if (motion) return;
  const start = pose(),
    end = [home.a - 2.24, home.b - 4.98 - 2.63, pi, -0.035, 1.82];
  noise(0.86, 0.13, 1150);
  animate(
    1.25,
    (t) => {
      const p = between(start, end, smooth(t));
      p[3] -= 0.33 * Math.sin(t * pi);
      p[4] -= 0.18 * Math.sin(pi * t);
      place(...p);
    },
    () => {
      mode = "room";
      thump();
      message(
        coarse
          ? "Left thumb to walk · Drag right to look"
          : "WASD to walk · Drag to look · Hold E to interact",
        4100,
      );
    },
  );
}
function ending() {
  const start = pose();
  animate(
    0.86,
    (t) => {
      place(...between(start, [472.16, 422, -pi / 2, -0.023, 1.32], smooth(t)));
      pitch -= 0.31 * Math.sin(pi * t);
    },
    () => {
      thump();
      mode = "sit";
      message("");
      elapsed = 0;
    },
  );
}
function wake(loop = false) {
  keys = failed = false;
  visited = [];
  morning.clear();
  morningSteps.clear();
  hands.dress(false);
  daylight(true);
  releaseRoom();
  mountRoom(0);
  mode = loop ? "wake" : "bed";
  stride = elapsed = nextAlarm = 0;
  place(home.a - 3.57, home.b - 8.417, -0.68, -0.17, 1.306);
  driverDoor.rotation.y = home.angle;
  ignition.rotation.z = 0;
  lamps.visible = false;
  message("");
}
buildCar();
// A failed model request should still leave all controls playable.
const hands = await makeHands(outside).catch((error) => {
  console.warn("Unable to load the hand model", error);
  return {
    start() {},
    carry(g) {
      g.step.carry(0);
    },
    release() {},
    update() {},
    reset() {},
    dress() {},
  };
});
const wheelPoint = new T.Vector3(home.a - 4.084, 1.13, home.b + 4.795);
function reach(g) {
  const o = g.target.o;
  if (g.step) {
    hands.start(g, g.step.point, g.step.grip);
    return;
  }
  const follow = (node, x, y, z, pose) => {
    hands.start(g, () => node.localToWorld(new T.Vector3(x, y, z)), pose);
  };
  switch (o.label) {
    case "Alarm":
    case "Return":
      follow(props.alarm, -0.016, 0.03, 0.041, "point");
      break;
    case "Take keys":
      follow(props.keys, -0.08, 0.012, 0.045, "pinch");
      break;
    case "Front door": {
      const d = doors[o.id];
      g.push = mode === "walk";
      if (d.pivot)
        follow(d.pivot, 1.22, 1, mode === "room" ? -0.118 : 0.118, "knob");
      else {
        const [u, v] = localPoint(o.id, 0.45, 0.26);
        hands.start(g, () => new T.Vector3(u, 1.03, v), "knob");
      }
      break;
    }
    case "Driver door":
      follow(driverDoor, 0.09, 0.41, 1.09, "handle");
      break;
    case "Get out":
      follow(driverDoor, -0.13, 0.4, 1.05, "handle");
      break;
    case "Ignition":
      follow(ignition, 0, 0.01, 0.063, "pinch");
      break;
  }
}
const actions = {
  Alarm: ["down", "Silence", 0.28],
  "Take keys": ["up", "Pick up", 0.36],
  "Front door": ["right", "Open", 0.5],
  "Driver door": ["right", "Pull open", 0.52],
  "Get out": ["right", "Get out", 0.45],
  Ignition: ["hold", "Turn & hold", 1.82],
  "Sit and wait": ["down", "Sit", 0.56],
  Return: ["down", "End", 0.34],
};
function contacts() {
  if (mode === "bed" || mode === "wake")
    return [
      {
        a: home.a - 2.89,
        b: home.b - 9.09,
        y: 1.132,
        label: mode === "bed" ? "Alarm" : "Return",
      },
    ];
  if (mode === "car")
    return [
      { a: home.a - 3.56, b: home.b + 4.79, y: 0.95, label: "Ignition" },
      { a: home.a - 3.47, b: home.b + 5.3, y: 0.96, label: "Get out" },
    ];
  if (mode !== "walk" && mode !== "room") return [];
  const list = [];
  for (let o of items) {
    if (morning.has(o.label) || (keys && o.label === "Take keys")) continue;
    if (mode === "room" && routine[o.label]) {
      // Avoid reaching through the bedroom partition.
      const [u, v] = offset(0, x, z);
      if (v < -4.98 && (o.label === "Get dressed") !== u < 0) continue;
      const showering = morningSteps.has("Shower") && !morning.has("Shower");
      if (o.label === "Get dressed" && showering) continue;
      if (o.label === "Shower" && morningSteps.get("Get dressed") >= 2)
        continue;
      const count = morningSteps.get(o.label) || 0;
      let step = routine[o.label][count];
      if (!step) continue;
      if (o.label === "Get dressed" && !morning.has("Shower") && count === 1)
        step = {
          ...step,
          control: ["up", "Dress without shower", step.control[2]],
        };
      const p = step.point();
      o = {
        ...o,
        step,
        a: p.x,
        b: p.z,
        y: p.y,
        r: o.label === "Shower" ? 2.06 : 1.89,
      };
    }
    if (Math.abs(o.a - x) > o.r || dist(o.a - x, o.b - z) > o.r) continue;
    if (o.label === "Front door") {
      if (passable && houseId === o.id) continue;
      const [u, v] = offset(o.id, x, z);
      if (Math.abs(u) > 1.96 || (v < 0 && mode !== "room")) continue;
    } else if (o.label === "Driver door") {
      if (mode !== "walk" || x < home.a - 3.25) continue;
    } else if (o.label !== "Sit and wait" && mode !== "room") continue;
    list.push(o);
  }
  return list;
}
function project(o) {
  // Mirror the curved street projection used by the vertex shader.
  const a =
    o.a + 3.45 * (Math.sin(o.b * 0.045) - Math.sin(camera.position.z * 0.045));
  const b =
    o.b + 3.45 * (Math.sin(o.a * 0.045) - Math.sin(camera.position.x * 0.045));
  const p = new T.Vector3(a, o.y, b).project(camera);
  if (p.z > 1 || p.z < 0 || Math.abs(p.x) > 1.12 || Math.abs(p.y) > 1.14)
    return null;
  const k = 0.973 + 0.0125 * (p.x * p.x + p.y * p.y);
  const u = T.MathUtils.clamp(
    ((1 + p.x / k) * innerWidth) / 2,
    54,
    innerWidth - 64,
  );
  const v = T.MathUtils.clamp(
    ((1 - p.y / k) * innerHeight) / 2,
    55,
    innerHeight - 62,
  );
  return { o, u, v, d: dist(p.x, p.y) };
}
const glyph = {
  down: "↓",
  up: "↑",
  left: "←",
  right: "→",
  scrub: "↔",
  hold: "◷",
};
const verbs = {
  down: "Slide down",
  up: "Slide up",
  left: "Slide left",
  right: "Slide right",
  scrub: "Rub side to side",
  hold: "Hold",
};
const marks = [];
function ui() {
  const list = grab
    ? [grab.target]
    : motion
      ? []
      : contacts()
          .map(project)
          .filter(Boolean)
          .sort((a, b) => a.d - b.d);
  targets = [];
  for (const mark of list)
    if (!targets.some((t) => dist(mark.u - t.u, mark.v - t.v) < 60))
      targets.push(mark);
  for (let i = 0; i < Math.max(marks.length, targets.length); i++) {
    if (!marks[i]) {
      const el = document.createElement("button");
      el.innerHTML = "<i></i><span></span>";
      el.className = "handle";
      $("actions").append(el);
      marks.push(el);
    }
    const el = marks[i],
      target = targets[i];
    el.hidden = !target;
    if (!target) continue;
    const { o, u, v } = target,
      [kind, label] = o.step?.control || actions[o.label];
    el.style.opacity = grab?.reach ? "0" : "1";
    el.firstChild.style.opacity = grab ? ".09" : "1";
    el.style.left = u + "px";
    el.style.top = v + "px";
    el.style.setProperty("--p", (grab ? grab.value : 0) * 360 + "deg");
    const text =
      kind === "hold"
        ? "Hold to " + (o.label === "Ignition" ? "start" : label)
        : verbs[kind] + " · " + label;
    const title = coarse ? text : label + " · Hold E";
    if (el.title !== title) {
      el.title = title;
      el.setAttribute("aria-label", title);
      el.firstChild.textContent = glyph[kind];
      el.lastChild.textContent = title;
    }
    el.lastChild.hidden = i > 0 || !!grab;
    el.lastChild.style.top =
      v > innerHeight - 78 || o.label === "Alarm" || o.label === "Return"
        ? "-16px"
        : "69px";
    el.lastChild.style.left =
      30 + T.MathUtils.clamp(0, 102 - u, innerWidth - u - 102) + "px";
  }
  const hint = $("hint");
  const working =
    grab?.step &&
    !grab.releasing &&
    (grab.kind === "scrub" || grab.kind === "hold");
  hint.classList.toggle("working", !!working);
  if (working) hint.style.setProperty("--done", 100 * grab.value + "%");
  let line = "";
  if (
    coarse &&
    grab?.step &&
    !grab.releasing &&
    (grab.want < 1 || grab.kind === "hold")
  ) {
    const [kind, label] = grab.step.control;
    line =
      kind === "scrub"
        ? "Keep rubbing side to side"
        : kind === "hold"
          ? label[0].toUpperCase() + label.slice(1) + "…"
          : verbs[kind] + " · " + label;
  }
  if (!grab && !motion) {
    if (mode === "up")
      line = coarse
        ? "Push up on the stick to get out of bed"
        : "Move to get out of bed";
    else if (!targets.length && (mode === "wake" || mode === "bed"))
      line = "Look back at the alarm";
    else if (mode === "car" && !targets.length)
      line = "Look down at the ignition or the door handle";
    else if (
      mode === "car" &&
      failed &&
      !$("note").textContent &&
      !targets.some((t) => t.o.label === "Get out")
    )
      line = "Look right for the door handle";
    else if (
      contacts().some((o) => o.label === "Take keys") &&
      !targets.some((t) => t.o.label === "Take keys")
    )
      line = "Look down at the table";
    else if (
      !targets.length &&
      mode === "room" &&
      contacts().some((o) => o.label === "Front door")
    )
      line = "Look at the door handle";
    else if (
      !targets.length &&
      contacts().some((o) => o.label === "Driver door")
    )
      line = "Look at the driver’s door handle";
  }
  if (hint.textContent !== line) hint.textContent = line;
}
function begin(target, id) {
  if (!target || grab || motion) return;
  const o = target.o;
  const firstVisit =
    o.id && doors[o.id]?.pivot && failed && !visited.includes(o.id);
  if (o.label === "Front door") {
    if (keys && doors[o.id].pivot && (!o.id || failed)) mountRoom(o.id);
  }
  const [kind, , duration] = o.step?.control || actions[o.label];
  grab = {
    target,
    step: o.step,
    id,
    kind,
    duration,
    firstVisit,
    want: 0,
    value: 0,
    age: 0,
    next: 0,
    stroke: 0,
    from: pose(),
  };
  if (o.label === "Front door")
    grab.locked = !keys || !doors[o.id].pivot || !!(o.id && !failed);
  reach(grab);
  if (!grab.reach) contactSound(o);
}
function contactSound(o) {
  if (o.label === "Ignition") {
    noise(0.19, 0.15, 2000);
    lamps.visible = true;
  }
  if (
    o.label === "Front door" ||
    o.label === "Driver door" ||
    o.label === "Get out"
  )
    noise(0.15, 0.19, 870);
}
function drag(g, dx, dy) {
  const base = Math.min(102, Math.min(innerWidth, innerHeight) * 0.2);
  const length = Math.min(
    g.step ? base * 0.84 : base,
    Math.max(
      27,
      {
        right: innerWidth - g.start.x,
        left: g.start.x,
        down: innerHeight - g.start.y,
        up: g.start.y,
      }[g.kind] - 12 || base,
    ),
  );
  if (g.kind === "scrub") {
    g.want = clamp(g.want + Math.abs(dx - g.stroke) / (length * 5));
    // Follow the finger across the screen even if the player reverses mid-stroke.
    g.rubTarget = T.MathUtils.clamp(dx / (length * 0.66), -1, 1);
    g.stroke = dx;
  } else if (g.kind !== "hold") {
    g.want = clamp(
      { up: -dy, down: dy, left: -dx, right: dx }[g.kind] / length,
    );
  }
}
function displayAction(g, t) {
  const name = g.target.o.label;
  if (g.step) {
    g.step.pose(t);
    return;
  }
  if (["Take keys", "Alarm", "Return"].includes(name)) {
    const reach = name === "Alarm" || name === "Return" ? 0.055 : 0.14;
    height = g.from[4] - reach * t;
  }
  switch (name) {
    case "Alarm":
    case "Return":
      props.alarm.position.y = 0.938 - 0.022 * t;
      break;
    case "Take keys": {
      const k = props.keys;
      const hang = smooth(t);
      k.rotation.set(-0.52 * hang, 0, -1.16 * hang);
      k.position.set(-1.45 - 0.07 * hang, 0.91 + 0.37 * t, 4.36 - 0.22 * t);
      break;
    }
    case "Front door": {
      if (g.locked) {
        pitch = g.from[3] - 0.046 * t;
        break;
      }
      const d = doors[g.target.o.id];
      d.pivot.rotation.y = d.angle + 1.54 * smooth((t - 0.18) / 0.82);
      break;
    }
    case "Driver door":
    case "Get out":
      driverDoor.rotation.y = home.angle + 1.18 * smooth((t - 0.15) / 0.85);
      break;
    case "Ignition":
      ignition.rotation.z = -1.25 * clamp(t * 5);
      jitter = t > 0.03 ? 0.006 * Math.sin(92 * t) : 0;
      lamps.visible = t > 0.01 && Math.sin(49 * t) > -0.42;
      break;
    case "Sit and wait":
      height = g.from[4] - 0.15 * t;
      break;
  }
}
function cancelAction(g) {
  hands.release(g);
  displayAction(g, 0);
  if (g.firstVisit) {
    releaseRoom();
    visited.pop();
  }
  if (g.target.o.label === "Ignition" && !failed && ceiling.visible) {
    // The street has already changed. Releasing the starter keeps it that way.
    failToStart();
  }
}
function failToStart() {
  if (!failed) message("Guess I’ll catch the bus out on the main road.", 5400);
  failed = true;
  daylight(false);
}
function settle(g) {
  g.releasing = true;
  if (g.target.o.label === "Ignition") noise(0.19, 0.24, 380);
}
function finishStep(g, o) {
  const stage = g.step;
  grab = null;
  const count = (morningSteps.get(o.label) || 0) + 1;
  morningSteps.set(o.label, count);
  if (stage.sound === "click" || stage.sound === "lid") thump();
  if (stage.sound === "ceramic" || stage.sound === "sip") tone(835, 0.1, 0.033);
  if (stage.sound === "wood") noise(0.14, 0.28, 450);
  if (stage.carry) {
    hands.carry(g);
    return;
  }
  hands.release(g);
  // Leave enough time to retract before making the next handle interactive.
  animate(
    0.244,
    () => {},
    () => {
      if (stage.near === "shirt") hands.dress(true);
      if (count === routine[o.label].length) o.fn();
    },
  );
}
function stepSound(g) {
  const sound = g.step.sound;
  if (g.lastPosition === g.value) return;
  const t = g.value;
  if (sound === "brew") {
    if (t < 0.1) noise(0.08, 0.22, 560);
    else if (t < 0.93) {
      noise(0.24, 0.12, 1120);
      tone(310 + 165 * t, 0.089, 0.024);
    }
  } else if (sound === "brush") noise(0.14, 0.18, 3300);
  else if (sound === "water") noise(0.27, 0.17, 3700);
  else if (sound === "paste") noise(0.17, 0.051, 1210);
  else if (sound === "wood") noise(0.25, 0.16, 460);
  else if (sound === "cloth") noise(0.25, 0.13, 1480);
  else if (sound === "sip" && t > 0.4 && t < 0.68) noise(0.2, 0.105, 860);
}
function finishAction(g) {
  const o = g.target.o;
  if (g.step) return finishStep(g, o);
  hands.release(
    g,
    o.label === "Take keys"
      ? 0.49
      : o.label === "Alarm"
        ? 0.07
        : o.label === "Ignition"
          ? 0.11
          : 0,
  );
  grab = null;
  jitter = 0;
  const restore = (duration) =>
    animate(duration, (t) => displayAction(g, 1 - smooth(t)));
  switch (o.label) {
    case "Alarm":
      mode = "up";
      noise(0.1, 0.17, 1630);
      message("Time for work.", 1600);
      restore(0.18);
      return;
    case "Return":
      releaseRoom();
      daylight(false);
      mode = "title";
      pause();
      return;
    case "Take keys": {
      for (let i = 0; i < 4; i++)
        tone(1310 + 470 * (i % 3), 0.16, 0.044, 0.071 * i);
      const k = props.keys;
      animate(
        0.62,
        (t) => {
          height = g.from[4] - 0.14 * (1 - t);
          k.position.y = 1.28 - 0.73 * t * t;
          k.position.z = 4.14 - 0.36 * t;
          k.rotation.z = -1.16 - 0.36 * t;
        },
        o.fn,
      );
      return;
    }
    case "Front door":
      passable = true;
      noise(0.19, 0.2, 720);

      return;
    case "Driver door":
    case "Get out": {
      const enter = o.label === "Driver door";
      const end = enter
        ? [...home.seat, home.angle - 0.24, -0.36, 1.34]
        : [home.a - 2.46, home.b + 5.95, home.angle + pi, -0.05, 1.64];
      noise(0.72, 0.12, 650);
      animate(
        1.28,
        (t) => {
          const p = between(g.from, end, smooth(t / 0.81));
          if (enter) {
            const progress = smooth(t / 0.81);
            p[1] =
              mix(
                g.from[1],
                Math.max(g.from[1], home.b + 5.33),
                smooth(t / 0.32),
              ) *
                (1 - progress) +
              end[1] * progress;
          }
          p[4] -= 0.28 * Math.sin(pi * smooth(t / 0.81));
          p[3] -= 0.17 * Math.sin(pi * smooth(t / 0.81));
          place(...p);
          displayAction(g, 1 - smooth((t - 0.66) / 0.34));
        },
        () => {
          thump();
          mode = enter ? "car" : "walk";
          nextSound = performance.now() + 12000;
        },
      );
      motion.exiting = !enter;
      return;
    }
    case "Ignition":
      animate(0.16, (t) => {
        g.value = 0.2 * (1 - smooth(t));
        ignition.rotation.z = -1.25 * (1 - smooth(t));
      });
      lamps.visible = false;
      noise(0.38, 0.4, 420);
      failToStart();
      return;
  }
  o.fn?.();
}
function transitions(dt) {
  jitter = 0;
  if (motion) {
    const m = motion;
    m.time += dt;
    m.step(clamp(m.time / m.duration));
    if (m.time >= m.duration) {
      motion = null;
      m.done();
    }
  } else if (grab) {
    const g = grab,
      name = g.target.o.label;
    g.age += dt;
    if (g.releasing) {
      g.value = Math.max(0, g.value - dt * (g.step ? 2.15 : 4.5));
      displayAction(g, g.value);
      if (g.value === 0) {
        cancelAction(g);
        grab = null;
      }
    } else {
      if (g.age < (g.reach || 0)) return;
      if (g.reach && g.age - dt < g.reach) contactSound(g.target.o);
      if (g.id === "keyboard" || g.kind === "hold") g.want = 1;
      const direct =
        g.step &&
        !g.step.near &&
        g.kind !== "hold" &&
        g.kind !== "scrub" &&
        g.id !== "keyboard";
      const pace =
        dt /
        (direct
          ? Math.min(0.33, g.duration)
          : g.step || g.id === "keyboard" || g.kind === "hold"
            ? g.duration
            : g.reach
              ? name === "Front door"
                ? 0.64
                : 0.36
              : 0.19);
      if (g.kind === "scrub" && g.rubTarget !== undefined) {
        // Finish buffered strokes if the player has already let go.
        const wave =
          g.id === "finishing" ? Math.sin(12 * pi * g.value) : g.rubTarget;
        g.rub = mix(g.rub || 0, wave, clamp(dt * 17));
      }
      g.value += T.MathUtils.clamp(g.want - g.value, -pace, pace);
      displayAction(g, g.value);
      if (g.value > 0.02 && g.age >= g.next) {
        g.next = g.age + 0.16;
        if (g.step) stepSound(g);
        else if (name === "Ignition") {
          noise(0.26, 0.67, 570);
          tone(69 - 10 * g.value, 0.23, 0.21);
          if (g.value > 0.47 && !ceiling.visible) daylight(false);
        } else if (
          (name.includes("door") || name === "Get out") &&
          g.lastPosition !== g.value
        )
          noise(0.28, 0.091, 450);
        g.lastPosition = g.value;
      }
      if (g.locked && g.value > 0.29) {
        noise(0.15, 0.28, 1200);
        noise(0.22, 0.23, 720, 0.12);
        message(keys ? "Locked." : "My keys…", 1500);
        settle(g);
      } else if (g.value >= 0.9999) finishAction(g);
    }
  } else if (mode === "sit") {
    elapsed += dt;
    if (elapsed > 2.3) $("veil").style.opacity = 1;
    if (elapsed > 3) {
      wake(true);
      $("veil").style.opacity = 0;
    }
  }
  if (room && mode === "room" && !motion && !grab) {
    height = mix(height, 1.82, clamp(dt * 7));
  } else if (mode === "walk" && !motion && !grab) {
    const porch = room && offset(houseId, x, z);
    height = mix(
      height,
      porch && Math.abs(porch[0]) < 1.7 && porch[1] < 2.4 ? 1.82 : 1.64,
      clamp(dt * 7),
    );
  }
}
function reset() {
  if (!motion) hands.reset();
  if (grab) {
    cancelAction(grab);
    grab.step?.pickup?.(0);
    grab = null;
    jitter = 0;
  }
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
const portraitPhone = matchMedia(
  "(orientation: portrait) and (any-pointer: coarse)",
);
portraitPhone.addEventListener("change", () => {
  if (portraitPhone.matches && active) pause();
});
// Some mobile browsers suppress the click immediately after a rotation.
function beginPlay() {
  if (active || portraitPhone.matches || $("begin").disabled) return;
  sound();
  active = true;
  $("menu").hidden = true;
  $("play").hidden = false;
  if (mode === "title") wake();
}
$("begin").onclick = beginPlay;
$("begin").onpointerup = (e) => {
  if (e.pointerType === "touch") beginPlay();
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
    if (mode === "up") stand();
    else begin(targets[0], "keyboard");
  }
});
addEventListener("keyup", (e) => {
  delete held[e.code];
  if ((e.code === "KeyE" || e.code === "Space") && grab?.id === "keyboard")
    settle(grab);
});
const pad = $("play");
pad.onpointerdown = (e) => {
  if (e.target.closest("#pause") || motion) return;
  pad.setPointerCapture(e.pointerId);
  const p = { id: e.pointerId, x: e.clientX, y: e.clientY };
  let index = marks.indexOf(e.target.closest(".handle"));
  // Let the player start a gesture on the object just beyond its marker.
  if (index < 0 && e.pointerType === "touch") {
    let best = 46;
    targets.forEach((t, i) => {
      const d = dist(t.u - p.x, t.v - p.y);
      if (t.o.step && d < best) {
        index = i;
        best = d;
      }
    });
  }
  if (index >= 0) {
    begin(targets[index], p.id);
    if (grab?.id === p.id) grab.start = p;
  } else if (
    (mode === "up" || mode === "walk" || mode === "room") &&
    ((e.pointerType !== "mouse" && p.x < innerWidth * 0.43) ||
      dist(p.x - innerWidth * 0.08 - 54, p.y - innerHeight * 0.9 + 54) < 60)
  )
    move = p;
  else look = p;
};
pad.onpointermove = (e) => {
  if (grab?.id === e.pointerId && !grab.releasing) {
    drag(grab, e.clientX - grab.start.x, e.clientY - grab.start.y);
  } else if (move?.id === e.pointerId) {
    const a = e.clientX - move.x,
      b = e.clientY - move.y,
      s = Math.max(39, dist(a, b));
    mx = a / s;
    mz = b / s;
    $("stick").firstChild.style.transform =
      "translate(" + mx * 35 + "px," + mz * 35 + "px)";
  } else if (look?.id === e.pointerId && !motion && !grab) {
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
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (grab?.id === e.pointerId) {
        if (e.type === "pointerup" && grab.want >= 1 && grab.kind !== "hold") {
          grab.id = "finishing";
        } else settle(grab);
      }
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
  if (room) {
    const [u, v] = offset(houseId, a, b);
    if (!passable && Math.abs(u) < 1 && Math.abs(v) < 0.36) return false;
    if (passable && Math.abs(u + 0.7) < 0.28 && v < 0 && v > -1.59)
      return false;
  }
  return !blocks.some(
    ([u, v, w, d]) => Math.abs(u - a) < w && Math.abs(v - b) < d,
  );
}
let travel = 0;
function walk(dt) {
  if (grab || motion || mode === "sit") return;
  yaw += dt * 1.9 * ((held.ArrowLeft || 0) - (held.ArrowRight || 0));
  let mobile = mode === "walk" || mode === "room";
  $("stick").hidden = !mobile && mode !== "up";
  if (
    mode === "up" &&
    (dist(mx, mz) > 0.25 ||
      held.KeyW ||
      held.KeyS ||
      held.KeyA ||
      held.KeyD ||
      held.ArrowUp ||
      held.ArrowDown)
  )
    stand();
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
  stride += dist(x - u, z - v);
  travel += dist(x - u, z - v);
  threshold();
  if (travel > 0.79) {
    travel = 0;
    const grass =
      mode === "walk" &&
      Math.abs(x - Math.round(x / 72) * 72) > 7 &&
      Math.abs(z - Math.round(z / 72) * 72) > 7;
    noise(
      grass ? 0.39 : 0.23,
      grass ? 0.135 : 0.19,
      mode === "room" ? 420 : grass ? 1550 : 810,
    );
    noise(0.13, 0.068, grass ? 2400 : 580, 0.092);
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
  }
  const indoor =
    (room && mode === "room") ||
    mode === "bed" ||
    mode === "up" ||
    mode === "wake";
  const amount = indoor ? clamp(-offset(houseId, x, z)[1] / 1.1) : 0;
  if (room) {
    outside.children[0].intensity = mix(
      ceiling.visible ? 1.41 : 2.2,
      room.userData.light,
      amount,
    );
    outside.children[1].intensity = mix(
      ceiling.visible ? 0.72 : 2.1,
      room.userData.sun,
      amount,
    );
    outside.fog.density = mix(0.017, room.userData.mist, amount);
  }
  daylightThroughBlinds.value = ceiling.visible ? 0 : 1;
  bend.value = 3.45;
  neighborhood();
  const enclosed = indoor && !passable && grab?.target.o.label !== "Front door";
  for (const bin of bins.values()) bin.mesh.visible = !enclosed;
  if (room) doors[houseId].pivot.visible = true;

  const bob =
    mode === "walk" || mode === "room"
      ? Math.sin((stride * pi) / 0.79) * 0.018
      : 0;
  const idle = active && !motion && !grab ? 0.005 * Math.sin(t * 0.0017) : 0;
  camera.position.set(x, height + idle + bob + jitter, z);
  camera.rotation.set(pitch + jitter * 0.6, yaw, 0, "YXZ");
  const steering =
    mode === "car" && !motion?.exiting && grab?.target.o.label !== "Get out";
  hands.update(camera, active ? dt : 0, steering, wheelPoint, home.angle);
  camera.updateMatrixWorld();
  if (active) ui();
  render();
  requestAnimationFrame(frame);
}
$("begin").disabled = false;
$("begin").textContent = "BEGIN";
requestAnimationFrame(frame);
