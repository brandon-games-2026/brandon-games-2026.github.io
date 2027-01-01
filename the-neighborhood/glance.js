import * as T from "./three.js";

const { sin, cos, abs, hypot, max, min } = Math;
const S = T.MathUtils.smoothstep;

// Only the edge of a dark fold. The shape curves back into the corner on
// both ends. The missing part of the outline is left to peripheral vision.
function fold() {
  const profile = new T.CatmullRomCurve3(
    [
      [0, 0.09],
      [0.053, 0.62],
      [0.105, 1.08],
      [0.192, 1.29],
      [0.174, 1.39],
      [0.135, 1.435],
      [0.212, 1.51],
      [0.267, 1.65],
      [0.25, 1.768],
      [0.187, 1.837],
      [0.096, 1.847],
      [-0.02, 1.8],
    ].map(([u, y]) => new T.Vector3(u, y, 0)),
  );
  const pos = [],
    rgb = [],
    idx = [];
  for (let i = 0; i <= 44; i++) {
    const p = profile.getPoint(i / 44);
    for (let j = 0; j <= 12; j++) {
      const a = (j / 12 - 0.5) * Math.PI;
      const l =
        0.0024 + 0.0035 * (1 + sin(a * 5 + 0.7 * p.y)) + 0.013 * (1 - cos(a));
      pos.push(-0.095 + (0.095 + p.x) * cos(a), p.y, 0.1 * sin(a));
      rgb.push(l * 0.74, l, l * 1.04);
      if (i && j) {
        const k = i * 13 + j;
        idx.push(k - 14, k - 13, k, k - 14, k, k - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  return g;
}

// Sites come from the same walls that block the player. n faces the
// approach and t runs from the solid edge towards the open aisle.
export function sidelong({
  scene,
  own,
  bend,
  clear,
  interval = 12,
  first = 0.65,
}) {
  const sites = [];
  const g = fold(),
    mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  if (bend) {
    mat.onBeforeCompile = (s) => {
      s.uniforms.bend = bend;
      s.vertexShader =
        "uniform float bend;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `
        vec4 edge=modelMatrix*vec4(transformed,1.);
        edge.xz+=bend*(sin(.045*edge.zx)-sin(.045*cameraPosition.zx));
        vec4 mvPosition=viewMatrix*edge;
        gl_Position=projectionMatrix*mvPosition;
      `,
        );
    };
  }
  const hem = new T.Mesh(g, mat);
  hem.visible = false;
  hem.name = "Corner fold";
  scene.add(hem);
  own?.add(g);
  own?.add(mat);
  let next, active, side, count, walked, last;
  function add(x, z, nx, nz, tx, tz) {
    sites.push({ x, z, nx, nz, tx, tz });
  }
  function reset() {
    next = first;
    active = last = null;
    count = walked = 0;
    side = Math.random() < 0.5 ? -1 : 1;
    hem.visible = false;
    for (const s of sites) s.spent = false;
  }
  reset();
  function tick(dt, x, z, yaw, pitch, free = true) {
    const fx = -sin(yaw),
      fz = -cos(yaw);
    if (last) {
      walked += min(0.5, hypot(x - last.x, z - last.z));
      last.x = x;
      last.z = z;
    } else last = { x, z };
    if (!free || abs(pitch) > 0.78) {
      if (active) {
        active = null;
        next = interval * 0.54;
        hem.visible = false;
      }
      return;
    }
    if (!active) {
      next -= dt;
      if (next > 0 || (count && walked < 5)) return;
      next = 0.17;
      let best,
        score = 0;
      for (const s of sites) {
        if (s.spent) continue;
        const a = x - s.x,
          b = z - s.z;
        if (abs(a) > 24 || abs(b) > 24) continue;
        const along = a * s.nx + b * s.nz,
          across = a * s.tx + b * s.tz;
        if (along < 3.45 || across < 0.24 || across > along * 1.28) continue;
        const d = hypot(a, b);
        if (d < 4.7 || d > (bend ? 24 : 13.6)) continue;
        // Account for the street's curved projection when checking gaze.
        const u = bend
          ? a + bend.value * (sin(0.045 * z) - sin(0.045 * s.z))
          : a;
        const v = bend
          ? b + bend.value * (sin(0.045 * x) - sin(0.045 * s.x))
          : b;
        const gaze = -(fx * u + fz * v) / hypot(u, v);
        if (gaze < 0.63 || gaze > 0.945 || abs(pitch) > 0.47) continue;
        const flank = Math.sign(fz * u - fx * v);
        const fit =
          1 -
          abs(gaze - 0.82) -
          0.02 * abs(d - 8) +
          (flank === side ? 0 : 0.22);
        if (fit <= score || (clear && !clear(x, z, s))) continue;
        best = { s, flank };
        score = fit;
      }
      if (!best) return;
      const { s, flank } = best;
      side = flank;
      walked = 0;
      // Favor the opposite side after a check, but never reuse a corner.
      for (const other of sites)
        if (abs(s.x - other.x) + abs(s.z - other.z) < 2) other.spent = true;
      const small = count % 3 === 1;
      active = {
        s,
        t: 0,
        hold: small ? 0.95 : 1.58 + Math.random() * 0.74,
        closing: -1,
        amount: 0,
      };
      hem.rotation.y = Math.atan2(-s.tz, s.tx);
      hem.scale.set(small ? 0.87 : 1, small ? 0.79 : 1, 1);
      count++;
    }
    const q = active,
      s = q.s;
    const a = x - s.x,
      b = z - s.z;
    const u = bend ? a + bend.value * (sin(0.045 * z) - sin(0.045 * s.z)) : a;
    const v = bend ? b + bend.value * (sin(0.045 * x) - sin(0.045 * s.x)) : b;
    const d = hypot(u, v);
    const gaze = (-(fx * u + fz * v) * cos(pitch)) / max(0.1, d);
    q.t += dt;
    if (gaze > 0.953 || gaze < 0.48 || d < 4.55 || q.t > q.hold) {
      if (q.closing < 0) {
        q.closing = q.t;
        q.peak = q.amount;
      }
    }
    const gone = q.t - q.closing;
    const depth = 0.148;
    const along = a * s.nx + b * s.nz,
      across = a * s.tx + b * s.tz;
    // Stop before the player gets level with the wall, even when sprinting.
    if (
      along < 2.7 ||
      across < -0.12 ||
      across > 1.48 * along ||
      gaze > 0.992 ||
      (q.closing >= 0 && gone > 0.19)
    ) {
      next = interval * (0.8 + 0.5 * Math.random());
      hem.visible = false;
      active = null;
      return;
    }
    q.amount =
      q.closing < 0 ? S(q.t, 0, 0.53) : q.peak * (1 - S(gone, 0, 0.19));
    // Keep the back of the fold physically behind the jamb as the
    // viewer moves. No overlay, teleport or camera adjustment.
    const reach = -0.31 + 0.335 * q.amount - (depth * across) / along;
    hem.position.set(
      s.x - depth * s.nx + reach * s.tx,
      -0.035 - 0.06 * (1 - q.amount),
      s.z - depth * s.nz + reach * s.tz,
    );
    hem.visible = q.amount > 0.025;
  }
  return {
    tick,
    add,
    reset,
    get visible() {
      return hem.visible;
    },
  };
}
