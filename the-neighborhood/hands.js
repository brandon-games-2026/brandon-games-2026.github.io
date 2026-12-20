import { bringClose } from "./morning.js";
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
    band(0.061, 0.087, 0.128, 0.61, 0x374955);
    band(0.062, 0.063, 0.13, 0.137, 0x41535e);
    band(0.087, 0.102, 0.603, 2, 0x374955);
    const group = new T.Group();
    group.add(wrist, arm);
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
      const local = axis.applyQuaternion(q.clone().invert());
      if (left) local.x *= -1;
      forearm.position.copy(local).multiplyScalar(0.045);
      forearm.quaternion.setFromUnitVectors(V(0, 0, 1), local);
      forearm.scale.set(1.26, 1.48, 1);
    }
    const base = arm.children.map((m) => m.material.color.clone());
    function dress(on) {
      const colors = [
        0x769bb3, 0xb1c6ce, 0x364f68, 0x6d90ab, 0x577c97, 0x7192aa, 0x98b4c2,
        0x6085a0,
      ];
      arm.children.forEach((m, i) =>
        on ? m.material.color.set(colors[i]) : m.material.color.copy(base[i]),
      );
    }
    return { group, show, dress };
  };
}

export async function makeHands(world) {
  const create = await loadRig();
  const right = create(false),
    left = create(true);
  world.add(right.group, left.group);
  let active = null,
    wheel = 0;
  const reachTime = 0.26;
  function start(g, anchor, kind) {
    const p = anchor();
    active = { g, anchor, kind, p, age: 0, out: 0, release: false, hold: 0 };
    g.reach = reachTime;
  }
  function release(g, hold = 0) {
    if (active?.g !== g) return;
    active.hold = hold;
    active.release = true;
  }
  function reset() {
    active = null;
    wheel = 0;
    left.group.visible = right.group.visible = false;
  }
  function update(camera, dt, onWheel, steering, homeYaw) {
    // Apply the same street curvature as the static scenery.
    const bend = (p) => {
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
        new T.Euler(0.52, homeYaw - 0.16, 0.94, "YXZ"),
      );
      left.show(
        target,
        V(-0.35, -0.51, 0.02).applyAxisAngle(up, homeYaw).add(camera.position),
        q,
        "wheel",
        smooth(wheel),
        1.28,
      );
    }
    right.group.visible = false;
    if (!active) return;
    const a = active,
      { g, kind } = a,
      name = g.target.o.label;
    if (a.release && a.hold <= 0) a.out += dt;
    else {
      a.age += dt;
      a.hold -= dt;
    }
    if (a.out >= 0.3) {
      active = null;
      return;
    }
    const enter = smooth(a.age / reachTime),
      leave = smooth(a.out / 0.3);
    const amount = enter * (1 - leave);
    if ((kind === "knob" && !g.locked && !g.push) || name === "Driver door") {
      // Leave space for the leading edge of a door swinging toward us.
      const axis = a.p.clone().sub(camera.position);
      axis.y = 0;
      const clearance = Math.max(0, 1.46 - axis.length());
      camera.position.addScaledVector(
        axis.normalize(),
        -clearance * amount * smooth((g.value - 0.12) / 0.45),
      );
    }
    const initial = a.p.clone().sub(camera.position);
    const distance = initial.length();
    // Lean forward for distant props without changing the player's walking position.
    const keys = name === "Take keys",
      door = kind === "knob" || kind === "handle";
    const progress = g.value;
    const swing = door ? smooth((progress - 0.17) / 0.61) : 0;
    const aimDist = g.step
      ? g.step.distance || 1.01
      : keys
        ? 1.04
        : door
          ? 0.98
          : 0.8;
    const push = name === "Get out" || g.push;
    const lean =
      Math.min(1.1, Math.max(0, distance - aimDist)) *
      amount *
      (1 - (push ? 0.25 : 1) * swing);

    camera.position.addScaledVector(initial.normalize(), lean);
    if (g.step) camera.position.y += 0.068 * amount;
    const target = bend(a.anchor());
    const gazePoint = g.step?.near ? bend(a.p.clone()) : target.clone();
    if (g.step?.second && !g.step.near)
      gazePoint.lerp(bend(g.step.second()), 0.32);
    // Follow the first part of a pull with the eyes; leave the player's aim intact.
    const normal = gazePoint.sub(camera.position).normalize();
    const gaze = V(0, 0, -1).applyQuaternion(camera.quaternion);
    let follow = keys ? 0.78 : door ? 0.68 : 0.25;
    if (g.step) follow = g.step.near ? 0.65 : g.step.second ? 0.91 : 0.84;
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
          scale = 1.42,
          shape = "handle";
        switch (grip) {
          case "tube":
          case "mug":
          case "brush":
            roll = -1.28;
            angle = 0.72;
            tilt = pitch * 0.26;
            scale = 1.34;
            if (grip === "brush") {
              scale = 1.12;
              roll = -1.1;
              angle = 0.8;
              tilt = -0.06;
            }
            break;
          case "fabric":
            shape = "pinch";
            angle = 0.96;
            tilt = pitch * 0.57 - 0.12;
            scale = 1.39;
            break;
          case "food":
            shape = "pinch";
            tilt = pitch * 0.5 - 0.33;
            angle = 0.87;
            scale = 1.53;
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
          rel(side * 0.44, -0.46, -0.06),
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
      if (g.step.second) {
        const other = bend(g.step.second());
        if (wash)
          other.add(
            V(-0.023 + 0.015 * wave, -0.031 * wave, 0.023).applyQuaternion(
              camera.quaternion,
            ),
          );
        use(left, other, -1, g.step.otherGrip || kind, reach);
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
      scale = 1.58;
    }
    if (name === "Take keys") {
      tilt = pitch * 0.52 - 0.18;
      roll = -0.29 - 0.41 * g.value;
      angle = 1.03;
      scale = 1.55;
    }
    if (name === "Ignition") {
      tilt = 0.12;
      roll = -0.2 - 1.05 * Math.min(1, g.value * 5);
      angle = 0.57;
      scale = 1.34;
    }
    if (kind === "knob") {
      roll = -0.1 - 0.69 * Math.min(1, g.value * 4);
      tilt = -0.05;
      angle = 0.78;
      scale = 1.57;
    }
    if (kind === "handle") {
      tilt = pitch * 0.31;
      roll = -0.32;
      angle = 0.74;
      scale = 1.44;
    }
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(tilt, turn + angle, roll, "YXZ"),
    );
    const reach = amount * (door ? 1 - smooth((g.value - 0.49) / 0.39) : 1);
    if (reach <= 0.001) return;
    target.lerp(rel(0.27, -0.57, -0.34), 1 - reach);
    target.y += 0.11 * Math.sin(reach * Math.PI);
    right.show(
      target,
      rel(0.48, -0.44, -0.07),
      q,
      kind,
      smooth((reach - 0.54) / 0.46),
      scale,
    );
  }
  return {
    start,
    release,
    update,
    reset,
    dress(on) {
      left.dress(on);
      right.dress(on);
    },
  };
}
