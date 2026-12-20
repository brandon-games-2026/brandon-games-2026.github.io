import * as T from "./three.js";

// The dimensions of the road never change. The light wells, trim and
// wallpaper descend from above each verge in independently timed bays.
export function longHall({ world, prop, part: b, lightMaterial, mats, tapes }) {
  const paint = 0xb7a47d,
    oak = 0x74402c,
    ivory = 0xe7d5ad,
    brass = 0xbb8445;
  const pi = Math.PI;
  const film = new T.MeshBasicMaterial({ map: tapes.photo(0) });
  film.defines = { KEEP_LIGHT: 1 };
  film.onBeforeCompile = lightMaterial;
  mats.morningPrint = film;
  const root = prop(
    0,
    0,
    0,
    () => {
      for (let i = -6; i <= 6; i++) {
        const z = i * 6;
        // Recessed ceiling, twin diffusers, dark sockets at the ends.
        b(0, 4.54, z, 14.38, 0.17, 6.015, 0xb5ad90, "concrete");
        b(0, 4.374, z - 2.95, 14.22, 0.201, 0.25, ivory);
        b(0, 4.411, z, 1.532, 0.114, 3.43, 0x504936);
        for (const j of [-1, 1]) {
          b(j * 0.331, 4.349, z, 0.597, 0.035, 3.18, 0xf7efd5, "lit");
          b(7.13 * j, 2.28, z, 0.17, 4.57, 6.02, paint, "linen");
          for (let k = 0; k < 14; k++)
            b(
              7.031 * j,
              2.626,
              z - 2.91 + k * 0.43,
              0.021,
              3.49,
              0.061,
              0xa38666,
            );
          b(7.011 * j, 0.625, z, 0.146, 1.195, 6.011, oak, "veneer");
          for (const y of [0.163, 1.198, 4.263])
            b(6.91 * j, y, z, 0.22, 0.129, 6.02, ivory);
          for (let k = 0; k < 4; k++) {
            b(
              6.915 * j,
              0.651,
              z - 2.25 + 1.5 * k,
              0.082,
              0.786,
              1.298,
              0x4b2b20,
            );
            b(
              6.871 * j,
              0.651,
              z - 2.25 + 1.5 * k,
              0.052,
              0.69,
              1.193,
              oak,
              "veneer",
            );
          }
          b(j * 6.831, 2.194, z - 2.95, 0.48, 4.341, 0.42, ivory);
          b(j * 6.74, 3.992, z - 2.95, 0.962, 0.256, 0.5, paint);
          b(j * 6.87, 2.616, z - 2.95, 0.17, 0.635, 0.615, oak);
          b(
            j * 6.48,
            2.49,
            z - 2.95,
            0.31,
            0.392,
            0.31,
            0xffca67,
            "lit",
            "pole",
          );
          for (const y of [2.269, 2.705])
            b(j * 6.48, y, z - 2.95, 0.359, 0.041, 0.36, brass, "", "pole");
          b(
            j * 6.42,
            2.49,
            z - 2.95,
            3.47,
            3.47,
            1,
            0xffb450,
            "glow",
            "plane",
            0,
            (-j * pi) / 2,
          );
          b(j * 6.941, 2.565, z, 0.162, 1.776, 2.901, oak, "walnut");
          b(j * 6.846, 2.565, z, 0.031, 1.626, 2.751, ivory);
          b(
            j * 6.826,
            2.565,
            z,
            2.584,
            1.449,
            1,
            0xd8c8ab,
            "morningPrint",
            "plane",
            0,
            (-j * pi) / 2,
          );
        }
      }
    },
    world,
  );
  const timing = { value: new T.Vector2() };
  for (const mesh of root.children) {
    mesh.frustumCulled = false;
    const copy = mesh.material.clone();
    copy.onBeforeCompile = (shader) => {
      lightMaterial(shader);
      shader.uniforms.hallAge = timing;
      shader.vertexShader =
        "uniform vec2 hallAge;\n" +
        shader.vertexShader.replace(
          "lot=p.xyz;",
          `
          float row=round(instanceMatrix[3].z/6.);
          float fall=smoothstep(0.,.9,hallAge.x-(6.-row)*.165);
          float lift=smoothstep(0.,.775,hallAge.y-(row+6.)*.109);
          p.y+=10.34*(1.-fall+lift);
          lot=p.xyz;`,
        );
      // The fluorescent plane is transparent. Clip everything above it.
      shader.fragmentShader = shader.fragmentShader.replace(
        "void main() {",
        "void main() { if(lot.y>10.16)discard;",
      );
    };
    mesh.material = copy;
  }
  root.visible = false;
  function show(lane, t, release) {
    root.visible = true;
    root.position.set(lane.x, 0, lane.z);
    root.rotation.y = lane.angle;
    timing.value.set(t, release);
  }
  return {
    show,
    hide: () => {
      root.visible = false;
    },
  };
}
