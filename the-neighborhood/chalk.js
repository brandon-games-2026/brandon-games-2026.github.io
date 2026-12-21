import * as T from "./three.js";

const { sin, cos, abs, hypot, PI } = Math;
const S = T.MathUtils.smoothstep;
const clamp = (v) => Math.max(0, Math.min(1, v));
const paper = (size) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  g.lineCap = g.lineJoin = "round";
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  return { g, map };
};

// Red stores the time along the stroke. The glass, asphalt and garage
// can then trace the same line, hesitations and all, from one texture.
function stroke(g, a, b, t, width) {
  const n = g.canvas.width;
  g.strokeStyle = "rgb(" + Math.round(255 * clamp(t)) + ",0,0)";
  g.lineWidth = width * n;
  g.beginPath();
  g.moveTo(a.x * n, a.y * n);
  g.lineTo(b.x * n, b.y * n);
  g.stroke();
}
function trace(layer, path) {
  const { g, map } = layer;
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  let left = 1,
    top = 1,
    right = 0,
    bottom = 0;
  for (const { x, y } of path) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const span = Math.max(right - left, bottom - top, 0.04) * 1.14;
  const point = ({ x, y }) => ({
    x: 0.5 + (x - (right + left) * 0.5) / span,
    y: 0.5 + (y - (top + bottom) * 0.5) / span,
  });
  const end = path.at(-1).t;
  for (let i = 1; i < path.length; i++) {
    const a = point(path[i - 1]),
      b = point(path[i]);
    const steps = Math.ceil(hypot(b.x - a.x, b.y - a.y) * 55);
    for (let j = 0; j < steps; j++) {
      const p = (k) => ({
        x: a.x + ((b.x - a.x) * k) / steps,
        y: a.y + ((b.y - a.y) * k) / steps,
      });
      const t = T.MathUtils.lerp(path[i - 1].t, path[i].t, j / steps) / end;
      stroke(g, p(j), p(j + 1), t, 0.044);
    }
  }
  map.needsUpdate = true;
}
const heart = Array.from({ length: 141 }, (_, i) => {
  const a = (i / 70 - 1) * PI;
  return {
    x: 16 * sin(a) ** 3 + 0.23 * sin(a * 21),
    y:
      -13 * cos(a) +
      5 * cos(2 * a) +
      2 * cos(3 * a) +
      cos(4 * a) +
      0.22 * sin(a * 15),
    t: i,
  };
});

const vertexShader = `uniform float bend;
 varying vec2 st;varying float range;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  range=length(cameraPosition-p.xyz);
  p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
  gl_Position=projectionMatrix*viewMatrix*p;
  st=uv;
 }`;
function print(world, bend, map, c) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1, 6, 6),
    new T.ShaderMaterial({
      uniforms: {
        bend,
        ink: { value: map },
        amount: { value: 1.1 },
        tint: { value: new T.Color(c) },
        gain: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `uniform sampler2D ink;uniform float amount,gain;uniform vec3 tint;
     varying vec2 st;varying float range;
     void main(){
       vec4 texel=texture2D(ink,st);
       float trace=smoothstep(-.015,.023,amount-texel.r);
       float grain=fract(52.982*fract(dot(floor(st*424.),vec2(.06711,.005837))));
       float chalk=.53+.42*grain;
       float edge=1.-smoothstep(18.,36.,range);
       float fresh=1.-smoothstep(.015,.12,abs(texel.r-amount));
       gl_FragColor=vec4(tint*(gain+.6*fresh),texel.a*chalk*edge*trace);
     }`,
    }),
  );
  mesh.visible = false;
  mesh.renderOrder = 3;
  world.add(mesh);
  return mesh;
}
function flat(mesh, x, z, yaw, size, h = 0.079) {
  mesh.position.set(x, h, z);
  mesh.rotation.set(-PI * 0.5, yaw, 0, "YXZ");
  mesh.scale.set(size, size, 1);
  mesh.visible = true;
}
function dispose(m) {
  m.removeFromParent();
  m.geometry.dispose();
  m.material.dispose();
}

