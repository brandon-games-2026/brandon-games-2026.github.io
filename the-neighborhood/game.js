import { prepareDrawings } from "./ward-art.js?v=46";
import { doorwayView } from "./crossing-view.js?v=43";
import { visitingHours, wardActions } from "./ward.js?v=47";
import { houseNumber } from "./lost.js?v=31";
import { dialogue } from "./voice.js?v=41";
import { streetChalk } from "./chalk.js?v=37";
import { privacyFence } from "./boundary.js?v=34";
import { gardens } from "./yards.js?v=34";
import { terminus, busStop, stopSign } from "./terminus.js?v=47";
import { lost } from "./lost.js?v=31";
import { curbside } from "./curbside.js?v=30";
import { pursuer, shadeShader, lookBackShader } from "./pursuer.js?v=47";
import { familyAssets, livedIn } from "./home.js?v=25";
import { morningLight } from "./morning-light.js?v=24";
import { traces } from "./traces.js?v=32";
import { streetMemory, streetShader } from "./street-memory.js?v=38";
import { visits, visitor } from "./visits.js?v=31";
import { porches, entry, panelRows } from "./porches.js?v=30";
import { crossing } from "./crossing.js?v=18";
import { rearMirror, lamps } from "./mirror.js?v=46";
import { court, ride } from "./court.js?v=30";
import { tailor } from "./oxford.js?v=14";
import { details, bedside, signedNote, pledge } from "./keepsake.js?v=46";
import { weather, mistShader } from "./weather.js?v=18";
import { pressure, closing } from "./pressure.js?v=30";
import { playback } from "./echoes.js?v=32";
import { foley } from "./foley.js";
import {
  afterDark,
  collectWindows,
  uncanny,
  watching,
} from "./after-dark.js?v=32";
import { vehicles } from "./vehicles.js?v=18";
import { cockpit, starterMotor, starterBeat } from "./cabin.js?v=18";
import {
  atmosphere,
  immersion,
  dusk,
  outage,
  banks,
  shock,
  circuit,
  crossingLight,
} from "./sky.js?v=18";
import {
  furnish,
  hasSofa,
  houseTextures,
  intoRoom,
  roomLight,
  daylightThroughBlinds,
} from "./interior.js?v=24";
import * as T from "./three.js";
import { morningRoutine } from "./morning.js?v=24";
import { makeHands } from "./hands.js?v=46";
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  dist = Math.hypot;
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  // The world renders to a texture. The canvas only gets a full-screen quad.
  antialias: false,
  depth: false,
  powerPreference: "high-performance",
});
const camera = new T.PerspectiveCamera(68, 1, 0.045, 155);
const resolutions = [1, 0.86, 0.75, 0.66];
let quality = 1,
  level = 0,
  slow = 0,
  stableFor = 0,
  retryAfter = 2,
  sinceRecovery = Infinity,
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

function detailLevel(index) {
  slow = stableFor = 0;
  level = index;
  if (quality === resolutions[index]) return;
  quality = resolutions[index];
  resize();
}
// Ignore transient hitches. A long run with spare time earns back one
// step. If that fails, back off before trying again to avoid pulsing.
function adaptDetail(dt) {
  sinceRecovery += dt;
  slow = dt > 0.039 ? Math.min(33, slow + 1) : Math.max(0, slow - 1);
  if (slow > 32 && level < resolutions.length - 1) {
    retryAfter = sinceRecovery < 5 ? Math.min(16, retryAfter * 2) : 2;
    sinceRecovery = Infinity;
    detailLevel(level + 1);
  } else if (level > 0) {
    stableFor = dt <= 0.0345 ? stableFor + dt : Math.max(0, stableFor - 0.12);
    if (stableFor >= retryAfter) {
      if (sinceRecovery >= 5 && Number.isFinite(sinceRecovery)) retryAfter = 2;
      sinceRecovery = 0;
      detailLevel(level - 1);
    }
  }
}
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
      const loader = new T.TextureLoader();
      const t = await loader
        .loadAsync("./" + file + ".webp")
        .catch(() => loader.loadAsync("./" + file + ".jpg"));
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
const silence = { value: new T.Vector3(0, 0, -1) };
function porchLight(shader) {
  lightMaterial(shader);
  shader.uniforms.silence = silence;
  shader.vertexShader =
    "uniform vec3 silence; varying float litPorch;\n" +
    shader.vertexShader.replace(
      "lot=p.xyz;",
      `
    lot=p.xyz;
    vec2 address=18.*floor((modelMatrix*instanceMatrix[3]).xz/18.+.5);
    float delay=fract(dot(address,vec2(.0183,.0121)));
    float range=distance(address,silence.xy)+delay*5.;
    litPorch=smoothstep(silence.z-.55,silence.z+.55,range);
  `,
    );
  shader.fragmentShader =
    "varying float litPorch;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight*=mix(.009,1.,litPorch);\n#include <opaque_fragment>",
    );
}
function lightMaterial(shader) {
  shader.uniforms.bend = bend;
  shader.uniforms.dusk = dusk;
  shader.uniforms.outage = outage;
  shader.uniforms.banks = banks;
  shader.uniforms.behind = lamps;
  shader.uniforms.uncanny = uncanny;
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
    circuit +
    "uniform vec3 behind; uniform vec4 uncanny; varying vec3 lot; uniform float bend;\n" +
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
 #ifndef KEEP_LIGHT
 if(dusk>0.){
   // Pools stay in street coordinates as the player turns or doubles back.
   vec2 local=mod(lot.xz,6.)-3.;
   float falloff=exp(-.19*dot(local,local));
   float feed=supply(lot.xz);
   float islands=falloff*powerAt(floor(lot.xz/6.));
   vec3 wash=vec3(.42,.575,.545)*(.26+.22*feed+1.33*islands);
   float wall=smoothstep(.25,1.,lot.y)*(1.-smoothstep(2.5,3.4,lot.y));
   wash*=.82+.18*wall;
   if(lot.y<.19) wash+=vec3(.10,.147,.118)*islands;
   wash*=1.-.35*uncanny.w*(1.-islands*.6);
   outgoingLight*=mix(vec3(1.),wash,dusk);
   if(banks.z>0.){
     vec2 delta=lot.xz-banks.xy;
     float range=max(abs(delta.x),abs(delta.y));
     // Soft footprints extend beyond a row of discrete fixtures.
     float penumbra=smoothstep(banks.z-5.5,banks.z+3.,range);
     outgoingLight*=.135+.865*penumbra;
     vec2 garage=delta+vec2(.87,5.4);
     float lamp=exp(-.42*garage.x*garage.x-.27*garage.y*garage.y);
     float visor=1.-smoothstep(1.97,2.51,lot.y+.15*garage.x);
     outgoingLight*=1.+vec3(2.9,6.6,6.8)*lamp*banks.w*(.17+.83*visor);
     if(behind.z>0.){
       // Warm light skirts the parked car and catches the two garage jambs.
       vec2 lobe=vec2(abs(garage.x)-1.83,lot.y-1.15);
       float cone=exp(-dot(lobe,lobe)*1.86-.56*garage.y*garage.y);
       outgoingLight+=vec3(1.,.71,.37)*cone*behind.z*(.14+outgoingLight*1.56);
     }
   }
 }
 #endif
 }
 #include <opaque_fragment>
 `,
    );
}
const shapes = {
  ceramic: new T.CylinderGeometry(0.5, 0.5, 1, 32, 1, true),
  box: new T.BoxGeometry(),
  // The street bends in the vertex shader. Keep the wall and its siding
  // on the same curve as the door, including midway along a 14 m face.
  shell: new T.BoxGeometry(1, 1, 1, 10, 1, 1),
  cladding: new T.PlaneGeometry(1, 1, 10, 1),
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
await details(shapes, tex);
familyAssets(shapes, tex);
const dawn = morningLight(bend);
const garment = tailor(shapes, tex);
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
function chunk(x = 0, z = 0, a = 0, rear = false) {
  group = new T.Group();
  group.userData.rear = rear;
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
  const porch = type === "porchGlow" || type === "porchGlass";
  const fixture = type;
  if (porch) type = type === "porchGlow" ? "glow" : "lit";
  const display = [
    "time",
    "late",
    "lampsilk",
    "pickup",
    "homeNote",
    "snooze",
  ].includes(type);
  const inside =
    buildingRoom &&
    !display &&
    !["lit", "glow", "shade", "feed0", "feed1", "rewind"].includes(type);
  const material = inside ? "house-" + type : fixture;
  // Keep high-detail static props in separate quadrants so that
  // a bedside view doesn't submit the kitchen and bathroom fittings.
  const zone =
    buildingRoom &&
    !houseId &&
    ["round", "pole", "knit", "vase", "brassLoop"].includes(shape)
      ? (x < 0 ? "W" : "E") + (z < 0 ? "N" : "S")
      : "";
  const key = shape + material + zone;
  if (!mats[material]) {
    let opts = { map: tex[type] || null };
    if (type === "drape" || type === "lampsilk") opts.side = T.DoubleSide;
    if (type === "oxford")
      Object.assign(opts, { side: T.DoubleSide, vertexColors: true });
    if (type === "cup" || type === "quilt" || type === "knit")
      opts.side = T.DoubleSide;
    if (type === "nameTag") Object.assign(opts, { alphaTest: 0.37 });
    if (type === "leaves")
      Object.assign(opts, { side: T.DoubleSide, alphaTest: 0.36 });
    if (type === "glow" || type === "shade")
      Object.assign(opts, {
        transparent: true,
        depthWrite: false,
        opacity: type === "shade" ? 0.94 : 0.84,
        blending: type === "glow" ? T.AdditiveBlending : T.NormalBlending,
      });
    mats[material] =
      display ||
      [
        "lit",
        "paneLight",
        "glow",
        "shade",
        "leaves",
        "mirror",
        "dials",
        "stereo",
      ].includes(type)
        ? new T.MeshBasicMaterial(opts)
        : new T.MeshLambertMaterial(opts);
    if (
      display ||
      [
        "glow",
        "lit",
        "paneLight",
        "mirror",
        "stereo",
        "dials",
        "shade",
      ].includes(type)
    )
      mats[material].defines = { ...mats[material].defines, KEEP_LIGHT: 1 };
    mats[material].onBeforeCompile = porch
      ? porchLight
      : inside
        ? (shader) => {
            lightMaterial(shader);
            roomLight(shader, visitor);
          }
        : type === "paneLight"
          ? blinds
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
function blinds(shader) {
  lightMaterial(shader);
  shader.uniforms.watching = watching;
  shader.uniforms.seams = tail.seams;
  shader.uniforms.interruption = tail.interruption;
  shader.uniforms.recoil = tail.recoil;
  shader.uniforms.vigil = walkStory.windows;
  shader.uniforms.lastPane = walkStory.lastPane;
  shader.uniforms.waking = { value: tex.still0 };
  shader.vertexShader =
    "varying vec3 pane;\n" +
    shader.vertexShader.replace(
      "lot=p.xyz;",
      `
    lot=p.xyz;
    pane=vec3(instanceMatrix[3].xz,position.x);
  `,
    );
  shader.fragmentShader =
    "uniform vec4 watching,vigil,seams[4],recoil,interruption; uniform vec3 lastPane; uniform sampler2D waking; varying vec3 pane;\n" +
    shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    // Light sweeps across the blinds, then cuts out in every house.
    float phase=uncanny.x;
    float activePane=1.-smoothstep(1.,1.3,length(lot.xz-vec2(12.35,15.815)));
    float beam=smoothstep(.03,.19,phase)*(1.-smoothstep(1.75,1.92,phase))*activePane;
    float stripe=lot.x-12.35+.09*(lot.y-1.6);
    float occluder=1.-smoothstep(.12,.31,abs(stripe-mix(-1.,1.,smoothstep(.61,1.51,phase))));
    outgoingLight=mix(outgoingLight,vec3(1.64,1.33,.72)*(1.-.99*occluder),beam);
    outgoingLight=mix(outgoingLight,vec3(1.32,1.20,.84),uncanny.y);
    float lift=watching.z*(1.-smoothstep(2.8,3.1,length(pane.xy-watching.xy)));
    float fold=abs(pane.z-watching.w*.235);
    float gap=1.-smoothstep(.085,.12,fold);
    float fabric=.021+.012*sin(125.*pane.z);
    vec3 drape=mix(vec3(fabric),vec3(1.78,1.26,.55),gap);
    outgoingLight=mix(outgoingLight,drape,smoothstep(2.44-1.67*lift,2.56-1.67*lift,lot.y)*lift);
    ${shadeShader}
    if(vigil.w>0. || lastPane.z>0.){
       float radius=length(pane.xy-vigil.xy);
       float block=1.-smoothstep(39.,54.,radius);
       float lit=smoothstep(vigil.z,vigil.z+2.,radius)*block;
       outgoingLight*=1.-.993*block*lastPane.z*(1.-vigil.w);
       outgoingLight=mix(outgoingLight,vec3(1.68,1.36,.83),vigil.w*lit);
    }
    if(lastPane.z>0. && distance(pane.xy,lastPane.xy)<.4){
       vec2 photo=vec2(.5+.72*pane.z,.5+(lot.y-1.81)*.68);
       outgoingLight=mix(outgoingLight,vec3(.03,.016,.009)+texture2D(waking,photo).rgb*2.9,lastPane.z);
    }
    float slat = smoothstep(.38,.49,abs(fract(lot.y*10.)-.5));
    float shade = .68+.32*smoothstep(1.08,2.31,lot.y);
    float lamp = smoothstep(.12,.4,outgoingLight.r);
    outgoingLight *= mix(1.,shade*(1.-.42*slat)*(.42+.58*lamp),dusk);
    #include <opaque_fragment>
  `,
  );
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
    "paneLight",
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
vehicles(shapes, mats, lightMaterial);
const parkedLights = [];
function car(x, z, c, player = false) {
  block(x, z, 1.94, 4.78);
  const road = Math.abs(x) === 3.55;
  const y = road ? -0.017 : 0;
  if (!player)
    parkedLights.push([
      ...point(x, z),
      Math.atan2(sin, cos) + (x > 0 ? pi : 0),
      y,
    ]);
  shadow(x, z, 4.36, 7.78, 0.097 + y);
  shadow(x, z, 3.89, 7.89, 0.098 + y);
  for (let j of [-1, 1]) shadow(x, z + 1.214 * j, 3.99, 4.32, 0.1 + y);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      shadow(x + 0.809 * i, z + 1.46 * j, 0.88, 1.29, 0.099 + y);
  if (player) {
    part(x, 0, z, 1, 1, 1, c, "lacquer", "body");
    part(x, 0, z, 1, 1, 1, c, "glazing", "windows");
  } else {
    part(
      x,
      y,
      z,
      1,
      1,
      1,
      c,
      "lacquer",
      c === 0x42515b || c === 0xaba89c ? "wagon" : "sedan",
      0,
      x > 0 ? pi : 0,
    );
  }
}
const tapes = playback({ tex, mats, part, prop, lightMaterial });
// End lots present a second face to a crossing street. Do not draw
// from the seeded house generator here: that would change the maze.
const endPanes = [];
function endWindows(side, id) {
  doors[id].endSide = side;
  const angle = (side * pi) / 2;
  for (const z of [-2.76, -6.91]) {
    const pane = (u, y, v, w, h, d, c, type = "") =>
      part(side * (7 + v), y, z - u * side, w, h, d, c, type, "box", 0, angle);
    const [x, b] = point(side * 7.12, z);
    endPanes.push({ x, z: b, nx: side * cos, nz: -side * sin });
    pane(0, 1.81, 0.058, 1.72, 1.64, 0.098, 0xd4c9b9);
    pane(
      0,
      1.81,
      0.12,
      1.52,
      1.46,
      0.037,
      id % 4 === 3 && z < -5 ? 0xe0af72 : 0x272d2b,
      "paneLight",
    );
    pane(0, 1.78, 0.153, 1.549, 0.048, 0.034, 0xe3dccb);
    pane(0, 1.81, 0.153, 0.052, 1.464, 0.035, 0xdbd4c2);
    pane(0, 0.979, 0.146, 1.82, 0.071, 0.208, 0xe4d9c5);
    for (const k of [-1, 1])
      pane(
        k * 1.071,
        1.81,
        0.054,
        0.36,
        1.599,
        0.084,
        id % 2 ? 0x4b5152 : 0x59483b,
        "siding",
      );
  }
  for (const y of [3.29, 3.44, 3.59, 3.74])
    part(side * 7.034, y, -5, 0.125, 0.098, 1.34 - (y - 3.29) * 1.3, 0x575449);
}
const curbs = curbside({
  tex,
  part,
  shadow,
  block,
  point,
  lightMaterial,
  tapes,
  mats,
  shapes,
});
let yards;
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
      part(3.78 * s, 1.67, -0.05, 6.44, 3.34, 0.11, wall, "siding");
    }
    part(0, 2.841, -0.05, 1.12, 0.998, 0.11, wall, "siding");

    part(0, 1.67, -10, 14, 3.34, 0.24, wall, "siding");
    part(0, 3.29, -5, 13, 0.1, 10, wall);
  } else {
    part(0, 1.67, -5, 14, 3.34, 10, wall, "siding", "shell");
    part(0, 1.67, 0.009, 14, 3.34, 1, wall, "facade", "cladding");
  }
  for (let side of [-1, 1])
    part(side * 6.94, 1.56, 0.04, 0.16, 3.12, 0.14, 0xe7dfcc);
  // Projecting garage with a cross gable and inset panels
  if (id === 1) {
    for (const side of [-1, 1])
      part(-4.28 + side * 2.55, 1.53, 0.59, 0.28, 3.06, 1.2, wall, "siding");
  } else part(-4.28, 1.53, 0.59, 5.38, 3.06, 1.2, wall, "siding");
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
  for (let s of [-1, 1]) {
    part(0, 4.26, -5 + s * 2.7, 15, 0.27, 5.95, roof, "roof", "box", s * 0.38);
    part(s * 7, 3.3, -5, 10.4, 2.05, 1, wall, "siding", "tri", 0, (s * pi) / 2);
  }
  part(2.9, 3.16, 0.45, 9.2, 0.23, 0.17, 0xe5dcc6);
  function garageDoor() {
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
    part(-4.3, 1.43, 1.14, 4.72, 2.86, 0.17, 0xe9e3d4, "siding");
    for (let i = 1; i < 5; i++)
      part(-4.3, i * 0.56, 1.24, 4.7, 0.024, 0.02, 0x8c8578);
  }
  if (id === 1) tapes.build(door, garageDoor);
  else garageDoor();
  const paint = home ? 0x813222 : pick([0x544638, 0x46504b, 0x695543]);
  const {
    half,
    bottom,
    height: leafHeight,
    hingeZ,
    knobX,
    knobY,
    knobZ,
  } = entry;
  const latch = half + knobX;
  if (live) {
    const [hx, hz] = point(-half, hingeZ);
    door.pivot = prop(hx, bottom, hz, () => {
      part(half, leafHeight / 2, 0, 2 * half, leafHeight, 0.056, paint);
      for (const side of [-1, 1]) {
        // Shadow lines around the raised panels. The narrower rails
        // leave space for the lock and a three-light window.
        for (const u of [half - 0.203, half + 0.203]) {
          for (const [y, h] of panelRows) {
            part(u, y, 0.031 * side, 0.345, h, 0.012, 0x271c19);
            part(u, y, 0.039 * side, 0.327, h - 0.018, 0.011, 0x886b54);
            part(u, y, 0.046 * side, 0.301, h - 0.048, 0.009, 0x382721);
            part(u, y, 0.052 * side, 0.277, h - 0.072, 0.008, paint);
          }
        }
        part(half, 1.77, 0.032 * side, 0.84, 0.473, 0.014, 0x36231d);
        part(half, 1.77, 0.041 * side, 0.815, 0.445, 0.01, paint);
        for (const x of [-0.273, 0, 0.273])
          part(
            half + x,
            1.77,
            0.049 * side,
            0.245,
            0.396,
            0.009,
            0xdab990,
            "porchGlass",
          );
        const brass = (y, z, w, d, c, shape = "pole") =>
          part(latch, y, z * side, w, d, w, c, "", shape, pi / 2);
        for (const y of [knobY, knobY + 0.173]) {
          brass(y, 0.034, 0.092, 0.014, 0x44291b);
          brass(y, 0.046, 0.081, 0.013, 0xc09758);
          brass(y, 0.055, 0.067, 0.007, 0x775234);
        }
        brass(knobY + 0.173, 0.069, 0.052, 0.027, 0xcaa269);
        part(latch, knobY + 0.173, 0.084 * side, 0.008, 0.023, 0.005, 0x211b16);
        brass(knobY, 0.079, 0.031, 0.044, 0x967449);
        brass(knobY, knobZ, 0.071, 0.061, 0xd6a562, "round");
        brass(knobY, 0.145, 0.032, 0.004, 0x9a7044);
        for (const y of [0.256, 1.055, 1.88])
          part(
            0.006,
            y,
            0.032 * side,
            0.022,
            0.113,
            0.022,
            0xa27e4a,
            "",
            "pole",
          );
      }
      part(2 * half, knobY, 0, 0.005, 0.122, 0.038, 0xb09059);
      part(2 * half + 0.006, knobY, 0, 0.01, 0.024, 0.023, 0x735638);
    });
    if (home) {
      door.spindle = prop(
        latch,
        knobY,
        0,
        () => {
          for (const side of [-1, 1]) {
            part(0, 0, 0.148 * side, 0.008, 0.025, 0.003, 0x312116);
            part(
              0,
              0.015,
              0.149 * side,
              0.013,
              0.012,
              0.004,
              0xe6c587,
              "",
              "round",
            );
          }
        },
        door.pivot,
      );
    }
    door.pivot.rotation.y = door.angle;
    door.pivot.userData.dynamic = true;
  } else {
    door.paint = paint;
  }
  // Fixed exterior stops and casing are independent of the swing.
  for (const s of [-1, 1]) {
    part(s * 0.583, 1.282, 0.056, 0.125, 2.166, 0.171, 0xe2daca);
    part(s * 0.637, 1.282, 0.13, 0.031, 2.166, 0.049, 0xf5edda);
    part(s * 0.526, 1.28, 0.087, 0.025, 2.144, 0.023, 0xb1a38f);
    part(1.4 * s, 1.5, 1.68, 0.15, 3, 0.15, 0xede6cf);
  }
  part(0, 2.401, 0.06, 1.31, 0.13, 0.166, 0xeee8d8);
  part(0, 2.47, 0.087, 1.394, 0.043, 0.179, 0xf5eddc);
  part(0, 0.21, 0.132, 1.156, 0.021, 0.199, 0x948273);
  part(0, 0.211, 0.721, 0.91, 0.018, 0.551, 0x332b20);
  part(0, 0.222, 0.721, 0.863, 0.007, 0.508, 0x986f46, "rug");
  part(0, 2.98, 1, 3.4, 0.22, 2.25, roof, "roof", "box", 0.15);
  part(0, 0.1, 1, 3.4, 0.2, 2.2, 0xbcb49e);
  part(-0.938, 1.948, 0.058, 0.145, 0.274, 0.099, 0x382d22);
  part(-0.938, 1.95, 0.164, 0.158, 0.259, 0.132, 0xffe3a2, "porchGlass");
  for (const side of [-1, 1]) {
    part(-0.938, 1.95 + 0.15 * side, 0.166, 0.211, 0.05, 0.192, 0x392e25);
    part(-0.938 + 0.082 * side, 1.95, 0.235, 0.013, 0.261, 0.015, 0x392e25);
  }
  part(-0.938, 1.95, 0.296, 2.68, 2.68, 1, 0xffbc5c, "porchGlow", "plane");
  // The light under the porch roof does not share the overhead circuit.
  part(
    -0.51,
    0.206,
    1.06,
    3.65,
    2.09,
    1,
    0xb4763f,
    "porchGlow",
    "plane",
    -pi / 2,
  );
  part(
    -0.22,
    0.094,
    2.39,
    3.34,
    4.27,
    1,
    0x704828,
    "porchGlow",
    "plane",
    -pi / 2,
  );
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
    door.facade = group;
    chunk(ox, oz, Math.atan2(sin, cos));
    parked = group;
  }
  if (home || (rnd() < 0.39 && door.a > -30))
    car(
      -4.3,
      5.05,
      home ? 0x9f2722 : pick([0x68423f, 0xb3ad97, 0x42515b, 0x413e39]),
      home,
    );
  if (home) item(-3.331, 5.344, "Driver door", null, 2.55, 0.91);
  item(
    knobX,
    live ? hingeZ : entry.lockedZ,
    "Front door",
    null,
    2.65,
    bottom + knobY,
    id,
  );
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
  yards.add(id, door.angle);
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
  air,
  ceiling,
  streetBlocks,
  streetItems;
