import * as T from "./three.js";
import { playBall, condensation } from "./keepsakes.js?v=22";
import { nightWindow } from "./night-window.js?v=22";

const S = T.MathUtils.smoothstep;
const { hypot, sin, cos, PI: pi } = Math;
export function traces(options) {
  const { bend, tapes, coach, tone, world, doors } = options;
  // Leave the existing mirror scenes unobstructed. On other visits,
  // fragments of the pickup time and handprints can appear separately.
  const fogPattern = [
    null,
    0,
    2,
    null,
    null,
    3,
    2,
    null,
    1,
    null,
    3,
    2,
    null,
    3,
    null,
    2,
    1,
    null,
    null,
    3,
    2,
    null,
    1,
    0,
  ];
  const busWindows = new Set([1, 4, 8, 12, 16, 21, 23]);
  const emptyStops = new Set([6, 10, 18]);
  const playrooms = new Set([2, 3, 7, 11, 15, 19, 22]);
  const toy = playBall(options),
    mirror = condensation(bend),
    window = nightWindow(options);
  const roomProps = new T.Group();
  roomProps.add(toy.group, mirror.mesh, window.glass);
  // Three prints at the entrance are cropped from the approach to *this*
  // house. The arrival is kept in the tape ring until the player leaves.
  const photo = new T.PlaneGeometry(0.498, 0.697);
  const pictures = [0, 1, 2].map((i) => {
    const mat = new T.ShaderMaterial({
      uniforms: { bend, frame: { value: null } },
      vertexShader: `uniform float bend;varying vec2 st;void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
       st=uv;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `uniform sampler2D frame;varying vec2 st;
       void main(){
        vec3 c=texture2D(frame,(st-.5)*vec2(.606,1.)+.5).rgb;
        gl_FragColor=vec4((.051+c*1.8)*vec3(.87,.78,.65),1.);
       }`,
    });
    const pic = new T.Mesh(photo, mat);
    pic.position.set(-3.2 + i * 0.78, 1.846, 4.651);
    pic.rotation.y = pi;
    roomProps.add(pic);
    return pic;
  });
  // Both windows of the house you just left show one continuous image.
  const print = { value: null },
    amount = { value: 0 };
  const pane = new T.ShaderMaterial({
    uniforms: { bend, print, amount },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform float bend;varying vec2 st;
     void main(){st=vec2(uv.x*.5+float(gl_InstanceID)*.5,uv.y);
       vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
       p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `uniform sampler2D print;uniform float amount;varying vec2 st;
      void main(){
       vec3 c=texture2D(print,st).rgb;
       float blind=.64+.36*smoothstep(-.4,.5,cos(st.y*92.));
       gl_FragColor=vec4((.038+1.57*c)*vec3(.84,.88,.73),amount*blind);
      }`,
  });
  const street = new T.InstancedMesh(new T.PlaneGeometry(1.562, 1.44), pane, 2);
  for (let j = 0; j < 2; j++)
    street.setMatrixAt(
      j,
      new T.Matrix4().makeTranslation(2.98 + 2.67 * j, 1.81, 0.218),
    );
  street.visible = false;
  world.add(street);
  let current, story, level, visited, framed, queued;
  function clear() {
    roomProps.removeFromParent();
    roomProps.visible = false;
    mirror.update(0);
    window.hide();
    toy.group.visible = false;
    current = story = null;
    visited = false;
  }
  function reset() {
    clear();
    queued = null;
    street.visible = false;
    framed = false;
    amount.value = 0;
  }
  function mount(room, id, n, state) {
    clear();
    level = n;
    current = doors[id];
    story = state;
    for (const [i, pic] of pictures.entries()) {
      pic.visible = false;
      pic.material.uniforms.frame.value = tapes.approach(i);
    }
    room.add(roomProps);
  }
  function leave() {
    if (!visited) return;
    visited = false;
    roomProps.visible = false;
    window.hide();
    if (framed) {
      queued = { door: current, age: 0, watched: 0, travel: 0 };
      street.position.set(current.a, 0, current.b);
      street.rotation.y = current.angle;
      print.value = tapes.photo(8);
    }
  }
  function outside(dt, x, z, yaw, step, free) {
    if (!queued || !free) {
      street.visible = false;
      return;
    }
    const q = queued,
      d = q.door;
    q.age += dt;
    q.travel += step;
    const dx = d.a + 4.31 * cos(d.angle) - x,
      dz = d.b - 4.31 * sin(d.angle) - z;
    const dot = -(dx * sin(yaw) + dz * cos(yaw)) / Math.max(0.1, hypot(dx, dz));
    if (dot > 0.72 && q.age > 1.28) q.watched += dt;
    amount.value =
      S(q.age, 0.61, 1.31) *
      (1 - S(q.watched, 1.27, 1.72)) *
      (1 - S(q.travel, 32, 45));
    street.visible = amount.value > 0;
    if (q.travel > 46 || q.watched > 1.8) {
      queued = null;
      street.visible = false;
    }
  }
  function inside(
    dt,
    u,
    z,
    yaw,
    pitch,
    looking,
    played,
    clock,
    shoes,
    source,
    noise,
  ) {
    if (!story) return;
    if (!visited) {
      visited = true;
      queued = null;
      street.visible = false;
      roomProps.visible = true;
      framed = false;
      story.arrivals = (story.arrivals || 0) + 1;
    }
    const s = story;
    const age = (s.age = (s.age || 0) + dt);
    const hit = (t, k) => t >= k && t - dt < k;
    const knock = (x, z, rate, slot = 12, amp = 0.4) =>
      shoes.play(slot, amp, rate, source(x, z), 0, 1220);
    const facing = (x, b) =>
      -((x - u) * sin(yaw) + (b - z) * cos(yaw)) /
      Math.max(0.05, hypot(x - u, b - z));
    if (
      !framed &&
      played &&
      clock > 1.53 &&
      looking &&
      Math.abs(pitch) < 1.11
    ) {
      tapes.remember(8);
      framed = true;
    }
    if (!framed && age > 3.7 && z < -0.8) {
      tapes.remember(8);
      framed = true;
    }
    if (
      level % 3 === 1 ||
      (!busWindows.has(level) &&
        !emptyStops.has(level) &&
        !playrooms.has(level)) ||
      s.arrivals > 1
    ) {
      if (!s.framed && age > 1.33 && facing(-2.42, 4.62) < -0.17)
        s.framed = true;
      if (s.framed) for (const pic of pictures) pic.visible = true;
    }
    // A second glance on the return journey changes the print closest
    // to the door to the moment the starter died.
    if (s.framed && facing(-2.42, 4.62) > 0.88) s.studied = true;
    if (s.studied && facing(-2.42, 4.62) < -0.4 && !s.changedFrame) {
      s.changedFrame = true;
      knock(-1.64, 4.64, 1.08, 10, 0.29);
    }
    if (s.changedFrame)
      pictures[2].material.uniforms.frame.value = tapes.photo(1);
    // Keep the vignette in the mirror behind the condensation.
    const pattern = fogPattern[level];
    if (
      pattern != null &&
      !s.fog &&
      z < -0.79 &&
      u > 0 &&
      facing(2, -4.72) > 0.72
    )
      s.fog = 0.001;
    if (s.fog) {
      const t = (s.fog = Math.min(12, s.fog + dt));
      mirror.update(t, pattern);
      if (t <= dt + 0.0011) noise(1.43, 0.121, 2010, 0, source(2, -4.68));
      if (
        (pattern !== 3 && (hit(t, 1.48) || hit(t, 2.24))) ||
        (pattern === 1 && hit(t, 4.65))
      )
        knock(2, -4.68, 0.81);
      if (pattern !== 2 && hit(t, 3.15))
        noise(0.76, 0.09, 3570, 0, source(2, -4.68));
    }
    const empty = emptyStops.has(level);
    if (busWindows.has(level) || empty) {
      if (!s.bus && u < -0.3 && z < -0.43 && facing(-2.19, -4.7) > 0.61)
        s.bus = 0.001;
      if (s.bus) {
        const t = (s.bus = Math.min(10, s.bus + dt));
        if (t < 9.47 && u < 0.1 && z < 0.54) {
          window.show(t, coach(), level % 2 === 0, empty);
          if (hit(t, 0.06) || hit(t, 8.94)) knock(-2.19, -4.71, 1.22, 11);
          if (!empty && hit(t, 2.31)) {
            noise(1.22, 0.24, 871, 0, source(-2.23, -4.81));
            tone(79, 1.26, 0.071, 0, source(-2.14, -4.83));
          }
          if (empty && hit(t, 4.75)) {
            const spot = source(-2.19, -4.71);
            tone(1492, 0.65, 0.044, 0, spot);
            tone(1234, 0.82, 0.045, 0.24, spot);
          }
          if (!empty && (hit(t, 4.75) || hit(t, 6.31)))
            knock(-2.19, -4.71, 0.81, 10);
        } else window.hide();
      }
    } else if (playrooms.has(level)) {
      // The ball comes through the bedroom doorway instead of spawning
      // in front of the camera. Its path ends short of the rug.
      if (
        !s.roll &&
        z < 3.93 &&
        z > 0.5 &&
        age > 0.63 &&
        facing(-1.92, 0) > 0.29
      )
        s.roll = 0.001;
      if (s.roll) {
        const t = (s.roll = Math.min(10, s.roll + dt));
        const q = S(t, 0, 2.81) - S(t, 5.27, 7.36);
        const x = -2.19 + 0.34 * q,
          b = -1.87 + 2.416 * q;
        const jump =
          Math.max(0, 0.226 * Math.sin(t * 5.7)) * Math.exp(-1.27 * t);
        toy.pose(x, b, 0.057, jump, 0.14, 15.84 * q, 0.97);
        if (hit(t, 0.55) || hit(t, 1.31) || hit(t, 5.34))
          knock(x, b, 0.95, 12, 0.26);
      }
    }
  }
  reset();
  return { clear, reset, mount, inside, leave, outside, draw: window.draw };
}
