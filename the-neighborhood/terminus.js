import * as T from "./three.js";
import { schoolBag } from "./home.js?v=25";
import { houseNumber } from "./lost.js?v=31";

const { PI, sin, cos, hypot } = Math;
const S = T.MathUtils.smoothstep;

// The same punched transfer is on the bench and under the alarm. The
// five punches record the optional chores, the serial the last threshold.
function transfer() {
  const paper = document.createElement("canvas");
  paper.width = 768;
  paper.height = 326;
  const c = paper.getContext("2d");
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  function punch(morning, visited) {
    const address = houseNumber(visited.at(-1) ?? 0);
    c.fillStyle = "#f1d39b";
    c.fillRect(0, 0, 768, 326);
    c.fillStyle = "#922d22";
    c.fillRect(0, 0, 176, 326);
    c.fillRect(176, 19, 592, 8);
    c.fillRect(176, 298, 592, 8);
    c.textAlign = "center";
    c.fillStyle = "#ffeac0";
    c.font = "bold 86px monospace";
    c.fillText("315", 88, 178);
    c.font = "bold 39px monospace";
    c.fillText("ROUTE", 88, 84);
    c.fillText("CHILD", 88, 251);
    c.fillStyle = "#362b1e";
    c.font = "bold 54px monospace";
    c.fillText("MAIN ROAD", 432, 86);
    c.font = "bold 88px monospace";
    c.fillText("3:15 PM", 432, 179);
    c.fillStyle = "#a03221";
    c.font = "bold 36px monospace";
    c.fillText("No. " + address, 277, 263);
    c.save();
    c.translate(731, 161);
    c.rotate(-PI / 2);
    c.font = "bold 40px monospace";
    c.fillText("ONE WAY", 0, 0);
    c.restore();
    c.fillStyle = "#382e25";
    for (let y = 0; y < 326; y += 16) c.fillRect(665, y, 3, 9);
    for (let x = 0; x < 768; x += 6) c.fillRect(x, 209, 3, 2);
    const tasks = [
      "Shower",
      "Brush teeth",
      "Get dressed",
      "Make coffee",
      "Pack lunch",
    ];
    tasks.forEach((name, i) => {
      c.beginPath();
      c.arc(410 + 53 * i, 251, 16, 0, PI * 2);
      c.lineWidth = 3;
      c.strokeStyle = "#655137";
      c.stroke();
      if (morning.has(name)) c.fill();
    });
    // A folded corner and validation tear distinguish it from the sign.
    c.fillStyle = "#d2ab70";
    c.beginPath();
    c.moveTo(768, 0);
    c.lineTo(714, 0);
    c.lineTo(768, 61);
    c.fill();
    for (const x of [0, 768]) {
      c.beginPath();
      c.arc(x, 163, 18, 0, PI * 2);
      c.fillStyle = "#40281d";
      c.fill();
    }
    map.needsUpdate = true;
  }
  return { map, punch };
}

function timetable() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const c = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  c.fillStyle = "#e1dec8";
  c.fillRect(0, 0, 512, 768);
  c.fillStyle = "#1b4646";
  c.fillRect(0, 0, 512, 193);
  c.fillStyle = "#fff9db";
  c.font = "bold 97px sans-serif";
  c.fillText("315", 34, 112);
  c.font = "bold 37px sans-serif";
  c.fillText("MAIN ROAD", 36, 167);
  c.fillStyle = "#dda342";
  c.beginPath();
  c.arc(426, 92, 42, 0, 2 * PI);
  c.fill();
  c.fillStyle = "#213d40";
  c.font = "bold 52px sans-serif";
  c.fillText("→", 400, 107);
  c.fillRect(66, 271, 9, 260);
  for (const [i, name, h] of [
    [0, "School", "8:00"],
    [1, "Main Rd", "3:15"],
    [2, "Home", "—"],
  ]) {
    const y = 279 + 126 * i;
    c.fillStyle = i === 1 ? "#ac341a" : "#173b37";
    c.beginPath();
    c.arc(70, y, 20, 0, 2 * PI);
    c.fill();
    c.font = "bold 49px sans-serif";
    c.fillText(name, 116, y + 16);
    c.font = "bold 44px monospace";
    c.fillText(h, 354, y + 14);
  }
  c.fillStyle = "#1b4646";
  c.fillRect(27, 627, 458, 109);
  c.font = "bold 43px monospace";
  c.fillStyle = "#fff2cc";
  c.textAlign = "center";
  c.fillText("LAST SERVICE", 256, 695);
  return map;
}

