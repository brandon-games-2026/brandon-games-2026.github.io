import { schoolBag } from "./home.js?v=25";
import * as T from "./three.js";
import { playBall, condensation } from "./keepsakes.js?v=22";
import { nightWindow } from "./night-window.js?v=24";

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
  const dread = { value: new T.Vector4() };
  const slamRooms = new Set([2, 5, 9, 14, 18, 22]);
  const bag = options.prop(
    -1.458,
    0.867,
    4.406,
    () => {
      schoolBag((x, y, z, ...piece) =>
        options.part(x + 4.81, y - 0.543, z - 2.47, ...piece),
      );
    },
    roomProps,
  );
  bag.rotation.y = pi / 2;
  // Two interruptions in the pool of porch light. They approach the
  // threshold one at a time, then leave it in the wrong direction.
  const spill = new T.Mesh(
    new T.PlaneGeometry(2.65, 3.79),
    new T.ShaderMaterial({
      uniforms: { bend, dread },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float bend;varying vec2 st;void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
       st=uv;gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `uniform vec4 dread;varying vec2 st;
      void main(){
        float t=dread.z,y=st.y;
        float x=(st.x-.5)/(1.+.91*y);
        float beam=(1.-smoothstep(.22-.032*y,.267+.022*y,abs(x)))*(1.-smoothstep(.05,1.,y));
        float left=smoothstep(.31,.88,t)-smoothstep(3.23,3.7,t);
        float right=smoothstep(.95,1.31,t)-smoothstep(3.52,4.03,t);
        float penumbra=.019+.041*y;
        float a=abs(x+.077+.35*(1.-left));
        float b=abs(x-.064-.35*(1.-right));
        float shadow=smoothstep(.028,.05+penumbra,min(a,b));
        float light=beam*shadow*(.33+1.8*exp(-18.*y)+.37*dread.y);
        gl_FragColor=vec4(vec3(1.,.59,.24)*light,dread.x);
      }`,
    }),
  );
  spill.rotation.x = -pi / 2;
  spill.position.set(0, 0.063, 3.025);
  roomProps.add(spill);
  function release() {
    dread.value.set(0, 0, 0, 0);
    spill.visible = false;
    if (story?.slam && !story.done) {
      current.pivot.rotation.y = current.angle + 1.54;
      story.done = true;
    }
  }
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
    release();
    bag.visible = false;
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
    release();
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
    // Wait for a turned back. The latch is visual only. Moving towards
    // the exit always opens the door before the leaf can reach the player.
    const depth = 4.98 - z,
      front = facing(0, 4.98);
    if (
      !s.slam &&
      age > 2.64 &&
      depth > 2.4 &&
      front < 0.08 &&
      (slamRooms.has(level) || (s.arrivals > 1 && s.door))
    ) {
      s.slam = 0.001;
      knock(0, 4.81, 0.67, 11, 0.44);
    }
    if (s.slam && !s.done) {
      const t = (s.slam += dt);
      if (hit(t, 0.36)) {
        knock(0, 4.77, 0.65, 10, 0.84);
        noise(0.43, 0.51, 451, 0, source(0, 4.82));
        tone(59, 0.62, 0.14);
      }
      // The sound waits for eye contact, but the player can ignore it.
      if (!s.answer && t > 0.47 && (front > 0.64 || t > 3.14 || depth < 2.77))
        s.answer = t;
      const reply = s.answer ? t - s.answer : 0;
      let rattle = 0;
      const taps = level % 2 ? [1.36, 1.59, 2.8] : [1.38, 2.21, 2.46];
      for (let i = 0; i < 3; i++) {
        const beat = taps[i];
        if (hit(reply, beat)) {
          knock(-0.41, 4.86, 0.85 - 0.11 * i, 12, 0.46 + 0.13 * i);
          tone(93 - i * 11, 0.31, 0.09, 0, source(-0.4, 4.7));
          s.prints = i + 1;
        }
        if (reply >= beat) rattle += Math.exp(-14 * (reply - beat));
      }
      if (reply > 3.9 && !s.insideKnock) {
        s.insideKnock = true;
        // Reverse the position, keeping the same rhythm just behind the listener.
        const out = source(u + sin(yaw) * 0.92, z + cos(yaw) * 0.92);
        for (const beat of taps)
          shoes.play(12, 0.49, 0.73, out, (beat - taps[0]) * 0.52, 1550);
      }
      const shut =
        S(t, 0.06, 0.37) * (1 - S(reply, 4.13, 4.63)) * S(depth, 1.66, 2.58);
      const black = S(reply, 3.69, 3.93) * (1 - S(reply, 4.46, 4.87));
      dread.value.set(shut, rattle, reply, black);
      current.pivot.rotation.y =
        current.angle + 1.54 * (1 - shut) + 0.038 * rattle * shut;
      spill.visible = shut > 0.02;
      if ((t > 0.4 && facing(-1.46, 4.4) < 0.1) || black > 0.95)
        s.leftBag = true;
      if (reply > 4.88 || depth < 1.66) release();
    }
    if (s.leftBag) bag.visible = true;
    if (s.prints) {
      for (let i = 0; i < s.prints; i++) {
        const pic = pictures[2 - i];
        pic.visible = true;
        pic.material.uniforms.frame.value = tapes.photo(
          tapes.has(9 + i) ? 9 + i : i,
        );
      }
    }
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
  return {
    dread,
    clear,
    reset,
    mount,
    relocate(door) {
      current = door;
    },
    inside,
    leave,
    outside,
    draw: window.draw,
  };
}
