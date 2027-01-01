import { bringClose } from "./morning.js?v=24";
import * as T from "./three.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const smooth = (t) => T.MathUtils.smoothstep(t, 0, 1);
const up = V(0, 1, 0);

// The WebXR generic hand has 25 independent joint transforms in model space.
// Rebuild them as finger chains in wrist space, with the palm facing down.
async function loadRig() {
  const res = await fetch(new URL("./right.glb", import.meta.url));
  if (!res.ok) throw Error("Hand asset unavailable");
  const bytes = await res.arrayBuffer(),
    header = new DataView(bytes);
  const size = header.getUint32(12, true);
  const gltf = JSON.parse(
    new TextDecoder().decode(new Uint8Array(bytes, 20, size)),
  );
  const prim = gltf.meshes[0].primitives[0];
  function attribute(index) {
    const a = gltf.accessors[index],
      view = gltf.bufferViews[a.bufferView];
    const type = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[
      a.componentType
    ];
    const count = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    return new T.BufferAttribute(
      new type(
        bytes,
        28 + size + view.byteOffset + (a.byteOffset || 0),
        a.count * count,
      ),
      count,
    );
  }
  const joints = gltf.skins[0].joints.map((i) => gltf.nodes[i].translation);
  const origin = V(...joints[0]);
  const geo = new T.BufferGeometry();
  geo.setIndex(attribute(prim.indices));
  for (const [key, name] of Object.entries({
    POSITION: "position",
    NORMAL: "normal",
    JOINTS_0: "skinIndex",
    WEIGHTS_0: "skinWeight",
  })) {
    geo.setAttribute(name, attribute(prim.attributes[key]));
  }
  geo.translate(-origin.x, -origin.y, -origin.z);
  geo.applyMatrix4(
    new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1),
  );
  const pos = geo.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const t = smooth((-pos.getZ(i) - 0.06) / 0.118);
    const c = new T.Color(0xc88d69).lerp(new T.Color(0xd88d71), t);
    c.multiplyScalar(0.82 + 0.18 * smooth((pos.getY(i) + 0.025) * 32));
    colors.push(c.r, c.g, c.b);
    // Extend the open edge of the wrist into the cuff. Blend its last few
    // rows to a forearm bone so flexion doesn't split the skin at the seam.
    if (pos.getZ(i) > 0) {
      const blend = smooth(pos.getZ(i) / 0.009);
      geo.attributes.skinIndex.setXYZW(i, 0, joints.length, 0, 0);
      geo.attributes.skinWeight.setXYZW(i, 1 - blend, blend, 0, 0);
    }
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const points = joints.map((j) => {
    const p = V(...j).sub(origin);
    return V(p.z, p.x, p.y);
  });
  const skin = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 14,
    specular: 0x211812,
    emissive: 0x241711,
  });
  return function createHand(left) {
    const mesh = new T.SkinnedMesh(geo, skin);
    const bones = points.map(() => new T.Bone());
    bones.forEach((b, i) => {
      const parent = i === 1 || i % 5 === 0 ? 0 : i - 1;
      b.position.copy(points[i]).sub(points[parent]);
      (i ? bones[parent] : mesh).add(b);
    });
    const forearm = new T.Bone();
    mesh.add(forearm);
    bones.push(forearm);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));
    mesh.frustumCulled = false;
    const wrist = new T.Group();
    wrist.add(mesh);
    const arm = new T.Group();
    // Keep the cuff slightly over the wrist seam through pronation and flexion.
    function band(r0, r1, a, b, c, rough = 0.91) {
      const geo = new T.CylinderGeometry(r1, r0, b - a, 24, 1);
      const mat = new T.MeshStandardMaterial({ color: c, roughness: rough });
      const m = new T.Mesh(geo, mat);
      m.position.y = (a + b) * 0.5 + 0.028;
      arm.add(m);
    }

    band(0.048, 0.053, 0.014, 0.085, 0x344651);
    band(0.049, 0.049, 0.014, 0.019, 0x54616a);
    band(0.054, 0.055, 0.072, 0.081, 0x192b36);
    band(0.055, 0.064, 0.08, 0.105, 0x344551);
    band(0.064, 0.061, 0.105, 0.128, 0x2e404c);
    band(0.061, 0.073, 0.128, 0.274, 0x374955);
    band(0.062, 0.063, 0.13, 0.137, 0x41535e);
    band(0.073, 0.074, 0.273, 0.293, 0x374955);
    const group = new T.Group();
    const upper = new T.Mesh(
      new T.CylinderGeometry(0.092, 0.071, 1, 16),
      arm.children[5].material,
    );
    const joint = new T.Mesh(
      new T.SphereGeometry(0.073, 16, 12),
      upper.material,
    );
    group.add(wrist, arm, joint, upper);
    group.visible = false;
    // Curl incrementally from the base knuckle to the fingertip.
    function pose(kind, close) {
      for (let i = 0; i < 4; i++) {
        const k = 6 + i * 5;
        let f =
          kind === "point"
            ? i === 0
              ? 0.12
              : 0.72 + i * 0.09
            : kind === "pinch"
              ? i === 0
                ? 0.69
                : 0.78 + i * 0.07
              : kind === "wheel"
                ? 1.16
                : kind === "handle"
                  ? 0.95
                  : 1.03;
        f = 0.14 + (f - 0.14) * close;
        bones[k].rotation.set(-f * 0.85, (i - 1.5) * (0.07 + f * 0.017), 0);
        bones[k + 1].rotation.x = -1.21 * f;
        bones[k + 2].rotation.x = -0.72 * f;
      }
      bones[1].rotation.set(
        -0.17 * close,
        -(kind === "point" ? 0.39 : 0.86) * close,
        0.23 * close,
      );
      bones[2].rotation.set(0.26 * close, -0.31 * close, 0.26 * close);
      bones[3].rotation.y = -0.28 * close;
    }
    function show(target, elbow, q, kind, close, scale) {
      group.visible = true;
      wrist.position.set(0, 0, 0);
      wrist.quaternion.copy(q);
      wrist.scale.set(left ? -scale : scale, scale, scale);
      pose(kind, close);
      wrist.updateMatrixWorld(true);
      const finger = (n) => bones[n].getWorldPosition(V());
      let contact;
      if (kind === "point")
        contact = finger(9).addScaledVector(
          V(0, -0.006, -0.006).applyQuaternion(q),
          scale,
        );
      else if (kind === "pinch") contact = finger(9).lerp(finger(4), 0.5);
      else
        contact = V(0, -0.05, -0.107).multiplyScalar(scale).applyQuaternion(q);
      wrist.position.copy(target).sub(contact);
      arm.position.copy(wrist.position);
      const axis = elbow.clone().sub(wrist.position);
      arm.scale.set(0.89 * scale, scale, 0.89 * scale);
      arm.quaternion.setFromUnitVectors(up, axis.normalize());
      // Bend at the elbow instead of extending the cuff into a long tube.
      const radius = (bare[0].visible ? 0.76 : 1) * scale;
      joint.scale.setScalar(0.9 * radius);
      joint.position.copy(wrist.position).addScaledVector(axis, 0.315 * scale);
      const shoulder = elbow.clone().sub(joint.position);
      shoulder.y -= 0.075;
      shoulder.x *= 0.63;
      shoulder.z *= 0.63;
      const length = Math.max(0.37, shoulder.length() + 0.14);
      shoulder.normalize();
      upper.position
        .copy(joint.position)
        .addScaledVector(shoulder, length * 0.5);
      upper.scale.set(0.9 * radius, length, 0.9 * radius);
      upper.quaternion.setFromUnitVectors(up, shoulder);
      const local = axis.applyQuaternion(q.clone().invert());
      if (left) local.x *= -1;
      forearm.position.copy(local).multiplyScalar(0.045);
      forearm.quaternion.setFromUnitVectors(V(0, 0, 1), local);
      forearm.scale.set(1.26, 1.48, 1);
    }
    // A short bare forearm is visible while washing.
    const sleeve = arm.children.slice();
    band(0.033, 0.055, 0.005, 0.22, 0xbc8464);
    band(0.055, 0.05, 0.22, 0.29, 0xba805e);
    const bare = arm.children.slice(sleeve.length);
    function wash(on) {
      upper.material = joint.material = on
        ? bare[1].material
        : sleeve[5].material;
      for (const m of sleeve) m.visible = !on;
      for (const m of bare) m.visible = on;
    }
    wash(false);
    const base = sleeve.map((m) => m.material.color.clone());
    function dress(on) {
      const colors = [
        0x769bb3, 0xb1c6ce, 0x364f68, 0x6d90ab, 0x577c97, 0x7192aa, 0x98b4c2,
        0x6085a0,
      ];
      sleeve.forEach((m, i) =>
        on ? m.material.color.set(colors[i]) : m.material.color.copy(base[i]),
      );
    }
    return { group, show, dress, wash };
  };
}