const fence = privacyFence({ part, block, tex, T });
const airEffects = weather();
const pavement = [];
function street() {
  scene();
  outside = world;
  yards = gardens({
    part,
    point,
    shadow,
    block,
    shapes,
    mats,
    lightMaterial,
    world,
  });
  // Small faces keep lawn depth stable under shallow road decals.
  shapes.ground = new T.PlaneGeometry(1, 1, 56, 56);
  part(216, 0.045, 216, 1200, 1200, 1, 0xd4ecb1, "lawn", "ground", -pi / 2);

  flush();
  for (let i = 0; i <= end; i++) {
    const [x, z] = pos(i);
    chunk(x, z);
    pavement.push([x, z, 5, 5, 0.074]);
    part(0, 0.058, 0, 10, 0.02, 10, 0xfdf8f6, "asphalt");
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        part(a * 6, 0.09, b * 6, 2, 0.09, 2, 0xffffff, "concrete");
    part(5.4, 2.4, 5.4, 0.11, 4.8, 0.11, 0x292825, "", "pole");
    airEffects.addLamp(point(5.4, 5.4), 4.87);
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
      pavement.push([
        ...point(0, 36),
        horizontal ? 31 : 4.7,
        horizontal ? 4.7 : 31,
        0.074,
      ]);
      for (const side of [-1, 1])
        pavement.push([
          ...point(side * 6, 36),
          horizontal ? 31 : 0.87,
          horizontal ? 0.87 : 31,
          0.14,
        ]);
      if (i % 4 === 0) car(3.55, 44, 0x792f25);
      if (i % 3 === 1) car(-3.55, 22, 0xaba89c);
      for (let s of [-1, 1]) {
        const t = s > 0 ? 28 : 47;
        part(s * 7.26, 2.31, t, 0.096, 4.6, 0.096, 0x272620, "", "pole");
        part(s * 7.26, 0.49, t, 0.19, 0.91, 0.19, 0x26241e, "", "pole");
        airEffects.addLamp(point(s * 7.26, t));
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
            seat: point(-3.92, 5.508),
          });
          if (id % 13 === 4 || id === 2 || id === 10) {
            unlocked.push(id);
            part(0.92, 0.24, 0.77, 0.39, 0.41, 0.36, 0x9f6840, "road");
            part(0.92, 0.45, 0.77, 0.07, 0.02, 0.38, 0xd9c197);
          }
          house(id);
          if (k !== 36)
            endWindows(Math.sign((k - 36) * (horizontal ? cos : -sin)), id);
          curbs.set(id);
          flush();
        }
    }
  }
  court({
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
    tex,
    pavement,
    airEffects,
  });
  yards.finish({ doors, chunk, flush, blocks, pavement });
  chunk(432, 432);
  // Close both returns between the subdivision and the far curb.
  fence(63, 0, 72, true);
  for (const side of [-36, 36]) fence(49.5, side, 27, false);
  // Keep the curb, asphalt and concrete on the same bend as the
  // bench. The far lane ends at the privacy wall on the main road.
  part(24, 0.056, 0, 38, 0.02, 10, 0xfdf8f6, "asphalt");
  for (let i = 0; i < 18; i++) {
    const v = -34 + 4 * i;
    part(53.06, 0.057, v, 19.94, 0.02, 4.01, 0x616060, "road");
    part(53.06, 0.073, v, 0.151, 0.008, 2.39, 0xc8ac69);
    part(40.108, 0.088, v, 6.244, 0.08, 3.978, 0xe2dbca, "concrete");
    part(43.254, 0.096, v, 0.183, 0.089, 3.986, 0xb5afa4, "road");
    part(43.473, 0.074, v, 0.24, 0.01, 4.002, 0x666460, "concrete");
    if (v >= -18 && v <= -2)
      part(47.429, 0.074, v, 0.106, 0.009, 2.67, 0xcca355);
  }
  for (const v of [-19.52, -0.524]) {
    part(45.5, 0.073, v, 3.947, 0.008, 0.109, 0xd4ad60);
    part(43.825, 0.074, v + 1.014, 0.485, 0.009, 0.926, 0x242825);
    for (let i = -4; i <= 4; i++)
      part(43.825, 0.079, v + 1.014 + i * 0.091, 0.49, 0.014, 0.032, 0x746d5f);
  }
  block(43, -6.43, 0.126, 0.126);
  busStop(part, shadow);
  part(38, 2.56, -12, 0.129, 5.1, 0.129, 0x262321, "", "pole");
  airEffects.addLamp(point(38, -12), 5.19);
  part(38, 5.19, -12, 0.44, 0.56, 0.44, 0xffeab4, "lit", "pole");
  part(38, 5.52, -12, 0.58, 0.12, 0.58, 0x211e19, "", "pole");
  part(39, 0.147, -11, 11, 11, 1, 0xffc079, "glow", "plane", -pi / 2);

  block(40, -10, 1, 3);
  item(40, -10, "Sit and wait", ending, 2.9, 0.72);
  flush();
  air = atmosphere(world, tex.tile);
  ceiling = air.ceiling;
  streetBlocks = blocks;
  streetItems = items;
}
stopSign(mats, lightMaterial);
street();
mats.asphalt.onBeforeCompile = (shader) => {
  lightMaterial(shader);
  airEffects.road(shader, closing);
};
const bins = new Map();
for (const g of [...outside.children]) {
  if (!g.isGroup || g === parked || g.userData.dynamic) continue;
  for (const m of g.children) {
    const key = m.material.uuid + m.geometry.uuid;
    if (!bins.has(key)) bins.set(key, { all: [], mesh: null });
    const bin = bins.get(key);
    m.computeBoundingSphere();
    // Match the street warp in lightMaterial. Its maximum stretch is
    // 1 + 3.45 * .045, so a sphere padded by 16% still bounds the lot.
    const c = m.boundingSphere.center;
    m.userData.warped = new T.Vector3(
      c.x + 3.45 * Math.sin(c.z * 0.045),
      c.y,
      c.z + 3.45 * Math.sin(c.x * 0.045),
    );
    if (g.userData.rear) m.userData.rear = true;
    bin.all.push(m);
  }
  outside.remove(g);
}
// Reuse the same transforms for lighter meshes beyond the next few houses.
for (const [key, bin] of [...bins]) {
  const far = bin.all[0].geometry.userData.distant;
  if (!far) continue;
  bin.detail = true;
  bins.set(key + "-far", { all: bin.all, mesh: null, far });
}
let cell = "",
  lastView;
const doorway = new T.Sphere(new T.Vector3(), 1.85);
const planes = new T.Frustum(),
  clip = new T.Matrix4(),
  center = new T.Vector3();
