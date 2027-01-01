import { sidelong } from "./glance.js?v=47";
import * as T from "./three.js";
import { impression } from "./pressure.js?v=30";

const { hypot, sin, cos, min, max, abs, exp, PI } = Math;
const ease = T.MathUtils.smoothstep;

// One draw for the wet prints. Their lifetime, like the pursuit itself,
// freezes when paused. They stay on the surface where the foot landed.
function tracks({ outside, bend, pavement, clear, ripple }) {
  const cap = 32,
    stamp = new T.Object3D(),
    clock = { value: 0 };
  const geo = new T.PlaneGeometry();
  const birth = new T.InstancedBufferAttribute(new Float32Array(cap), 1);
  geo.setAttribute("born", birth);
  const marks = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { bend, clock, sole: { value: impression() } },
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      vertexShader: `uniform float bend,clock;attribute float born;varying vec2 st;varying float age;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      age=clock-born;st=uv;
      p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `uniform sampler2D sole;varying vec2 st;varying float age;
    void main(){
      vec4 f=texture2D(sole,st);
      float sheen=1.-smoothstep(.6,4.4,age);
      vec3 c=vec3(.002,.005,.004)+vec3(.41,.52,.48)*sheen*(.72+.28*sin(st.y*22.+st.x*7.));
      gl_FragColor=vec4(c,f.a*(1.-smoothstep(4.8,9.,age))*.89);
    }`,
    }),
    cap,
  );
  outside.add(marks);
  marks.frustumCulled = false;
  marks.renderOrder = 3;
  let cursor = 0;
  function reset() {
    cursor = marks.count = clock.value = 0;
    marks.visible = false;
  }
  function plant(x, z, dx, dz, side) {
    let y = 0;
    if (!clear(x, z)) return;
    for (const [a, b, w, d, h] of pavement)
      if (abs(x - a) < w - 0.16 && abs(z - b) < d - 0.16) {
        y = h;
        break;
      }
    // The last turn off the subdivision path and onto the main road.
    if (x > 469.25 && x < 476.7 && abs(z - 432) < 31.6) y = 0.133;
    else if (x > 438 && x < 469 && abs(z - 432) < 4.7) y = 0.072;
    if (!y) return;
    ripple(x, z, 1.24);
    stamp.position.set(x, y + 0.003, z);
    stamp.rotation.set(-PI / 2, Math.atan2(-dx, -dz) + side * 0.09, 0, "YXZ");
    stamp.scale.set(side * 0.192, 0.396, 1);
    stamp.updateMatrix();
    marks.setMatrixAt(cursor, stamp.matrix);
    birth.setX(cursor, clock.value);
    birth.needsUpdate = marks.instanceMatrix.needsUpdate = true;
    marks.count = min(cap, marks.count + 1);
    cursor = (cursor + 1) % cap;
  }
  reset();
  return {
    reset,
    plant,
    tick(dt, visible) {
      clock.value += dt;
      marks.visible = visible && marks.count > 0;
    },
  };
}

// As a block catches you looking back, the light dies in rows, from
// the far end towards the spot where you turned. Leave the last steps lit.
export const lookBackShader = `
 if(rush.w>0.){
   // Cut power to actual rows as something passes on one side.
   vec2 ceilingCell=6.*floor(p.xz/6.)+3.;
   vec2 rel=mix(p.xz,ceilingCell,step(10.17,p.y))-rush.xy;
   vec2 axis=vec2(sin(rush.z),cos(rush.z));
   float line=dot(rel,axis);
   float side=abs(dot(rel,vec2(axis.y,-axis.x)));
   float overhead=smoothstep(.18,8.,p.y);
   float outage=(1.-smoothstep(4.,14.,abs(line-10.*overhead)))*(1.-smoothstep(6.,15.,side));
   float light=mix(.72,.98,overhead);
   c*=1.-light*rush.w*outage;
 }
 if(recoil.w>.0){
   vec2 here=mix(p.xz,6.*floor(p.xz/6.)+3.,step(10.17,p.y));
   float farSide=smoothstep(recoil.z-1.9,recoil.z+2.,length(here-recoil.xy));
   float power=recoil.w*farSide;
   c=mix(c,c*vec3(.022,.048,.047)+vec3(.001,.002,.003),power);
 }
`;

// Installed in the existing house-window material. Each seam has a
// world-space address, and the folds fall together when the latch drops.
export const shadeShader = `
 for(int i=0;i<4;i++){
   vec4 w=seams[i];
   if(w.z>.001&&distance(pane.xy,w.xy)<.45){
     float u=pane.z-w.w;
     float width=.184*w.z*(1.+.26*(lot.y-1.5));
     float gap=1.-smoothstep(width*.75,width+.013,abs(u));
     float silk=.35+.33*cos(72.*(abs(u)-width))+.13*sin(34.*u);
     vec3 lamp=mix(vec3(1.36,.76,.29),vec3(.54,1.14,1.1),step(.5,fract(pane.x*.271+pane.y*.171)));
     vec3 cloth=vec3(.012,.011,.009)+lamp*(.036+.12*silk)*w.z;
     // Offset the light behind the gauze. Only a fraction of the occlusion
     // fits between the two folds. The slats are still in front of it.
     if(interruption.z>0. && distance(pane.xy,interruption.xy)<.38){
       float dir=sign(interruption.w);
       float high=lot.y-abs(interruption.w);
       float across=u*dir*1.57+.39-.32*interruption.z-.27*high;
       float curl=length(vec2(across,high*.77));
       float arc=1.-smoothstep(.107,.183,curl);
       float shoulder=(1.-smoothstep(-.28,-.12,high))*(1.-smoothstep(.193,.3,across-.28*high));
       lamp*=1.-.985*max(arc,shoulder);
     }
     outgoingLight=mix(cloth,lamp*2.5,gap*w.z);
   }
 }
 if(recoil.w>0.){
    float r=distance(recoil.xy,pane.xy);
    float alive=smoothstep(3.,10.,r)*(1.-smoothstep(33.,48.,r));
    outgoingLight=mix(outgoingLight,vec3(1.63,1.22,.64),alive*smoothstep(.0,.36,recoil.w));
 }
`;

function windows({ doors, outside, bend, endPanes }) {
  const panes = [...endPanes];
  for (const { a, b, angle } of doors) {
    const nx = sin(angle),
      nz = cos(angle);
    for (const k of [2.98, 5.65])
      panes.push({
        x: a + nx * 0.185 + nz * k,
        z: b + nz * 0.185 - nx * k,
        nx,
        nz,
      });
  }
  const seams = { value: Array.from({ length: 4 }, () => new T.Vector4()) };
  const interruption = { value: new T.Vector4() };
  let shadow,
    delay,
    checks = 0;
  const slots = seams.value.map((v) => ({ v }));
  // A strip of light falls from each opening across lawn, concrete
  // and road. Adjust the height at the curb to avoid lighting the air.
  const ribbon = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 3, 54),
    new T.ShaderMaterial({
      uniforms: { bend },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `uniform float bend;varying vec3 local;varying vec3 tint;
   void main(){
     float f=uv.y,open=instanceColor.r,slide=instanceColor.g;
     local=vec3(uv.x-.5,f,open);
     float z=2.+17.4*f;
     float x=slide*(1.+2.19*z)+local.x*(1.53+7.42*f);
     vec4 p=instanceMatrix*vec4(x,0.,z,1.);
     vec2 street=abs(mod(p.xz+36.,72.)-36.);
     float margin=min(street.x,street.y);
     p.y=margin>6.94?.06:margin>4.96?.147:.082;
     vec2 origin=instanceMatrix[3].xz;
     tint=mix(vec3(1.,.58,.27),vec3(.39,.81,.85),step(.5,fract(origin.x*.271+origin.y*.171)));
     p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
      fragmentShader: `varying vec3 local;varying vec3 tint;
     void main(){
       float width=.155*local.z;
       float fall=1.-smoothstep(width*.46,width+.14+.13*local.y,abs(local.x));
       float slat=.81+.19*cos(41.*log(1.+3.*local.y));
       float floorLight=fall*slat*local.z*(1.-smoothstep(.08,1.,local.y))*smoothstep(0.,.12,local.y);
       gl_FragColor=vec4(tint,.29*floorLight);
     }`,
    }),
    4,
  );
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 1;
  outside.add(ribbon);
  const m = new T.Matrix4(),
    parameters = new T.Color();
  const noticed = new Set();
  let wait,
    silence,
    near = [],
    ox,
    oz;
  function reset() {
    for (const s of slots) {
      s.v.set(0, 0, 0, 0);
      s.pane = null;
    }
    wait = silence = 0;
    interruption.value.set(0, 0, 0, 0);
    shadow = null;
    delay = checks ? 5 : 1.2;
    ox = oz = Infinity;
    ribbon.visible = false;
  }
  function tick(dt, x, z, yaw, pitch, power, shoes, source, quiet) {
    delay -= dt;
    const fx = -sin(yaw),
      fz = -cos(yaw);
    wait -= dt;
    silence -= dt;
    if (wait <= 0 && power > 0.06) {
      wait = 0.24;
      if (abs(x - ox) + abs(z - oz) > 9) {
        ox = x;
        oz = z;
        near = panes.filter((p) => abs(x - p.x) < 52 && abs(z - p.z) < 52);
      }
      let score = 0,
        best;
      for (const p of near) {
        if (noticed.has(p)) continue;
        const dx = x - p.x,
          dz = z - p.z,
          range = hypot(dx, dz);
        if (range < 6 || range > 37 || dx * p.nx + dz * p.nz < 0.31 * range)
          continue;
        const glance = -(fx * dx + fz * dz) / range;
        if (glance < 0.24 || glance > 0.977) continue;
        if (
          slots.some(
            (s) => s.pane && hypot(s.pane.x - p.x, s.pane.z - p.z) < 3.2,
          )
        )
          continue;
        const n = 1 - abs(glance - 0.74) - 0.018 * abs(range - 19);
        if (n > score) {
          score = n;
          best = p;
        }
      }
      const slot = slots.find((s) => !s.pane);
      if (best && slot) {
        noticed.add(best);
        slot.pane = best;
        slot.v.set(best.x, best.z, 0.001, 0);
        slot.age = slot.stare = 0;
        slot.shut = false;
        wait = 6.5;
      }
    }
    let n = 0;
    for (const s of slots) {
      const p = s.pane;
      if (!p) continue;
      const dx = x - p.x,
        dz = z - p.z,
        d = max(0.1, hypot(dx, dz));
      const glance = (-(dx * fx + dz * fz) * cos(pitch)) / d;
      s.age += dt;
      if (
        !shadow &&
        quiet &&
        delay <= 0 &&
        s.v.z > 0.68 &&
        d > 6 &&
        d < 25 &&
        !s.shut &&
        glance > 0.63 &&
        glance < 0.94 &&
        abs(pitch) < 0.4
      ) {
        const sign = dx * p.nz - dz * p.nx > 0 ? -1 : 1;
        shadow = { slot: s, time: 0, exit: -1 };
        interruption.value.set(
          p.x,
          p.z,
          0,
          sign * (checks % 3 === 1 ? 1.49 : 1.79),
        );
      }
      if (shadow?.slot === s) {
        const q = shadow,
          v = interruption.value;
        q.time += dt;
        if (
          q.exit < 0 &&
          (!quiet ||
            s.shut ||
            glance > 0.95 ||
            glance < 0.45 ||
            q.time > 1.72 ||
            d < 5.6)
        ) {
          q.exit = q.time;
          q.start = v.z;
          if (glance > 0.95 && v.z > 0.58) {
            checks++;
            q.checked = true;
          }
        }
        v.z =
          q.exit < 0
            ? ease(q.time, 0, 0.48)
            : q.start * (1 - ease(q.time - q.exit, 0, 0.16));
        if (
          glance > 0.991 ||
          !quiet ||
          s.shut ||
          (q.exit >= 0 && q.time - q.exit >= 0.16)
        ) {
          v.z = 0;
          shadow = null;
          delay = q.checked ? 6 : 17 + Math.random() * 14;
        }
      }
      s.stare = glance > 0.954 ? s.stare + dt : 0;
      if (
        !s.shut &&
        (s.stare > 0.23 ||
          s.age > 6.8 ||
          glance < -0.42 ||
          d > 41 ||
          d < 3.6 ||
          power < 0.04)
      ) {
        s.shut = true;
        if (s.stare > 0.23 && silence <= 0 && s.v.z > 0.52) {
          const out = source(p.x, p.z);
          shoes.play(11, 0.31, 0.94, out, 0, 2950);
          shoes.play(10, 0.37, 1.18, out, 0.123, 1750);
          silence = 2.37;
        }
      }
      const v = s.v;
      v.w +=
        (0.213 * Math.tanh((dx * p.nz - dz * p.nx) / 9) - v.w) *
        (1 - exp(-dt * 4.2));
      v.z = s.shut ? max(0, v.z - dt * 5.6) : power * ease(s.age, 0.0, 0.74);
      if (s.shut && !v.z) s.pane = null;
      if (v.z > 0.001) {
        ribbon.setMatrixAt(
          n,
          m.makeRotationY(Math.atan2(p.nx, p.nz)).setPosition(p.x, 0, p.z),
        );
        ribbon.setColorAt(n++, parameters.setRGB(v.z, v.w, 0));
      }
    }
    ribbon.visible = n > 0;
    ribbon.count = n;
    if (n)
      ribbon.instanceMatrix.needsUpdate =
        ribbon.instanceColor.needsUpdate = true;
  }
  reset();
  return {
    seams,
    interruption,
    tick,
    reset,
    wake: () => {
      noticed.clear();
      checks = 0;
    },
  };
}