export function busStop(part, shadow) {
  // Coordinates relative to the entrance at (432,432). Leave the
  // old collision footprint and the approach to the seat intact.
  const metal = 0x29403c,
    bolt = 0xb99b65;
  for (const s of [-1, 1]) {
    for (const x of [39.71, 40.34]) {
      part(x, 0.36, -10 + 1.21 * s, 0.068, 0.49, 0.085, metal);
      part(x, 0.149, -10 + 1.21 * s, 0.17, 0.039, 0.19, metal);
    }
    part(40, 0.569, -10 + 1.21 * s, 1.011, 0.081, 0.083, metal);
    part(
      39.52,
      0.964,
      -10 + 1.21 * s,
      0.079,
      0.916,
      0.077,
      metal,
      "",
      "box",
      0,
      0,
      0.105,
    );
    for (const a of [39.62, 40.36])
      part(a, 0.737, -10 + 1.44 * s, 0.054, 0.263, 0.06, metal);
    part(40, 0.872, -10 + 1.44 * s, 0.889, 0.07, 0.09, metal, "", "soft");
  }
  for (let i = 0; i < 6; i++) {
    const x = 39.638 + i * 0.146;
    part(
      x,
      0.622,
      -10,
      0.134,
      0.059,
      3.06,
      i % 2 ? 0xaa6339 : 0xa46539,
      "walnut",
      "soft",
    );
    for (const j of [-1, 1])
      part(x, 0.653, -10 + j * 1.21, 0.024, 0.009, 0.024, bolt, "", "pole");
  }
  for (let i = 0; i < 5; i++) {
    const x = 39.609 - 0.016 * i,
      y = 0.736 + i * 0.143;
    part(
      x,
      y,
      -10,
      0.065,
      0.127,
      3.06,
      i % 2 ? 0xad6b39 : 0xa65d37,
      "walnut",
      "soft",
      0,
      0,
      0.105,
    );
    for (const j of [-1, 1])
      part(
        x + 0.036,
        y,
        -10 + 1.21 * j,
        0.014,
        0.025,
        0.025,
        bolt,
        "",
        "round",
      );
  }
  shadow(40, -10, 3.13, 5.7, 0.148);
  for (const s of [-1, 1]) shadow(40, -10 + 1.21 * s, 1.85, 0.71, 0.151);
  // Timetable below the enamel bus flag.
  const z = -6.43;
  part(43, 1.59, z, 0.084, 2.94, 0.084, metal, "", "pole");
  part(43, 0.246, z, 0.195, 0.245, 0.195, metal, "", "pole");
  part(43, 2.855, z, 0.108, 0.864, 0.818, 0x22497a, "", "soft");
  part(43, 1.645, z, 0.152, 1.051, 0.713, metal, "", "soft");
  for (const s of [-1, 1]) {
    part(43 + s * 0.066, 2.896, z, 0.034, 0.476, 0.491, 0xffffef, "", "soft");
    part(43 + s * 0.09, 2.979, z, 0.026, 0.194, 0.41, 0x194784);
    for (const a of [-1, 1]) {
      part(
        43 + s * 0.077,
        2.64,
        z + a * 0.164,
        0.06,
        0.115,
        0.082,
        0xffffef,
        "",
        "soft",
      );
      part(
        43 + s * 0.089,
        2.754,
        z + a * 0.166,
        0.026,
        0.052,
        0.052,
        0x194784,
        "",
        "round",
      );
    }
    part(
      43 + s * 0.079,
      1.645,
      z,
      0.648,
      0.973,
      1,
      0xffffff,
      "timetable",
      "plane",
      0,
      (s * PI) / 2,
    );
  }
}