// Layer zero is shared by moving objects, including the approaching sedan.
// Only the street batches are camera-specific.
camera.layers.enable(1);
function neighborhood(enclosed, surrounded) {
  const hidden = enclosed || surrounded;
  const next = Math.floor(x / 14) + "," + Math.floor(z / 14);
  const moved = next !== cell;
  if (
    !moved &&
    lastView &&
    lastView.hidden === hidden &&
    (hidden ||
      (camera.aspect === lastView.aspect &&
        dist(x - lastView.x, z - lastView.z) < 3 &&
        Math.abs(yaw - lastView.yaw) + Math.abs(pitch - lastView.pitch) < 0.17))
  )
    return;
  lastView = { x, z, yaw, pitch, hidden, aspect: camera.aspect };
  cell = next;
  const warpX = 3.45 * Math.sin(z * 0.045),
    warpZ = 3.45 * Math.sin(x * 0.045);
  if (!hidden)
    planes.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
  for (const bin of bins.values()) {
    if (moved) {
      const rangeLimit = bin.all[0].geometry.userData.range;
      bin.local = bin.all.filter((m) => {
        const b = m.boundingSphere;
        const range = dist(x - b.center.x, z - b.center.z) - b.radius;
        // Rear gardens hide behind houses from the street. Keep their
        // detail close by, including a margin for movement within a cell.
        if (m.userData.rear) return range < 43;
        if (rangeLimit) return range < rangeLimit + 10;
        if (bin.detail) return range < 43;
        return range < 113 && (!bin.far || range >= 43);
      });
    }
    if (hidden) {
      if (bin.mesh) bin.mesh.visible = false;
      continue;
    }
    const near = bin.local.filter((m) => {
      const c = m.userData.warped;
      center.set(c.x - warpX, c.y, c.z - warpZ);
      // Allow 3 m of motion, eye height changes and a .17 rad turn
      // between checks. Keep partially visible lots intact.
      const pad =
        5 +
        0.18 * center.distanceTo(camera.position) +
        1.16 * m.boundingSphere.radius;
      return planes.planes.every(
        (plane) => plane.distanceToPoint(center) >= -pad,
      );
    });
    if (bin.mesh) bin.mesh.visible = near.length > 0;
    if (!near.length) continue;
    if (
      bin.shown?.length === near.length &&
      near.every((source, i) => source === bin.shown[i])
    )
      continue;
    bin.shown = near;
    let n = near.reduce((v, m) => v + m.count, 0);
    if (!bin.mesh || n > bin.mesh.instanceMatrix.count) {
      if (bin.mesh) {
        outside.remove(bin.mesh);
        bin.mesh.dispose();
      }
      const first = bin.all[0];
      bin.mesh = new T.InstancedMesh(
        bin.far || first.geometry,
        first.material,
        Math.max(2, Math.ceil(n * 1.6)),
      );
      bin.mesh.setColorAt(0, white);
      bin.mesh.frustumCulled = false;
      bin.mesh.layers.set(1);
      outside.add(bin.mesh);
    }
    const m = bin.mesh;
    m.count = 0;
    for (let source of near) {
      m.instanceMatrix.array.set(source.instanceMatrix.array, m.count * 16);
      m.instanceColor.array.set(source.instanceColor.array, m.count * 3);
      m.count += source.count;
    }
    m.instanceMatrix.clearUpdateRanges();
    m.instanceColor.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0, m.count * 16);
    m.instanceColor.addUpdateRange(0, m.count * 3);
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
}
// Both mirror cameras are fixed on the driveway. Cache their static
// lots once, clipped down to individual props rather than whole blocks.
// These still share the live sky, lighting and blackout materials.
function mirrorLots(view, layer) {
  view.updateMatrixWorld();
  const frustum = new T.Frustum().setFromProjectionMatrix(
    clip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse),
  );
  const eye = view.position;
  const warpX = 3.45 * Math.sin(eye.z * 0.045);
  const warpZ = 3.45 * Math.sin(eye.x * 0.045);
  const sphere = new T.Sphere();
  const transform = new T.Matrix4();
  const tint = new T.Color();
  const group = new T.Group();
  view.layers.enable(layer);
  for (const bin of bins.values()) {
    if (bin.detail) continue; // The distant body mesh suffices in the glass.
    const first = bin.all[0];
    const geometry = bin.far || first.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sources = [],
      indices = [];
    for (const source of bin.all) {
      const bounds = source.boundingSphere;
      const range =
        dist(bounds.center.x - eye.x, bounds.center.z - eye.z) - bounds.radius;
      if (range > (source.userData.rear ? 24 : geometry.userData.range || 88))
        continue;
      sphere.center.copy(source.userData.warped);
      sphere.center.x -= warpX;
      sphere.center.z -= warpZ;
      sphere.radius = 1.16 * bounds.radius;
      if (!frustum.intersectsSphere(sphere)) continue;
      for (let i = 0; i < source.count; i++) {
        source.getMatrixAt(i, transform);
        sphere.copy(geometry.boundingSphere).applyMatrix4(transform);
        const c = sphere.center;
        const offsetZ = 3.45 * Math.sin(c.x * 0.045) - warpZ;
        c.x += 3.45 * Math.sin(c.z * 0.045) - warpX;
        c.z += offsetZ;
        sphere.radius *= 1.16;
        if (frustum.intersectsSphere(sphere)) {
          sources.push(source);
          indices.push(i);
        }
      }
    }
    if (!sources.length) continue;
    const mesh = new T.InstancedMesh(geometry, first.material, sources.length);
    for (let j = 0; j < sources.length; j++) {
      sources[j].getMatrixAt(indices[j], transform);
      sources[j].getColorAt(indices[j], tint);
      mesh.setMatrixAt(j, transform);
      mesh.setColorAt(j, tint);
    }
    mesh.frustumCulled = false;
    mesh.layers.set(layer);
    group.add(mesh);
  }
  outside.add(group);
  return group;
}
let sideLots, rearLots;
const daylight = air.reset;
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
const voice = dialogue($);
const bikeThought = () => voice.say("bike");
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
function task(a, b, label, y) {
  item(
    a,
    b,
    label,
    () => {
      morning.add(label);
      // Let him finish the sip before he reacts. The other chores
      // already have physical feedback and don't need a spoken receipt.
      if (label === "Make coffee") voice.say("coffee");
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
let late = false;
function interior(id) {
  buildingRoom = true;
  scene();
  houseId = id;
  props = {};
  routine = {};
  const level = id ? visited.indexOf(id) + 1 || visited.length + 1 : 0;
  world.children[0].intensity = 1.08;
  world.children[1].intensity = 0.5;
  const paintWall = (c) =>
    level && level !== 23 ? [0x969986, 0xc19c7f, 0xaaa78b][level % 3] : c;
  function wall(a, b, w, d, c = 0xd5c6ab) {
    part(a, 1.53, b, w, 3.06, d, paintWall(c), "concrete");
    part(a, 0.1, b, w + 0.06, 0.2, d + 0.06, 0xf6ecd9);
    block(a, b, w, d);
  }
  part(0, -0.01, 0, 12, 0.06, 10, 0xf4e5d6, "floor");
  part(0, 3.1, 0, 12, 0.1, 10, 0xe2d9cc);
  for (let s of [-1, 1]) {
    wall(s * 6, 0, 0.16, 10, s < 0 ? 0x7b9187 : 0x9ca798);
    if (s < 0) wall(0, -5, 12, 0.16, 0x82958d);
    wall(3.32 * s, 4.87, 5.36, 0.16);
  }
  wall(0, -2.3, 0.15, 5.4);
  wall(-4.45, 0, 3.1, 0.15);
  wall(-0.48, 0, 0.96, 0.15);
  wall(4.15, 0, 3.7, 0.15);
  for (let a of [-3, 3])
    for (let b of [-2.5, 2.5]) {
      if (!level) part(a, 3, b, 0.58, 0.08, 0.58, 0xffefcb, "lit", "pole");
    }
  let lamp = new T.PointLight(0xffcb8a, 0.66, 4);
  lamp.position.set(-3.114, 1.213, -4.474);
  world.add(lamp);
  if (!id) livedIn(part, shadow);
  furnish({
    part,
    block,
    shadow,
    family: !id,
    level: level === 23 ? 0 : level,
  });
  part(-1.733, 0.039, 2.23, 4.33, 0.021, 2.791, 0xffffff, "rug");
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
  part(0, 2.598, 4.87, 1.28, 0.904, 0.16, paintWall(0xd5c6ab), "concrete");
  for (const side of [-1, 1]) {
    // The jamb stays in the room even when exterior batches are culled.
    part(0.59 * side, 1.11, 4.89, 0.121, 2.22, 0.239, 0xeee6d3);
    part(0.524 * side, 1.104, 4.991, 0.035, 2.129, 0.018, 0x4b3423);
    part(0.599 * side, 1.11, 4.763, 0.14, 2.22, 0.067, 0xf5edda);
    part(0.649 * side, 1.11, 4.731, 0.026, 2.22, 0.022, 0xe4d7bb);
  }
  part(0, 0.025, 4.956, 1.1, 0.035, 0.279, 0x84684a);
  part(0, 2.226, 4.87, 1.352, 0.13, 0.275, 0xeee6d3);
  part(0, 2.29, 4.83, 1.402, 0.036, 0.216, 0xf4ecda);
  furniture(-4.59, -3.65, 1.926, 0.405, 2.142, 0x623827, "veneer");
  part(-4.59, 0.51, -3.65, 1.93, 0.226, 2.142, 0xe2dacd, "linen");
  if (id) part(-4.59, 0.641, -3.34, 1.973, 0.162, 1.542, 0x6e857e, "linen");
  furniture(-2.89, -4.25, 1, 0.72, 0.93, 0x724528, "veneer");
  props.alarm = bedside(part, prop, shadow, late || level > 0, level);
  // A recessed shower with a low tray, tiled side wall and a sliding curtain.
  furniture(5.25, -3.9, 1.28, 0.14, 1.93, 0xc3d6d0, "tile");
  part(4.56, 1.14, -4, 0.08, 2.28, 1.89, 0xc3d6d0, "tile");
  part(5.25, 1.14, -4.89, 1.38, 2.28, 0.04, 0xd1dcd9, "tile");
  part(5.25, 0.165, -3.03, 1.28, 0.14, 0.087, 0xebe4dc);
  for (let j = 0; j < 5; j++)
    part(5.25, 0.47 + j * 0.4, -4.86, 1.38, 0.012, 0.015, 0x88847a);
  furniture(2, -4.39, 2.12, 0.851, 1, 0x3f5850, "veneer");
  if (id) {
    part(2, 0.918, -4.298, 0.715, 0.068, 0.418, 0xf6f6ef, "", "round");
    part(2, 0.95, -4.298, 0.622, 0.015, 0.342, 0xc2ccc3, "", "round");
    part(2, 0.96, -4.298, 0.058, 0.009, 0.058, 0x544c40, "", "pole");
  }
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
  if (id) {
    part(2, 1.039, -4.579, 0.041, 0.248, 0.041, 0xbbbcb2, "", "pole");
    part(2, 1.162, -4.489, 0.044, 0.043, 0.217, 0xc3c0b8);
    part(2, 1.144, -4.39, 0.038, 0.04, 0.036, 0x9b988f);
  }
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
    if (!id) {
      part(0, 0, -3.145, 1, 1, 1, 0x72938d, "knit", "curtainFold");
      for (let j = 0; j < 9; j++)
        part(
          0.075 + 0.15 * j,
          2.227,
          -3.19,
          0.094,
          0.122,
          0.076,
          0xd7b36d,
          "",
          "brassLoop",
          0,
          pi / 2,
        );
      return;
    }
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
    if (id)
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
  if (hasSofa(level))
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
  if (!id) routine = morningRoutine(props, part, prop, garment);
  if (hasSofa(level)) {
    furniture(-5.013, 2.5, 1.16, 0.382, 2.67, 0x485951, "linen");
    part(-5.459, 0.67, 2.5, 0.282, 0.718, 2.67, 0x4e6059, "linen");
  }
  furniture(-1.47, 4.45, 1.24, 0.88, 0.74, 0x996851);
  if (!id) {
    if (!keys) {
      props.keys = prop(-1.45, 0.903, 4.36, () => {
        part(0, 0, 0, 0.069, 0.069, 0.064, 0xf1c987, "", "ring", pi / 2);
        part(0.002, 0.003, 0, 0.067, 0.067, 0.06, 0xb18852, "", "ring", pi / 2);
        part(0.049, 0, 0, 0.08, 0.031, 0.056, 0x1b1918, "", "round");
        part(0.056, 0.011, 0, 0.054, 0.008, 0.038, 0x393636, "", "round");
        for (const x of [0.046, 0.064])
          part(x, 0.015, 0, 0.013, 0.004, 0.019, 0x11100f);
        part(0.115, 0, 0, 0.088, 0.008, 0.017, 0xd9be8c);
        part(0.114, 0.004, -0.003, 0.085, 0.002, 0.004, 0xf9e6b8);
        for (let j = 0; j < 4; j++)
          part(
            0.104 + j * 0.014,
            0,
            0.009,
            0.006,
            0.007,
            0.012 - (j % 2) * 0.006,
            0xd8b26b,
          );
      });
      props.tag = prop(
        0.009,
        0,
        0.024,
        () => {
          part(0, 0, 0.009, 0.021, 0.024, 0.02, 0xc39f68, "", "ring", pi / 2);
          part(0, 0, 0.05, 0.035, 0.015, 0.067, 0x932019, "", "round");
          part(0, 0.007, 0.051, 0.018, 0.002, 0.034, 0xd0b98d);
        },
        props.keys,
      );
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
    task(-1.27, -3.57, "Get dressed", 1.04);
    task(1.35, -4.39, "Brush teeth", 1.41);
    task(5.04, -3.13, "Shower", 1.53);
    task(4.8, 4.01, "Make coffee", 1.31);
    task(3.11, 4.15, "Pack lunch", 1.29);
  } else {
    world.children[0].intensity = 0.94;
    world.children[1].intensity = 0.44;
    lamp.intensity = 0.38;
    neighbors.build(id, level, morning, props, visited);
  }
  flush();
  buildingRoom = false;
}
let shoes,
  starter,
  audio,
  master,
  muted = false,
  alarmBuffer,
  alarmSource,
  nextSound = 0;
function sound() {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    shoes = foley(audio, master);
    starter = starterMotor(audio, master);
  }
  voice.connect(audio, master, muted);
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
function tone(f, l, v, d = 0, destination = master) {
  const o = audio.createOscillator();
  o.frequency.value = f;
  let t = envelope(o, l, v, d, destination);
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

// Radar-style paired tones. Render once at the device sample rate so
// the rapid pulses stay on time even during a slow frame on a phone.
function alarmPattern() {
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.round(rate * 1.5), rate);
  const samples = buffer.getChannelData(0);
  for (const [delay, gain] of [
    [0, 1],
    [0.375, 0.7],
    [1.125, 0.17],
  ]) {
    for (let pulse = 0; pulse < 4; pulse++) {
      const start = Math.round((delay + pulse / 12) * rate);
      for (let i = 0; i < 0.073 * rate; i++) {
        const t = i / rate;
        const attack = Math.min(1, t / 0.002) * (0.82 + 4 * t);
        const decay = Math.exp(-Math.max(0, t - 0.045) / 0.005);
        const phase = 2 * pi * t;
        samples[start + i] =
          0.095 *
          gain *
          attack *
          decay *
          (Math.sin(1469 * phase) + Math.sin(2693 * phase));
      }
    }
  }
  return buffer;
}
function silenceAlarm() {
  if (!alarmSource) return;
  const { source, gain } = alarmSource;
  const now = audio.currentTime;
  gain.gain.setValueAtTime(1, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.008);
  source.stop(now + 0.009);
  alarmSource = null;
}
let nextWater = 0;
function sounds(t) {
  if (mode === "room" && !houseId && props.spray.visible && t > nextWater) {
    const d = props.spray
      .getWorldPosition(new T.Vector3())
      .distanceTo(camera.position);
    noise(0.74, 0.19 / (1 + 0.4 * d * d), 3000);
    nextWater = t + 206;
  }
  if (
    (mode === "bed" ||
      (mode === "wake" && !lastStop.stopped) ||
      (mode === "sit" && lastStop.ringing)) &&
    !alarmSource
  ) {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    alarmBuffer ??= alarmPattern();
    source.buffer = alarmBuffer;
    source.loop = true;
    source.connect(gain);
    gain.connect(master);
    source.start();
    alarmSource = { source, gain };
  }
  if (mode === "walk" && !failed && t > nextSound) {
    nextSound = t + 3500 + Math.random() * 5500;
    for (let i = 0; i < 3; i++) {
      tone(2310 - i * 130, 0.12, 0.011, 0.17 * i);
      tone(2570 - i * 120, 0.12, 0.009, 0.17 * i + 0.045);
    }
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
  if (!houseId && !grab && !motion) hands.reset();
  if (houseId) {
    neighbors.reset();
    addresses.clear();
  }
  if (!houseId) dawn.open.value = 1;
  chalk.detach();
  room.removeFromParent();
  room.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
  });
  if (houseId || !gap.visible)
    doors[houseId].pivot.rotation.y = doors[houseId].angle;
  closer = 0;
  passable = false;
  room = null;
  blocks = streetBlocks;
  items = streetItems;
}
function mountRoom(id) {
  if (room && room.userData.entry === id && houseId === id) return;
  releaseRoom();

  interior(id);
  room = new T.Group();
  room.userData.light = world.children[0].intensity;
  room.userData.sun = world.children[1].intensity;
  room.userData.mist = world.fog.density;
  room.userData.entry = id;
  room.userData.localBlocks = blocks;
  room.userData.localItems = items;
  if (id) {
    neighbors.mount(room);
    addresses.attach(room, id, visited.indexOf(id) + 1 || visited.length + 1);
  } else dawn.mount(room);
  for (const node of [...world.children].slice(2)) room.add(node);
  anchor(id);
  chalk.mount(room);
  world = outside;
  world.add(room);
  if (!id) {
    for (const [label, count] of morningSteps) {
      for (const step of routine[label].slice(0, count)) step.pose(1);
      routine[label][count - 1].carry?.(0);
    }
  }
}
// Keep story ownership on the entry house. The physical doorway,
// its colliders, and the player's pose move as one rigid transform.
function anchor(id) {
  const door = doors[id];
  const [u, v] = localPoint(id, 0, -4.98);
  room.position.set(u, 0.18, v);
  room.rotation.y = door.angle;
  room.updateMatrix();
  intoRoom.value.copy(room.matrix).invert();
  const localBlocks = room.userData.localBlocks.map(([a, b, w, d]) => [
    ...localPoint(id, a, b - 4.98),
    ...(Math.abs(Math.cos(door.angle)) > 0.5 ? [w, d] : [d, w]),
  ]);
  blocks = streetBlocks.filter((b) => b !== door.solid).concat(localBlocks);
  items = streetItems.concat(
    room.userData.localItems.map((o) => {
      const [a, b] = localPoint(id, o.a, o.b - 4.98);
      return { ...o, a, b, y: o.y + 0.18 };
    }),
  );
}
function relocate(exit) {
  const previous = doors[houseId],
    next = doors[exit];
  const [side, depth] = offset(houseId, x, z);
  previous.pivot.rotation.y = previous.angle;
  next.pivot.rotation.y = next.angle + 1.54;
  place(
    ...localPoint(exit, side, depth),
    yaw + next.angle - previous.angle,
    pitch,
    height,
  );
  houseId = exit;
  anchor(exit);
  chalk.inside(room, exit);
  room.updateMatrixWorld(true);
  tracesOfHome.relocate(next);
  lastView = null;
  if (visitor.value.x !== 1) return;
  const out = evening.source(next.a, next.b);
  shoes.play(10, 0.51, 0.66, out, 0, 1100);
  tone(64, 0.63, 0.12, 0, out);
  tone(58, 0.51, 0.083, 0.159, out);
}
function threshold() {
  if (!room) return;
  const [, b] = offset(houseId, x, z);
  if (b < 0 && mode === "walk") {
    mode = "room";
    const entered = room.userData.entry;
    if (entered && !visited.includes(entered)) visited.push(entered);
  } else if (b >= 0 && mode === "room") {
    if (houseId && room.userData.entry !== houseId)
      voice.wrongExit(room.userData.entry);
    if (houseId) addresses.left();
    mode = "walk";
  }
}
const addresses = lost({
  world: outside,
  doors,
  unlocked,
  bend,
  tapes,
  tex,
  pos,
  pavement,
});
const tracesOfHome = traces({
  world: outside,
  part,
  prop,
  bend,
  doors,
  tapes,
  tone,
  coach: () => walkStory.coach,
});
const neighbors = visits({
  traces: tracesOfHome,
  tex,
  mats,
  shapes,
  part,
  block,
  shadow,
  prop,
  bend,
  lightMaterial,
  tapes,
  tone,
  // A single cycle from the bedside clock, spatialized like other props.
  replayAlarm(out) {
    const src = audio.createBufferSource();
    src.buffer = alarmBuffer ??= alarmPattern();
    src.connect(out);
    src.start();
  },
  getBike: () => bicycle,
});
const home = doors[0];
const streetDoors = porches(outside, doors, unlocked, bend);
const bicycle = ride({ part, prop, shadow, glow, tex, shapes, home, pavement });
let closer = 0,
  opened = 0,
  watched = 0,
  latched = false,
  elapsedOutside = 0;
// A second glimpse of this morning's alarm, down an otherwise unlit hall.
const gap = prop(home.a, 0, home.b, () => {
  part(0, 1.37, -1.66, 3.4, 2.8, 0.07, 0x030405, "lit");
  for (const s of [-1, 1])
    part(0.735 * s, 1.35, -0.8, 0.06, 2.58, 1.69, 0x080909, "lit");
  part(0, 0.188, -0.8, 1.46, 0.035, 1.68, 0x11100f, "lit");
  clock(0.09, -1.42, 1.1);
});
gap.visible = false;
function doorsAndLights(dt) {
  if (room && passable) {
    const [a, b] = offset(houseId, x, z);
    const clearOfPorch = mode !== "room" && b > 1.55 && dist(a, b) > 2.84;
    // Reverse immediately if the player doubles back before the latch catches.
    closer = clamp(closer + dt * (clearOfPorch ? 1.19 : -4.6));
    const door = doors[houseId];
    door.pivot.rotation.y = door.angle + 1.54 * (1 - smooth(closer));
    if (closer >= 1) {
      passable = false;
      closer = 0;
      shoes.play(10, 0.32, 0.96, master, 0, 1800);
    }
  }
  if (
    room &&
    !passable &&
    mode === "walk" &&
    !motion &&
    !grab &&
    dist(x - doors[houseId].a, z - doors[houseId].b) > 8
  )
    releaseRoom();
  if (!failed || mode !== "walk" || motion || grab) return;
  elapsedOutside += dt;
  const t = silence.value;
  const follow = 1 - Math.exp(-dt * 1.28);
  t.x = mix(t.x, x, follow);
  t.y = mix(t.y, z, follow);
  t.z = 26 * smooth((elapsedOutside - 1.1) / 4.8);
  // The door can only open out of view. Watching it or returning to the
  // porch makes it fall shut. Leave the normal door interaction available.
  if (latched || (room && !houseId && passable) || elapsedOutside < 0.46)
    return;
  const dx = home.a - x,
    dz = home.b - z,
    d = dist(dx, dz);
  const facing = -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) / Math.max(0.1, d);
  if (!gap.visible) {
    if (facing > 0.02 || d < 5.4 || d > 28 || dz > 0) return;
    gap.visible = true;
  }
  if (facing > 0.9 && Math.abs(pitch) < 0.62) watched += dt;
  if (watched > 0.89 || d < 5.3 || d > 31 || dz > 0) {
    watched = 1;
    opened = Math.max(0, opened - dt * 2.65);
    if (!opened) {
      if (d < 22) shoes.play(10, 0.31, 0.73, master, 0, 1300);
      gap.visible = false;
      latched = true;
    }
  } else if (facing < 0.22 || opened < 0.32) opened = clamp(opened + dt * 0.84);
  home.pivot.rotation.y = home.angle + 1.46 * smooth(opened);
}
const dark = pressure({
  outside,
  lightMaterial,
  clear,
  pavement,
  ripple: airEffects.ripple,
});
const evening = afterDark({
  windows: collectWindows(bins, mats.paneLight),
  refresh: () => {
    for (const bin of bins.values())
      if (bin.all[0].material === mats.paneLight) bin.shown = null;
    lastView = null;
  },
  home,
  noise,
  tone,
});
const tail = pursuer({
  endPanes,
  surface: outdoorSurface,
  outside,
  doors,
  evening,
  bend,
  clear,
  pavement,
  ripple: airEffects.ripple,
});
const chalk = streetChalk({
  world: outside,
  bend,
  pavement,
  doors,
  clear,
  noise,
  evening,
});
const walkStory = streetMemory({
  voice,
  chalk,
  ceiling,
  addresses,
  bicycle,
  tex,
  shapes,
  bins,
  parkedLights,
  clear,
  ripple: airEffects.ripple,
  world: outside,
  part,
  prop,
  bend,
  lightMaterial,
  mats,
  doors,
  tapes,
  evening,
  morning,
  pavement,
  pos,
  noise,
  tone,
});
const lastStop = terminus({
  chalk,
  world: outside,
  bend,
  part,
  prop,
  mats,
  tex,
  coach: walkStory.coach,
  tapes,
  school: walkStory.school,
  lightMaterial,
  evening,
  tone,
  noise,
  windowView: tracesOfHome.windowView,
});
let ignition, driverDoor, dash, insideMirror, busThought, hall;
let returnThought = -1;
let promised = false;
let ward = null,
  memory = null,
  lateWalk = 0;
function getUp() {
  return mode === "up" || (mode === "wake" && lastStop.canClose);
}
function mobile() {
  return mode === "room" || mode === "walk" || (mode === "ward" && ward.mobile);
}
function canSprint() {
  return mode === "walk" || (mode === "ward" && ward.mobile);
}
let beyondHome, frontView, collectDrawings;
function prepareWard() {
  if (beyondHome) return;
  memory.sheets = collectDrawings?.();
  collectDrawings = null;
  beyondHome = visitingHours({
    switchTo(next) {
      ward = next;
      hands.attach?.(next.scene);
    },
    memory,
    place,
    tone,
    noise,
    shoes,
    say: (line) => voice.say(line),
    remember(renderer, frame, slot = 14) {
      // Borrow a free slot in the local replay. No readback or device camera.
      tapes.remember(slot);
      tapes.record(renderer, frame, "room", false, false);
      return tapes.photo(slot);
    },
    close() {
      voice.clear();
      hands.attach?.(null);
      ward.dispose();
      ward = null;
      memory = null;
      late = false;
      walkStory.school.blink.value = 0;
      daylight(false);
      mode = "title";
      pause();
    },
  });
  // The front door is a real opening onto the observation room.
  frontView = doorwayView(outside, beyondHome.scene, {
    x: home.a,
    z: home.b + 0.11,
    ry: pi,
    width: 1.055,
  });
}
function enterWard() {
  reset();
  frontView.dispose();
  frontView = null;
  releaseRoom();
  lastStop.reset();
  mode = "ward";
  stride = travel = 0;
  message("");
  voice.clear();
  ward = beyondHome;
  beyondHome = null;
  hands.attach?.(ward.scene);
  place(0, 3.01, 0, -0.116, 1.66);
}
function wardFrame(dt, t) {
  if (active) {
    walk(dt);
    transitions(dt);
    if (!ward) {
      requestAnimationFrame(frame);
      return;
    }
    ward.tick(dt, x, z, yaw, pitch, grab);
  }
  walkStory.school.blink.value = 0;
  finish.uniforms.mood.value = 0;
  bend.value = 0;
  camera.position.set(
    x,
    height + 0.015 * Math.sin(stride * pi) + 0.004 * Math.sin(t * 0.002),
    z,
  );
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  ward.cameraPose(camera, grab);
  hands.update(camera, active ? dt : 0, false, wheelPoint, 0, ward.reading);
  camera.updateMatrixWorld();
  if (active) ui();
  render();
  requestAnimationFrame(frame);
}
const mirror = new T.WebGLRenderTarget(384, 96);
mirror.texture.wrapS = T.RepeatWrapping;
mirror.texture.repeat.x = -1;
const sideView = new T.PerspectiveCamera(36, 4, 0.06, 145);
sideView.position.set(home.a - 4.3, 1.41, home.b + 7.41);
sideView.rotation.set(0.215, pi, 0, "YXZ");
let sideLight = -1,
  sideDusk = -1,
  sideHall = false,
  sideBank = -1,
  mirrorBank = -1,
  lastReflection = -1,
  mirrorDusk = -1;
function buildCar() {
  // Each door mirror sees its own side of the street.
  tex.mirror = mirror.texture;
  for (const [name, left, width] of [
    ["leftGlass", 0.005, 0.28],
    ["rightGlass", 0.715, 0.28],
  ]) {
    const surface = new T.PlaneGeometry();
    const uv = surface.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, left + uv.getX(i) * width, 0.15 + 0.72 * uv.getY(i));
    shapes[name] = surface;
  }
  const [a, b] = localPoint(0, -3.39, 4.14);
  driverDoor = prop(a, 0.55, b, () => {
    part(-0.91, -0.55, 0.91, 1, 1, 1, 0x9f2722, "lacquer", "moving");
    part(-0.91, -0.55, 0.91, 1, 1, 1, 0x9f2722, "glazing", "pane");
    part(0.129, 0.533, 0.249, 0.17, 0.073, 1, 0xb0b9b5, "mirror", "rightGlass");
  });
  driverDoor.rotation.y = home.angle;
  chunk(...localPoint(0, -4.3, 5.05), home.angle);
  part(-1.039, 1.083, -0.661, 0.17, 0.073, 1, 0xb0b9b5, "mirror", "leftGlass");
  flush();
  dash = cockpit({
    part,
    prop,
    shapes,
    mats,
    lightMaterial,
    driverDoor,
    origin: new T.Vector3(home.a - 4.3, 0, home.b + 5.05),
    roof: air.roof,
  });
  hall = crossing(world, dash.cabin.position, tex, crossingLight, air.roof);
  insideMirror = rearMirror({
    crossing: hall,
    cabin: dash.cabin,
    bend,
    glazing: mats.glazing,
    part,
    prop,
  });
  ignition = dash.key;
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
      // Sit up before shifting weight over the feet and rising.
      p[3] -= 0.21 * Math.sin(pi * t);
      p[4] =
        mix(start[4], 1.39, smooth(t / 0.36)) -
        0.062 * Math.sin(pi * t) +
        0.43 * smooth((t - 0.48) / 0.52);
      place(...p);
    },
    () => {
      mode = "room";
      thump();
      if (late) {
        prepareWard();
        return;
      }
      if (!$("note").textContent)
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
    1.21,
    (t) => {
      // Turn before settling onto the slats. The seated sightline
      // falls slightly above the curb, through the bus windows.
      const p = between(
        start,
        [472.16, 422, -pi / 2, 0.104, 1.32],
        smooth(t / 0.94),
      );
      p[4] =
        mix(start[4], 1.32, smooth((t - 0.45) / 0.55)) -
        0.025 * Math.sin(pi * t);
      p[3] -= 0.26 * Math.sin(pi * t);
      place(...p);
    },
    () => {
      thump();
      mode = "sit";
      collectDrawings = prepareDrawings(
        houseNumber(visited.at(-1) ?? 0),
        chalk.signature,
        renderer,
      );
      voice.clear();
      message("");
      elapsed = 0;
    },
  );
}
function wake(loop = false) {
  if (!loop) {
    promised = false;
    pledge(tex, false);
  }
  if (!loop) {
    retryAfter = 2;
    sinceRecovery = Infinity;
    detailLevel(0);
  }
  lateWalk = 0;
  if (loop) {
    carryBusView();
    voice.secondMorning();
    memory = {
      promise: promised,
      address: houseNumber(visited.at(-1) ?? 0),
      signature: chalk.signature,
      ticket: mats.transfer.map,
      bus: tapes.has(15) ? tapes.photo(15) : null,
      morning: [9, 10, 11]
        .filter((i) => tapes.has(i))
        .map((i) => tapes.photo(i)),
    };
  }
  if (loop) voice.clear();
  else voice.reset();
  returnThought = -1;
  late = loop;
  if (!loop) {
    lastStop.reset();
    chalk.reset();
  }
  keys = failed = false;
  closer = opened = watched = elapsedOutside = 0;
  latched = gap.visible = false;
  home.pivot.rotation.y = home.angle;
  silence.value.set(0, 0, -1);
  evening.reset();
  tail.reset();
  addresses.reset();
  curbs.reset();
  yards.reset();
  streetDoors.reset();
  walkStory.reset();
  neighbors.wake();
  bicycle.reset();

  dark.reset();
  airEffects.reset();
  nextSound = 0;
  visited = [];
  morning.clear();
  morningSteps.clear();
  hands.dress(false);
  lastReflection = -1;
  daylight(true);
  releaseRoom();
  mountRoom(0);
  if (loop) {
    dawn.open.value = 1;
    signedNote(tex, chalk.signature, promised);
    lastStop.bedroom(room);
    // The keys are already gone.
    props.keys.visible = false;
    keys = true;
    prop(
      0,
      0,
      5.13,
      () => {
        part(0, 1.41, 0.12, 3.6, 3, 0.04, 0xe7f7f1, "lit");
        part(0, 0.039, -0.33, 1.48, 0.012, 0.76, 0xfff2b5, "lit");
        for (let i = 0; i < 4; i++)
          for (const s of [-1, 1])
            part(
              s * 0.282,
              0.046,
              -1.02 - i * 0.32,
              0.09,
              0.013,
              0.206,
              0x90382b,
              "lit",
              "box",
              0,
              s * 0.19,
            );
      },
      room,
    );
    prop(
      0,
      0,
      0,
      () => {
        for (let j = 0; j < 9; j++)
          part(
            -1.68 + 0.211 * j,
            0.051,
            0.48 + j * 0.41,
            0.136,
            0.011,
            0.244,
            0x923b2c,
            "lit",
            "box",
            0,
            -0.37,
          );
      },
      room,
    );
  }
  tapes.reset();
  mode = loop ? "wake" : "bed";
  // Prepare the padded room while the second alarm is playing. If the
  // idle slot never arrives, standing up still prepares the same room.
  if (loop) {
    const morningMemory = memory;
    const preload = () => {
      if (mode === "wake" && memory === morningMemory && !motion && !grab)
        prepareWard();
    };
    if (window.requestIdleCallback)
      window.requestIdleCallback(preload, { timeout: 1800 });
    else setTimeout(preload, 1250);
  }
  if (!loop) silenceAlarm();
  stride = travel = elapsed = 0;
  place(home.a - 3.604, home.b - 8.485, -0.888, -0.22, 1.28);
  driverDoor.rotation.y = home.angle;
  dash.reset();
  insideMirror.reset();
  busThought = false;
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
const wheelPoint = dash.hand;
function reach(g) {
  const o = g.target.o;
  if (o.ward) {
    if (!o.fixed)
      hands.start(
        g,
        o.point || (() => new T.Vector3(o.a, o.y, o.b)),
        o.kind ||
          (o.label === "Take" || o.label === "Leave" ? "pinch" : "handle"),
      );
    return;
  }
  if (g.step) {
    hands.start(g, g.step.point, g.step.grip);
    return;
  }
  const follow = (node, x, y, z, pose) => {
    hands.start(g, () => node.localToWorld(new T.Vector3(x, y, z)), pose);
  };
  switch (o.label) {
    case "Bell":
      follow(bicycle.lever, -0.043, 0.012, 0.011, "point");
      break;
    case "Promise":
      follow(props.alarm.userData.promiseCard, -0.101, -0.066, 0.013, "point");
      break;
    case "Photo":
      follow(lastStop.photo, 0.139, -0.052, 0.006, "pinch");
      break;
    case "Alarm":
      follow(props.alarm, 0, 0.011, 0, "point");
      break;
    case "Take keys":
      follow(props.keys, -0.021, 0.004, 0.021, "pinch");
      break;
    case "Front door": {
      const d = doors[o.id];
      g.push = mode === "walk";
      if (d.pivot)
        follow(
          d.pivot,
          entry.half + entry.knobX,
          entry.knobY,
          mode === "room" ? -entry.knobZ : entry.knobZ,
          "knob",
        );
      else {
        const [u, v] = localPoint(
          o.id,
          entry.knobX,
          entry.lockedZ + entry.knobZ,
        );
        hands.start(
          g,
          () => new T.Vector3(u, entry.bottom + entry.knobY, v),
          "knob",
        );
      }
      break;
    }
    case "Driver door":
      follow(driverDoor, 0.074, 0.36, 1.204, "handle");
      break;
    case "Get out":
      follow(driverDoor, -0.236, 0.31, 1.074, "handle");
      break;
    case "Ignition":
      g.insertKey = dash.insertKey;
      follow(ignition, 0, 0.004, 0.041, "pinch");
      break;
  }
}
const actions = {
  ...wardActions,
  Bell: ["down", "Ring bell", 0.25],
  Alarm: ["down", "Silence", 0.28],
  "Take keys": ["up", "Pick up", 0.36],
  "Front door": ["right", "Open", 0.5],
  "Driver door": ["right", "Pull open", 0.52],
  "Get out": ["right", "Get out", 0.45],
  Ignition: ["hold", "Turn & hold", 1.82],
  "Sit and wait": ["down", "Sit", 0.56],
  Photo: ["hold", "inspect", 0.53],
  Promise: ["hold", "promise Evie", 0.63],
};
function contacts() {
  if (mode === "ward") return ward.contacts(x, z);
  if (mode === "up" && !promised && props.alarm?.userData.promiseCard) {
    const spot = props.alarm.userData.promiseCard.localToWorld(
      new T.Vector3(-0.101, -0.066, 0.013),
    );
    return [{ a: spot.x, b: spot.z, y: spot.y, label: "Promise" }];
  }
  if (mode === "wake" && lastStop.stopped && !lastStop.canClose) return [];
  if (mode === "bed" || mode === "wake") {
    const byBed =
      mode === "wake" && lastStop.stopped
        ? []
        : [
            {
              a: home.a - 3.101,
              b: home.b - 9.001,
              y: 1.132,
              label: "Alarm",
            },
          ];
    if (mode === "wake" && lastStop.photo)
      byBed.push({
        a: home.a - 2.48,
        b: home.b - 8.87,
        y: 1.16,
        label: "Photo",
      });
    return byBed;
  }
  if (mode === "car")
    return [
      {
        a: dash.barrel.x,
        b: dash.barrel.z,
        y: dash.barrel.y,
        label: "Ignition",
      },
      { a: home.a - 3.62, b: home.b + 5.214, y: 0.858, label: "Get out" },
    ];
  if (mode !== "walk" && mode !== "room") return [];
  const list = [];
  const bell = mode === "walk" && bicycle.contact(x, z);
  if (bell) list.push(bell);
  for (let o of items) {
    if (late && !(o.label === "Front door" && o.id === 0)) continue;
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
          control: ["up", "Put on shirt", step.control[2]],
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
      if (mode !== "walk" || x < home.a - 3.25 || z < home.b + 4.46) continue;
    } else if (o.label !== "Sit and wait" && mode !== "room") continue;
    list.push(o);
  }
  return list;
}
function project(o) {
  if (o.fixed) return { o, u: o.u * innerWidth, v: o.v * innerHeight, d: 0 };
  // Mirror the curved street projection used by the vertex shader.
  const a =
    o.a + 3.45 * (Math.sin(o.b * 0.045) - Math.sin(camera.position.z * 0.045));
  const b =
    o.b + 3.45 * (Math.sin(o.a * 0.045) - Math.sin(camera.position.x * 0.045));
  const p = new T.Vector3(o.ward ? o.a : a, o.y, o.ward ? o.b : b).project(
    camera,
  );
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
const sprintButton = $("sprint");
let sprintOn = false;
function sprinting() {
  return canSprint() && (sprintOn || held.ShiftLeft || held.ShiftRight);
}
function toggleSprint() {
  if (active && canSprint() && !motion && !grab) sprintOn = !sprintOn;
}
// A second thumb may not generate a click while the joystick is captured.
sprintButton.onpointerdown = toggleSprint;
sprintButton.onclick = (e) => {
  if (e.detail === 0) toggleSprint();
};
const chalkButton = $("chalk"),
  cancelChalk = $("cancelChalk");
let drawing = null;
function canWrite() {
  return (
    (mode === "walk" || mode === "room") &&
    failed &&
    !air.arriving &&
    !motion &&
    !grab
  );
}
function toggleChalk() {
  if (!active) return;
  if (drawing) {
    finishDrawing(false);
    return;
  }
  if (!canWrite()) return;
  reset();
  chalk.start(renderer, target, camera, mode === "room" ? room : null);
  drawing = { value: 1, target: { o: { label: "Chalk" } } };
  chalkButton.setAttribute("aria-pressed", "true");
  chalkButton.setAttribute("aria-label", "Finish drawing");
  chalkButton.lastElementChild.textContent = "DONE";
}
function finishDrawing(cancel) {
  if (!drawing) return;
  hands.release(drawing);
  chalk.finish(cancel);
  drawing = null;
  cancelChalk.hidden = true;
  chalkButton.setAttribute("aria-pressed", "false");
  chalkButton.setAttribute("aria-label", "Draw a chalk mark");
  chalkButton.lastElementChild.textContent = "CHALK";
}
function pencil(e) {
  const hit = chalk.draw(e.clientX, e.clientY);
  drawing.missed = !hit;
  if (hit && !drawing.started) {
    drawing.started = true;
    hands.start(drawing, () => chalk.point, "pinch");
  }
}
cancelChalk.onpointerdown = () => finishDrawing(true);
cancelChalk.onclick = (e) => {
  if (e.detail === 0) finishDrawing(true);
};
chalkButton.onpointerdown = toggleChalk;
chalkButton.onclick = (e) => {
  if (e.detail === 0) toggleChalk();
};
function ui() {
  chalkButton.hidden = !(drawing || canWrite());
  cancelChalk.hidden = !drawing;
  $("dot").hidden = !!drawing;
  if (drawing) {
    $("stick").hidden = sprintButton.hidden = $("actions").hidden = true;
    $("hint").classList.remove("working");
    $("hint").textContent = drawing.missed
      ? "Too far · Try a closer surface"
      : drawing.started
        ? ""
        : "Draw on nearby surfaces · Tap Done to finish";
    targets = [];
    return;
  }
  $("actions").hidden = false;
  if (!canSprint()) sprintOn = false;
  const hideSprint = !canSprint() || !!motion || !!grab;
  if (sprintButton.hidden !== hideSprint) sprintButton.hidden = hideSprint;
  const pressed = sprinting() ? "true" : "false";
  if (sprintButton.getAttribute("aria-pressed") !== pressed)
    sprintButton.setAttribute("aria-pressed", pressed);
  const visibility = String(
    (mode === "bed" ? smooth((dawn.open.value - 0.22) / 0.78) : 1) *
      (1 - smooth((shock.value.x - 0.18) / 0.44)),
  );
  if ($("actions").style.opacity !== visibility) {
    $("actions").style.opacity = visibility;
    $("dot").style.opacity =
      visibility === "1" ? "" : String(0.56 * Number(visibility));
  }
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
    el.style.opacity = grab?.reach
      ? "0"
      : mode === "wake"
        ? String(smooth((elapsed - 0.48) / 0.28))
        : "1";
    el.firstChild.style.opacity = grab ? ".09" : "1";
    // Keep the touch target centered on the item. Lift the visible cue
    // just enough that it no longer covers the key fob or the alarm.
    const bedside = o.label === "Alarm";
    const lifted =
      bedside ||
      o.label === "Promise" ||
      o.label === "Take keys" ||
      o.label === "Photo";
    el.classList.toggle("lifted", lifted);
    el.classList.toggle("promise", o.label === "Promise");
    el.style.left = u + "px";
    el.style.top = v + "px";
    el.style.setProperty("--p", (grab ? grab.value : 0) * 360 + "deg");
    const text =
      kind === "hold"
        ? "Hold to " + (o.label === "Ignition" ? "start" : label)
        : verbs[kind] + " · " + label;
    const title = coarse
      ? bedside
        ? "Slide down"
        : o.label === "Take keys"
          ? "Slide up for keys"
          : text
      : label + " · Hold E";
    if (el.title !== title) {
      el.title = title;
      el.setAttribute("aria-label", title);
      el.firstChild.textContent = glyph[kind];
      el.lastChild.textContent = title;
    }
    el.lastChild.hidden =
      (i > 0 && o.label !== "Photo") ||
      !!grab ||
      (failed && air.foreseen && o.label === "Ignition");
    el.lastChild.style.top =
      v > innerHeight - 78 || bedside || o.label === "Photo"
        ? lifted
          ? "-20px"
          : "-16px"
        : "69px";
    el.lastChild.style.left =
      30 +
      T.MathUtils.clamp(
        o.label === "Promise" ? 67 : bedside && lastStop.photo ? -19 : 0,
        102 - u,
        innerWidth - u - 102,
      ) +
      "px";
  }
  const hint = $("hint");
  const working =
    grab &&
    grab.target.o.label !== "Photo" &&
    !grab.releasing &&
    (grab.kind === "scrub" || grab.kind === "hold");
  hint.classList.toggle("working", !!working);
  if (working) hint.style.setProperty("--done", 100 * grab.value + "%");
  let line = "";
  if (
    coarse &&
    (grab?.step ||
      (grab?.kind === "hold" && grab.target.o.label !== "Photo")) &&
    !grab.releasing &&
    (grab.want < 1 || grab.kind === "hold")
  ) {
    const [kind, label] =
      grab.step?.control ||
      (grab.target.o.ward || grab.target.o.label === "Promise"
        ? actions[grab.target.o.label]
        : ["hold", "Starting"]);
    line =
      kind === "scrub"
        ? "Keep rubbing side to side"
        : kind === "hold"
          ? label[0].toUpperCase() + label.slice(1) + "…"
          : verbs[kind] + " · " + label;
  }
  if (!grab && !motion) {
    if (mode === "ward") line = ward.hint(x, z, targets.length);
    else if (getUp())
      line = coarse ? "Push up to get out of bed" : "Move to get out of bed";
    else if (
      !targets.length &&
      (mode === "bed" || (mode === "wake" && !lastStop.stopped))
    )
      line = "Look back at the alarm";
    else if (
      mode === "car" &&
      !targets.length &&
      !air.foreseen &&
      !insideMirror.active
    )
      line = "Look down at the ignition or the door handle";
    else if (
      mode === "car" &&
      failed &&
      !air.arriving &&
      !voice.speaking &&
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
  if (o.ward) ward.prepare(o);
  const firstVisit =
    o.id && doors[o.id]?.pivot && failed && !visited.includes(o.id);
  if (o.label === "Front door") {
    if (keys && doors[o.id].pivot && (!o.id || failed)) {
      if (!o.id && failed) {
        latched = true;
        gap.visible = false;
        home.pivot.rotation.y = home.angle;
      }
      mountRoom(o.id);
    }
  }
  const [kind, , duration] = o.step?.control || actions[o.label];
  grab = {
    target,
    step: o.step,
    id,
    kind,
    duration,
    firstVisit,
    pull:
      (o.ward && kind !== "hold") ||
      ["Front door", "Driver door", "Get out", "Take keys"].includes(o.label),
    want: 0,
    value: 0,
    age: 0,
    next: 0,
    stroke: 0,
    from: pose(),
  };
  if (o.label === "Front door")
    grab.locked = !keys || !doors[o.id].pivot || !!(o.id && !failed);
  // Only step out of the swing if the handle would pass through the
  // player's body. Reversing the gesture retraces that same step.
  const roomPull = o.label === "Front door" && !grab.locked && mode === "room";
  if (roomPull || o.label === "Driver door") {
    let tx = x,
      tz = z;
    if (roomPull) {
      const [side, depth] = offset(o.id, x, z);
      const edge = Math.max(-0.32, side);
      const safe = Math.sqrt(
        Math.max(0, (2 * entry.half + 0.26) ** 2 - (edge + entry.half) ** 2),
      );
      [tx, tz] = localPoint(o.id, edge, Math.min(depth, -safe));
    } else {
      const side = x - driverDoor.position.x;
      const safe = Math.sqrt(Math.max(0, 1.48 ** 2 - side ** 2));
      tz = Math.max(tz, driverDoor.position.z + safe);
    }
    const step = dist(tx - x, tz - z);
    if (step > 0.015 && clear(tx, tz)) {
      grab.clearance = [tx, tz];
      grab.duration += 0.365 * step;
    }
  }
  reach(grab);
  if (!grab.reach) contactSound(o);
}
function contactSound(o) {
  if (o.label === "Ignition") {
    noise(0.08, 0.19, 2200);
    noise(0.053, 0.11, 3600, 0.043);
  }
  if (
    o.label === "Front door" ||
    o.label === "Driver door" ||
    o.label === "Get out"
  )
    shoes.play(10, 0.18, 1.38, master, 0, 2450);
}
function drag(g, dx, dy) {
  const base = Math.min(102, Math.min(innerWidth, innerHeight) * 0.2);
  const length = Math.min(
    g.target.o.label === "Bell"
      ? base * 0.52
      : g.step
        ? base * 0.84
        : g.pull
          ? Math.min(76, base * 0.88)
          : base,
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
  if (g.target.o.ward) {
    ward.action(g.target.o, t);
    return;
  }
  if (name === "Alarm") {
    const reach = 0.055;
    height = g.from[4] - reach * t;
  }
  if (g.clearance) {
    const step = smooth(t / 0.64);
    x = mix(g.from[0], g.clearance[0], step);
    z = mix(g.from[1], g.clearance[1], step);
  }
  switch (name) {
    case "Bell":
      bicycle.lever.rotation.z = 0.57 * smooth(t);
      break;
    case "Promise":
      props.alarm.userData.promiseCard.rotation.x =
        -0.24 - 0.075 * Math.sin(t * pi);
      break;
    case "Photo":
      lastStop.inspect(t, g.from);
      break;
    case "Alarm":
      props.alarm.position.y = 0.178 - 0.008 * t;
      break;
    case "Take keys": {
      const k = props.keys;
      const lift = smooth(t);
      k.position.set(
        -1.45 - 0.04 * lift,
        0.903 + 0.395 * lift,
        4.36 - 0.24 * lift,
      );
      k.rotation.z = -1.47 * smooth((t - 0.08) / 0.92);
      props.tag.rotation.x = 1.38 * smooth((t - 0.21) / 0.79);
      break;
    }
    case "Front door": {
      const d = doors[g.target.o.id];
      if (d.spindle)
        d.spindle.rotation.z =
          (g.push ? -1 : 1) *
          (g.locked ? 0.18 : 0.8) *
          smooth(t / 0.23) *
          (1 - smooth((t - 0.4) / 0.25));
      if (g.locked) {
        pitch = g.from[3] - 0.046 * t;
        break;
      }
      d.pivot.rotation.y = d.angle + 1.54 * smooth((t - 0.22) / 0.78);
      break;
    }
    case "Driver door":
    case "Get out":
      driverDoor.rotation.y = home.angle + 1.18 * smooth((t - 0.21) / 0.79);
      break;
    case "Ignition":
      ignition.rotation.z = -1.25 * smooth(t * 5);
      if (!g.releasing && t > 0.13) {
        const phase = 2 * pi * starterBeat(t);
        jitter =
          0.0045 *
          (Math.sin(phase) + 0.29 * Math.sin(phase * 3)) *
          (1 - smooth((t - 0.82) / 0.18));
      }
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
  }
  if (g.target.o.label === "Ignition") starter.stop();
  if (g.target.o.label === "Ignition" && !failed && ceiling.visible) {
    // The street has already changed. Releasing the starter keeps it that way.
    failToStart();
  }
}
// Short, pitched impacts carry on small phone speakers. The quieter delayed
// reflections belong to the relay banks, never to the player's pulse.
function tripCue(event, level) {
  if (event === "thought") {
    busThought = true;
    return;
  }
  function knock(hz, end, length, gain, delay = 0) {
    const source = audio.createOscillator();
    const t = envelope(source, length, level * gain, delay);
    source.frequency.setValueAtTime(hz, t);
    source.frequency.exponentialRampToValueAtTime(end, t + length * 0.58);
    source.start(t);
    source.stop(t + length);
  }
  if (event === "heart") {
    for (const offset of [0, 0.153]) {
      const k = offset ? 0.61 : 1;
      knock(offset ? 116 : 96, 47, 0.29, 0.137 * k, offset);
      knock(offset ? 218 : 174, 84, 0.197, 0.052 * k, offset + 0.008);
      noise(0.168, 0.205 * k * level, 287, offset);
    }
    return;
  }
  if (event === "approach") {
    insideMirror.start();
    return;
  }
  if (event === "relay") {
    const delay = 0.096 * (1 - level);
    knock(320 - 92 * level, 85, 0.36, 0.11, delay);
    noise(0.09, 0.31 * level, 1840, delay);
    noise(0.43, 0.22 * level, 677, delay + 0.068);
    knock(168, 72, 0.65, 0.036, delay + 0.208);
    if (level > 0.9) dash.tremor();
    return;
  }
  if (event === "rush") {
    // The distant return grows into the cut. No continuous electrical bed.
    for (let i = 0; i < 8; i++) {
      noise(0.34, 0.03 + 0.032 * i, 345 + 110 * i, i * 0.075);
      knock(73 + 11 * i, 41, 0.4, 0.014 + i * 0.006, i * 0.075);
    }
    return;
  }
  if (event === "strike") {
    knock(156, 33, 0.98, 0.24);
    knock(354, 52, 0.38, 0.13);
    noise(0.25, 0.46, 1120);
    for (const t of [0.12, 0.32, 0.58]) noise(0.59, 0.18 * (1 - t), 675, t);
    dash.tremor();
    return;
  }
  if (event === "cut") {
    // A single winding-down compression stroke.
    knock(224, 49, 1.04, 0.099);
    knock(153, 35, 0.48, 0.21);
    knock(278, 75, 0.245, 0.072);
    noise(0.24, 0.46, 374);
    return;
  }
  const close = level >= 0.8;
  noise(0.097, 0.31 * level, close ? 2060 : 1190);
  noise(0.3, 0.39 * level, 588, 0.036);
  knock(167, 68, 0.36, 0.135, 0.032);
  knock(327, 239, 0.29, 0.04, 0.043);
  if (close) {
    knock(93, 39, 0.82, 0.14, 0.054);
    noise(0.56, 0.19 * level, 3000, 0.068);
    dash.tremor();
  }
  for (const [delay, volume] of [
    [0.164, 0.14],
    [0.303, 0.076],
    [0.488, 0.04],
  ]) {
    noise(0.42, level * volume, 836, delay);
    knock(205, 126, 0.48, volume * 0.18, delay);
  }
}
function failToStart() {
  if (!failed) silence.value.set(x, z, -1);
  failed = true;
  air.start(x, z);
}
function settle(g) {
  g.releasing = true;
  if (g.target.o.label === "Ignition") {
    starter.stop();
    noise(0.12, 0.18, 1100);
  }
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
    o.label === "Leave"
      ? 1.2
      : o.label === "Take keys"
        ? 0.4
        : o.label === "Alarm"
          ? 0.07
          : o.label === "Ignition"
            ? 0.11
            : 0,
  );
  grab = null;
  jitter = 0;
  if (o.ward) {
    ward.complete(o, x, z, yaw, pitch);
    return;
  }
  const restore = (duration) =>
    animate(duration, (t) => displayAction(g, 1 - smooth(t)));
  switch (o.label) {
    case "Promise":
      promised = true;
      pledge(tex, true);
      noise(0.116, 0.13, 1730);
      return;
    case "Bell":
      if (!failed) voice.rememberBell();
      bicycle.ringBell(evening.bell, failed);
      restore(0.13);
      return;
    case "Alarm":
      silenceAlarm();
      if (mode === "wake") {
        lastStop.silence();
        returnThought = 1.28;
        restore(0.18);
        return;
      }
      mode = "up";
      noise(0.1, 0.17, 1630);
      voice.say("promise");
      restore(0.18);
      return;
    case "Take keys": {
      for (const [freq, delay] of [
        [1890, 0],
        [2530, 0.033],
        [1650, 0.135],
      ])
        tone(freq, 0.085, 0.024, delay);
      const k = props.keys,
        start = k.position.clone();
      animate(
        0.44,
        (t) => {
          const pocket = room.worldToLocal(
            new T.Vector3(
              x + 0.24 * Math.cos(yaw) - 0.12 * Math.sin(yaw),
              0.94,
              z - 0.24 * Math.sin(yaw) - 0.12 * Math.cos(yaw),
            ),
          );
          // Lift the hanging blade clear of the edge before lowering it.
          k.position.lerpVectors(start, pocket, smooth(t));
          k.position.y =
            start.y +
            0.052 * Math.sin(t * pi) -
            (start.y - pocket.y) * smooth((t - 0.48) / 0.52);
          k.rotation.z = -1.47 - 0.32 * Math.sin(t * pi * 1.66);
          props.tag.rotation.x = 1.38 + 0.44 * Math.sin(t * pi * 2.24);
        },
        o.fn,
      );
      motion.pocketing = true;
      return;
    }
    case "Front door":
      if (late) {
        noise(0.55, 0.27, 620);
        const start = pose();
        const end = [home.a, home.b - 0.02, pi, -0.116, 1.84];
        animate(
          1.03,
          (t) => {
            const p = between(start, end, smooth(t));
            p[0] = mix(start[0], end[0], smooth(t / 0.77));
            p[2] = start[2] + shortest(end[2] - start[2]) * smooth(t / 0.7);
            p[3] = mix(start[3], end[3], smooth(t / 0.78));
            p[4] -= 0.034 * Math.sin(2 * pi * t) ** 2;
            place(...p);
          },
          enterWard,
        );
        return;
      }
      passable = true;

      return;
    case "Driver door":
    case "Get out": {
      const enter = o.label === "Driver door";
      const start = pose();
      g.clearance = null;
      const end = enter
        ? [...home.seat, home.angle - 0.075, -0.237, 1.328]
        : [home.a - 2.46, home.b + 5.95, home.angle + pi, 0.085, 1.64];
      noise(0.72, 0.12, 650);
      animate(
        1.19,
        (t) => {
          const u = smooth(t / 0.84);
          const p = between(start, end, u);
          const outer = enter ? start : end;
          const seat = enter ? end : start;
          const s = enter ? u : 1 - u;
          const arc = (a, b, c) =>
            a * (1 - s) * (1 - s) + 2 * s * (1 - s) * b + c * s * s;
          p[0] = arc(outer[0], home.a - 3.14, seat[0]);
          p[1] = arc(outer[1], home.b + 4.98, seat[1]);
          p[4] = arc(outer[4], 1.044, seat[4]);
          p[3] -= 0.075 * Math.sin(pi * u);
          place(...p);
          displayAction(g, 1 - smooth((t - 0.66) / 0.34));
        },
        () => {
          shoes.play(10, 0.47, 0.81, master, 0, 1900);
          mode = enter ? "car" : "walk";
          dash.doorShut();
          nextSound = performance.now() + 12000;
        },
      );
      motion.exiting = !enter;
      motion.entering = enter;
      return;
    }
    case "Ignition":
      animate(0.16, (t) => {
        g.value = 0.2 * (1 - smooth(t));
        ignition.rotation.z = -1.25 * (1 - smooth(t));
      });

      starter.stop();
      noise(0.095, 0.31, 1210);
      noise(0.072, 0.14, 2850, 0.096);
      tone(118, 0.16, 0.055);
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
      g.value = Math.max(
        0,
        g.value -
          dt *
            (g.step
              ? 2.15
              : g.clearance
                ? 1.18 / g.duration
                : g.pull
                  ? 2.9
                  : 4.5),
      );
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
          : g.step || g.clearance || g.id === "keyboard" || g.kind === "hold"
            ? g.duration
            : g.reach
              ? name === "Front door"
                ? 0.52
                : name === "Take keys"
                  ? 0.31
                  : 0.47
              : 0.19);
      if (g.kind === "scrub" && g.rubTarget !== undefined) {
        // Finish buffered strokes if the player has already let go.
        const wave =
          g.id === "finishing" ? Math.sin(12 * pi * g.value) : g.rubTarget;
        g.rub = mix(g.rub || 0, wave, clamp(dt * 17));
      }
      // Filter small changes of finger position, but retain a deliberate reversal.
      const delta = g.want - g.value;
      const increment =
        g.pull && g.id !== "keyboard" && g.id !== "finishing"
          ? delta * (1 - Math.exp(-dt * 22))
          : delta;
      g.value += T.MathUtils.clamp(
        Math.abs(delta) < 0.009 ? delta : increment,
        -pace,
        pace,
      );
      displayAction(g, g.value);
      if (name === "Ignition") {
        const beat = Math.floor(starterBeat(g.value));
        if (beat >= 0 && beat !== g.beat && g.value < 0.9) {
          g.beat = beat;
          if (beat === 0) noise(0.115, 0.43, 1280);
          if (beat === 1) voice.say("start");
          starter.play(g.value);
        }
        if (g.value > 0.47 && !ceiling.visible) air.start(x, z);
      }
      if (g.value > 0.02 && g.age >= g.next) {
        g.next = g.age + 0.16;
        if (g.step) stepSound(g);
        g.lastPosition = g.value;
      }
      if (g.locked && g.value > 0.29) {
        noise(0.15, 0.28, 1200);
        noise(0.22, 0.23, 720, 0.12);
        voice.say(keys ? "locked" : "keys");
        settle(g);
      } else if (g.value >= 0.9999 && name !== "Photo") finishAction(g);
    }
  } else if (mode === "sit") {
    elapsed += dt;
    if (lastStop.sit(dt, elapsed, yaw, pitch, shoes)) wake(true);
    else if (
      lastStop.boarded &&
      elapsed >= 4.63 &&
      elapsed < 5.18 &&
      -Math.sin(yaw) * Math.cos(pitch) > 0.72
    )
      voice.say("seat");
  }
  if (room && mode === "room" && !motion && !grab) {
    height = mix(height, 1.82, clamp(dt * 7));
  } else if (mode === "walk" && !motion && !grab) {
    const porch = room && offset(houseId, x, z);
    height = mix(
      height,
      porch
        ? 1.64 +
            0.18 *
              (1 - smooth((Math.abs(porch[0]) - 1.39) / 0.52)) *
              (1 - smooth((porch[1] - 1.83) / 0.97))
        : 1.64,
      clamp(dt * 7),
    );
  }
}
function reset() {
  if (drawing) finishDrawing(true);
  if (!motion) hands.reset();
  if (grab) {
    cancelAction(grab);
    grab.step?.pickup?.(0);
    grab = null;
    jitter = 0;
  }
  sprintOn = false;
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
// Test link only. The next playthrough still begins at home.
let startAtStop = new URLSearchParams(location.search).get("test") === "bus";
function beginPlay() {
  if (active || portraitPhone.matches || $("begin").disabled) return;
  sound();
  active = true;
  $("menu").hidden = true;
  $("play").hidden = false;
  if (mode === "title") {
    wake();
    if (startAtStop) {
      startAtStop = false;
      releaseRoom();
      daylight(false);
      mode = "walk";
      keys = failed = true;
      place(473, 422, pi / 2, -0.67, 1.64);
      // The bench plays positional audio before the first street update.
      evening.update({
        dt: 0,
        x,
        z,
        yaw,
        pitch,
        mode,
        failed,
        travelled: 0,
        shoes,
        busy: true,
        blackoutActive: false,
        audio,
        master,
      });
    }
  }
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
  if (e.code === "KeyC") {
    toggleChalk();
    return;
  }
  if (drawing) {
    if (e.code === "Escape") finishDrawing(true);
    return;
  }
  held[e.code] = true;
  if (e.code === "Escape") pause();
  if (e.code === "KeyE" || e.code === "Space") {
    e.preventDefault();
    if (
      getUp() &&
      !grab &&
      targets[0]?.o.label !== "Photo" &&
      (e.code === "Space" || targets[0]?.o.label !== "Promise")
    )
      stand();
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
  // Keep the joystick responsive through the end of a gesture.
  if (e.target.closest("#pause, #sprint, #chalk, #cancelChalk")) return;
  pad.setPointerCapture(e.pointerId);
  if (drawing) {
    if (drawing.id == null) {
      drawing.id = e.pointerId;
      pencil(e);
    }
    return;
  }
  const p = { id: e.pointerId, x: e.clientX, y: e.clientY };
  let index = marks.indexOf(e.target.closest(".handle"));
  // Let the player start a gesture on the object just beyond its marker.
  const onStick =
    !$("stick").hidden &&
    dist(p.x - innerWidth * 0.08 - 54, p.y - innerHeight * 0.9 + 54) < 60;
  if (index < 0 && !onStick && e.pointerType === "touch") {
    let best = 46;
    targets.forEach((t, i) => {
      const d = dist(t.u - p.x, t.v - p.y);
      if (
        (t.o.ward ||
          t.o.step ||
          [
            "Photo",
            "Promise",
            "Alarm",
            "Front door",
            "Driver door",
            "Get out",
            "Take keys",
            "Ignition",
          ].includes(t.o.label)) &&
        d < best
      ) {
        index = i;
        best = d;
      }
    });
  }
  if (index >= 0) {
    begin(targets[index], p.id);
    if (grab?.id === p.id) grab.start = p;
  } else if (
    (getUp() || mobile() || motion?.exiting) &&
    ((e.pointerType !== "mouse" && p.x < innerWidth * 0.43) || onStick)
  )
    move = p;
  else look = p;
};
pad.onpointermove = (e) => {
  if (drawing) {
    if (drawing.id === e.pointerId) pencil(e);
    return;
  }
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
  } else if (look?.id === e.pointerId) {
    if ((!motion || motion.pocketing) && !grab) {
      yaw -= (e.clientX - look.x) * 0.005;
      pitch = T.MathUtils.clamp(
        pitch - (e.clientY - look.y) * 0.005,
        -1.56,
        1.56,
      );
    }
    look.x = e.clientX;
    look.y = e.clientY;
  }
};
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (drawing?.id === e.pointerId) {
        if (e.type === "pointerup") pencil(e);
        chalk.lift();
        hands.release(drawing);
        drawing.started = false;
        drawing.id = null;
        return;
      }
      if (grab?.id === e.pointerId) {
        if (e.type === "pointerup" && grab.pull && grab.start)
          drag(grab, e.clientX - grab.start.x, e.clientY - grab.start.y);
        if (
          e.type === "pointerup" &&
          grab.want >= (grab.pull ? 0.64 : 1) &&
          grab.kind !== "hold" &&
          !grab.releasing
        ) {
          grab.want = 1;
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
  if (mode === "ward") return ward.walkable(a, b);
  if (bicycle.beside(a, b)) return false;
  if (world === outside && (a < -35 || b < -35 || b > 467 || a > 494))
    return false;
  if (room) {
    const [u, v] = offset(houseId, a, b);
    if (houseId && neighbors.blocked(u, v + 4.98)) return false;
    if (!passable && Math.abs(u) < 1 && Math.abs(v) < 0.36) return false;
    if (
      passable &&
      Math.abs(u + entry.half) < 0.28 &&
      v < 0 &&
      v > -2 * entry.half - 0.19
    )
      return false;
  }
  return !blocks.some(
    ([u, v, w, d]) => Math.abs(u - a) < w && Math.abs(v - b) < d,
  );
}
let travel = 0;
function outdoorSurface(x, z) {
  let surface = 0;

  const grass =
    Math.abs(x - Math.round(x / 72) * 72) > 7 &&
    Math.abs(z - Math.round(z / 72) * 72) > 7 &&
    x < 468;
  if (grass) {
    surface = 4;
    for (let id = 0; id < doors.length; id++) {
      const d = doors[id];
      if (dist(x - d.a, z - d.b) > 12) continue;
      const [a, b] = offset(id, x, z);
      if (
        b >= 0 &&
        b <= 10 &&
        (Math.abs(a + 4.3) < 2.45 || Math.abs(a) < 0.75)
      ) {
        surface = 0;
        break;
      }
    }
  }
  return surface;
}
function walk(dt) {
  if (grab || (motion && !motion.pocketing)) return;
  yaw += dt * 1.9 * ((held.ArrowLeft || 0) - (held.ArrowRight || 0));
  const moving = mobile();
  $("stick").hidden = !moving && !getUp();
  if (
    getUp() &&
    (dist(mx, mz) > 0.25 ||
      held.KeyW ||
      held.KeyS ||
      held.KeyA ||
      held.KeyD ||
      held.ArrowUp ||
      held.ArrowDown)
  )
    stand();
  if (!moving) return;
  let a = mx + (held.KeyD || 0) - (held.KeyA || 0),
    b =
      mz +
      (held.KeyS || held.ArrowDown || 0) -
      (held.KeyW || held.ArrowUp || 0);
  if (!a && !b) return;
  // Keep small thumb movements precise while allowing a brisk full stride.
  const input = dist(a, b);
  const speed = sprinting() ? 6 : canSprint() ? 3.6 : 2.5;
  const pace = mix(1.85, speed, smooth((input - 0.2) / 0.8));
  let s = (dt * pace) / Math.max(1, input),
    u = x,
    v = z;
  let dx = (a * Math.cos(yaw) + b * Math.sin(yaw)) * s,
    dz = (b * Math.cos(yaw) - a * Math.sin(yaw)) * s;
  if (clear(x + dx, z)) x += dx;
  if (clear(x, z + dz)) z += dz;
  // Slide past a jamb when walking into the open doorway at a slight angle.
  if (
    passable &&
    room &&
    ((x === u && Math.abs(dx) > 0.00001) || (z === v && Math.abs(dz) > 0.00001))
  ) {
    const [side, depth] = offset(houseId, x, z);
    const [px, pz] = offset(houseId, u + dx, v + dz);
    if (
      Math.abs(depth) < 1.7 &&
      Math.abs(side) < 0.78 &&
      Math.abs(side) > 0.19 &&
      depth * (pz - depth) < 0 &&
      Math.abs(pz - depth) > Math.abs(px - side)
    ) {
      const [cx, cz] = localPoint(
        houseId,
        side - Math.sign(side) * Math.min(0.065, Math.abs(pz - depth) * 0.8),
        depth,
      );
      if (clear(cx, cz)) {
        x = cx;
        z = cz;
      }
    }
  }
  // Count planted feet by actual travel. Keep walking and running at
  // different cadences, with the same movement speed as before.
  const speedNow = pace * Math.min(input, 1);
  const run = smooth((speedNow - 3.6) / 2.4);
  const stepLength = 0.74 + 0.223 * Math.min(3.6, speedNow) + 0.34 * run;
  const steps = dist(x - u, z - v) / stepLength;
  stride += steps;
  travel += steps;
  threshold();
  if (travel >= 1) {
    travel -= 1;
    const surface =
      mode === "ward" ? ward.floor : mode === "room" ? 8 : outdoorSurface(x, z);
    const side = Math.floor(stride) % 2 ? 1 : -1;
    if (surface === 0 && failed) {
      airEffects.ripple(
        x + 0.115 * side * Math.cos(yaw),
        z - 0.115 * side * Math.sin(yaw),
        0.78 + 0.32 * run,
      );
    }
    shoes.step(surface, run, side);
  }
}
let prev = 0;
// A single depth-aware finishing pass for contact shading, highlights and grain.
// Keep the very last view from the bench (including where the player
// looked), then let the bedroom develop through it as the alarm rings.
let lastBus;
function carryBusView() {
  lastBus = target;
  target = new T.WebGLRenderTarget(lastBus.width, lastBus.height, {
    depthTexture: new T.DepthTexture(lastBus.width, lastBus.height),
  });
  finish.uniforms.departure.value = lastBus.texture;
  finish.uniforms.colorMap.value = target.texture;
  finish.uniforms.depthMap.value = target.depthTexture;
}
let target = new T.WebGLRenderTarget(1, 1, {
  depthTexture: new T.DepthTexture(1, 1),
});
const screen = new T.Scene(),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const finish = new T.ShaderMaterial({
  uniforms: {
    ...airEffects.shared,
    ...walkStory.uniforms,
    blink: walkStory.school.blink,
    missing: addresses.fade,
    dread: tracesOfHome.dread,
    waking: dawn.open,
    mood: { value: 0 },
    shock,
    lamps,
    closing,
    pursuit: evening.pursuit,
    recoil: tail.recoil,
    rush: tail.rush,
    eye: { value: camera.position },
    rays: { value: new T.Matrix4() },
    departure: { value: null },
    overlap: { value: 0 },
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    px: { value: new T.Vector2() },
  },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 v;
 uniform sampler2D colorMap,depthMap,departure;uniform float overlap;
 uniform vec2 px;
 uniform float mood,waking,blink,missing;
 uniform vec4 dread;
 uniform vec4 shock;
 uniform vec3 lamps;
 uniform vec4 closing,pursuit,recoil,rush;
 uniform mat4 rays;
 uniform vec3 eye;
 ${mistShader}
 ${streetShader}
 float depth(vec2 u){return .045/(1.-texture2D(depthMap,u).r*.99970968);}
 void main(){
 vec2 q=v-.5,uv=.5+q*(.973+.05*dot(q,q));
 vec4 sampleColor=texture2D(colorMap,uv);
 vec3 c=sampleColor.rgb;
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
 // Preserve the warmth of porch bulbs against cool shadows.
 vec3 cold=max(vec3(.002),c-vec3(.005,.004,.003));
 cold*=1.-.36*smoothstep(.07,.51,dot(q,q));
 c=mix(c,cold,mood);
 if(mood>0.&& (climate.z>.001||closing.w>0.)){
   // Reconstruct positions in the street. The transparent ceiling does
   // not write depth, so intersect sky rays with its plane separately.
   vec3 ray=(rays*vec4(uv*2.-1.,1.,1.)).xyz;
   float t=min(z,(10.2-eye.y)/max(.001,ray.y));
   vec3 p=eye+t*ray;
   float range=length(p-eye);
   c=veil(c,p,range);
   // Keep the nearest pools of light sharp. Beyond them the street falls
   // away into low blue-green mist, leaving just the brighter fixtures.
   float bright=smoothstep(.105,.75,max(c.r,c.g));
   float distant=smoothstep(8.,37.,range);
   float falloff=mood*climate.z*(1.-.83*bright);
   c*=mix(vec3(1.),vec3(.72,.825,.815)*(1.-.72*distant),falloff);
   if(pursuit.w>0. && p.y<3.){
     // A pair of warm beams sweeps over curbs and the walls ahead.
     // Their source is on the path a few paces behind, never on screen.
     vec2 rel=p.xz-pursuit.xy;
     vec2 axis=vec2(sin(pursuit.z),cos(pursuit.z));
     float along=dot(rel,axis);
     float across=abs(dot(rel,vec2(axis.y,-axis.x)));
     vec2 focus=vec2(across-.92-.081*along,p.y-.78+.043*along);
     focus/=vec2(.48,.35)+.075*max(0.,along);
     float lobe=exp(-dot(focus,focus)*.72);
     float pool=smoothstep(0.,3.6,along)*(1.-smoothstep(9.,25.,along));
     float cutoff=1.-smoothstep(1.12,1.72,p.y+.018*along);
     c+=pursuit.w*pool*lobe*cutoff*vec3(1.,.728,.419)*(.149+2.14*c);
   }
   if(roadCue.x+roadCue.z+roadCue.w+headlamps.w+replyLight.y>0.)c=streetLight(c,p);
   if(erasing>0.)c=eraseStreet(c,p,ray);
   ${lookBackShader}
   if(closing.w>0.){
   // Switch each diffuser together while the shade on the surrounding
   // ceiling remains continuous across panel boundaries.
   float canopy=step(10.17,p.y)*smoothstep(.18,.72,max(c.r,c.g));
   vec2 pos=mix(p.xz,6.*floor(p.xz/6.)+3.,canopy);
   float d=length(pos-closing.xy);
   float fade=mix(mix(4.1,8.,step(10.17,p.y)),.78,canopy);
   float dark=closing.w*smoothstep(closing.z-fade,closing.z+fade,d);
   // Leave near surfaces and a faint edge on the street readable.
   float safe=1.-smoothstep(1.2,3.85,length(eye-p));
   float grey=dot(c,vec3(.28,.58,.14));
   vec3 remnant=vec3(.46,.69,.72)*min(.011,.047*grey);
   c=mix(c,remnant,dark*(1.-safe));
   }
 }
 // Keep only the amber instruments readable at the instant daylight fails.
 if(shock.x>0.){
   float dash=(1.-smoothstep(.85,1.27,z))*smoothstep(.36,.72,c.r)*smoothstep(.11,.54,c.r-c.b);
   float reflection=1.-smoothstep(.05,.55,sampleColor.a);
   vec3 drained=mix(c,vec3(.56,.79,.93)*dot(c,vec3(.23,.68,.09)),shock.x*.82);
   float loss=1.-.923*shock.x;
   c=mix(drained*loss*loss,c,max(.76*dash,.89*reflection)*shock.x);
 }
 float edge=smoothstep(.02,.46,dot(q,q));
 c*=1.-edge*(.39*shock.y+.51*shock.x);
 // Cool spill catches nearby surfaces when a breaker lands.
 c*=1.+shock.w*mix(vec3(.12),vec3(.15,.52,.59),1.-smoothstep(2.,14.,z));
 if(lamps.z>0. && z<5.){
    float rim=1.-smoothstep(.73,1.19,z);
    float spill=.13+rim*.83;
    c+=lamps.z*vec3(1.,.67,.37)*spill*c;
 }
 if(waking<1.){
   // Eyes adjusting to daylight. No lockout on the alarm.
   float lid=abs(q.y)+.44*q.x*q.x;
   c*=mix(.075,1.,1.-smoothstep(.08+.57*waking,.26+.58*waking,lid));
   c=mix(c*.62+bloom*.12,c,waking);
 }
 if(dread.x>0.){
    // Let the last light cling to the prints and to the slit under the door.
    float lit=smoothstep(.17,.69,max(c.r,c.g));
    float nearEye=1.-smoothstep(.46,2.4,z);
    vec3 night=c*vec3(.077,.106,.138)*(1.-.73*edge);
    night+=c*(.11*nearEye+.83*lit+.12*dread.y);
    c=mix(c,night,dread.x)*(1.-.94*dread.w);
 }
 if(breathAge>0.)c=fogGlass(c,uv,px,grain);
 if(overlap>0.){
   // The fluorescent highlights cling to the edges for an extra beat.
   vec3 last=texture2D(departure,.5+(uv-.5)*(.945+.055*overlap)).rgb;
   float linger=.2*length(q)+.18*smoothstep(.16,.79,max(last.g,last.r));
   c=mix(c,last,smoothstep(.28-linger,.98-linger,overlap));
 }
 c*=1.-max(blink,missing);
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
  if (lastBus) {
    finish.uniforms.overlap.value =
      mode === "wake" ? 1 - smooth(elapsed / 1.18) : 0;
    if (!finish.uniforms.overlap.value) {
      finish.uniforms.departure.value = null;
      lastBus.dispose();
      lastBus = null;
    }
  }
  if (ward) {
    ward.view(renderer, camera, target);
    renderer.setRenderTarget(target);
    renderer.render(ward.scene, camera);
    ward.capture(renderer, target);
    renderer.setRenderTarget(null);
    renderer.render(screen, flat);
    return;
  }
  if (
    (mode === "car" ||
      (mode === "walk" && dist(x - home.a + 4.3, z - home.b - 5.05) < 9)) &&
    (lastReflection < 0 ||
      mirrorBank !== air.revision ||
      (!air.foreseen &&
        (Math.abs(immersion.value - lastReflection) > 0.11 ||
          Math.abs(dusk.value - mirrorDusk) > 0.075 ||
          (immersion.value === 1 && lastReflection < 1))))
  ) {
    sideLots ??= mirrorLots(sideView, 2);
    rearLots ??= mirrorLots(insideMirror.camera, 3);
    rearLots.visible = !air.foreseen;
    const inHall = air.foreseen && failed && crossingLight.value.x > 0.18;
    // The door glass changes when the shadow reaches the side windows.
    if (
      lastReflection < 0 ||
      sideHall !== inHall ||
      inHall ||
      Math.abs(immersion.value - sideLight) > 0.23 ||
      Math.abs(dusk.value - sideDusk) > 0.17 ||
      (banks.value.z < 0 && sideBank > 0)
    ) {
      sideHall = inHall;
      if (inHall) hall.draw(renderer, sideView, mirror);
      else {
        renderer.setRenderTarget(mirror);
        renderer.render(world, sideView);
      }
      sideLight = immersion.value;
      sideDusk = dusk.value;
      sideBank = banks.value.z;
    }
    air.reflect(() => insideMirror.capture(renderer, world, air.foreseen));
    mirrorBank = air.revision;
    lastReflection = immersion.value;
    mirrorDusk = dusk.value;
  }
  if (mode === "car" && insideMirror.dirty)
    air.reflect(() => insideMirror.capture(renderer, world, air.foreseen));
  // While the ceiling is moving, refresh only the low-cost hall views.
  // The cached headrests, window frame and street depth remain fixed.
  if (air.foreseen && air.roof.value < 3.37) {
    insideMirror.refreshHall(renderer);
    hall.draw(renderer, sideView, mirror);
  }
  const enveloped =
    mode === "car" && crossingLight.value.x > -0.136 && air.arriving && failed;
  if (enveloped) {
    hall.glass.visible = true;
    hall.prepare(renderer, camera, target);
  }
  if ((mode === "room" && houseId) || mode === "wake")
    tracesOfHome.draw(renderer, camera);
  if (mode === "room" && !houseId && room)
    dawn.draw(renderer, world, camera, room);
  if (frontView) {
    if (home.pivot.rotation.y - home.angle > 0.035)
      frontView.draw(renderer, camera, target);
    else frontView.hide();
  }
  renderer.setRenderTarget(target);
  renderer.render(world, camera);
  hall.glass.visible = false;
  // Only the rendered world is copied. Keep one image per gesture,
  // overwriting the last optional chore with the most recent one.
  if (
    active &&
    mode === "room" &&
    !houseId &&
    !failed &&
    !late &&
    grab &&
    !grab.locked &&
    !grab.releasing &&
    !grab.photographed &&
    grab.value > 0.54
  ) {
    const label = grab.target.o.label;
    const slot = grab.step
      ? 9
      : label === "Take keys"
        ? 10
        : label === "Front door"
          ? 11
          : -1;
    if (slot >= 0) {
      tapes.remember(slot);
      grab.photographed = true;
    }
  }
  if (active) tapes.record(renderer, target, mode, failed, !!grab || passable);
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
  if (active) adaptDetail(dt);
  if (mode === "title") place(9, 4.35, -pi / 2 + 0.105, 0.1, 1.63);
  if (active) voice.tick();
  if (ward) return wardFrame(dt, t);
  if (drawing) chalk.advance(dt);
  if (active && !drawing) {
    const startX = x,
      startZ = z;
    walk(dt);
    const travelled = dist(x - startX, z - startZ);
    transitions(dt);
    if (ward) return wardFrame(0, t);
    doorsAndLights(dt);
    addresses.tick(
      dt,
      failed && mode === "walk" && !air.arriving,
      x,
      z,
      yaw,
      pitch,
    );
    if (room && houseId && passable && mode === "room" && !grab && !motion) {
      const [a, b] = offset(houseId, x, z);
      addresses.inside(dt, a, b, yaw - doors[houseId].angle, relocate, () => {
        const d = doors[houseId],
          out = evening.source(d.a, d.b);
        shoes.play(12, 0.52, 0.8, out, 0, 1390);
        shoes.play(12, 0.43, 0.82, out, 0.147, 1250);
      });
    }
    if (room && houseId) {
      const [a, b] = offset(houseId, x, z);
      if (mode === "room") voice.inside(room.userData.entry, dt);
      neighbors.tick(
        dt,
        mode === "room",
        a,
        b,
        yaw - doors[houseId].angle,
        pitch,
        shoes,
        (u, v) => evening.source(...localPoint(houseId, u, v - 4.98), 2.7),
        noise,
      );
    }
    if (room && !houseId)
      dawn.tick(dt, props.spray.visible, mode === "bed" && !grab, failed);
    if (mode === "wake") {
      elapsed += dt;
      lastStop.wake(dt, elapsed, yaw, pitch, shoes);
      if (
        returnThought > 0 &&
        (returnThought -= dt) <= 0 &&
        Math.cos(yaw + 0.888) * Math.cos(pitch) > 0.8
      )
        voice.say("wake");
    }
    if (late && mode === "room" && !motion) {
      const before = lateWalk;
      lateWalk += dt;
      if (before < 0.59 && lateWalk >= 0.59) voice.say("call");
      if (before < 2.1 && lateWalk >= 2.1) {
        const out = evening.source(home.a, home.b);
        for (const d of [0, 0.35, 1.17])
          shoes.play(12, 0.51, 0.87, out, d, 1040);
      }
    }
    if (mode === "walk")
      lastStop.approach(
        dt,
        x,
        z,
        yaw,
        failed && !motion && !grab,
        morning,
        visited,
      );
    sounds(t);
    const free = failed && mode === "walk" && !motion && !grab && !drawing;
    chalk.tick(
      dt,
      x,
      z,
      yaw,
      travelled,
      free && !air.arriving,
      walkStory.active || streetDoors.active || closing.value.w > 0.01,
    );
    if (free && chalk.recognizes(x, z, yaw, pitch)) voice.say("chalk");
    bicycle.tick(dt, x, z, yaw, free, evening.bell, bikeThought, travelled);
    tapes.tick(dt, x, z, free);
    tracesOfHome.outside(dt, x, z, yaw, travelled, free);
    walkStory.tick(
      dt,
      x,
      z,
      yaw,
      travelled,
      free && !air.arriving,
      chalk.tracing ||
        streetDoors.active ||
        closing.value.w > 0.01 ||
        uncanny.y > 0.03 ||
        outage.value.w > 0.09,
      shoes,
      pitch,
    );
    if (!walkStory.active || walkStory.scene === "departure")
      walkStory.school.bench(x, z, mode, lastStop.slide, lastStop.boarded);
    dark.update(
      dt,
      x,
      z,
      yaw,
      travelled,
      free &&
        !air.arriving &&
        !streetDoors.active &&
        !walkStory.active &&
        !chalk.tracing,
    );
    airEffects.tick(
      dt,
      x,
      z,
      pitch,
      failed && mode === "walk",
      closing.value.w,
    );
    streetDoors.tick(
      dt,
      x,
      z,
      yaw,
      travelled,
      failed,
      free && !air.arriving && !walkStory.active && !chalk.tracing,
      closing.value.w > 0.02,
      dusk.value,
      evening.latchAt,
    );
    evening.update({
      dt,
      x,
      z,
      yaw,
      pitch,
      mode,
      failed,
      travelled,
      shoes,
      busy:
        !!motion ||
        !!grab ||
        !!drawing ||
        chalk.tracing ||
        lastStop.near ||
        air.arriving ||
        streetDoors.active ||
        walkStory.active,
      blackoutActive: closing.value.w > 0,
      audio,
      master,
    });
    const heardStep = tail.tick(
      dt,
      x,
      z,
      yaw,
      pitch,
      travelled,
      failed && mode === "walk" && !air.arriving,
      !!motion ||
        !!grab ||
        closing.value.w > 0.08 ||
        walkStory.school.day.value > 0 ||
        !!drawing ||
        chalk.tracing ||
        [
          "vigil",
          "counting",
          "glass",
          "compression",
          "erasure",
          "reply",
        ].includes(walkStory.scene) ||
        uncanny.y > 0.06,
      walkStory.active || streetDoors.active,
      shoes,
    );
    if (free && !walkStory.active && (heardStep || tail.rush.value.w > 0.64))
      voice.pursuit();
    curbs.tick(
      dt,
      x,
      z,
      yaw,
      pitch,
      travelled,
      mode === "walk" &&
        failed &&
        !air.arriving &&
        !walkStory.school.day.value &&
        !drawing &&
        !chalk.tracing &&
        walkStory.scene !== "reply",
      shoes,
      evening.source,
    );
  }
  // Temporarily relight the real street, without rerunning or resetting
  // the ignition, audio, controls, or the player's route.
  const schoolDay = walkStory.school.day.value > 0;
  const savedRoof = immersion.value,
    savedDusk = dusk.value;
  if (schoolDay) {
    immersion.value = 0;
    dusk.value = 0;
  }
  air.update(
    active ? dt : 0,
    failed,
    mode === "walk",
    tripCue,
    motion?.exiting,
  );
  insideMirror.tick(
    active ? dt : 0,
    mode === "car" && !motion?.exiting && Math.cos(yaw - home.angle) > -0.03,
    () => {
      for (const delay of [0, 0.166]) {
        noise(0.16, 0.32, 910, delay);
        tone(129, 0.27, 0.08, delay);
        tone(272, 0.13, 0.04, delay + 0.009);
      }
      dash.tremor();
    },
  );
  if (busThought && !insideMirror.active) {
    voice.say("bus");
    busThought = false;
  }
  const indoor =
    (room && mode === "room") ||
    mode === "bed" ||
    mode === "up" ||
    mode === "wake";
  const amount = indoor ? smooth(-offset(houseId, x, z)[1] / 1.52) : 0;
  if (room) {
    outside.children[0].intensity = mix(
      air.ambient,
      room.userData.light,
      amount,
    );
    outside.children[1].intensity = mix(air.sun, room.userData.sun, amount);
    outside.fog.density = mix(outside.fog.density, room.userData.mist, amount);
  }
  finish.uniforms.mood.value = dusk.value * (1 - amount);
  daylightThroughBlinds.value = late ? 1 - lastStop.dim : 1 - immersion.value;
  bend.value = 3.45;
  const enclosed = indoor && !passable && grab?.target.o.label !== "Front door";
  // When all windows look into the hall the street batches cannot
  // contribute pixels, even in the rear-view capture.
  const surrounded =
    mode === "car" && crossingLight.value.x >= 1.013 && air.foreseen;

  streetDoors.cull(x, z, enclosed);
  if (room) doors[houseId].pivot.visible = true;

  const bob =
    !drawing && (mode === "walk" || mode === "room")
      ? Math.sin(stride * pi) * 0.018
      : 0;
  const idle =
    active && !motion && !grab && !drawing ? 0.005 * Math.sin(t * 0.0017) : 0;
  camera.position.set(x, height + idle + bob + jitter, z);
  const waking = mode === "bed" ? 1 - dawn.open.value : 0;
  camera.rotation.set(
    pitch + jitter * 0.6 - 0.046 * waking,
    yaw + 0.022 * waking,
    -0.045 * waking,
    "YXZ",
  );
  const steering =
    mode === "car" && !motion?.exiting && grab?.target.o.label !== "Get out";
  const phase = motion ? motion.time / motion.duration : 0;
  const seated = motion?.entering
    ? smooth((phase - 0.21) / 0.65)
    : motion?.exiting
      ? 1 - smooth(phase / 0.69)
      : mode === "car"
        ? 1
        : 0;
  // Lean past the headrest to look through the rear glass.
  if (seated) {
    const turn = seated * smooth((-0.02 - Math.cos(yaw - home.angle)) / 0.81);
    camera.position.x -= turn * 0.337;
    camera.position.z -= turn * 0.068;
  }
  if (camera.aspect >= 1) {
    const lens = 67 - seated * 5;
    if (lens !== camera.fov) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
  }
  dash.tick(
    active ? dt : 0,
    camera.position,
    seated,
    grab?.target.o.label === "Ignition" && !grab.releasing ? grab.value : 0,
    failed,
    enclosed,
  );
  hands.update(camera, active ? dt : 0, steering, wheelPoint, home.angle);
  camera.updateMatrixWorld();
  // The doorway is the only opening in the opaque interior shell.
  let behindWall = false;
  if (indoor && passable && amount > 0.94) {
    const { a, b } = doors[houseId];
    doorway.center.set(
      a + 3.45 * (Math.sin(0.045 * b) - Math.sin(0.045 * z)),
      1.35,
      b + 3.45 * (Math.sin(0.045 * a) - Math.sin(0.045 * x)),
    );
    behindWall = !planes
      .setFromProjectionMatrix(
        clip.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      )
      .intersectsSphere(doorway);
  }
  neighborhood(enclosed || behindWall, surrounded);
  chalk.cull(x, z, enclosed || behindWall || surrounded);
  yards.update(
    enclosed || behindWall || surrounded,
    x,
    z,
    yaw,
    active && failed && mode === "walk" && !air.arriving,
  );
  if (finish.uniforms.mood.value > 0)
    finish.uniforms.rays.value
      .copy(camera.matrixWorld)
      .setPosition(0, 0, 0)
      .multiply(camera.projectionMatrixInverse);
  if (active) ui();
  render();
  if (schoolDay) {
    immersion.value = savedRoof;
    dusk.value = savedDusk;
  }
  requestAnimationFrame(frame);
}
$("begin").disabled = false;
$("begin").textContent = "BEGIN";
requestAnimationFrame(frame);
