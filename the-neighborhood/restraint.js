import * as T from "./three.js";
import { fabric, PI } from "./ward-art.js?v=43";

// Both sleeves end in sewn mitts. Their straps stay over the opposite
// elbow until the player has actually worked the corresponding arm loose.
export function restraint(scene) {
  const rig = new T.Group(),
    left = new T.Group(),
    right = new T.Group(),
    band = new T.Group();
  rig.add(left, right, band);
  rig.visible = false;
  scene.add(rig);
  const cloth = fabric(),
    leather = fabric();
  leather.repeat.set(2, 1);
  const owned = new Set([cloth, leather]);
  const v = (...p) => new T.Vector3(...p);
  function add(parent, geometry, color, map = null) {
    const mat = new T.MeshStandardMaterial({
      color,
      map,
      roughness: map ? 0.88 : 0.34,
      metalness: map ? 0 : 0.64,
      side: T.DoubleSide,
      vertexColors: !!geometry.attributes.color,
    });
    const m = new T.Mesh(geometry, mat);
    owned.add(mat);
    owned.add(geometry);
    parent.add(m);
    return m;
  }
  const brass = 0xbc9c6c;
  function link(parent, x, y, z, w, h, d, c, map) {
    const m = add(parent, new T.BoxGeometry(w, h, d), c, map);
    m.position.set(x, y, z);
    return m;
  }
  function sleeve(parent, s, y, z) {
    const curve = new T.CatmullRomCurve3([
      v(-s * 0.256, -0.201, -0.063),
      v(-s * 0.298, -0.113, z + 0.062),
      v(-s * 0.237, y, z),
      v(0, y - 0.006, z - 0.034),
      v(s * 0.205, y + 0.023, z - 0.025),
      v(s * 0.316, y + 0.052, z + 0.051),
      v(s * 0.338, y + 0.035, z + 0.138),
    ]);
    const N = 88,
      K = 36;
    const frames = curve.computeFrenetFrames(N, false);
    const g = new T.BufferGeometry(),
      ps = [],
      cs = [],
      idx = [],
      uv = [];
    function point(i, theta, extra = 0) {
      const t = i / N;
      const p = curve.getPointAt(t);
      const w = theta + 3 * t;
      const f =
        0.009 * Math.sin(52 * t + Math.sin(w) * 2) +
        0.004 * Math.cos(117 * t - 2 * theta) +
        0.003 * Math.sin(13 * theta + t * 6);
      const radius =
        (0.078 -
          0.024 * t +
          0.021 * Math.exp(-Math.pow((t - 0.22) * 7, 2)) +
          f * (0.5 + 0.6 * Math.cos(t * PI) ** 2)) *
          (1 - 0.9 * T.MathUtils.smoothstep(t, 0.94, 1)) +
        extra;
      return p
        .addScaledVector(frames.normals[i], radius * Math.cos(theta))
        .addScaledVector(frames.binormals[i], radius * Math.sin(theta));
    }
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= K; j++) {
        const theta = (2 * PI * j) / K,
          p = point(i, theta),
          k = ps.length / 3;
        ps.push(...p.toArray());
        uv.push((i / N) * 3.3, j / K);
        const val =
          0.62 + 0.25 * Math.sin(i * 0.47 + theta) + 0.13 * (s < 0 ? 0 : 1);
        cs.push(val, val, val);
        if (i < N && j < K)
          idx.push(k, k + 1, k + K + 1, k + 1, k + K + 2, k + K + 1);
      }
    g.setIndex(idx);
    for (const [name, a, size] of [
      ["position", ps, 3],
      ["color", cs, 3],
      ["uv", uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, size));
    g.computeVertexNormals();
    add(parent, g, 0xe8dfcd, cloth);
    for (const i of [25, 27, 58, 61, 70, 73]) {
      const pts = Array.from({ length: 32 }, (_, j) =>
        point(i, (2 * PI * j) / 32, 0.001),
      );
      add(
        parent,
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts, true),
          35,
          0.0019,
          5,
          true,
        ),
        0xb6a48a,
        cloth,
      );
    }
    for (const i of [30, 62]) {
      const b = new T.Group();
      b.position.copy(curve.getPointAt(i / N));
      b.quaternion.setFromUnitVectors(v(0, 1, 0), curve.getTangentAt(i / N));
      parent.add(b);
      const rad = i === 30 ? 0.087 : 0.074;
      add(
        b,
        new T.CylinderGeometry(rad, rad, 0.038, 32, 1, true),
        0x744831,
        leather,
      );
      for (const sign of [-1, 1]) {
        const edge = add(
          b,
          new T.TorusGeometry(rad + 0.001, 0.0013, 4, 36),
          0xc19466,
          cloth,
        );
        edge.rotation.x = PI / 2;
        edge.position.y = sign * 0.016;
      }
    }
  }
  sleeve(left, 1, -0.124, -0.404);
  sleeve(right, -1, -0.253, -0.438);
  link(band, 0, -0.175, -0.331, 0.053, 0.355, 0.009, 0x794426, leather);
  for (const s of [-1, 1]) {
    link(
      band,
      s * 0.022,
      -0.175,
      -0.325,
      0.0014,
      0.33,
      0.0009,
      0xd1bc99,
      cloth,
    );
    link(band, s * 0.031, -0.167, -0.318, 0.005, 0.065, 0.006, brass);
    link(band, 0, -0.167 + s * 0.031, -0.318, 0.061, 0.006, 0.006, brass);
  }
  link(band, 0, -0.163, -0.313, 0.005, 0.055, 0.005, brass);
  for (let j = 0; j < 5; j++) {
    const m = add(band, new T.CircleGeometry(0.0038, 12), 0x1a1009, leather);
    m.position.set(0, -0.214 - j * 0.024, -0.324);
  }
  // Very small light sources are local to the garment. The architecture is baked.
  function pose(camera, t, stage, p, fall) {
    const rock = Math.sin(p * PI) * (stage === 0 ? -1 : 1);
    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion);
    rig.translateY(
      -0.22 * (1 - T.MathUtils.smoothstep(t, 0, 0.56)) -
        0.094 +
        0.022 * Math.sin(t * 2.7) +
        0.032 * rock -
        fall * 0.74,
    );
    rig.rotateZ(rock * 0.087);
    rig.rotateX(0.05 + fall * 0.82);
    const a = stage > 0 ? 1 : p,
      b = stage > 1 ? 1 : stage === 1 ? p : 0,
      c = stage === 2 ? p : 0;
    left.position.set(
      -a * 0.068 - 0.32 * c,
      0.029 * rock - 0.11 * c,
      0.045 * a,
    );
    left.rotation.z = 0.19 * a + 0.77 * c;
    right.position.set(
      b * 0.135 + 0.29 * c,
      0.041 * rock - 0.14 * c,
      0.026 * b,
    );
    right.rotation.z = -0.28 * b - 0.68 * c;
    band.position.set(-a * 0.04, 0.017 * rock - 0.31 * b, 0.033 * a);
    band.rotation.z = -0.15 * a - 0.51 * b;
    rig.visible = fall < 0.96;
  }
  function dispose() {
    for (const m of owned) m.dispose();
    rig.removeFromParent();
  }
  return { pose, dispose };
}
