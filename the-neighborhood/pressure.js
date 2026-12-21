import * as T from "./three.js";

// A footprint is a contact patch, with separate toes, worn heel and broken
// wet edges. Use one texture and one instance buffer for the entire trail.
export function impression() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  g.fillStyle = "#b4b9a6";
  g.strokeStyle = "#dee0cb";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(35, 60);
  g.bezierCurveTo(13, 75, 17, 100, 32, 132);
  g.bezierCurveTo(44, 161, 26, 183, 35, 216);
  g.bezierCurveTo(40, 243, 87, 247, 92, 210);
  g.bezierCurveTo(97, 176, 68, 174, 69, 142);
  g.bezierCurveTo(69, 118, 102, 116, 110, 84);
  g.bezierCurveTo(117, 49, 54, 39, 35, 60);
  g.fill();
  g.stroke();
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(
      98 - 18.6 * i,
      23 + 2.5 * i * i,
      i === 0 ? 13 : 8.7 - i * 0.66,
      17 - 2.32 * i,
      0.21,
      0,
      2 * Math.PI,
    );
    g.fill();
    g.stroke();
  }
  g.globalCompositeOperation = "destination-out";
  let seed = 971;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2800; i++) {
    g.globalAlpha = 0.23 + 0.77 * rnd();
    g.fillRect(128 * rnd(), 256 * rnd(), rnd() * 6, rnd() * 3);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export const closing = { value: new T.Vector4(0, 0, 0, 0) };
const smooth = T.MathUtils.smoothstep;
export function pressure({ outside, lightMaterial, clear, pavement, ripple }) {
  const wet = new T.MeshBasicMaterial({
    map: impression(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  wet.defines = { KEEP_LIGHT: 1 };
  wet.onBeforeCompile = lightMaterial;
  const marks = new T.InstancedMesh(new T.PlaneGeometry(), wet, 24);
  marks.frustumCulled = false;
  marks.renderOrder = 2;
  outside.add(marks);
  const stamp = new T.Object3D();
  const flip = new T.Matrix4().makeRotationY(Math.PI);
  const edge = closing.value;
  let age, until, step, meters, wait, still, footX, footZ, done, first;
  function reset() {
    edge.set(0, 0, 0, 0);
    age = null;
    meters = still = wait = 0;
    first = true;
    until = 54;
    marks.count = 0;
    marks.visible = false;
  }
  // Keep prints on the actual asphalt or sidewalk, never on parked cars,
  // cut across lawns, or projected through walls.
  function ground(x, z) {
    if (!clear(x, z)) return 0;
    for (const [a, b, w, d, h] of pavement) {
      if (Math.abs(x - a) < w - 0.11 && Math.abs(z - b) < d - 0.11) return h;
    }
    return 0;
  }
  function plant(x, z) {
    const dx = x - footX,
      dz = z - footZ,
      d = Math.hypot(dx, dz);
    if (d < 1.48 || marks.count >= 24) {
      done = true;
      return;
    }
    const side = marks.count % 2 ? 1 : -1;
    const length = Math.min(0.81 + Math.random() * 0.18, d - 0.83);
    footX += (length * dx) / d;
    footZ += (length * dz) / d;
    const a = footX + (side * 0.104 * dz) / d,
      b = footZ - (side * 0.104 * dx) / d;
    const h = ground(a, b);
    if (!h) return;
    ripple(a, b, 1.45);
    stamp.position.set(a, h, b);
    stamp.rotation.set(
      -Math.PI / 2,
      Math.atan2(-dx, -dz) + side * 0.09,
      0,
      "YXZ",
    );
    // Mirror only the U coordinate so both soles share the same geometry.
    stamp.scale.set(0.191, 0.393, 1);
    stamp.updateMatrix();
    if (side === 1) stamp.matrix.multiply(flip);
    marks.setMatrixAt(marks.count++, stamp.matrix);
    marks.instanceMatrix.needsUpdate = true;
  }
  function update(dt, x, z, yaw, travelled, free) {
    if (!free) {
      still = 0;
      edge.w = Math.max(0, edge.w - 3 * dt);
      if (age !== null) {
        wait = 13;
        until = meters + 60;
      }
      age = null;
      marks.visible = false;
      return;
    }
    meters += travelled;
    still = travelled < 0.001 ? still + dt : 0;
    wait -= dt;
    if (age === null) {
      edge.w = Math.max(0, edge.w - 3 * dt);
      wet.opacity = Math.max(0, wet.opacity - dt * 0.18);
      if (!wet.opacity) marks.visible = false;
      if (wait > 0 || meters < 12 || x > 437 || (meters < until && still < 5.6))
        return;
      // The blackout closes around one spot in the street. It follows
      // only sluggishly, so running takes you to the edge sooner.
      edge.set(x, z, 49, 0);
      age = 0;
      footX = null;
      step = 2.32;
      done = false;
      marks.count = 0;
      marks.visible = true;
    }
    age += dt;
    const lag = 1 - Math.exp(-1.37 * dt);
    edge.x += (x - edge.x) * lag;
    edge.y += (z - edge.y) * lag;
    const close = smooth(age, 0, 4.4);
    const release = smooth(age, 6.6, 9.3);
    edge.z = 49 - (43 + 1.6 * smooth(still, 0.4, 2)) * close + release * 38;
    edge.w = smooth(age, 0.1, 1.35) * (1 - smooth(age, 7.7, 9.4));
    wet.opacity = 0.62;
    if (!done && age >= step) {
      if (footX === null) {
        // Start in the player's line of sight. Once the trail starts, it
        // keeps its world position even when they turn or change direction.
        const distance = 12 + Math.min(6, travelled / dt) * 1.12;
        footX = x - distance * Math.sin(yaw);
        footZ = z - distance * Math.cos(yaw);
      }
      plant(x, z);
      step += 0.39 - 0.231 * smooth(age, 2.32, 5.21);
      if (age > 6.1) done = true;
    }
    if (age >= 9.4) {
      age = null;
      still = 0;
      until = meters + 155 + Math.random() * 165;
      wait = first ? 19 : 27 + Math.random() * 29;
      first = false;
    }
  }
  reset();
  return { reset, update };
}
