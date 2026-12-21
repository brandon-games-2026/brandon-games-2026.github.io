import * as T from "./three.js";
const { sin, cos, PI, hypot, abs } = Math;
const S = T.MathUtils.smoothstep;

// Warm enamel numbers, legible from both the walk and the house. A single
// atlas keeps the plaques independent of the street's shifting name plates.
export const houseNumber = (id) => (id === 0 ? 315 : 101 + ((id * 37) % 617));
function paper(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return [t, c.getContext("2d")];
}
function plate(g, id, x, y) {
  g.fillStyle = "#231f1b";
  g.fillRect(x, y, 256, 112);
  g.fillStyle = "#e9c78b";
  g.fillRect(x + 5, y + 5, 246, 102);
  g.fillStyle = "#253639";
  g.fillRect(x + 10, y + 10, 236, 92);
  g.fillStyle = "#ffe4ae";
  g.font = "bold 86px Georgia,serif";
  g.textAlign = "center";
  g.fillText(houseNumber(id), x + 128, y + 85);
  for (const u of [24, 232]) {
    g.beginPath();
    g.arc(x + u, y + 56, 5, 0, 2 * PI);
    g.fill();
  }
}
const project = `
 uniform float bend;varying vec2 st;varying float d;
 void emit(vec4 p){
   d=distance(cameraPosition,p.xyz);
   p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
   gl_Position=projectionMatrix*viewMatrix*p;
 }`;
function plates(world, bend, doors, ids) {
  const [atlas, g] = paper(1024, 672);
  const geo = new T.PlaneGeometry(0.447, 0.196);
  const mesh = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { atlas: { value: atlas }, bend },
      vertexShader:
        project +
        `void main(){
     float row=floor(float(gl_InstanceID)/2.);
     st=(vec2(mod(row,4.),5.-floor(row/4.))+.008+.984*uv)/vec2(4.,6.);
     emit(modelMatrix*instanceMatrix*vec4(position,1.));
   }`,
      fragmentShader: `uniform sampler2D atlas;varying vec2 st;varying float d;
    void main(){
      vec3 c=texture2D(atlas,st).rgb;
      gl_FragColor=vec4(c*(.9-.87*smoothstep(4.,21.,d)),1.);
    }`,
    }),
    ids.length * 2,
  );
  const m = new T.Matrix4(),
    mailScale = new T.Vector3(0.73, 0.73, 1);
  ids.forEach((id, i) => {
    plate(g, id, (i % 4) * 256, Math.floor(i / 4) * 112);
    const { a, b, angle } = doors[id],
      dx = sin(angle),
      dz = cos(angle);
    // The first is attached to the facade beside the knob. The other
    // faces the porch from the back of the letter box.
    mesh.setMatrixAt(
      i * 2,
      m
        .makeRotationY(angle)
        .setPosition(
          a + 1.015 * dz + 0.039 * dx,
          1.64,
          b - 1.015 * dx + 0.039 * dz,
        ),
    );
    mesh.setMatrixAt(
      i * 2 + 1,
      m
        .makeRotationY(angle + PI)
        .scale(mailScale)
        .setPosition(
          a + 1.9 * dz + 7.713 * dx,
          1.16,
          b - 1.9 * dx + 7.713 * dz,
        ),
    );
  });
  world.add(mesh);
  const copy = new T.InstancedMesh(geo, mesh.material, 1);
  copy.setMatrixAt(0, m.identity().setPosition(1.015, 1.64, 0.039));
  return copy;
}

