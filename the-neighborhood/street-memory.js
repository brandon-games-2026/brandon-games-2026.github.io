import { closeCall, glassShader } from "./close-call.js?v=30";
import { homecoming } from "./homecoming.js?v=28";
import { dismissal } from "./dismissal.js?v=34";
import { wrongSide } from "./wrong-side.js?v=22";
import * as T from "./three.js";
import { lastBus } from "./last-bus.js?v=21";
import { corners, projections, underpass } from "./street-views.js?v=28";
import { longHall } from "./long-hall.js?v=21";
const { sin, cos, abs, hypot, PI: pi } = Math,
  S = T.MathUtils.smoothstep;

// Light falling through the bedroom blinds, a passing bus with no source,
// and one short power cut. All three are projected onto world surfaces.
// The controller below supplies a *fixed* origin and axis for each cue.
export const streetShader =
  glassShader +
  `
 uniform vec2 replyLight;
 uniform vec4 roadAxis,roadCue,headlamps;
 vec3 streetLight(vec3 c,vec3 p){
    vec2 r=p.xz-roadAxis.xy;
    float along=dot(r,roadAxis.zw);
    float across=dot(r,vec2(roadAxis.w,-roadAxis.z));
    if(roadCue.x>.0){
      float shade=cos(4.12*(along+.52*across+1.94*p.y));
      float slats=smoothstep(-.64,.61,shade);
      float edge=1.-smoothstep(9.,17.,abs(along-roadCue.y));
      float sun=edge*roadCue.x*(1.-smoothstep(4.,7.,p.y))*(1.-smoothstep(4.,13.,abs(across+.29*along)));
      float frame=smoothstep(.14,.43,abs(mod(across+along*.36,7.)-3.5));
      c+=(.012+1.84*c)*sun*(.43+slats*frame)*vec3(2.17,1.09,.45);
    }
    if(roadCue.z>.0){
      float u=along-roadCue.y+.38*p.y;
      float glass=smoothstep(.06,.18,abs(fract(u/2.17)-.5));
      float top=smoothstep(.0,.6,p.y+.35*abs(across));
      float strip=(1.-smoothstep(5.,6.7,abs(u)))*(1.-smoothstep(2.,3.74,p.y));
      c+=roadCue.z*strip*glass*top*vec3(.56,.84,.72)*(.15+1.67*c);
    }
    if(headlamps.w>.0){
       vec2 q=p.xz-headlamps.xy;
       vec2 axis=vec2(sin(headlamps.z),cos(headlamps.z));
       float depth=dot(q,axis);
       float lateral=abs(dot(q,vec2(axis.y,-axis.x)));
       vec2 lobe=vec2((lateral-1.)/(.38+.13*max(0.,depth)),(p.y-.49)/.7);
       float pool=smoothstep(.05,2.,depth)*(1.-smoothstep(3.,17.,depth));
       c+=vec3(1.,.8,.48)*headlamps.w*exp(-dot(lobe,lobe))*pool*(.26+2.*c);
    }
    if(replyLight.y>0.){
       float fixture=step(10.17,p.y)*smoothstep(.18,.72,max(c.r,c.g));
       float row=dot(6.*floor(p.xz/6.)+3.-roadAxis.xy,roadAxis.zw);
       float radius=mix(3.,.36,fixture);
       float wave=smoothstep(-radius,radius,mix(along,row,fixture)-replyLight.x);
       float nearFloor=1.-smoothstep(.8,3.4,length(eye-p));
       float warm=smoothstep(.055,.31,c.r-c.b)*(1.-step(2.7,p.y));
       vec3 cold=c*vec3(.064,.119,.142)*(1.-.97*fixture);
       c=mix(c,cold,replyLight.y*wave*(1.-max(nearFloor,warm)));
    }
    return c*(1.-roadCue.w*smoothstep(.65,3.7,length(p.xz-eye.xz)));
 }`;