export function streetChalk({
  world,
  bend,
  pavement,
  doors,
  clear,
  noise,
  evening,
}) {
  const ink = paper(256);
  trace(ink, heart);
  const origin = doors[0],
    original = paper(256);
  trace(original, heart);
  // The drawing already exists on the path while the sky is still blue.
  const sample = print(world, bend, original.map, 0xe87b65);
  flat(sample, origin.a, origin.b + 4.86, PI, 0.86, 0.094);
  const records = [];
  const cameraPoint = new T.Vector3(),
    ray = new T.Vector3();
  let active,
    pen,
    phase = 0,
    length = 0,
    age = 0,
    nextSound = 0,
    first = false;
  const chalk = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.011, 0.105, 10),
    new T.MeshLambertMaterial({ color: 0xffe4b4 }),
  );
  chalk.visible = false;
  world.add(chalk);

  // The long sides of a road meet an intersection flush. Only inset
  // the sides facing curbs, leaving the approach to a turn writable.
  const asphalt = pavement.filter(
    ([, , w, d, h]) => h === 0.074 && (w === 4.7 || d === 4.7 || w === 5),
  );
  function paved(x, z) {
    if (x > 436 || z > 440) return false;
    return asphalt.some(([a, b, w, d]) => {
      const u = abs(x - a),
        v = abs(z - b);
      if (w === 5) return Math.max(u, v) <= 5 && Math.min(u, v) < 3.53;
      return u <= (w === 31 ? 31 : 3.53) && v <= (d === 31 ? 31 : 3.53);
    });
  }
  function create(x, z, yaw) {
    const layer = paper(384),
      mesh = print(world, bend, layer.map, 0xffdfac);
    flat(mesh, x, z, yaw, 1.89);
    return { layer, mesh, x, z, yaw, path: [] };
  }
  function drop(record) {
    dispose(record.mesh);
    record.layer.map.dispose();
  }
  function ready(x, z) {
    if (
      !paved(x, z) ||
      echoes.some(
        (m) =>
          m.userData.placed && hypot(m.position.x - x, m.position.z - z) < 2.9,
      )
    )
      return false;
    return records.every((r) => hypot(r.x - x, r.z - z) > 1.32);
  }
  function start(x, z, yaw) {
    if (!ready(x, z)) return;
    active = create(x, z, yaw);
    length = age = nextSound = 0;
  }
  function draw(camera, px, py) {
    if (!active) return;
    const { x, z, yaw, path, layer } = active;
    ray
      .set((2 * px) / innerWidth - 1, 1 - (2 * py) / innerHeight, 0.4)
      .unproject(camera)
      .sub(camera.position);
    const p = cameraPoint
      .copy(camera.position)
      .addScaledVector(ray, (0.08 - camera.position.y) / ray.y);
    // Invert the curved street locally so the tip remains under a finger.
    let a = p.x,
      b = p.z;
    for (let j = 0; j < 4; j++) {
      a = p.x - bend.value * (sin(0.045 * b) - sin(0.045 * z));
      b = p.z - bend.value * (sin(0.045 * a) - sin(0.045 * x));
    }
    const u = 0.5 + ((a - x) * cos(yaw) - (b - z) * sin(yaw)) / 1.89;
    const v = 0.5 + ((a - x) * sin(yaw) + (b - z) * cos(yaw)) / 1.89;
    const q = { x: clamp(u), y: clamp(v), t: age };
    if (!path.length) age = q.t = 0;
    const last = path.at(-1);
    const d = last ? hypot(last.x - q.x, last.y - q.y) : 0;
    if (!last || d > 0.0015) {
      path.push(q);
      if (last) {
        length += d;
        stroke(layer.g, last, q, 0, 0.021);
        layer.map.needsUpdate = true;
        if (age >= nextSound) {
          noise(0.084, 0.073, 1270 + Math.min(1, d * 42) * 1190);
          nextSound = age + 0.067;
        }
      }
    }
    pen = new T.Vector3(a, 0.127, b);
    chalk.position.copy(p);
    chalk.position.y += 0.048;
    chalk.rotation.set(-0.2, yaw, -0.35, "YXZ");
    chalk.visible = true;
  }

  // Keep real marks stationary. Only the first drawing is borrowed,
  // so making a second one cannot change evidence already discovered.
  function finish(cancel = false) {
    if (!active) return;
    chalk.visible = false;
    if (cancel || length < 0.049) {
      drop(active);
    } else {
      records.push(active);
      if (records.length > 24) drop(records.shift());
      if (!first) {
        first = true;
        const path = active.path;
        if (!path.at(-1).t) path.forEach((p, i) => (p.t = i));
        trace(ink, path);
        offer = meters + 34;
      }
    }
    active = null;
  }
  function reset() {
    finish(true);
    for (const mark of records) drop(mark);
    records.length = 0;
    first = false;
    trace(ink, heart);
    meters = 0;
    offer = 52;
    history.clear();
    for (const m of echoes) m.visible = m.userData.placed = false;
    markedExit = null;
    detach();
    count = 0;
    replay = null;
    phase = 0;
    hideBlock();
  }
  // Keep a coarse map of where the player has actually walked. Never
  // present a duplicate on the same surface as a previous real mark.
  const history = new Set();
  const cell = (x, z) => Math.floor(x / 5) + "," + Math.floor(z / 5);
  let meters = 0,
    offer = 52,
    count = 0,
    replay = null;
  const echoes = [
    print(world, bend, original.map, 0xf49c82),
    print(world, bend, ink.map, 0xffdcab),
  ];
  const ground = [sample, ...echoes];
  function tick(dt, x, z, yaw, step, free, busy) {
    if (!free) return;
    meters += step;
    history.add(cell(x, z));
    if (replay) {
      phase += dt;
      const v = phase / replay.duration;
      replay.mesh.material.uniforms.amount.value = Math.min(1.1, v);
      replay.mesh.material.uniforms.gain.value =
        0.9 + 1.5 * (1 - S(v, 1, 1.82));
      if (v > 1.82) replay = null;
      else if (v < 1 && phase >= replay.sound) {
        noise(
          0.183,
          0.22,
          1760 + 418 * sin(v * 23),
          0,
          evening.source(replay.mesh.position.x, replay.mesh.position.z),
        );
        replay.sound = phase + 0.143;
      }
      return;
    }
    if (busy || meters < offer || step < 0.015 || x > 425 || count >= 2) return;
    const ahead = 14.2;
    const a = x - sin(yaw) * ahead,
      b = z - cos(yaw) * ahead;
    if (!paved(a, b) || !paved(x, z) || history.has(cell(a, b)) || !clear(a, b))
      return;
    if (
      ![0.25, 0.5, 0.75].every((f) => clear(x + (a - x) * f, z + (b - z) * f))
    )
      return;
    if (records.some((r) => hypot(a - r.x, b - r.z) < 9)) return;
    const mesh = echoes[first ? 1 : 0];
    if (mesh.userData.placed) return;
    mesh.userData.placed = true;
    flat(mesh, a, b, yaw, 4.12);
    mesh.material.uniforms.amount.value = 0;
    replay = { mesh, sound: 0, duration: 1.62 };
    phase = 0;
    count++;
    offer = Infinity;
  }

  // A single bank of houses answers. The marks stay after the lights
  // recover, and looking back reveals which ones were already there.
  // The first door that returns the player to the wrong street is
  // signed on the inside, at a child's eye level.
  const insideMark = print(world, bend, ink.map, 0xb0493f);
  insideMark.position.set(1.03, 1.14, 4.779);
  insideMark.rotation.y = PI;
  insideMark.scale.setScalar(0.57);
  let markedExit = null;
  function detach() {
    insideMark.removeFromParent();
  }
  function inside(room, id) {
    if (markedExit !== null || room.userData.entry === id) return;
    markedExit = id;
    room.add(insideMark);
    insideMark.visible = true;
  }
  const replyLight = { value: new T.Vector2() };
  const panels = Array.from({ length: 8 }, () =>
    print(world, bend, ink.map, 0xfcad90),
  );
  const stained = [];
  let reply = null;
  function hideBlock() {
    for (const m of panels) m.visible = false;
    stained.length = 0;
    reply = null;
  }
  function listen(lane) {
    const { x, z, dx, dz } = lane;
    const houses = [];
    for (const d of doors.slice(2)) {
      const a = d.a - x,
        b = d.b - z;
      if (
        abs(dx * sin(d.angle) + dz * cos(d.angle)) > 0.1 ||
        abs(a * dx + b * dz) > 34 ||
        abs(a * dz - b * dx) > 19 ||
        a * sin(d.angle) + b * cos(d.angle) > -8
      )
        continue;
      houses.push(d);
    }
    houses.sort((a, b) => (b.a - a.a) * dx + (b.b - a.b) * dz);
    for (const [i, d] of houses.slice(0, panels.length).entries()) {
      const m = panels[i];
      m.position.set(d.a, 1.398, d.b);
      m.rotation.set(0, d.angle, 0);
      m.translateX(-4.3);
      m.translateZ(1.328);
      m.scale.set(2.36, 2.36, 1);
      m.material.uniforms.ink.value = first ? ink.map : original.map;
      m.material.uniforms.amount.value = 0;
      m.visible = true;
      stained.push(m);
    }
  }
  function answer(e, dt, step, shoes) {
    if (!e.begun) {
      listen(e.lane);
      if (!stained.length) return true;
      e.begun = true;
      e.beat = 0;
      e.progress = 0;
    }
    // Walking drives the wave. Stand still and the last switches keep
    // tripping toward you, right past the spot where you stopped.
    e.progress += Math.max(step / 4.5, dt * 0.59);
    const progress = e.progress;
    const end = stained.length * 0.61 + 2.1;
    const front = 32 - (40 - e.lane.start) * S(progress, 0, end - 1.45);
    replyLight.value.set(
      front,
      S(progress, 0, 0.43) * (1 - S(progress, end - 0.92, end)),
    );
    for (const [i, m] of stained.entries()) {
      const t = progress - i * 0.61;
      const u = m.material.uniforms;
      u.amount.value = Math.min(1.1, t * 1.18);
      u.gain.value = 2.15 - 1.67 * S(t, 1.37, 3.52);
      if (t > 0.06 && e.beat === i) {
        const p = m.position;
        const out = evening.source(p.x, p.z);
        noise(0.47, 0.34, 1220, 0, out);
        shoes.play(10, 0.43, 0.78, out, 0.21, 1480);
        e.beat++;
        reply = p;
      }
    }
    if (progress >= end) {
      if (reply)
        shoes.play(12, 0.37, 0.9, evening.source(reply.x, reply.z), 0, 1090);
      return true;
    }
    return false;
  }
  function settle() {
    replyLight.value.set(0, 0);
    for (const m of stained) {
      m.material.uniforms.amount.value = 1.1;
      m.material.uniforms.gain.value = 0.48;
    }
  }
  function cull(x, z, hidden) {
    for (const m of ground)
      m.visible =
        !hidden &&
        (m === sample || !!m.userData.placed) &&
        hypot(m.position.x - x, m.position.z - z) < 38;
    for (const m of stained)
      m.visible = !hidden && hypot(m.position.x - x, m.position.z - z) < 38;
    for (const r of records)
      r.mesh.visible = !hidden && hypot(r.x - x, r.z - z) < 38;
  }
  return {
    inside,
    detach,
    replyLight,
    advance(dt) {
      age += dt;
    },
    ready,
    start,
    draw,
    finish,
    reset,
    tick,
    answer,
    settle,
    cull,
    get point() {
      return pen.clone();
    },

    get tracing() {
      return !!replay;
    },
    get signed() {
      return first;
    },
    get ink() {
      return ink.map;
    },
    get marks() {
      return records.length;
    },
  };
}