// Condensation catches the ceiling lights. In just one pane the mist
// clears around the bag. Trace the first chalk drawing, or Evie's heart.
function glazing(bend, chalk) {
  const clock = { value: -1 };
  const smudge = { value: new T.Vector3() };
  const group = new T.Mesh(
    new T.PlaneGeometry(10.456, 1.17, 24, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, bend, smudge, handwriting: { value: chalk.ink } },
      vertexShader: `uniform float bend; varying vec2 st;
        void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);
          p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
          gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform sampler2D handwriting;uniform float clock;uniform vec3 smudge;varying vec2 st;
        float grain(vec2 p){return fract(52.982*fract(dot(floor(p),vec2(.06711,.005837))));}
        void main(){
          vec2 uv=vec2(st.x*8.,st.y);
          float trim=abs(fract(uv.x)-.5);
          if(trim>.46||abs(uv.y-.51)<.025)discard;
          float frost=smoothstep(2.66,3.72,clock);
          float damp=grain(uv*420.);
          float drip=.009*sin(66.*uv.x)+.006*sin(118.*uv.y)+.011*damp;
          float edge=smoothstep(.26,.52,max(trim,abs(uv.y-.5))+drip);
          float gap=1.-smoothstep(.22,.5,length((uv-vec2(4.27,.32))*vec2(1.22,.91))+drip);
          vec2 writing=(uv-vec2(4.70,.29))*vec2(2.88,2.67)+.5;
          vec4 ink=texture2D(handwriting,clamp(writing,.0,1.));
          float line=ink.a*smoothstep(.0,.096,clock-4.87-ink.r*1.38);
          float glint=.064*smoothstep(.74,.79,uv.y);
          vec3 haze=mix(vec3(.112,.165,.16),vec3(.36,.355,.246),edge*.63+damp*.17);
          vec3 color=mix(haze,vec3(.012,.022,.019),line)+glint;
          float mist=(.76+.182*edge)*frost*(1.-.982*gap*smoothstep(3.91,4.65,clock));
          // An interruption in the reflected light, partly hidden by
          // a mullion. Condensation clears to reveal the same empty seat.
          if(smudge.x!=0.){
            vec2 p=vec2((uv.x-4.)*smudge.x-2.,uv.y-.59);
            float stain=length((p+vec2(.137,0.))*vec2(.89,1.))+drip;
            float plume=1.-smoothstep(.17,.47,stain);
            mist*=1.-.94*smudge.z*plume;
            float offset=p.x+.045+.092*smudge.y-.23*p.y;
            float rim=length(vec2(offset,p.y*.8))+drip;
            float dim=1.-smoothstep(.068,.225,rim);
            float fold=length(vec2(.78*offset-.078,p.y+.402))+drip;
            dim=max(dim,1.-smoothstep(.144,.351,fold));
            color*=1.-dim*.74*smudge.y;
          }
          gl_FragColor=vec4(color,.056+max(mist,.88*line));}`,
    }),
  );
  group.rotation.y = -PI / 2;
  group.position.set(-1.266, 2.194, -0.012);
  return { group, clock, smudge };
}

