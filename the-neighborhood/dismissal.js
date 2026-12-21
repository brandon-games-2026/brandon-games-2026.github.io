import * as T from "./three.js";
import { schoolBag } from "./home.js?v=25";
const { PI: pi, sin, abs, max, min } = Math,
  S = T.MathUtils.smoothstep;

// Bake the sofa prop into a single low-detail mesh. The original name
// patch stays legible at arm's length, even on the bag left at the stop.
function satchels({ world, shapes, tex, bend }) {
  const positions = [],
    uv = [],
    colors = [],
    indices = [],
    v = new T.Vector3(),
    rgb = new T.Color();
  const stamp = new T.Object3D();
  function piece(
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    type,
    shape = "box",
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = shapes[shape],
      attr = g.attributes,
      offset = positions.length / 3;
    stamp.position.set(x + 4.81, y - 0.543, z - 2.47);
    stamp.rotation.set(rx, ry, rz);
    stamp.scale.set(w, h, d);
    stamp.updateMatrix();
    rgb.set(color);
    for (let i = 0; i < attr.position.count; i++) {
      v.fromBufferAttribute(attr.position, i).applyMatrix4(stamp.matrix);
      positions.push(v.x, v.y, v.z);
      colors.push(rgb.r, rgb.g, rgb.b);
      uv.push(type === "bagPatch" ? attr.uv.getX(i) : -1, attr.uv.getY(i));
    }
    const count = g.index?.count ?? attr.position.count;
    for (let i = 0; i < count; i++)
      indices.push(offset + (g.index ? g.index.getX(i) : i));
  }
  schoolBag((x, y, z, w, h, d, c, t, shape, ...r) => {
    // Keep round corners on the front and the main pocket.
    if (shape === "cushion" && min(w, h, d) < 0.055) shape = "box";
    piece(x, y, z, w, h, d, c, t, shape, ...r);
  });

  const geometry = new T.BufferGeometry();
  for (const [k, a, n] of [
    ["position", positions, 3],
    ["uv", uv, 2],
    ["pigment", colors, 3],
  ])
    geometry.setAttribute(k, new T.Float32BufferAttribute(a, n));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const sun = { value: 0 };
  const bags = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { bend, insignia: { value: tex.bagPatch }, sun },
      vertexShader: `
    attribute vec3 pigment;uniform float bend,sun;varying vec2 st;varying vec3 tint;varying float range;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      vec3 n=normalize(mat3(instanceMatrix)*normal);
      range=distance(cameraPosition,p.xyz);
      float fall=.14+.27*max(n.y,0.)+.13*max(0.,dot(n,normalize(cameraPosition-p.xyz)));
      tint=pigment*(fall+sun*.69)*(.65+.35*smoothstep(.0,.16,position.y));
      st=uv;
      p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `
    uniform sampler2D insignia;uniform float sun;varying vec2 st;varying vec3 tint;varying float range;
    void main(){
     vec3 c=tint;
     if(st.x>=0.)c=texture2D(insignia,st).rgb*(.64+.32*sun);
     gl_FragColor=vec4(mix(c,mix(vec3(.012,.021,.018),vec3(.62,.56,.47),sun),smoothstep(12.,48.,range)),1.);
    }`,
    }),
    60,
  );
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { bend },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float bend;varying vec2 st;
     void main(){vec4 p=instanceMatrix*vec4(position,1.);
     p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));st=uv-.5;
     gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 st;void main(){gl_FragColor=vec4(.008,.005,.003,.94*exp(-18.*dot(st,st)));}`,
    }),
    60,
  );
  bags.frustumCulled = shadows.frustumCulled = false;
  world.add(bags, shadows);
  let previous = null;
  function place(list, day = 0) {
    sun.value = day;
    if (list === previous) return;
    previous = list;
    bags.visible = shadows.visible = !!list?.length;
    if (!list?.length) return;
    bags.count = shadows.count = list.length;
    for (const [i, [x, y, z, a, size = 1]] of list.entries()) {
      stamp.position.set(x, y, z);
      stamp.scale.setScalar(size);
      stamp.rotation.set(0, a, 0);
      stamp.updateMatrix();
      bags.setMatrixAt(i, stamp.matrix);
      stamp.position.y += 0.004;
      stamp.rotation.set(-pi / 2, a, 0, "YXZ");
      stamp.scale.set(0.94 * size, 1.15 * size, 1);
      stamp.updateMatrix();
      shadows.setMatrixAt(i, stamp.matrix);
    }
    bags.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = true;
  }
  bags.visible = shadows.visible = false;
  return place;
}