export async function makeHands(world) {
  const create = await loadRig();
  const right = create(false),
    left = create(true);
  world.add(right.group, left.group);
  let active = null,
    wheel = 0;
  let reachTime = 0.26;
  let heldBrush = null;
  const posture = V(),
    rest = V();
  let standingAt = null,
    linger = 0;
  function positionForTask(camera, dt) {
    const a = active;
    if (a?.g.step && !a.release) {
      if (!a.offset) {
        const goal = a.p.clone();
        if (a.g.step.second) goal.lerp(a.g.step.second(), 0.35);
        const delta = goal.sub(camera.position);
        const limit = 0.717;
        const advance = T.MathUtils.clamp(delta.length() - limit, 0, 0.932);
        a.offset = delta.normalize().multiplyScalar(advance);
        if (a.g.target.o.label === "Get dressed") {
          // Bend down at the chest, keeping room for the extended drawer.
          a.offset.x = Math.min(
            a.offset.x,
            Math.max(0, a.p.x - camera.position.x - 0.97),
          );
          a.offset.y = -0.24;
        }
        if (
          standingAt &&
          standingAt.distanceTo(camera.position) < 0.16 &&
          posture.distanceTo(a.offset) < 0.37
        )
          a.offset.lerp(posture, 0.74);
        standingAt = camera.position.clone();
        a.from = posture.clone();
      }
      posture.lerpVectors(a.from, a.offset, smooth((a.age + dt) / 0.34));
      linger = 2.5;
    } else if (standingAt) {
      if (a?.release && a.g.releasing && a.from) {
        // An interrupted gesture returns the target to its previous screen position.
        posture.lerp(a.from, smooth((a.out + dt) / 0.28));
      }
      linger -= dt;
      if (
        standingAt.distanceTo(camera.position) > 0.04 ||
        (a && !a.g.step) ||
        V(0, 0, -1).applyQuaternion(camera.quaternion).dot(posture) < 0
      )
        linger = 0;
      if (linger <= 0) {
        posture.lerp(rest, 1 - Math.exp(-dt * 8));
        if (posture.lengthSq() < 0.000001) {
          standingAt = null;
          posture.set(0, 0, 0);
        }
      }
    }
    camera.position.add(posture);
  }
  function parkBrush() {
    if (heldBrush) heldBrush(0);
    heldBrush = null;
  }
  function start(g, anchor, kind) {
    active?.g.insertKey?.(0);
    g.insertKey?.(1);
    const continuing = g.step?.pickup && heldBrush === g.step.pickup;
    if (!continuing) parkBrush();
    heldBrush = null;
    reachTime = g.insertKey ? 0.4 : g.step ? 0.19 : g.pull ? 0.215 : 0.26;
    const p = anchor();
    g.insertKey?.(0);
    if (g.pull && kind !== "pinch") {
      const distance = Math.hypot(g.from[0] - p.x, g.from[1] - p.z);
      reachTime += 0.135 * smooth((distance - 1.1) / 0.94);
    } else if (g.pull) {
      reachTime = 0.28;
    }
    const bare = g.target.o.label === "Shower" && kind !== "fabric";
    right.wash(bare);
    left.wash(bare);
    active = { g, anchor, kind, p, age: 0, out: 0, release: false, hold: 0 };
    if (continuing) {
      active.resumed = true;
      active.age = reachTime;
      g.reach = 0.035;
    } else g.reach = reachTime;
  }
  function release(g, hold = 0) {
    if (active?.g !== g) return;
    if (g.releasing && active.resumed) {
      heldBrush = g.step.pickup;
      active.holding = heldBrush;
      return;
    }
    active.hold = hold;
    active.release = true;
  }
  function carry(g) {
    if (active?.g !== g) return;
    heldBrush = g.step.carry;
    active.holding = heldBrush;
  }
  function reset() {
    active?.g.insertKey?.(0);
    parkBrush();
    standingAt = null;
    posture.set(0, 0, 0);
    active = null;
    wheel = 0;
    left.group.visible = right.group.visible = false;
  }
  function update(camera, dt, onWheel, steering, homeYaw, reading = false) {
    positionForTask(camera, dt);
    // Apply the same street curvature as the static scenery.
    const bend = (p) => {
      if (right.group.parent !== world) return p;
      const { x, z } = p;
      p.x += 3.45 * (Math.sin(z * 0.045) - Math.sin(camera.position.z * 0.045));
      p.z += 3.45 * (Math.sin(x * 0.045) - Math.sin(camera.position.x * 0.045));
      return p;
    };
    const rel = (x, y, z) =>
      V(x, y, z).applyQuaternion(camera.quaternion).add(camera.position);
    wheel = T.MathUtils.clamp(wheel + (onWheel ? dt : -dt) * 3.1, 0, 1);
    left.group.visible = wheel > 0;
    if (wheel > 0) {
      const target = bend(steering.clone()).lerp(
        rel(-0.3, -0.54, -0.24),
        1 - smooth(wheel),
      );
      const q = new T.Quaternion().setFromEuler(
        new T.Euler(0.31, homeYaw - 0.04, 0.71, "YXZ"),
      );
      left.show(
        target,
        V(-0.35, -0.51, 0.02).applyAxisAngle(up, homeYaw).add(camera.position),
        q,
        "wheel",
        smooth(wheel),
        1.08,
      );
    }
    right.group.visible = false;
    if (reading) {
      const grip = camera.quaternion
        .clone()
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(-0.18, 0.84, -0.66, "YXZ"),
          ),
        );
      right.show(
        rel(0.192, -0.089, -0.524),
        rel(0.38, -0.47, -0.08),
        grip,
        "pinch",
        1,
        1.04,
      );
      return;
    }
    if (!active) return;
    const a = active,
      { g, kind } = a,
      name = g.target.o.label;
    if (a.holding && heldBrush) {
      const toBrush = a.anchor().sub(camera.position);
      if (
        toBrush.length() > 2.1 ||
        toBrush
          .normalize()
          .dot(V(0, 0, -1).applyQuaternion(camera.quaternion)) < 0.48
      ) {
        a.release = true;
        heldBrush = null;
      }
    }
    if (a.release && a.hold <= 0) a.out += dt;
    else {
      a.age += dt;
      a.hold -= dt;
    }
    if (a.out >= 0.3) {
      g.insertKey?.(0);
      if (a.holding) a.holding(0);
      if (g.value === 0) g.step?.pickup?.(0);
      active = null;
      return;
    }
    const enter = smooth(a.age / reachTime),
      leave = smooth(a.out / 0.3);
    const amount = enter * (1 - leave);
    g.insertKey?.(amount);
    if (g.step?.pickup && g.value === 0) g.step.pickup(amount);
    if (a.holding) a.holding(amount);
    const initial = a.p.clone().sub(camera.position);
    const distance = initial.length();
    // Lean forward for distant props without changing the player's walking position.
    const keys = name === "Take keys",
      door = kind === "knob" || kind === "handle";
    const progress = g.value;
    // Keep the fingertips on the moving school lid, call cord,
    // receiver and door levers until the player lets go.
    const physicalPull =
      g.target.o.ward &&
      ["Phone", "Call", "Desk", "Push", "Pass"].includes(name);
    const swing = door ? smooth((progress - 0.17) / 0.61) : 0;
    // Let the wrist follow the handle. Keep the head near its starting
    // line of sight, with just enough space for the door to swing past.
    if (keys || door) {
      const axis = initial.clone();
      const horizontal = Math.hypot(axis.x, axis.z);
      axis.y = 0;
      const lean = g.clearance
        ? 0
        : Math.min(keys ? 0.32 : 0.4, Math.max(0, horizontal - 1.01));
      const settle = keys
        ? 1 - smooth(a.release ? 1 - a.hold / 0.4 : 0)
        : 1 - swing;
      camera.position.addScaledVector(axis.normalize(), amount * lean * settle);
      camera.position.y -= amount * (keys ? 0.205 : 0.041) * settle;
    } else if (
      !g.step &&
      name !== "Photo" &&
      name !== "Leave" &&
      name !== "Chalk"
    )
      camera.position.addScaledVector(
        initial.normalize(),
        Math.min(0.4, Math.max(0, distance - 0.8)) * amount,
      );
    const target = bend(a.anchor());
    const gazePoint =
      g.step?.near || keys || door || g.insertKey
        ? bend(a.p.clone())
        : target.clone();
    if (g.step?.second && !g.step.near)
      gazePoint.lerp(bend(g.step.second()), 0.32);
    // Follow the first part of a pull with the eyes; leave the player's aim intact.
    const normal = gazePoint.sub(camera.position).normalize();
    const gaze = V(0, 0, -1).applyQuaternion(camera.quaternion);
    let follow = keys ? 0.32 : door ? 0.13 : g.insertKey ? 0.15 : 0.25;
    if (name === "Photo" || name === "Leave" || name === "Chalk") follow = 0;
    if (g.step) follow = g.step.near ? 0.16 : 0.255;
    const focus =
      follow *
      smooth((gaze.dot(normal) - 0.2) / 0.46) *
      (door ? 1 - smooth((progress - 0.6) / 0.4) : 1);
    if (gaze.dot(normal) > 0.2) {
      const swivel = new T.Quaternion().setFromUnitVectors(gaze, normal);
      camera.quaternion.premultiply(
        new T.Quaternion().slerp(swivel, focus * amount),
      );
    }
    if (g.step) {
      if (g.step.near) {
        bringClose(g, camera, rel, bend);
        target.copy(bend(a.anchor()));
      }
      const wash = kind === "wash";
      const wave = g.rub ?? Math.sin(12 * Math.PI * g.value);
      if (wash)
        target.add(
          V(0.017 + 0.062 * wave, 0.036 * wave, 0.059).applyQuaternion(
            camera.quaternion,
          ),
        );
      // Both hands use the same grip points as the moving props.
      const use = (hand, point, side, grip, reach) => {
        const dir = point.clone().sub(camera.position).normalize();
        const turn = Math.atan2(-dir.x, -dir.z);
        const pitch = Math.asin(T.MathUtils.clamp(dir.y, -1, 1));
        let tilt = pitch * 0.58,
          roll = -0.36,
          angle = 0.81,
          scale = 1.06,
          shape = "handle";
        switch (grip) {
          case "tube":
          case "mug":
          case "brush":
            roll = -1.28;
            angle = 0.72;
            tilt = pitch * 0.26;
            scale = 1.02;
            if (grip === "brush") {
              scale = 0.98;
              roll = -1.1;
              angle = 0.8;
              tilt = -0.06;
            }
            break;
          case "fabric":
            shape = "pinch";
            angle = 0.96;
            tilt = pitch * 0.57 - 0.12;
            scale = 1.045;
            break;
          case "food":
            shape = "pinch";
            tilt = pitch * 0.5 - 0.33;
            angle = 0.87;
            scale = 1.033;
            break;
          case "bar":
            roll = -0.21;
            angle = 0.65;
            tilt = pitch * 0.4;
            break;
          case "press":
            shape = "point";
            tilt = pitch * 0.61;
            angle = 0.64;
            roll = -0.55;
            break;
          case "valve":
            roll =
              -0.17 -
              1.22 * (g.step.control[0] === "right" ? g.value : 1 - g.value);
            break;
          case "wash":
            roll = -1.2 + 0.22 * wave;
            tilt = 0.05 + 0.19 * wave;
            angle = 0.6;
            shape = "pinch";
            break;
        }
        const q = new T.Quaternion().setFromEuler(
          new T.Euler(tilt, turn + side * angle, side * roll, "YXZ"),
        );
        point.lerp(rel(side * 0.28, -0.68, -0.28), 1 - reach);
        point.y += 0.073 * Math.sin(Math.PI * reach);
        hand.show(
          point,
          rel(side * 0.374, -0.445, -0.046),
          q,
          shape,
          smooth((reach - 0.46) / 0.54),
          scale,
        );
      };
      const reach =
        amount *
        (g.step.near === "shirt" ? 1 - smooth((g.value - 0.84) / 0.16) : 1);
      if (reach < 0.001) return;
      use(right, target, 1, kind, reach);
      if (g.step.second && !a.holding) {
        const other = bend(g.step.second());
        if (wash)
          other.add(
            V(-0.023 + 0.015 * wave, -0.031 * wave, 0.023).applyQuaternion(
              camera.quaternion,
            ),
          );
        const leftReach =
          reach *
          (g.step.sound === "paste" ? 1 - smooth((g.value - 0.82) / 0.18) : 1);
        if (leftReach > 0.001)
          use(left, other, -1, g.step.otherGrip || kind, leftReach);
      }
      return;
    }
    const direction = target.clone().sub(camera.position);
    const dist = direction.length();
    const turn = Math.atan2(-direction.x, -direction.z);
    const pitch = Math.asin(T.MathUtils.clamp(direction.y / dist, -1, 1));
    let tilt = pitch + 0.34,
      roll = -0.36,
      angle = 0.42,
      scale = 1.32;
    if (kind === "point") {
      tilt = -0.36;
      roll = -0.56;
      angle = 0.89;
      scale = 1.11;
    }
    if (name === "Photo" || name === "Leave") {
      scale = 1.035;
      angle = 0.86;
      roll = -0.66;
      tilt = -0.19;
    }
    if (name === "Chalk") {
      scale = 1.1;
      angle = camera.rotation.y - turn + 0.51;
      roll = -0.63;
      tilt = -0.84;
    }
    if (name === "Take keys") {
      tilt = pitch * 0.52 - 0.18;
      roll = -0.29 - 0.41 * g.value;
      angle = 1.03;
      scale = 1.12;
    }
    if (name === "Ignition") {
      tilt = 0.12;
      roll = -0.2 - 1.05 * smooth(g.value * 5);
      angle = 0.14;
      scale = 1.09;
    }
    if (kind === "knob") {
      roll =
        -0.1 -
        0.79 * smooth(g.value / 0.26) +
        0.31 * smooth((g.value - 0.3) / 0.32);
      tilt = -0.05;
      angle = 1.06;
      target.addScaledVector(direction.clone().normalize(), -0.03);
      scale = 1.18;
    }
    if (name === "Promise") {
      angle = 0.68;
      roll = -0.86;
      tilt = -0.27;
      target.z += 0.032 * (1 - smooth(progress / 0.36));
    }
    if (name === "Knock") {
      // Draw back, then let the knuckles meet the door just as the knock sounds.
      target.z += 0.045 + 0.114 * Math.sin(Math.PI * progress);
      roll = -1.36;
      tilt = 0.58;
      angle = 0.21;
      scale = 1.03;
    }
    if (kind === "handle") {
      tilt = pitch * 0.31;
      roll = -0.21 - 0.22 * smooth(g.value / 0.22);
      angle = 0.74;
      scale = 1.1;
    }
    if (physicalPull) {
      if (name === "Desk") {
        roll -= 0.55 * progress;
        tilt += 0.69 * progress;
      }
      if (name === "Phone") {
        roll += progress * 0.79;
        tilt += 0.29 * progress;
      }
      if (name === "Call") tilt -= 0.19 * progress;
    }
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(tilt, turn + angle, roll, "YXZ"),
    );
    const reach =
      amount *
      (door && name !== "Knock" && !physicalPull
        ? 1 - smooth((g.value - 0.43) / 0.34)
        : 1);
    if (reach <= 0.001) return;
    if (!g.insertKey) target.lerp(rel(0.23, -0.62, -0.28), 1 - reach);
    const arc = g.insertKey ? 0 : Math.sin(reach * Math.PI);
    target.addScaledVector(
      V(1, 0, 0).applyQuaternion(camera.quaternion),
      0.075 * arc,
    );
    target.y += 0.082 * arc;
    right.show(
      target,
      name === "Ignition"
        ? V(0.22, -0.57, -0.065)
            .applyAxisAngle(up, homeYaw)
            .add(camera.position)
        : rel(0.375 + 0.052 * arc, -0.47, -0.08),
      q,
      kind,
      g.insertKey ? 1 : smooth((reach - 0.67) / 0.33),
      scale,
    );
  }
  return {
    start,
    carry,
    release,
    update,
    reset,
    attach(scene) {
      reset();
      (scene || world).add(left.group, right.group);
    },
    dress(on) {
      left.dress(on);
      right.dress(on);
    },
  };
}