function posters({ world, doors, unlocked, bend, tapes, pos, pavement, tex }) {
  const [map, g] = paper(512, 704);
  const photo = { value: tex.still0 },
    time = { value: 0 };
  const geometry = new T.PlaneGeometry(1, 1, 6, 8);
  const material = new T.ShaderMaterial({
    uniforms: { map: { value: map }, photo, time, bend },
    vertexShader:
      project +
      `
    uniform float time;
    void main(){
      vec3 p=position;
      st=uv;
      #ifdef USE_INSTANCING
        p.z+=.085*p.x*p.x+.026*(1.-st.y)*sin(3.71*time+5.*st.x+instanceMatrix[3].x);
        emit(instanceMatrix*vec4(p,1.));
      #else
        emit(modelMatrix*vec4(p,1.));
      #endif
    }`,
    fragmentShader: `uniform sampler2D map,photo;varying vec2 st;varying float d;
     void main(){
       vec3 c=texture2D(map,st).rgb;
       vec2 q=(st-vec2(.5,.594))*vec2(1.15,2.54);
       if(max(abs(q.x),abs(q.y))<.5){
         vec3 raw=texture2D(photo,.5+q*vec2(.88,1.)).rgb;
         float ink=dot(raw,vec3(.28,.61,.11));
         float dots=sin(st.x*624.)*cos(st.y*758.);
         c=c*(.05+1.48*pow(ink,.69)+.025*dots);
       }
       c*=.54+.18*st.y;
       gl_FragColor=vec4(mix(c,vec3(.013,.019,.018),smoothstep(5.,29.,d)),1.);
     }`,
  });
  let pageKey = "";
  function print(origin, destination, found, reading = false) {
    const label = origin + "-" + destination + "-" + found + "-" + reading;
    if (label === pageKey) return;
    pageKey = label;
    const red = "#842e1e",
      black = "#221e17";
    g.fillStyle = "#e8dfbd";
    g.fillRect(0, 0, 512, 704);
    g.fillStyle = "#45240f12";
    for (let i = 0; i < 12000; i++)
      g.fillRect((i * 751) % 512, (i * i * 73 + i * 219) % 704, 2, 2);
    g.strokeStyle = black;
    g.lineWidth = 3;
    g.strokeRect(18, 16, 476, 667);
    g.textAlign = "center";
    g.fillStyle = red;
    g.font = "900 99px sans-serif";
    g.fillText("MISSING", 256, 113, 447);
    g.strokeRect(31, 144, 450, 282);
    g.fillStyle = black;
    g.font = "bold 32px sans-serif";
    g.fillText(
      reading
        ? "LAST SEEN READING"
        : origin
          ? "LAST SEEN ENTERING"
          : "LAST SEEN LEAVING",
      256,
      473,
    );
    g.font = "bold 72px Georgia,serif";
    g.fillText(
      reading ? "THIS NOTICE" : "No. " + houseNumber(origin),
      256,
      550,
      440,
    );
    g.strokeStyle = red;
    if (found) {
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(103, 558);
      g.lineTo(414, 501);
      g.stroke();
    }
    g.save();
    g.translate(256, 619);
    g.rotate(-0.052);
    g.fillStyle = red;
    g.font = "54px Hand,cursive";
    g.fillText(
      reading
        ? "I was behind you."
        : found
          ? "Still inside " + houseNumber(destination) + "."
          : origin
            ? "I saw you go in."
            : "You forgot me.",
      0,
      0,
      440,
    );
    g.restore();
    g.fillStyle = black;
    g.font = "bold 20px monospace";
    g.fillText("WAKEFIELD   •   3:15 PM", 256, 667);
    for (const x of [46, 394]) {
      g.fillStyle = "#b59a64ad";
      g.fillRect(x, 0, 73, 35);
      g.fillStyle = "#f2e3c785";
      g.fillRect(x + 4, 9, 63, 5);
    }
    map.needsUpdate = true;
  }
  // Attach paper to the actual standards, including the main road.
  const poles = [];
  for (let i = 0; i < 49; i++) {
    const [x, z] = pos(i);
    if (i % 4 === 0) poles.push([x + 5.4, z + 5.4, -PI * 0.75, 1.74]);
  }
  let block = 0;
  for (const [a, b, w, h] of pavement) {
    if ((w === 4.7 || h === 4.7) && block++ % 5 !== 2) continue;
    if (w === 31 && h === 4.7)
      poles.push(
        [a - 8, b - 7.26, 0.45, 1.6],
        [a + 11, b + 7.26, PI + 0.45, 1.6],
      );
    if (h === 31 && w === 4.7)
      poles.push(
        [a + 7.26, b - 8, -PI / 2 + 0.45, 1.6],
        [a - 7.26, b + 11, PI / 2 + 0.45, 1.6],
      );
  }
  poles.push([475, 424, -PI / 2, 1.64]);
  // At each unlocked property the same paper hangs from the porch post.
  for (const id of unlocked) {
    const { a, b, angle } = doors[id];
    poles.push([
      a - 1.4 * cos(angle) + 1.68 * sin(angle),
      b + 1.4 * sin(angle) + 1.68 * cos(angle),
      angle,
      1.56,
    ]);
  }
  const street = new T.InstancedMesh(geometry, material, poles.length);
  const stamp = new T.Object3D(),
    stamps = [];
  for (const [i, [x, z, a, y]] of poles.entries()) {
    stamp.rotation.set(0, a, 0.037 * sin(i * 31), "YXZ");
    stamp.position.set(x + 0.113 * sin(a), y, z + 0.113 * cos(a));
    stamp.scale.set(0.369, 0.507, 1);
    stamp.updateMatrix();
    stamps.push(stamp.matrix.clone());
  }
  street.frustumCulled = false;
  let lastX = Infinity,
    lastZ = Infinity;
  function nearby(x, z) {
    if (hypot(x - lastX, z - lastZ) < 7) return;
    lastX = x;
    lastZ = z;
    street.count = 0;
    for (const m of stamps) {
      if (hypot(x - m.elements[12], z - m.elements[14]) < 42)
        street.setMatrixAt(street.count++, m);
    }
    street.instanceMatrix.needsUpdate = true;
  }
  world.add(street);
  const kitchen = new T.Mesh(geometry, material);
  kitchen.position.set(1.686, 1.554, 3.666);
  kitchen.rotation.set(0, PI, -0.035, "YXZ");
  kitchen.scale.set(0.624, 0.858, 1);
  const frames = [0, 1, 2].map((i) => {
    const sheet = new T.Mesh(geometry, material);
    sheet.position.set(-3.2 + i * 0.78, 1.846, 4.632);
    sheet.rotation.y = PI;
    sheet.scale.set(0.5, 0.7, 1);
    return sheet;
  });
  const inside = new T.Group();
  inside.add(kitchen, ...frames);
  let latest = 0,
    shown = 0,
    edition = 0,
    reader = null,
    printed = false;
  // Hold the old edition until the paper is out of sight. The photo on
  // the new one is the actual view the player had while reading it.
  function read(dt, x, z, yaw, pitch) {
    if (printed) return;
    const dx = -sin(yaw),
      dz = -cos(yaw);
    if (!reader) {
      if (abs(pitch) > 0.58) return;
      const m = street.instanceMatrix.array;
      for (let i = 0; i < street.count * 16; i += 16) {
        const a = m[i + 12] - x,
          b = m[i + 14] - z,
          r = hypot(a, b);
        if (
          r > 0.52 &&
          r < 3.6 &&
          a * dx + b * dz > r * 0.944 &&
          a * m[i + 8] + b * m[i + 10] < -r * 0.54
        ) {
          reader = { a: m[i + 12], b: m[i + 14], age: 0 };
          break;
        }
      }
    }
    if (!reader) return;
    const a = reader.a - x,
      b = reader.b - z,
      r = hypot(a, b),
      dot = (a * dx + b * dz) / Math.max(0.01, r);
    if (reader.age < 0.42) {
      if (r > 3.8 || dot < 0.93 || abs(pitch) > 0.58) {
        reader = null;
        return;
      }
      reader.age += dt;
      if (reader.age >= 0.42) tapes.remember(12);
    } else if (dot < -0.12 || r > 8) {
      if (tapes.has(12)) {
        printed = true;
        print(0, 0, false, true);
      }
      reader = null;
    }
  }
  function reset() {
    inside.removeFromParent();
    inside.visible = street.visible = false;
    reader = null;
    printed = false;
    time.value = latest = shown = edition = 0;
    photo.value = tex.still0;
    print(0, 0, false);
  }
  function tick(dt, enabled, x, z, yaw, pitch) {
    street.visible = enabled;
    if (!enabled) return;
    nearby(x, z);
    time.value += dt;
    read(dt, x, z, yaw, pitch);
    photo.value = tapes.photo(
      printed
        ? 12
        : latest && tapes.has(8)
          ? 8
          : tapes.has(11)
            ? 11
            : tapes.has(10)
              ? 10
              : 0,
    );
  }
  function attach(room) {
    inside.removeFromParent();
    room.add(inside);
    inside.visible = false;
    shown = edition = 0;
    for (const f of frames) f.visible = false;
  }
  function change(origin, destination) {
    reader = null;
    printed = false;
    latest = origin;
    inside.visible = true;
    photo.value = tapes.has(2) ? tapes.approach(2) : tapes.photo(0);
    print(origin, destination, false);
  }
  function returnLook(dt, u, v, angle, entry, exit, knock) {
    if (!inside.visible) return;
    const front =
      -((-2.42 - u) * sin(angle) + (-0.34 - v) * cos(angle)) /
      Math.max(0.1, hypot(2.42 + u, 0.34 + v));
    if (front > 0.54) shown += dt;
    if (!edition && shown > 0.26 && front < -0.15) {
      edition = 1;
      for (const f of frames) f.visible = true;
      print(entry, exit, true);
      knock();
    }
  }
  function left(entry, exit) {
    inside.visible = false;
    print(entry, exit, true);
  }
  reset();
  return {
    detach: () => inside.removeFromParent(),
    reset,
    attach,
    tick,
    change,
    returnLook,
    left,
  };
}

