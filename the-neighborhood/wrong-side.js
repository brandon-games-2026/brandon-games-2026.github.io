import * as T from "./three.js";
import { playBall } from "./keepsakes.js?v=22";
const { PI: pi, sin, cos, abs } = Math,
  S = T.MathUtils.smoothstep;

// The upside-down block really is the block where this morning started.
// Extract the static fronts once. Batch by original material, omit fine
// foliage, and use the low-detail form of parked cars even at close range.
function overpass({ world, bins, mats, prop, part }) {
  const root = new T.Group(),
    m = new T.Matrix4(),
    rgb = new T.Color();
  for (const bin of bins.values()) {
    const first = bin.all[0];
    if (
      bin.detail ||
      first.material.transparent ||
      [mats.leaves, mats.lawn, mats.paneLight, mats.lit, mats.grass].includes(
        first.material,
      )
    )
      continue;
    const list = [];
    for (const mesh of bin.all) {
      const sphere = mesh.boundingSphere;
      if (
        sphere.center.x < 0 ||
        sphere.center.x > 73 ||
        abs(sphere.center.z) > 30 ||
        sphere.radius > 46
      )
        continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        const [x, y, z] = m.elements.slice(12, 15);
        if (
          x < 4 ||
          x > 68 ||
          abs(z) > 26 ||
          y > 5.21 ||
          (abs(z) < 5.01 && y < 0.13)
        )
          continue;
        list.push([mesh, i]);
      }
    }
    if (!list.length) continue;
    const copy = new T.InstancedMesh(
      bin.far || first.geometry,
      first.material,
      list.length,
    );
    list.forEach(([mesh, i], k) => {
      mesh.getMatrixAt(i, m);
      m.elements[12] -= 36;
      copy.setMatrixAt(k, m);
      mesh.getColorAt(i, rgb);
      copy.setColorAt(k, rgb);
    });
    root.add(copy);
  }
  // Leave the original fluorescent row in the median. Identical lit rooms
  // hang above the unlit ones. Their lamps go out from the far end first.
  const lamps = [];
  prop(
    0,
    0,
    0,
    () => {
      for (const s of [-1, 1]) {
        part(0, 0.021, s * 15, 63, 0.018, 16, 0x69734b, "concrete");
        for (const x of [-18, 0, 18]) {
          part(x, 1.37, s * 15.94, 1.33, 2.36, 0.13, 0x703421, "walnut");
        }
      }
    },
    root,
  );
  for (const s of [-1, 1]) {
    for (const x of [-18, 0, 18]) {
      const row = prop(
        x,
        0,
        s * 16,
        () => {
          for (const j of [2.98, 5.65]) {
            part(j * s, 1.81, -s * 0.189, 1.56, 1.42, 0.021, 0xffd492, "lit");
            part(
              j * s,
              1.81,
              -s * 0.285,
              4.1,
              3.67,
              1,
              0xff9b34,
              "glow",
              "plane",
              0,
              s > 0 ? pi : 0,
            );
          }
          part(
            0,
            0.096,
            -s * 6,
            5.4,
            9.5,
            1,
            0xffb053,
            "glow",
            "plane",
            -pi / 2,
          );
        },
        root,
      );
      lamps.push(row);
    }
  }
  world.add(root);
  root.visible = false;
  function show(lane, t) {
    root.visible = t > 0.48 && t < 7.45;
    root.position.set(lane.x, 10.155, lane.z);
    root.rotation.set(pi, lane.angle - pi / 2, 0, "YXZ");
    for (const [i, lamp] of lamps.entries())
      lamp.visible = t < 4.77 + (2 - (i % 3)) * 0.61 + (i >= 3 ? 0.24 : 0);
  }
  return { show, hide: () => (root.visible = false) };
}