export function dismissal(options) {
  const { world, part: b, prop, clear, evening, noise, tone } = options;
  const place = satchels(options);
  const car = prop(
    0,
    0,
    0,
    () => {
      b(0, 0, 0, 1, 1, 1, 0x9f2722, "lacquer", "sedan");
      b(0, 0.098, 0, 4.1, 7.31, 1, 0x10110f, "shade", "plane", -pi / 2);
    },
    world,
  );
  const light = prop(
    0,
    0,
    0,
    () => {
      for (const s of [-1, 1]) {
        b(s * 0.66, 0.774, -2.397, 0.42, 0.14, 0.023, 0xffffde, "lit");
        b(
          s * 0.66,
          0.774,
          -2.415,
          3.45,
          3.18,
          1,
          0xffdf9a,
          "glow",
          "plane",
          0,
          pi,
        );
        b(
          s * 0.66,
          0.782,
          -2.421,
          1.85,
          1.64,
          1,
          0xfff7cc,
          "glow",
          "plane",
          0,
          pi,
        );
        b(
          s * 0.66,
          0.111,
          -4.92,
          3.16,
          7.33,
          1,
          0xffce88,
          "glow",
          "plane",
          -pi / 2,
        );
      }
    },
    car,
  );
  const blink = { value: 0 },
    day = { value: 0 };
  let waiting = [[472.05, 0.654, 422.92, 0.27, 1.13]];
  const source = (x, z) => evening.source(x, z, 2.6);

  function stop() {
    blink.value = day.value = 0;
    car.visible = false;
    place(null);
  }

  function engine(x, z) {
    const out = source(x, z);
    for (const delay of [0, 0.178, 0.381, 0.589, 0.82]) {
      noise(0.151, 0.28, 504, delay, out);
      tone(104, 0.211, 0.107, delay, out);
      tone(57, 0.212, 0.111, delay + 0.008, out);
    }
    noise(0.39, 0.24, 195, 0.91, out);
  }
  function pulse() {
    tone(65, 0.37, 0.099);
    tone(51, 0.35, 0.085, 0.153);
    noise(0.16, 0.084, 205);
  }
  function flash(t, a) {
    return S(t, a - 0.34, a - 0.044) * (1 - S(t, a + 0.088, a + 0.46));
  }
  function rollcall(e, dt, x, z, shoes) {
    const { lane, t } = e,
      hit = (n) => t >= n && t - dt < n;
    if (!e.rows) {
      e.rows = [];
      // Two queues face the same way along a real straightaway.
      for (let i = -13; i <= 13; i++)
        for (const s of [-1, 1]) {
          const d = i * 2.26,
            side = s * 1.88;
          const a = lane.x + d * lane.dx + side * lane.dz,
            b = lane.z + d * lane.dz - side * lane.dx;
          if (clear(a, b))
            e.rows.push([
              a,
              0.079,
              b,
              lane.angle + pi / 2 + 0.14 * sin(i * 23 + s),
              1.12,
            ]);
        }
    }
    const daylight = t > 0.75 && t < 6.19;
    day.value = Number(daylight);
    blink.value = max(flash(t, 0.75), flash(t, 6.19));
    place(daylight ? e.rows : null, day.value);
    if (hit(0.52) || hit(6.04))
      shoes.play(10, 0.53, 0.65, source(x, z), 0, 1300);
    if (hit(1.25)) {
      // Same birds, same starter. No one has come to collect the bags.
      for (let i = 0; i < 3; i++) {
        tone(2310 - i * 130, 0.12, 0.011, 0.17 * i);
        tone(2570 - i * 120, 0.12, 0.009, 0.17 * i + 0.045);
      }
    }
    if (hit(2.79) || hit(3.59)) {
      const out = source(x - 8 * lane.dx, z - 8 * lane.dz);
      tone(745, 0.81, 0.06, 0, out);
      tone(749, 0.84, 0.051, 0, out);
    }
    if (hit(4.86)) engine(x + lane.dx * 6, z + lane.dz * 6);
    if (hit(6.39)) pulse();
    return t > 6.91;
  }
  function drive(e, dt, x, z, lamps, shoes) {
    const { lane, t } = e,
      hit = (n) => t >= n && t - dt < n;
    const along = (x - lane.x) * lane.dx + (z - lane.z) * lane.dz;
    const side = (x - lane.x) * lane.dz - (z - lane.z) * lane.dx;
    if (e.origin === undefined) e.origin = min(27, lane.start + 32);
    if (hit(0.07))
      engine(lane.x + lane.dx * e.origin, lane.z + lane.dz * e.origin);
    if (!e.brake && (t > 3.47 || e.origin - along < 12 || abs(side) > 6.4)) {
      e.brake = t;
      e.target = min(e.origin, along + 5.55);
    }
    const run = e.brake ? S(t - e.brake, 0, 1.56) : 0;
    const u =
      e.origin + (e.target === undefined ? 0 : e.target - e.origin) * run;
    const gap = u - along;
    // Vanish before physical contact, including a player sprinting at it.
    if (!e.gone && (gap < 6.27 || abs(side) > 7 || t > 5.65)) e.gone = t;
    const cut = e.gone ? t - e.gone : 0;
    blink.value = max(
      flash(t, 0.42),
      S(cut, 0, 0.107) * (1 - S(cut, 0.32, 0.81)),
    );
    car.visible = t > 0.42 && cut < 0.125 && gap > 3.05;
    car.position.set(lane.x + lane.dx * u, -0.015, lane.z + lane.dz * u);
    car.rotation.y = lane.angle;
    const on = t > 1.14 || (t > 0.55 && t < 0.86);
    light.visible = on;
    lamps.set(
      car.position.x - 2.4 * lane.dx,
      car.position.z - 2.4 * lane.dz,
      lane.angle + pi,
      on && car.visible ? 2.24 : 0,
    );
    if (hit(1.16)) pulse();
    if (e.brake && e.brake === t) {
      const out = source(x + lane.dx * 6, z + lane.dz * 6);
      noise(1.41, 0.52, 465, 0, out);
      for (let i = 0; i < 9; i++) tone(66 + i * 9, 0.28, 0.087, 0.095 * i, out);
    }
    if (e.gone === t) {
      noise(0.38, 0.44, 1123);
      pulse();
    }
    if (cut >= 0.53 && cut - dt < 0.53)
      shoes.play(
        10,
        0.6,
        0.77,
        source(x - 2 * lane.dx, z - 2 * lane.dz),
        0,
        1690,
      );
    return cut > 0.9;
  }
  // The approaching sedan dies across the road. The returning bus
  // passes between it and the bench before the car can disappear.
  function bench(x, z, mode, t, dt, slide) {
    // The bag clears exactly one seat while you approach. Update
    // its contact shadow in the same instance pass.
    const stop = 422.03 + 0.89 * slide;
    if (waiting[0][2] !== stop) {
      waiting[0][2] = stop;
      waiting[0][3] = 0.27 + 0.18 * Math.sin(slide * pi);
      waiting = [waiting[0]];
    }
    const seated = mode === "sit";
    place(
      (mode === "walk" && x > 440 && z > 395) || (seated && t < 3.49)
        ? waiting
        : null,
    );
    car.visible = seated && t < 3.49;
    if (!car.visible) return;
    const a = S(t, 0.08, 1.72);
    car.position.set(493 - 9.63 * a, -0.015, 422.79);
    car.rotation.y = pi / 2;
    light.visible = t < 1.74;
    if (t >= 0.11 && t - dt < 0.11) engine(483, 422);
    if (t >= 1.74 && t - dt < 1.74) pulse();
  }
  stop();
  return { stop, day, blink, rollcall, drive, bench };
}