// Distances are earliest starts. A busy street defers a scene; a time
// budget never forces the player into a specific street or direction.
const schedule = [
  [21, "passing"],
  [89, "counting"],
  [136, "ball"],
  [191, "rollcall"],
  [257, "reply"],
  [342, "hall"],
  [421, "homecoming"],
  [503, "compression"],
  [622, "engines"],
  [712, "below"],
  [826, "driver"],
  [899, "nearer"],
  [1060, "ceiling"],
  [1150, "film"],
  [1250, "morning"],
  [1400, "erasure"],
];
export function streetMemory(options) {
  const {
    voice,
    pavement,
    evening,
    noise,
    tone,
    morning,
    doors,
    tapes,
    chalk,
  } = options;
  const personal = closeCall(options);
  let sequence;
  const returned = homecoming(options);
  const school = dismissal(options);
  const strange = wrongSide(options);
  const signs = corners(options),
    project = projections(options),
    well = underpass(options);
  const coach = lastBus(options),
    hall = longHall(options);
  const axis = new T.Vector4(),
    cue = new T.Vector4(),
    lamps = new T.Vector4();
  const uniforms = {
    ...personal.uniforms,
    replyLight: chalk.replyLight,
    roadAxis: { value: axis },
    roadCue: { value: cue },
    headlamps: { value: lamps },
  };
  const streets = pavement.filter(
    ([, , w, h]) => (w === 31 && h === 4.7) || (h === 31 && w === 4.7),
  );
  const windows = { value: new T.Vector4() },
    lastPane = { value: new T.Vector3() };
  let pauseTime, nextVigil;
  // Pick a real front window on the side of a house facing the player.
  function vigil(x, z, yaw) {
    let best = Infinity;
    for (const d of doors) {
      const nx = sin(d.angle),
        nz = cos(d.angle);
      const a = d.a + 2.98 * nz,
        b = d.b - 2.98 * nx;
      const dx = x - a,
        dz = z - b,
        distance = hypot(dx, dz);
      if (distance < 6 || distance > 31 || dx * nx + dz * nz < 0.46 * distance)
        continue;
      const gaze = (dx * sin(yaw) + dz * cos(yaw)) / distance;
      const score = distance * (2 - gaze);
      if (gaze > 0.52 && score < best) {
        best = score;
        lastPane.value.set(a, b, 0);
      }
    }
    if (best === Infinity) return;
    nextVigil = Infinity;
    start("vigil", axisHere(x, z, yaw));
  }
  let meters, index, until, event, final, remembered, breathed;
  // A turn of the camera isn't a change of route. Match actual footsteps
  // on the way back down a stretch of pavement, ignoring small detours.
  const trail = [];
  let nextSample, glassUntil, cooldown;
  function retrace(x, z) {
    if (meters < nextSample) return;
    nextSample = meters + 1.5;
    const last = trail.at(-1);
    const dx = last ? x - last.x : 0,
      dz = last ? z - last.z : 0;
    if (
      meters > cooldown &&
      trail.some(
        (p) =>
          meters - p.meters > 16 &&
          hypot(p.x - x, p.z - z) < 2 &&
          dx * p.dx + dz * p.dz < -1.8,
      )
    ) {
      glassUntil = meters + 54;
      cooldown = Infinity;
    }
    trail.push({ x, z, dx, dz, meters });
    if (trail.length > 40) trail.shift();
  }
  function stop() {
    windows.value.set(0, 0, 0, 0);
    lastPane.value.z = pauseTime = 0;
    if (event?.kind === "reply") chalk.settle();
    event = null;
    cue.set(0, 0, 0, 0);
    lamps.set(0, 0, 0, 0);
    personal.hide();
    school.stop();
    returned.hide();
    strange.hide();
    coach.hide();
    hall.hide();
    project(0, 0);
    well(null, 0, 0);
  }
  function reset() {
    stop();
    strange.reset();
    signs.reset();
    trail.length = nextSample = glassUntil = 0;
    cooldown = 115;
    nextVigil = 36;
    // One pass per morning, with pairs trading places across runs.
    sequence = schedule.map((pair) => pair.slice());
    for (const [i, j] of [
      [1, 2],
      [5, 8],
      [7, 10],
    ]) {
      if (Math.random() < 0.5)
        [sequence[i][1], sequence[j][1]] = [sequence[j][1], sequence[i][1]];
    }
    breathed = false;
    meters = index = until = 0;
    final = remembered = false;
  }
  // Select a real, paved straightaway and never drive through a fence.
  function laneAt(x, z, yaw, kind) {
    const fx = -sin(yaw),
      fz = -cos(yaw);
    for (const [a, b, w] of streets) {
      const horiz = w === 31;
      const side = horiz ? z - b : x - a;
      const dot = horiz ? fx : fz;
      const sign = Math.sign(dot);
      const d = (horiz ? x - a : z - b) * sign;
      if (abs(side) > 6.94 || abs(dot) < 0.71 || d < -39 || d > -5) continue;
      if (kind === "hall" && abs(side) > 6.32) continue;
      const dx = horiz ? sign : 0,
        dz = horiz ? 0 : sign;
      return { x: a, z: b, dx, dz, angle: Math.atan2(dx, dz), start: d };
    }
  }
  function axisHere(x, z, yaw) {
    const dx = -sin(yaw),
      dz = -cos(yaw);
    return { x, z, dx, dz, angle: Math.atan2(dx, dz), start: 0 };
  }
  function start(kind, lane) {
    const { x, z, dx, dz, angle, start } = lane;
    axis.set(x, z, dx, dz);
    event = { kind, lane, t: 0, watched: 0, away: 0 };
    if (kind === "nearer") {
      const ahead = Math.min(29, start + 33);
      event.distance = ahead;
      coach.park(x + dx * ahead, z + dz * ahead, angle + pi, "315 HOME");
      coach.power(0.04);
    }
  }
  function begin(x, z, yaw) {
    if (meters < until || index >= sequence.length) return;
    // Defer lane scenes in yards instead of replaying the opening cue.
    let slot = index,
      lane;
    for (; slot < sequence.length; slot++) {
      const [at, kind] = sequence[slot];
      if (meters < at) return;
      lane = ["passing", "morning", "film", "engines"].includes(kind)
        ? axisHere(x, z, yaw)
        : laneAt(x, z, yaw, kind);
      if (lane) break;
    }
    if (!lane) return;
    const [at, kind] = sequence[slot];
    if (
      kind === "film" &&
      meters < Math.max(at, until) + 62 &&
      !doors.some((d) => {
        const a = d.a - x,
          b = d.b - z,
          range = hypot(a, b);
        return (
          range < 37 &&
          range > 8 &&
          a * lane.dx + b * lane.dz > range * 0.38 &&
          a * sin(d.angle) + b * cos(d.angle) < -6
        );
      })
    )
      return;
    if (slot !== index)
      [sequence[index], sequence[slot]] = [sequence[slot], sequence[index]];
    index++;
    start(kind, lane);
  }
  function tick(dt, x, z, yaw, step, free, busy, shoes, pitch) {
    if (!event) strange.bench(x, z, yaw, free && x > 439 && z > 395);
    if (!free || busy || event || step > 0.001 || meters < nextVigil)
      pauseTime = 0;
    else pauseTime += dt;
    if (!free) {
      if (event) {
        stop();
        until = meters + 16;
      }
      return;
    }
    meters += step;
    retrace(x, z);
    signs.tick(x, z, yaw, meters);
    const exit = x > 435 && z > 400;
    if (exit && event && event.kind !== "departure") stop();
    if (!event && exit) {
      if (
        !final &&
        x >= 458 &&
        x < 473 &&
        abs(z - 432) < 9 &&
        -sin(yaw) > 0.48
      ) {
        final = true;
        start("departure", axisHere(486, 432, 0));
        coach.park(484, 463, pi, "315 MAIN RD");
      }
    } else if (!event && !busy) {
      if (
        !breathed &&
        meters >= until &&
        (meters < glassUntil || meters > 1050)
      ) {
        breathed = true;
        start("glass", axisHere(x, z, yaw));
      } else {
        begin(x, z, yaw);
        if (!event && meters >= until && pauseTime > 3.3) {
          vigil(x, z, yaw);
          pauseTime = 2.7;
        }
      }
    }
    if (!event) return;
    const e = event,
      { kind, lane } = e;
    const t = (e.t += dt);
    const cross = (v) => t >= v && t - dt < v;
    // Only count scenes that have time to register in front of the player.
    const facing = (-sin(yaw) * lane.dx - cos(yaw) * lane.dz) * cos(pitch);
    if (t >= 1.18 && facing > 0.5) voice.witness(kind);
    if (t > 2.14 && t < 3.35 && !e.cut && !e.release && facing > 0.64) {
      if (kind === "rollcall" && pitch < 0.14 && e.rows?.length)
        voice.say("bags");
      if (kind === "hall") voice.say("hall");
      if (kind === "homecoming") voice.say("home");
      if (kind === "below" && pitch < -0.23) voice.say("below");
    }
    const sound = (a, b, len = 2.7) => evening.source(a, b, len);
    const relay = (a, b, rate = 0.76) =>
      shoes.play(10, 0.41, rate, sound(a, b), 0, 1260);
    const along = (x - lane.x) * lane.dx + (z - lane.z) * lane.dz;
    const side = (x - lane.x) * lane.dz - (z - lane.z) * lane.dx;
    const end = () => {
      stop();
      until = meters + 29;
    };
    if (["compression", "counting", "glass", "erasure"].includes(kind)) {
      if (
        personal.tick(
          e,
          dt,
          x,
          z,
          along,
          side,
          shoes,
          -sin(yaw) * lane.dx - cos(yaw) * lane.dz,
        )
      )
        end();
    } else if (kind === "reply") {
      if (chalk.answer(e, dt, step, shoes)) end();
    } else if (kind === "homecoming") {
      if (returned.tick(e, along, school.blink, shoes)) end();
    } else if (kind === "rollcall") {
      if (school.rollcall(e, dt, x, z, shoes)) end();
    } else if (kind === "driver") {
      if (school.drive(e, dt, x, z, lamps, shoes)) end();
    } else if (kind === "vigil") {
      // Lights come on from the far end of the block. The first real
      // footfall cuts them together, leaving one bedroom awake.
      if (!e.release && (step > 0.001 || t > 6.35)) e.release = t;
      const age = e.release ? t - e.release : 0;
      const pane = lastPane.value;
      windows.value.set(
        lane.x,
        lane.z,
        56 - 55 * S(e.release || t, 0, 2.58),
        1 - S(age, 0, 0.18),
      );
      pane.z = S(e.release || t, 0.42, 2.21) * (1 - S(age, 1.69, 2.04));
      if (!e.release && (cross(0.84) || cross(1.58) || cross(2.09))) {
        relay(pane.x, pane.y, 0.66 + 0.11 * t);
      }
      if (e.release && age === 0 && t > 1.1) relay(pane.x, pane.y, 0.58);
      if (e.release && age > 2.07) end();
    } else if (["ball", "engines", "ceiling"].includes(kind)) {
      if (strange.play(e, dt, x, z, yaw, step, cue, shoes)) end();
    } else if (kind === "passing") {
      // Headlights go by first. A line of empty windows washes over
      // houses on both sides, even when the player is standing still.
      const u = 31 - 13 * t;
      cue.z = S(t, 0, 0.57) * (1 - S(t, 3.54, 4.4));
      cue.y = u;
      if (cross(0.14) || cross(1.32) || cross(2.52)) {
        const out = sound(lane.x + lane.dx * u, lane.z + lane.dz * u);
        noise(1.69, 0.24, 423, 0, out);
        tone(102 - t * 9, 1.56, 0.069, 0, out);
      }
      if (cross(2.86)) relay(lane.x, lane.z, 0.55);
      if (t >= 4.45) end();
    } else if (kind === "morning") {
      // The same strip of sun as the bedroom sweeps back to the road.
      cue.x = S(t, 0, 1.51) * (1 - S(t, 5.8, 6.21));
      cue.y = 24 - 4 * t;
      if (cross(1.11)) {
        const out = sound(x + lane.dx * 7, z + lane.dz * 7);
        const coffee = morning.has("Make coffee");
        if (coffee) noise(1.68, 0.15, 1100, 0, out);
        tone(coffee ? 835 : 950, 0.19, 0.045, 0, out);
        tone(950, 0.214, 0.046, 0.19, out);
      }
      // The final sunbeam develops a picture of the bus seen earlier.
      if (tapes.has(7)) project(t, 0.81 * cue.x, 7);
      if (cross(5.83)) relay(x, z);
      if (t >= 6.22) end();
    } else if (kind === "film") {
      const power = S(t, 0, 0.83) * (1 - S(t, 6.06, 6.44));
      const cut = t > 3.45;
      project(
        t,
        power,
        !cut && tapes.has(8)
          ? 8
          : cut
            ? 1
            : tapes.has(9)
              ? 9
              : tapes.has(10)
                ? 10
                : 0,
      );
      if (cross(0.08) || cross(3.45) || cross(6.1))
        relay(x + lane.dz * 7, z - lane.dx * 7, cut ? 0.68 : 1.16);
      if (t >= 6.45) end();
    } else if (kind === "below") {
      well(lane, t, S(t, 0.1, 1.61) * (1 - S(t, 6.63, 7.91)));
      for (let i = 0; i < 5; i++)
        if (cross(4.54 + 0.29 * i)) relay(x, z, 0.86 - 0.104 * i);
      if (t > 7.92 || abs(side) > 8) end();
    } else if (kind === "hall") {
      if (!e.release && (t > 6.95 || abs(side) > 6.37 || along > 20))
        e.release = t;
      // Stand still under the reproductions and the far end goes dark.
      e.still = step < 0.001 ? (e.still || 0) + dt : 0;
      if (!e.lost && e.still > 1.35 && t > 2.77 && !e.release) {
        e.lost = t;
        relay(x + lane.dx * 9, z + lane.dz * 9, 0.66);
      }
      if (e.lost)
        cue.w = 0.92 * S(t - e.lost, 0, 1.54) * (1 - S(t - e.lost, 2.09, 2.86));
      const lift = e.release ? t - e.release : 0;
      hall.show(lane, t, lift);
      for (let j = 0; j < 5; j++)
        if (cross(0.37 + j * 0.473)) {
          const d = 29 - j * 14;
          const out = sound(lane.x + d * lane.dx, lane.z + d * lane.dz);
          noise(0.39, 0.23, 468, 0, out);
          tone(88 - j * 4, 0.57, 0.087, 0.071, out);
        }
      if (abs(side) > 6.75 || lift >= 2.2) end();
    } else if (kind === "departure") {
      // Main road only. It is already pulling away when the bench comes
      // into view, well beyond the walking line to the real stop.
      coach.bus.position.z = 463 - 9 * t;
      if (cross(2.37)) {
        const out = sound(484, 429, 3.3);
        noise(2.91, 0.43, 624, 0, out);
        tone(71, 2.48, 0.137, 0, out);
      }
      if (t >= 10 || x > 477 || z < 405) end();
    } else if (kind === "nearer") {
      const d = e.distance;
      const a = lane.x + d * lane.dx,
        b = lane.z + d * lane.dz;
      const gap = d - along - 5.35;
      coach.bus.position.set(a, 0.077, b);
      const sight =
        -((a - x) * sin(yaw) + (b - z) * cos(yaw)) /
        Math.max(1, hypot(a - x, b - z));
      if (sight > 0.75) e.watched += dt;
      if (!e.cut && e.watched > 0.65 && sight > 0.78 && gap < 15 && gap > 6.3)
        voice.say("near");
      if (sight < -0.24) e.away += dt;
      else if (sight > 0.35) e.away = 0;
      if (
        !remembered &&
        sight > 0.89 &&
        gap < 15 &&
        gap > 7 &&
        t > 0.84 &&
        !e.cut
      ) {
        tapes.remember(7);
        remembered = true;
      }
      if (cross(0.69)) {
        const out = sound(a - 5 * lane.dx, b - 5 * lane.dz);
        noise(0.91, 0.38, 1830, 0, out);
        tone(742, 0.68, 0.094, 0.24, out);
        tone(586, 0.71, 0.085, 0.59, out);
      }
      if (kind === "nearer" && cross(1.68)) {
        // A familiar bell on the opposite side invites a look back.
        evening.bell(x - 6 * lane.dx, z - 6 * lane.dz);
      }
      if (
        kind === "nearer" &&
        !e.moved &&
        e.away > 0.18 &&
        gap > 11 &&
        sight < -0.51
      ) {
        // The bus closes the gap only while entirely behind the camera.
        e.distance -= Math.min(9, gap - 7.7);
        e.moved = true;
        relay(x, z);
      }
      if (
        !e.cut &&
        (gap < 6.1 ||
          t > 9.6 ||
          e.watched > 7.62 ||
          e.away > (e.moved ? 4.25 : 2.24))
      )
        e.cut = t;
      const age = e.cut ? t - e.cut : -1;
      cue.w = 0.974 * S(age, 0, 0.21) * (1 - S(age, 0.45, 0.94));
      const power = S(t, 0.09, 0.75) * (1 - S(age, 0, 0.19));
      coach.power(power);
      lamps.set(a - lane.dx * 5.39, b - lane.dz * 5.39, lane.angle + pi, power);
      if (age >= 0.22 && coach.bus.visible) {
        coach.hide();
        relay(x, z, 0.53);
      }
      if (age > 0.96 || gap < 3.3) end();
    }
  }
  reset();
  return {
    reset,
    tick,
    uniforms,
    school,
    windows,
    lastPane,
    coach,
    get active() {
      return !!event;
    },
    get scene() {
      return event?.kind;
    },
  };
}