// Transform both ends of each real parked car. The sequence runs up the
// block towards the player and leaves only the nearest pair of lights on.
function ignition({ world, bend, parkedLights }) {
  const retreat = { value: 0 },
    age = { value: 0 },
    from = { value: new T.Vector2() };
  const mat = new T.ShaderMaterial({
    uniforms: { bend, age, from, retreat },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
   uniform vec2 from;uniform float bend,age,retreat;attribute vec2 kind;
   varying vec2 st;varying vec3 col;varying float reflection;
   void main(){
     vec4 p=instanceMatrix*vec4(position,1.);
     vec2 rel=instanceMatrix[3].xz-from;
     float d=length(rel);
     float t=age-mix(max(0.,40.-d),d,retreat)*.061;
     float start=smoothstep(0.,.18,t);
     float stop=1.-smoothstep(4.4,4.68,t+d*.034);
     float pulse=.5+.5*abs(sin(t*7.));
     float power=start*stop*mix(pulse,1.,smoothstep(.06,1.36,t))*(1.-smoothstep(28.,42.,d));
     col=power*(kind.x<0.?vec3(1.,.847,.56):vec3(1.,.042,.007));
     reflection=kind.y;st=(uv-.5);
     p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
    fragmentShader: `varying vec2 st;varying vec3 col;varying float reflection;
   void main(){
    float d=dot(st,st);
    float lens=(1.-smoothstep(.054,.066,abs(st.x)))*(1.-smoothstep(.022,.032,abs(st.y)));
    float power=mix(1.17*lens+exp(-34.*d)*.35+exp(-180.*d),exp(-18.*d)*.34,reflection);
    gl_FragColor=vec4(col*power,1.);
   }`,
  });
  const count = parkedLights.length * 8,
    plane = new T.PlaneGeometry(1, 1, 1, 4);
  const flags = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
  plane.setAttribute("kind", flags);
  const mesh = new T.InstancedMesh(plane, mat, count);
  const stamp = new T.Object3D(),
    anchor = new T.Matrix4();
  let n = 0;
  for (const [x, z, a, y] of parkedLights) {
    anchor.makeRotationY(a).setPosition(x, y, z);
    for (const end of [-1, 1])
      for (const side of [-1, 1])
        for (const ground of [0, 1]) {
          stamp.position.set(
            side * 0.655,
            ground ? 0.16 : end < 0 ? 0.774 : 0.833,
            end * (ground ? 4.05 : 2.391),
          );
          stamp.rotation.set(ground ? -pi / 2 : 0, end < 0 ? pi : 0, 0, "YXZ");
          stamp.scale.set(ground ? 3.99 : 3.15, ground ? 7.1 : 3.15, 1);
          stamp.updateMatrix();
          mesh.setMatrixAt(n, stamp.matrix.premultiply(anchor));
          flags.setXY(n++, end, ground);
        }
  }
  mesh.visible = false;
  world.add(mesh);
  function show(lane, t, back) {
    retreat.value = back ? 1 : 0;
    age.value = t;
    from.value.set(lane.x, lane.z);
    mesh.visible = true;
  }
  return { show, hide: () => (mesh.visible = false) };
}

export function wrongSide(options) {
  const { world, clear, parkedLights, tone, noise, evening, ripple } = options;
  const other = overpass(options),
    motors = ignition(options);
  const toy = playBall(options);
  world.add(toy.group);
  let atStop = false,
    resting = false;
  function hide() {
    motors.hide();
    other.hide();
    toy.group.visible = false;
  }
  function reset() {
    hide();
    atStop = resting = false;
  }
  function bench(x, z, yaw, free) {
    if (resting) {
      const a = toy.group.position.x - x,
        b = toy.group.position.z - z;
      if (free && Math.hypot(a, b) < 34 && a * sin(yaw) + b * cos(yaw) < 0) {
        toy.group.visible = true;
        return;
      }
      resting = false;
    }
    if (!atStop || !free) {
      toy.group.visible = false;
      return;
    }
    toy.pose(471.61, 421.38, 0.143, 0, 0.12, 0, 1.38);
  }
  function play(e, dt, x, z, yaw, step, cue, shoes) {
    const { lane, kind, t } = e;
    const hit = (k) => t >= k && t - dt < k;
    const at = (x, z) => evening.source(x, z, 2.3);
    if (kind === "ceiling") {
      other.show(lane, t);
      cue.w =
        0.971 *
        Math.max(
          S(t, 0, 0.47) * (1 - S(t, 0.59, 1.21)),
          S(t, 6.97, 7.42) * (1 - S(t, 7.61, 8.27)),
        );
      if (hit(0.37) || hit(7.26)) {
        noise(0.65, 0.34, 356, 0, at(x, z));
        tone(74, 0.62, 0.14, 0, at(x, z));
      }
      for (let i = 0; i < 3; i++)
        if (hit(4.77 + 0.61 * i)) {
          const u = 18 - i * 18;
          shoes.play(
            12,
            0.47,
            0.87 - 0.08 * i,
            at(lane.x + lane.dx * u, lane.z + lane.dz * u),
            0,
            950,
          );
        }
      return t >= 8.3;
    }
    if (kind === "engines" || kind === "reply") {
      const back = kind === "reply";
      motors.show(lane, t, back);
      if (!e.cars)
        e.cars = parkedLights
          .map(([a, b]) => ({ a, b, d: Math.hypot(lane.x - a, lane.z - b) }))
          .filter((c) => c.d < 38)
          .sort((a, b) => a.d - b.d)
          .slice(0, 5);
      for (const c of e.cars) {
        if (hit((back ? c.d : 40 - c.d) * 0.061)) {
          const socket = at(c.a, c.b);
          for (const delay of [0, 0.168, 0.346, 0.51]) {
            noise(0.174, 0.211, 431, delay, socket);
            tone(110 - c.d, 0.19, 0.086, delay, socket);
            tone(218 - c.d, 0.082, 0.022, delay, socket);
          }
          tone(65, 0.78, 0.054, 0.59, socket);
        }
      }
      return t >= 7.2;
    }
    // Roll from the road shoulder, bounce three times, pause, then
    // return toward the original curb without anyone kicking it.
    if (e.start === undefined) {
      e.start = Math.min(
        23,
        lane.start + 15.5 + Math.min(5, (step / Math.max(0.001, dt)) * 0.84),
      );
      e.side = 1;
      for (const offset of [0, 3, -3, 6, -6]) {
        for (const s of [1, -1]) {
          const a = e.start + offset;
          if (
            [2.4, 3.4, 4.45, 5.35, 6.3].every((w) => {
              const d = a - 2.8 * (1 - Math.sqrt((w - 0.52) / 5.79));
              return [d, a - 1.8].every((u) =>
                clear(
                  lane.x + u * lane.dx + s * w * lane.dz,
                  lane.z + u * lane.dz - s * w * lane.dx,
                ),
              );
            })
          ) {
            e.start = a;
            e.side = s;
            e.ready = true;
            break;
          }
        }
        if (e.ready) break;
      }
      if (!e.ready) return true;
      atStop = true;
      resting = false;
    }
    const reverse =
      e.reverse ??
      (t > 4.27 || (t > 1.95 && step < 0.0001) ? (e.reverse = t) : null);
    const q = reverse === null ? 0 : S(t - reverse, 0, 2.36);
    const u = 1 - Math.min(1, t / 2.06);
    const side = e.side * (0.52 + 5.79 * (u * u + q)),
      d = e.start - 2.8 * (1 - u) + q;
    const a = lane.x + lane.dx * d + lane.dz * side,
      b = lane.z + lane.dz * d - lane.dx * side;
    const height = 0.078 + 0.069 * S(abs(side), 4.76, 5.04);
    let hop = 0;
    for (const [start, dur] of [
      [0, 0.76],
      [0.76, 0.51],
      [1.27, 0.33],
      [1.6, 0.19],
    ]) {
      const f = t - start;
      if (f >= 0 && f <= dur) hop = 4.905 * f * (dur - f);
      if (hit(start + dur)) {
        ripple(a, b, dur * 1.36);
        const out = at(a, b);
        tone(172, 0.16, dur * 0.093, 0, out);
        noise(0.121, 0.35 * dur, 1030, 0, out);
      }
    }
    toy.pose(a, b, height, hop, lane.angle + pi / 2, side / 0.154, 1.76);
    resting = q >= 1;
    return resting;
  }
  return { hide, bench, reset, play };
}