export function terminus({
  world,
  bend,
  part,
  prop,
  mats,
  tex,
  coach,
  tapes,
  school,
  lightMaterial,
  evening,
  tone,
  noise,
  windowView,
  chalk,
}) {
  const ticket = transfer(),
    panes = glazing(bend, chalk);
  const shade = prop(
    0,
    0,
    0,
    () => {
      for (const z of [-3.3, 0, 3.3])
        part(0, 0.014, z, 5.1, 7.51, 1, 0x100f0d, "shade", "plane", -PI / 2);
    },
    coach.bus,
  );
  shade.visible = false;
  const slip = new T.MeshBasicMaterial({ map: ticket.map });
  slip.defines = { KEEP_LIGHT: 1 };
  slip.onBeforeCompile = lightMaterial;
  mats.transfer = slip;
  const paper = prop(
    472.07,
    0.658,
    421.37,
    () => {
      part(
        0,
        0,
        0,
        0.302,
        0.128,
        1,
        0xfce6c3,
        "transfer",
        "plane",
        -PI / 2,
        0,
        1.39,
      );
    },
    world,
  );
  let time = 0,
    slide = 0;
  let noticed = -1;
  let started = false,
    gap = 0,
    shot = false,
    quiet = -1,
    near = false;
  function reset() {
    noticed = -1;
    panes.smudge.value.set(0, 0, 0);
    evidence = bag = null;
    if (print) print.map = tex.still0;
    shade.visible = false;
    panes.group.removeFromParent();
    coach.hide();
    windowView.hide();
    windowView.glass.removeFromParent();
    paper.visible = started = shot = near = false;
    quiet = -1;
    gap = time = slide = 0;
    if (mats.late) mats.late.map = tex.late;
    if (mats.homeNote) mats.homeNote.map = tex.homeNote;
  }
  function approach(dt, x, z, yaw, free, morning, visited) {
    const close = hypot(x - 472, z - 422) < 27;
    paper.visible = close;
    if (!close) {
      near = false;
      return;
    }
    if (!near) {
      near = true;
      ticket.punch(morning, visited);
    }
    const d = hypot(x - 472, z - 422);
    const facing = (x - 472) * sin(yaw) + (z - 422) * cos(yaw);
    if (free && d < 4.6 && (facing > 0.52 * d || d < 1.75) && !started) {
      started = true;
      // A mechanical punch behind the bench, followed by a torn stub.
      const out = evening.source(471.75, 421.35);
      noise(0.086, 0.26, 414, 0, out);
      noise(0.11, 0.18, 1397, 0.083, out);
      noise(0.32, 0.12, 3300, 0.27, out);
      noise(0.47, 0.21, 880, 0.48, out);
    }
    if (started) slide = Math.min(slide + dt, 1.28);
  }
  function sit(dt, elapsed, yaw, pitch, shoes) {
    const front = -sin(yaw) * cos(pitch) > 0.54;
    // Looking away buys a little time without trapping anyone on the bench.
    if (elapsed - gap > 5.28 && !front && gap < 0.94) gap += dt;
    const t = elapsed - gap,
      hit = (k) => time < k && t >= k;
    if (!panes.group.parent) {
      coach.park(476.84, 390, 0, "315  HOME");
      coach.bus.add(panes.group);
      shade.visible = true;
    }
    const a = Math.min(1, t / 3.53);
    coach.bus.position.z = 422.1 - 32 * (1 - a) ** 2;
    panes.clock.value = t;
    const patch = panes.smudge.value;
    // Commit to one side of the bus. The patch never follows a turn.
    if (t >= 3.96 && noticed < 0 && !patch.x) {
      patch.x = cos(yaw) > 0 ? 1 : -1;
    }
    if (patch.x) {
      const dz = 0.088 + 2.29 * patch.x;
      const dx =
        3.414 + bend.value * (sin(0.045 * (422 + dz)) - sin(0.045 * 422));
      const depth =
        dz + bend.value * (sin(0.045 * 475.574) - sin(0.045 * 472.16));
      const aim =
        (-cos(pitch) * (dx * sin(yaw) + depth * cos(yaw)) + sin(pitch)) /
        hypot(dx, depth, 1);
      if (noticed < 0 && (aim > 0.94 || t >= 5.13)) noticed = t;
      const retreat = noticed < 0 ? 0 : t - noticed;
      patch.y = S(t, 3.96, 4.54) * (1 - S(retreat, 0, 0.18));
      patch.z = S(retreat, 0, 0.47) * (1 - S(retreat, 1.52, 2.75));
      if (retreat > 2.75) patch.x = 0;
    }
    // Lose the lights once, just long enough for the seat beside you
    // to empty. The same bag is now inside the bus. No door ever opens.
    const dip = S(t, 3.39, 3.59) * (1 - S(t, 3.79, 4.12));
    coach.power(1 - 0.985 * dip - 0.76 * S(t, 3.8, 4.19));
    const out = (z = 422) => evening.source(476.1, z, 3);
    if (hit(0.85)) {
      noise(2.28, 0.28, 384, 0, out(412));
      tone(73, 1.77, 0.097, 0, out(412));
    }
    if (hit(2.69)) {
      noise(1.06, 0.29, 1540, 0, out(425));
      shoes.play(11, 0.36, 0.64, out(425), 0.31, 1380);
    }
    if (hit(3.55)) shoes.play(10, 0.46, 0.76, out(), 0, 1940);
    if (hit(4.42) || hit(4.77) || hit(5.59)) {
      shoes.play(12, 0.54, 0.87, out(), 0, 1040);
      tone(88, 0.3, 0.086, 0, out());
    }
    if (!shot && t > 6.46 && (front || t > 7.33)) {
      shot = true;
      tapes.remember(15);
    }
    school.blink.value = dip;
    time = t;
    return t > 8.9;
  }
  const stand = new T.Vector3(-2.565, 0.902, -3.945);
  const rest = new T.Quaternion().setFromEuler(
    new T.Euler(-0.24, -0.94, 0, "YXZ"),
  );
  const target = new T.Vector3(),
    tilt = new T.Quaternion(),
    euler = new T.Euler();
  let print,
    bag,
    exposure = -1;
  // Hold the photograph up to read the fare. A single new exposure
  // is made from the existing game frame, including the hand holding it.
  function inspect(value, from) {
    const p = S(value, 0, 1);
    const [, , yaw, pitch] = from;
    tilt.setFromEuler(euler.set(pitch, yaw, 0, "YXZ"));
    target.set(-0.007, -0.022, -0.403).applyQuaternion(tilt);
    target.x += from[0] - evidence.parent.position.x;
    target.y += from[4] - evidence.parent.position.y + 0.103 * sin(p * PI);
    target.z += from[1] - evidence.parent.position.z;
    evidence.position.lerpVectors(stand, target, p);
    evidence.quaternion.slerpQuaternions(rest, tilt, p);
    if (value < 0.99 && exposure >= 0 && exposure < 0.46) exposure = -1;
    if (value >= 0.999 && exposure < 0) exposure = 0;
  }
  function expose(dt, shoes) {
    if (exposure < 0 || exposure > 1.22) return;
    exposure += dt;
    if (exposure >= 0.46 && exposure - dt < 0.46) {
      tapes.remember(16);
      shoes.play(10, 0.46, 1.45, undefined, 0, 2900);
    }
    if (exposure >= 0.48 && tapes.has(16)) {
      print.map = tapes.photo(16);
      print.color.setScalar(0.08 + S(exposure, 0.52, 1.2));
    }
  }
  function bedroom(room) {
    shade.visible = false;
    panes.group.removeFromParent();
    coach.hide();
    paper.visible = false;
    // The print uses only the last rendered game view from this run.
    print = mats.farePhoto ??= new T.MeshBasicMaterial({ map: tex.still0 });
    print.onBeforeCompile = lightMaterial;
    print.defines = { KEEP_LIGHT: 1 };
    exposure = -1;
    print.color.setScalar(1);
    print.map = tapes.photo(tapes.has(15) ? 15 : 2);
    const card = prop(
      -2.565,
      0.902,
      -3.945,
      () => {
        part(0, 0, 0.011, 0.299, 0.248, 1, 0xeeddbb, "lit", "plane");
        part(0, 0.025, 0.012, 0.278, 0.157, 1, 0xffffff, "farePhoto", "plane");
        part(
          0,
          -0.088,
          0.013,
          0.241,
          0.102,
          1,
          0xffffff,
          "transfer",
          "plane",
          0,
          0,
          -0.076,
        );
      },
      room,
    );
    card.rotation.set(-0.24, -0.94, 0, "YXZ");
    card.visible = false;
    evidence = card;
    // It has already made the return trip when the player opens their eyes.
    bag = new T.Group();
    bag.position.set(-4.738, 0.828, -2.848);
    bag.rotation.set(0, 0.52, -0.08, "YXZ");
    prop(4.81, -0.543, -2.47, () => schoolBag(part), bag);

    room.add(bag);
    room.add(windowView.glass);
    // The first moment is indistinguishable from waking for work.
    mats.late.map = tex.time;
    mats.homeNote.map = tex.pickup;
    school.blink.value = 0;
  }
  let evidence;
  function silence() {
    quiet = 0;
    mats.late.map = tex.late;
    mats.homeNote.map = tex.seatNote;
    noise(0.096, 0.19, 1250);
  }
  function wake(dt, t, yaw, pitch, shoes) {
    const away = cos(yaw + 0.888) * cos(pitch) < 0.28;
    const before = quiet;
    if (quiet >= 0) quiet += dt;
    const crossed = (k) => quiet >= k && before < k;

    if (quiet < 0) return;
    // The same three taps, now on the bedroom side of the glass.
    for (const beat of [0.31, 0.66, 1.48])
      if (crossed(beat))
        shoes.play(12, 0.41 + beat * 0.15, 0.87, undefined, 0, 1040);
    if (crossed(1.52)) shoes.play(11, 0.42, 1.31, undefined, 0, 1690);
    expose(dt, shoes);
    if (crossed(3.52)) {
      const p = bag.getWorldPosition(target);
      const out = evening.source(p.x, p.z);
      noise(0.47, 0.19, 2100, 0, out);
      shoes.play(10, 0.46, 0.78, out, 0.31, 1380);
    }
    if (quiet > 1.52) windowView.terminus(quiet - 1.52, coach);
    if (crossed(2.76)) noise(1.16, 0.16, 508);

    if (!evidence.visible && quiet > 3.06 && (away || quiet > 4.23)) {
      evidence.visible = true;
      noise(0.092, 0.29, 414);
      noise(0.11, 0.15, 1397, 0.083);
    }
  }
  reset();
  return {
    reset,
    approach,
    bedroom,
    sit,
    silence,
    wake,
    inspect,
    get photo() {
      return evidence?.visible ? evidence : null;
    },
    get slide() {
      return S(slide, 0.35, 1.12);
    },
    get near() {
      return near;
    },
    get boarded() {
      return time >= 3.68;
    },
    get ringing() {
      return time >= 7.89;
    },
    get stopped() {
      return quiet >= 0;
    },
    get canClose() {
      return quiet >= 4.3;
    },
    get dim() {
      return S(quiet, 1.57, 2.67);
    },
  };
}

export function stopSign(mats, lightMaterial) {
  const m = new T.MeshBasicMaterial({ map: timetable() });
  m.defines = { KEEP_LIGHT: 1 };
  m.onBeforeCompile = lightMaterial;
  mats.timetable = m;
}