export function lost(options) {
  const { doors, unlocked } = options;
  const homePlate = plates(options.world, options.bend, doors, [
    0,
    ...unlocked,
  ]);
  const postersAt = posters(options),
    used = new Set(),
    fade = { value: 0 };
  const shifts = new Set([1, 4, 7, 10, 13, 16, 19, 21, 23]);
  let exit = null;
  function pick(id, level) {
    const home = doors[id],
      choices = [];
    for (const other of unlocked) {
      const d = doors[other],
        range = hypot(d.a - home.a, d.b - home.b);
      if (range < 70 || range > 219) continue;
      const parallel = abs(cos(d.angle - home.angle)) > 0.9;
      choices.push({
        other,
        cost:
          abs(range - 131) + (parallel ? 36 : 0) + (used.has(other) ? 24 : 0),
      });
    }
    choices.sort((a, b) => a.cost - b.cost);
    return choices[(level + id) % Math.min(3, choices.length)]?.other;
  }
  function reset() {
    used.clear();
    exit = null;
    fade.value = 0;
    postersAt.reset();
  }
  function attach(room, id, level) {
    const target = shifts.has(level) && !used.has(id) ? pick(id, level) : null;
    exit = { id, target, level, age: 0, shift: null, moved: false };
    postersAt.attach(room);
  }
  function clear() {
    postersAt.detach();
    exit = null;
    fade.value = 0;
  }
  function inside(dt, u, v, angle, move, knock) {
    if (!exit?.target) return;
    const e = exit;
    if (e.moved) {
      if (e.level === 13)
        postersAt.returnLook(dt, u, v, angle, e.id, e.target, knock);
      return;
    }
    e.age += dt;
    // Never pull someone through a door they're still standing in.
    // Only a real visit, with the threshold out of sight, can arm it.
    if (
      e.shift === null &&
      e.age > 1.21 &&
      v < -2.32 &&
      u * sin(angle) + v * cos(angle) < -0.24 * hypot(u, v)
    ) {
      e.shift = 0;
      if (e.level === 1) knock();
    }
    if (e.shift === null) return;
    e.shift += dt;
    if (v > -1.42) {
      e.shift = null;
      fade.value = 0;
      return;
    }
    // Only the first switch announces itself. Later switches are
    // hidden behind the player. Abort if they turn to watch the street.
    if (
      e.level !== 1 &&
      u * sin(angle) + v * cos(angle) > -0.17 * hypot(u, v)
    ) {
      e.shift = null;
      return;
    }
    if (e.level === 1) fade.value = S(e.shift, 0.065, 0.26);
    if (e.shift >= 0.28) {
      move(e.target);
      e.moved = true;
      used.add(e.id);
      postersAt.change(e.id, e.target);
    }
  }
  function tick(dt, enabled, x, z, yaw, pitch) {
    if (exit?.moved && fade.value) {
      exit.shift += dt;
      fade.value = 1 - S(exit.shift, 0.38, 0.82);
    }
    postersAt.tick(dt, enabled, x, z, yaw, pitch);
  }
  function left() {
    if (exit?.moved) postersAt.left(exit.id, exit.target);
  }
  return { homePlate, reset, attach, clear, inside, left, tick, fade };
}
