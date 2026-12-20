import * as T from "./three.js";

const pi = Math.PI;
// An empty, older high-floor city bus. Local +Z is the windshield. Interior
// fittings are geometry so the sight lines change as the bus passes.
export function lastBus({ part: b, prop, world, lightMaterial, mats }) {
  const cream = 0xe4dbc0,
    green = 0x1b5952,
    black = 0x12191a,
    steel = 0x929887,
    brass = 0xe7ad47;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 112;
  const g = canvas.getContext("2d");
  const board = new T.CanvasTexture(canvas);
  board.colorSpace = T.SRGBColorSpace;
  board.anisotropy = 4;
  const lamp = { value: 1 };
  function material(map) {
    const m = new T.MeshBasicMaterial({ map });
    m.defines = { KEEP_LIGHT: 1 };
    m.onBeforeCompile = (shader) => {
      lightMaterial(shader);
      shader.uniforms.busPower = lamp;
      shader.fragmentShader =
        "uniform float busPower;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight*=.009+busPower*1.64;\n#include <opaque_fragment>",
        );
    };
    return m;
  }
  mats.busLED = material(board);
  mats.busLight = material(null);
  function display(text) {
    g.fillStyle = "#090d09";
    g.fillRect(0, 0, 768, 112);
    g.font = "bold 92px monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffb639";
    g.fillText(text, 384, 61, 742);
    g.fillStyle = "rgba(12,9,4,.55)";
    for (let i = 0; i < 768; i += 5) g.fillRect(i, 0, 1, 112);
    for (let j = 0; j < 112; j += 5) g.fillRect(0, j, 768, 1);
    board.needsUpdate = true;
  }
  const bus = prop(
    0,
    0,
    0,
    () => {
      b(0, 0.89, 0, 2.54, 1.162, 10.63, cream, "", "soft");
      b(0, 1.244, 0, 2.563, 0.39, 10.641, green);
      b(0, 1.011, 0, 2.562, 0.039, 10.649, brass);
      b(0, 1.51, 0, 2.559, 0.163, 10.635, black);
      b(0, 2.98, 0, 2.58, 0.308, 10.675, cream, "", "soft");
      b(0, 2.821, 0, 2.587, 0.079, 10.69, black);
      b(0, 3.168, -0.32, 2.033, 0.171, 5.34, steel, "", "soft");
      b(0, 1.592, 0, 2.427, 0.026, 10.533, 0x304342);
      // Destination board, rubber bumpers and a plated center strip.
      for (const j of [-1, 1]) {
        const z = j * 5.345;
        b(0, 0.474, z, 2.569, 0.201, 0.192, black, "", "soft");
        b(0, 0.52, z + j * 0.102, 2.498, 0.051, 0.036, steel);
        b(0, 0.714, z + j * 0.036, 0.53, 0.174, 0.033, 0xe4bf63);
        b(0, 2.907, z, 2.255, 0.394, 0.054, black);
        b(
          0,
          2.899,
          z + j * 0.031,
          2.103,
          0.307,
          1,
          0xffffff,
          "busLED",
          "plane",
          0,
          j > 0 ? 0 : pi,
        );
      }
      for (const s of [-1, 1]) {
        b(1.21 * s, 2.205, 0, 0.1, 0.05, 10.493, black);
        b(0.548 * s, 2.765, 0, 0.11, 0.036, 9.7, 0xf7ffdb, "busLight");
        b(0.5 * s, 2.54, -0.04, 0.034, 9.6, 0.034, brass, "", "pole", pi / 2);
        for (let j = 0; j < 9; j++) {
          const z = -5.24 + j * 1.307;
          b(s * 1.224, 2.18, z, 0.089, 1.271, 0.105, black);
          if (j % 2 === 0)
            b(0.5 * s, 2.103, z, 0.032, 1.437, 0.032, brass, "", "pole");
          if (!j || j === 8) continue;
          b(
            s * 0.78,
            1.798,
            z,
            0.794,
            0.59,
            0.138,
            0x34625c,
            "",
            "soft",
            -0.096,
          );
          b(s * 0.78, 2.042, z, 0.62, 0.063, 0.165, steel, "", "soft");
          b(s * 0.846, 1.616, z + 0.245, 0.764, 0.085, 0.52, 0x293d38);
        }
        for (const z of [-3.29, 3.59]) {
          const wheel = (x, w, d, c) =>
            b(s * x, 0.5, z, d, w, d, c, "", "pole", 0, 0, pi / 2);
          wheel(1.22, 0.207, 1.097, black);
          wheel(1.234, 0.239, 1.003, 0x292c27);
          wheel(1.312, 0.109, 0.611, steel);
          wheel(1.37, 0.043, 0.455, 0x41453e);
          wheel(1.409, 0.054, 0.308, steel);
        }
        b(1.28 * s, 0.665, -0.33, 0.033, 0.444, 3.93, green);
        for (let j = -1; j <= 1; j++)
          b(1.3 * s, 0.678, j * 1.27, 0.026, 0.017, 1.162, steel);
        b(s * 1.357, 2.68, 5.21, 0.506, 0.051, 0.058, black);
        b(s * 1.564, 2.31, 5.18, 0.21, 0.593, 0.141, black, "", "soft");
        b(s * 1.566, 2.34, 5.11, 0.175, 0.496, 0.026, steel);
        b(s * 1.164, 2.182, 5.272, 0.125, 1.26, 0.112, black);
        b(
          0.833 * s,
          1.795,
          5.331,
          0.039,
          0.913,
          0.037,
          black,
          "",
          "box",
          0,
          0,
          -s * 1.074,
        );
        b(
          0.64 * s,
          1.724,
          5.348,
          1.02,
          0.038,
          0.018,
          black,
          "",
          "box",
          0,
          0,
          -s * 0.254,
        );
        for (const j of [-1, 1]) {
          const z = j * 5.345;
          b(
            s * 1.071,
            3.021,
            z,
            0.157,
            0.059,
            0.041,
            j > 0 ? 0xff962c : 0xe93414,
            "busLight",
          );
          b(0.973 * s, 0.833, z, 0.526, 0.295, 0.103, black, "", "soft");
          for (const k of [-1, 1])
            b(
              (0.969 + k * 0.112) * s,
              0.836,
              z + j * 0.061,
              0.192,
              0.157,
              0.052,
              j > 0 ? 0xfff0c5 : 0xff2811,
              "busLight",
              "soft",
            );
        }
      }
      b(0, 2.163, 5.283, 0.069, 1.255, 0.077, black);
      b(0, 2.16, -5.254, 0.088, 1.273, 0.111, black);
      b(-0.611, 1.738, 4.435, 0.694, 0.053, 0.661, black, "", "ring", 1.08);
      // Folding entrance doors, divider rails and stop-request cord.
      for (const z of [4.09, -1.4]) {
        for (const i of [-1, 1]) {
          b(1.296, 1.594, z + i * 0.253, 0.045, 2.363, 0.492, black);
          for (const y of [1.07, 2.115])
            b(
              1.322,
              y,
              z + i * 0.253,
              0.023,
              0.933,
              0.377,
              0x294345,
              "",
              "soft",
            );
        }
        b(1.303, 0.451, z, 0.104, 0.053, 1.11, steel);
      }
      b(-1.18, 2.383, 0, 0.024, 10.29, 0.024, brass, "", "pole", pi / 2);
      for (let j = 0; j < 8; j++)
        b(0, 0.68 + j * 0.047, -5.345, 1.327, 0.026, 0.044, black);
      b(0, 0.087, 0, 4.66, 12.9, 1, 0x070906, "shade", "plane", -pi / 2);
    },
    world,
  );
  const beams = prop(
    0,
    0,
    0,
    () => {
      for (const s of [-1, 1]) {
        b(0.97 * s, 0.834, 5.485, 2.62, 2.64, 1, 0xffe3a1, "glow", "plane");
        b(
          0.97 * s,
          0.835,
          -5.483,
          1.71,
          1.61,
          1,
          0xff210a,
          "glow",
          "plane",
          0,
          pi,
        );
        b(
          0.989 * s,
          0.088,
          8.6,
          4.8,
          11,
          1,
          0xffe699,
          "glow",
          "plane",
          -pi / 2,
        );
        b(
          0.989 * s,
          0.088,
          -6.04,
          2.8,
          4,
          1,
          0xff290b,
          "glow",
          "plane",
          -pi / 2,
        );
      }
    },
    bus,
  );
  function park(x, z, a, sign) {
    display(sign);
    bus.position.set(x, 0.077, z);
    bus.rotation.y = a;
    bus.visible = true;
    power(1);
  }
  function power(value) {
    lamp.value = value;
    beams.visible = value > 0.32;
  }
  function hide() {
    bus.visible = false;
  }
  hide();
  return { bus, park, power, hide };
}