export function pursuer(options) {
  const { evening, clear } = options;
  const trail = tracks(options),
    watch = windows(options);
  const corners = sidelong({
    scene: options.outside,
    bend: options.bend,
    interval: 21,
    first: 4,
  });
  for (const { a, b, angle } of options.doors) {
    const nx = sin(angle),
      nz = cos(angle);
    for (const side of [-1, 1]) {
      const tx = side * nz,
        tz = -side * nx;
      const front = side === -1 ? 1.21 : 0.11;
      corners.add(
        a + tx * 7 + front * nx,
        b + tz * 7 + front * nz,
        nx,
        nz,
        tx,
        tz,
      );
      corners.add(a + tx * 7 - 10 * nx, b + tz * 7 - 10 * nz, -nx, -nz, tx, tz);
    }
  }
  const recoil = { value: new T.Vector4() },
    rush = { value: new T.Vector4() };
  let pass, after, flank;
  const path = [];
  let distance,
    time,
    at,
    next,
    side,
    still,
    armed,
    turn,
    cooldown,
    passes,
    reply,
    quiet,
    lastStep;
  function cut() {
    path.length = 0;
    at = distance;
    next = distance + 0.72;
    still = 0;
    armed = false;
    pass = null;
    rush.value.set(0, 0, 0, 0);
    recoil.value.set(0, 0, 0, 0);
    turn = null;
    reply = null;
    trail.reset();
    watch.reset();
  }
  function reset() {
    watch.wake();
    corners.reset();
    after = 48;
    flank = 1;
    time = distance = passes = quiet = 0;
    side = 1;
    cooldown = 9;
    lastStep = -1;
    cut();
  }
  // Interpolate along the path travelled, never across a corner or fence.
  function sample(target) {
    let i = path.length - 1;
    while (i > 1 && path[i - 1].at > target) i--;
    const a = path[i - 1],
      b = path[i],
      d = max(0.001, b.at - a.at);
    const dx = (b.x - a.x) / d,
      dz = (b.z - a.z) / d;
    return {
      x: a.x + dx * (target - a.at),
      z: a.z + dz * (target - a.at),
      dx,
      dz,
      grass: a.grass,
    };
  }
  // On long uninterrupted walks the trailing steps occasionally draw
  // level, run ahead on the asphalt, then plant facing back towards you.
  function overtake(dt, x, z, yaw, moved, blocked, shoes) {
    if (!pass && distance >= after && !blocked && moved > 0.01) {
      after = distance + 1;
      const horizontal = abs(sin(yaw)) > 0.94;
      const u = horizontal ? z : x;
      const cross = u - 72 * Math.round(u / 72);
      if (abs(cross) > 6.92 || (!horizontal && abs(cos(yaw)) < 0.94)) return;
      const dx = horizontal ? -Math.sign(sin(yaw)) : 0,
        dz = horizontal ? 0 : -Math.sign(cos(yaw));
      // Check the whole run against the real network, including intersections.
      const offset =
        abs(cross) > 1.2 ? -cross + Math.sign(cross) * 1.19 : flank * 1.21;
      const a = x + offset * abs(dz),
        b = z + offset * abs(dx);
      for (let j = -4; j <= 23; j += 2) {
        const px = a + j * dx,
          pz = b + j * dz;
        if (
          !options.pavement.some(
            ([u, v, w, d]) => abs(px - u) < w && abs(pz - v) < d,
          ) ||
          !clear(px, pz)
        )
          return;
      }
      pass = { a, b, dx, dz, t: 0, at: -4, next: -3, foot: 1 };
      flank = -flank;
      after = Infinity;
    }
    if (!pass) return;
    const q = pass,
      t = (q.t += dt);
    const h = (x - q.a) * q.dx + (z - q.b) * q.dz;
    if (blocked && !q.fade) q.fade = t;
    if (q.fade && t - q.fade < 0.26) {
      rush.value.w *= exp(-dt * 14);
      return;
    }
    if (q.fade || t > 3.94 || abs(h) > 23) {
      if (t < 0.32) after = distance + 40;
      rush.value.w = 0;
      pass = null;
      return;
    }
    if (!q.halt) {
      q.at += dt * (3.84 + min(6, moved / max(0.001, dt)));
      if (q.at - h > 6.6 || q.at >= 22) q.halt = t;
    }
    const a = q.a + q.dx * q.at,
      b = q.b + q.dz * q.at;
    rush.value.set(
      a,
      b,
      Math.atan2(q.dx, q.dz),
      ease(t, 0, 0.51) * (1 - ease(t, 3.08, 3.94)),
    );
    const pivot = q.halt && t - q.halt > 0.24 && !q.turned;
    if ((q.at >= q.next && !q.halt) || pivot) {
      q.next = q.at + 1.35;
      q.foot = -q.foot;
      const u = a + q.dz * q.foot * 0.11,
        v = b - q.dx * q.foot * 0.11;
      trail.plant(u, v, pivot ? -q.dx : q.dx, pivot ? -q.dz : q.dz, q.foot);
      shoes.step(0, 0, q.foot, evening.source(u, v), pivot ? 0.52 : 0.34);
      if (pivot) q.turned = true;
    }
  }
  function tick(dt, x, z, yaw, pitch, moved, outdoors, covered, major, shoes) {
    const roomForGlance =
      outdoors && !covered && !major && !pass && recoil.value.w < 0.05;
    corners.tick(
      dt,
      x,
      z,
      yaw,
      pitch,
      roomForGlance && !watch.interruption.value.z,
    );
    if (!outdoors) {
      if (path.length) cut();
      return;
    }
    time += dt;
    distance += moved;
    const prev = path.at(-1);
    if (!prev || distance - prev.at >= 0.19) {
      path.push({ x, z, at: distance, grass: options.surface(x, z) === 4 });
      if (path.length > 96) path.shift();
    }
    still = moved < 0.001 ? still + dt : 0;
    const close = 1 - exp(-distance / 365);
    const power = ease(time, 0.47, 1.87) * (covered ? 0 : major ? 0.46 : 1);
    watch.tick(
      dt,
      x,
      z,
      yaw,
      pitch,
      power,
      shoes,
      evening.source,
      roomForGlance && !corners.visible,
    );
    trail.tick(dt, !covered);
    if (path.length < 3) return;
    at = max(at, path[0].at);
    next = max(next, at);
    const point = sample(at),
      dx = point.x - x,
      dz = point.z - z;
    const range = hypot(dx, dz);
    const sight = -(dx * sin(yaw) + dz * cos(yaw)) / max(0.1, range);
    const seen = sight > 0.31 && range > 0.64;
    if (!seen && distance - at > 1.6) armed = true;

    const r = recoil.value;
    if (
      armed &&
      sight > 0.64 &&
      distance >= cooldown &&
      !turn &&
      !covered &&
      !major
    ) {
      armed = false;
      passes++;
      cooldown = Infinity;
      turn = { x, z, age: 0 };
      const out = evening.source(point.x, point.z);
      shoes.play(11, 0.48, 0.62, out, 0, 1640);
    }
    if (turn) {
      const t = (turn.age += dt);
      r.set(
        turn.x,
        turn.z,
        43 - 40 * ease(t, 0.42, 2.32),
        ease(t, 0, 0.28) * (1 - ease(t, 2.93, 3.74)),
      );
      if (!covered && !turn.fade)
        for (const k of [0.58, 1.14, 1.61, 1.96, 2.22])
          if (t >= k && t - dt < k)
            shoes.play(
              10,
              0.23 + k * 0.12,
              1.31 - k * 0.31,
              evening.source(point.x, point.z),
              0,
              1420,
            );
      if ((covered || major) && !turn.fade) turn.fade = t;
      if (turn.fade) r.w *= 1 - ease(t - turn.fade, 0, 0.28);
      if (t >= 3.74 || (turn.fade && t - turn.fade > 0.28)) {
        r.w = 0;
        turn = null;
      }
    }
    overtake(dt, x, z, yaw, moved, major || covered || seen || !!turn, shoes);
    // Follow at a changing distance. When you stop, steps peel away
    // from your cadence and close the remaining gap, then fall silent.
    const behind = distance - at;
    const gap =
      6.65 - 2.54 * close + 1.68 * sin(time * 0.56) + 0.88 * cos(time * 0.93);
    const goal = still > 0.16 ? 1.16 : gap;
    const speed =
      still > 0.16 || turn
        ? min(4.6, 2.45 + close + still * 0.53)
        : max(0, moved / max(0.001, dt) + (behind - goal) * 1.44);
    const advance = min(max(0, behind - 1.04), dt * speed);
    at += advance;
    if (
      !seen &&
      !covered &&
      !pass &&
      reply &&
      time >= reply.time &&
      still > 0.4
    ) {
      shoes.play(11, 0.31, 0.6, evening.source(reply.x, reply.z), 0, 970);
      reply = null;
    }
    if (seen || still < 0.05) reply = null;
    if (at < next || advance <= 0) return;
    const foot = sample(next);
    next += min(1.87, 0.79 + 0.14 * speed) + 0.07 * sin(time * 7);
    side = -side;
    if (
      (seen && (!turn || turn.age > 2.7)) ||
      covered ||
      pass ||
      range < 0.62 ||
      time - lastStep < 0.18
    )
      return;
    const offset =
      (0.51 + 0.23 * sin(distance * 0.18)) * (passes % 2 ? -1 : 1) +
      side * 0.113;
    let a = foot.x + foot.dz * offset,
      b = foot.z - foot.dx * offset;
    if (!clear(a, b)) {
      a = foot.x;
      b = foot.z;
    }
    trail.plant(a, b, foot.dx, foot.dz, side);
    const last = still > 0.18 && distance - next < 1.04;
    // Let the sound slip underneath the player's own footfalls, then
    // detach from them again. Keep the last step clear in the silence.
    const swell = 0.57 + 0.43 * ease(sin(time * 0.53 + 0.4), -0.67, 0.92);
    const intensity =
      (0.209 + 0.076 * close + 0.115 * (1 - ease(range, 1, 7))) *
      (still > 0.05 ? 1 : swell);
    if (time >= quiet || still > 0.1) {
      shoes.step(
        foot.grass ? 4 : 0,
        0,
        side,
        evening.source(a, b, 1.1),
        intensity * (major ? 0.53 : 1),
      );
      lastStep = time;
      if (last) reply = { time: time + 0.49, x: a, z: b };
      if (still < 0.05 && sin(time * 0.71) > 0.94) quiet = time + 2.25;
      // The player stopped but a foot landed, or the trailing steps
      // have grown distinct enough to hear under a sustained walk.
      return !major && !seen && (last || (close > 0.7 && intensity > 0.24));
    }
  }
  reset();
  return {
    tick,
    reset,
    recoil,
    rush,
    seams: watch.seams,
    interruption: watch.interruption,
  };
}
