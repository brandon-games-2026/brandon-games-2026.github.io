import * as T from "./three.js";
const { sin, cos, PI, abs, hypot } = Math;

// An irregular tied sack. A handful of radial ribs give the folds a crease.
function sack() {
  const p = [],
    ix = [];
  const rings = [
    [0.31, 0],
    [0.5, 0.15],
    [0.49, 0.46],
    [0.37, 0.68],
    [0.061, 0.884],
    [0.127, 1],
  ];
  for (const [j, [r, y]] of rings.entries()) {
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6;
      const radius = r * (1 + 0.16 * sin(i * 13.9 + j * 0.6));
      p.push(
        cos(a) * radius - 0.12 * y * y,
        y + 0.039 * y * cos(21 * i + j),
        sin(a) * radius,
      );
      const u = 12 * j + i,
        v = 12 * j + ((i + 1) % 12);
      if (j) ix.push(u - 12, u, v, v, v - 12, u - 12);
      if (j === 5 && i > 0 && i < 11) ix.push(60, v, u);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export function curbside({
  tex,
  shapes,
  mats,
  part: b,
  shadow,
  block,
  point,
  lightMaterial,
  tapes,
}) {
  shapes.sack = sack();
  let age = 0,
    still = 0,
    shut = 0,
    watched = 0,
    selected,
    last,
    steps = 0;
  const signal = { value: new T.Vector2() };
  const lots = [];
  // All sets use a single frame from the existing circular recording.
  // Power and the spot on the grass use the same signal.
  const tv = (mats.curbTV = new T.MeshBasicMaterial({ map: tex.still0 }));
  const spill = (mats.curbLight = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }));
  for (const mat of [tv, spill]) {
    mat.defines = { KEEP_LIGHT: 1 };
    mat.onBeforeCompile = (shader) => {
      lightMaterial(shader);
      shader.uniforms.signal = signal;
      shader.vertexShader =
        "varying vec2 glassUV;\n" +
        shader.vertexShader.replace("lot=p.xyz;", "lot=p.xyz;glassUV=uv;");
      shader.fragmentShader =
        "uniform vec2 signal;varying vec2 glassUV;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          mat === tv
            ? `
     vec2 tube=glassUV*2.-1.;
     float t=signal.x;
     float on=signal.y*(1.-smoothstep(24.,43.,distance(lot,cameraPosition)));
     float screen=1.-smoothstep(.943,1.,max(abs(tube.x),abs(tube.y))+.046*dot(tube,tube));
     float line=1.-smoothstep(.02,.18,abs(fract(.36*t+.54*tube.y)-.5));
     float dust=fract(52.982*fract(dot(floor(glassUV*260.),vec2(.06711,.005837))+floor(t*12.)*.81));
     float retrace=step(.964,fract(t*.391));
     vec2 feed=.5+tube*(1.+.055*dot(tube,tube))*vec2(.422,.475);
     feed.x+=.011*line+.071*retrace*(dust-.5);
     vec3 c=texture2D(map,feed).rgb;
     float scan=.86+.14*cos(237.*tube.y);
     float video=dot(c,vec3(.29,.59,.12));
     float level=(.028+1.89*pow(video,.79)+.035*dust+.14*retrace)*scan*(1.-.35*line);
     outgoingLight=vec3(.009,.014,.017)+on*screen*vec3(.47,.88,1.)*level;
     outgoingLight+=screen*vec3(.054,.071,.065)*smoothstep(.51,.82,tube.y);
     #include <opaque_fragment>`
            : `
     vec2 d=glassUV-.5;
     float fall=exp(-dot(d,d)*17.);
     outgoingLight=vec3(.28,.67,1.)*fall*signal.y*(.315+.039*sin(12.*signal.x));
     #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () =>
      mat === tv ? "street-tv" : "street-spill";
  }
  function box(x, z, h, wide, floor = 0) {
    b(x, floor + 0.044 + h * 0.5, z, wide, h, 0.47, 0xb08159);
    b(x, floor + 0.046 + h, z, 0.101, 0.005, 0.48, 0xe5c697);
    b(x, floor + 0.029 + h, z + 0.24, 0.101, 0.066, 0.005, 0xdfc193);
    b(x + 0.083, floor + h * 0.55, z + 0.238, 0.179, 0.114, 0.004, 0xd6cdb8);
    for (let i = 0; i < 6; i++)
      b(
        x + 0.034 + 0.012 * i,
        floor + h * 0.51,
        z + 0.242,
        0.007,
        0.04,
        0.003,
        0x33271d,
      );
  }
  function set(id) {
    // Everything stands clear of the front walk, hedge and driveway.
    // Keep the home and playground sight lines open.
    if (id < 2 || id % 7 === 0) return;
    const x = 4.51,
      z = 7.89;
    const setOut = id === 2 || id % 37 === 7;
    const dark = 0x232324;
    if (setOut) {
      const a = id % 4 === 2 ? -0.48 : 0.38;
      const panel = (u, y, v, w, h, d, c, type = "", shape = "box", rx = 0) =>
        b(
          x + u * cos(a) + v * sin(a),
          y,
          z + v * cos(a) - u * sin(a),
          w,
          h,
          d,
          c,
          type,
          shape,
          rx,
          a,
        );
      const [px, pz] = point(x, z);
      lots.push({ x: px, z: pz });
      block(x, z, 1.31, 1.09);
      // Veneered cabinet on short legs. One sliding door is missing.
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          panel(0.536 * i, 0.133, 0.277 * j, 0.069, 0.19, 0.069, 0x45281c);
      panel(0, 0.414, 0, 1.251, 0.449, 0.71, 0x764936, "wood");
      panel(0, 0.413, 0.354, 1.18, 0.349, 0.015, 0x241b16);
      panel(-0.279, 0.415, 0.379, 0.634, 0.345, 0.031, 0xa57550, "wood");
      panel(-0.046, 0.427, 0.407, 0.039, 0.091, 0.028, 0xc4a970);
      panel(0, 0.657, 0, 1.301, 0.051, 0.77, 0xa67c56, "wood");
      for (let j = 0; j < 3; j++)
        panel(
          0.27,
          0.259 + j * 0.051,
          0.22,
          0.312,
          0.04,
          0.251,
          j === 2 ? 0xc3b885 : dark,
        );
      // Tapered tube housing, separate glass, lower speaker and volume buttons.
      panel(0, 1.06, -0.137, 0.786, 0.605, 0.509, 0x333337);
      panel(0, 1.086, 0.143, 1.054, 0.791, 0.37, 0x49474a);
      panel(0, 1.124, 0.336, 0.988, 0.674, 0.027, 0x13171b);
      panel(0, 1.123, 0.352, 0.951, 0.649, 1, 0xffffff, "curbTV", "plane");
      for (let i = 0; i < 4; i++) {
        panel(-0.245, 0.717 + i * 0.016, 0.332, 0.427, 0.008, 0.015, 0x171418);
        panel(0.297 + i * 0.053, 0.746, 0.337, 0.034, 0.031, 0.019, 0xaaa7a3);
      }
      panel(0.194, 0.746, 0.338, 0.019, 0.016, 0.011, 0xa72b17);
      b(
        x + 0.51 * sin(a),
        0.155,
        z + 1.03,
        3.92,
        3.76,
        1,
        0xffffff,
        "curbLight",
        "plane",
        -PI / 2,
      );
      panel(0, 1.11, 0.386, 2.71, 2.51, 1, 0x374353, "curbLight", "plane");
      shadow(x, z, 3.48, 2.18, 0.06);
      box(x - 1.06, z, 0.483, 0.581);
      block(x - 1.06, z, 0.58, 0.49);
    } else if (id % 3 !== 1) {
      const paint = [0x334d42, 0x35495e, 0x3b494a][id % 3];
      block(x, z, 0.71, 0.73);
      b(x, 0.62, z, 0.651, 0.922, 0.702, paint);
      b(x, 1.05, z, 0.707, 0.091, 0.743, paint);
      b(
        x,
        1.126,
        z - 0.032,
        0.736,
        0.077,
        0.8,
        0x242e2b,
        "",
        "box",
        id % 5 === 0 ? -0.14 : 0,
      );
      for (const s of [-1, 1]) {
        b(x + 0.287 * s, 0.471, z + 0.355, 0.043, 0.56, 0.031, paint);
        b(
          x + 0.324 * s,
          0.17,
          z - 0.214,
          0.249,
          0.092,
          0.249,
          0x151818,
          "",
          "pole",
          0,
          0,
          PI / 2,
        );
        b(
          x + 0.375 * s,
          0.17,
          z - 0.214,
          0.096,
          0.011,
          0.096,
          0x646968,
          "",
          "pole",
          0,
          0,
          PI / 2,
        );
      }
      b(x, 0.817, z + 0.353, 0.18, 0.104, 0.004, 0xc1c4b1);
      shadow(x, z, 2.4, 2.19);
    } else {
      box(x, z, 0.573, 0.78);
      box(x + 0.08, z, 0.357, 0.51, 0.573);
      block(x, z, 0.78, 0.54);
      shadow(x, z, 2.36, 1.86);
    }
    const n = setOut ? 1 : (id % 3) + 1;
    for (let j = 0; j < n; j++) {
      const u = x + (j === 0 ? 0.806 : j === 1 ? -0.768 : 1.43),
        v = z + 0.26 * sin(id + j * 4);
      const h = 0.621 + 0.14 * cos(id * 3 + j);
      b(
        u,
        0.048,
        v,
        0.642,
        h,
        0.658,
        j % 2 ? 0x252524 : 0x303335,
        "",
        "sack",
        0,
        id + j,
      );
      shadow(u, v, 1.91, 1.75);
      block(u, v, 0.469, 0.461);
    }
  }
  function reset() {
    for (const p of lots) p.off = false;
    signal.value.set(0, 0);
    age = still = steps = watched = shut = 0;
    selected = last = null;
    tv.map = tex.still0;
  }
  function tick(dt, x, z, yaw, pitch, moved, enabled, shoes, source) {
    if (!enabled) {
      signal.value.y = 0;
      selected = null;
      return;
    }
    age += dt;
    steps += moved;
    still = moved < 0.001 ? still + dt : 0;
    if (!selected || hypot(selected.x - x, selected.z - z) > 21) {
      selected = null;
      for (const p of lots) {
        if (abs(p.x - x) > 20 || abs(p.z - z) > 20) continue;
        if (hypot(p.x - x, p.z - z) < 18) {
          selected = p;
          break;
        }
      }
    }
    if (last !== selected) {
      watched = shut = 0;
      last = selected;
    }
    if (selected) {
      const a = x - selected.x,
        b = z - selected.z,
        d = hypot(a, b);
      const gaze =
        ((a * sin(yaw) + b * cos(yaw)) * cos(pitch) - 0.55 * sin(pitch)) /
        hypot(0.55, d);
      if (!selected.off && !shut && gaze > 0.948 && d < 14) watched += dt;
      if (watched > 1.28 && !shut) {
        selected.off = true;
        shut = age;
        shoes.play(10, 0.36, 1.35, source(selected.x, selected.z), 0, 2660);
      }
    }
    // The set keeps playing the approach once the player stops. A sustained
    // look cuts the picture down to a dot of reflected light.
    tv.map = still > 2.9 && tapes.has(10) ? tapes.photo(10) : tapes.approach(0);
    signal.value.set(
      age,
      shut
        ? 1 - T.MathUtils.smoothstep(age - shut, 0, 0.112)
        : selected?.off
          ? 0
          : T.MathUtils.smoothstep(steps, 0, 4),
    );
  }
  return { set, tick, reset };
}
