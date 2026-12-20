import * as T from "./three.js";
const smooth = (v) => T.MathUtils.smoothstep(v, 0, 1);
const interval = (t, a, b) => smooth((t - a) / (b - a));
const lift = (t) => Math.sin(Math.PI * t);
const V = (...v) => new T.Vector3(...v);
const anchor =
  (node, x = 0, y = 0, z = 0) =>
  () =>
    node.localToWorld(V(x, y, z));
const step = (kind, label, duration, point, grip, pose, opts = {}) => ({
  control: [kind, label, duration],
  point,
  grip,
  pose,
  ...opts,
});

// Every step can be played backward on early release. Replaying its last pose
// restores the countertop or dresser when the player comes home again.
export function morningRoutine(p, part, prop) {
  const { drawer, brush, curtain, water, spray, lid } = p;
  const shirt = prop(-0.86, 1.063, -3.57, () => {
    part(0, 0, 0, 0.435, 0.11, 0.63, 0x7297af);
    part(0, 0.06, 0, 0.39, 0.022, 0.038, 0x597b91);
    for (let i = 0; i < 3; i++)
      part(
        -0.153 + i * 0.099,
        0.076,
        0,
        0.016,
        0.009,
        0.016,
        0xe4dfcb,
        "",
        "pole",
      );
    for (const s of [-1, 1]) {
      part(
        0.113,
        0.087,
        s * 0.072,
        0.158,
        0.029,
        0.09,
        0x96b7ca,
        "",
        "box",
        0,
        -s * 0.65,
      );
      part(-0.036, 0.063, 0.188 * s, 0.35, 0.023, 0.145, 0x668da7);
    }
    part(0.173, 0.075, 0, 0.06, 0.015, 0.11, 0x334452);
  });
  function open(t) {
    drawer.position.x = -1.17 - 0.57 * t;
    if (shirt.visible) shirt.position.x = -0.86 - 0.57 * t;
  }
  const pull = anchor(drawer, -0.135, 0, 0);
  const dress = [
    step("left", "Pull drawer", 0.63, pull, "bar", (t) => open(smooth(t)), {
      sound: "wood",
      distance: 1.23,
    }),
    step(
      "up",
      "Put on shirt",
      1.16,
      anchor(shirt, -0.073, 0.05, 0.239),
      "fabric",
      (t) => {
        shirt.visible = t < 0.999;
        shirt.position.set(
          -1.43 - 0.12 * smooth(t * 4),
          1.063 + 0.39 * interval(t, 0, 0.42),
          -3.57,
        );
        shirt.rotation.z = 0.95 * interval(t, 0.21, 0.54);
      },
      {
        second: anchor(shirt, -0.073, 0.05, -0.239),
        near: "shirt",
        node: shirt,
        distance: 1.11,
        sound: "cloth",
      },
    ),
    step(
      "right",
      "Shut drawer",
      0.55,
      pull,
      "bar",
      (t) => open(1 - smooth(t)),
      { sound: "wood", distance: 0.99 },
    ),
  ];

  // Bristles, toothpaste and basin.
  const tube = prop(1.65, 1.244, -4.38, () => {
    part(0, 0, 0, 0.097, 0.235, 0.069, 0xf2ebdc);
    part(0, -0.021, 0, 0.1, 0.09, 0.071, 0x337e83);
    part(0, 0.121, 0, 0.11, 0.018, 0.027, 0xbbc8c2);
    part(0, -0.132, 0, 0.056, 0.042, 0.056, 0xb3c5c2, "", "pole");
    part(0, -0.163, 0, 0.032, 0.028, 0.032, 0xfdf9ef, "", "pole");
  });
  const paste = prop(
    0.037,
    0.129,
    0,
    () => {
      part(0, 0, 0, 0.031, 0.077, 0.036, 0xd7f5df, "", "round");
      part(0.009, 0, 0.009, 0.014, 0.065, 0.021, 0x74bfa9, "", "round");
    },
    brush,
  );
  paste.visible = false;
  const faucet = prop(1.823, 1.21, -4.565, () => {
    part(0, 0, 0, 0.109, 0.135, 0.109, 0x989d9f, "", "pole");
    part(0, 0.062, 0.056, 0.045, 0.033, 0.158, 0xbdbfbc);
  });
  function restBrush() {
    brush.position.set(1.35, 1.36, -4.44);
    brush.rotation.set(0, 0, 0);
  }
  const teeth = [
    step(
      "hold",
      "add toothpaste",
      1.36,
      anchor(tube, 0, 0, 0.01),
      "tube",
      (t) => {
        const travel = interval(t, 0, 0.38) - interval(t, 0.72, 1);
        tube.position.set(
          1.65 - 0.29 * travel,
          1.244 + 0.452 * travel,
          -4.38 - 0.06 * travel,
        );
        tube.rotation.z = -0.19 * travel;
        tube.scale.z =
          1 - 0.44 * (interval(t, 0.37, 0.68) - interval(t, 0.71, 1));
        paste.visible = t > 0.4;
        paste.scale.setScalar(interval(t, 0.4, 0.7));
      },
      {
        second: anchor(brush, 0, -0.023, 0),
        otherGrip: "brush",
        sound: "paste",
        distance: 0.9,
      },
    ),
    step(
      "scrub",
      "Brush teeth",
      2.75,
      anchor(brush, 0, -0.062, 0),
      "brush",
      (t) => {
        restBrush();
        brush.position.y +=
          0.21 * (interval(t, 0, 0.12) - interval(t, 0.88, 1));
        paste.scale.setScalar(1 - 0.58 * interval(t, 0.2, 0.8));
      },
      { near: "brush", node: brush, sound: "brush", distance: 1 },
    ),
    step(
      "hold",
      "rinse brush",
      1.65,
      anchor(brush, 0, -0.05, 0),
      "brush",
      (t) => {
        const move = interval(t, 0.14, 0.43) - interval(t, 0.69, 0.91);
        const raised = interval(t, 0, 0.15) - interval(t, 0.9, 1);
        const tap = interval(t, 0, 0.24) - interval(t, 0.73, 0.98);
        faucet.rotation.y = -tap * 1.35;
        water.visible = tap > 0.4;
        water.scale.y = 0.3 + 0.7 * tap;
        brush.position.set(
          1.35 + 0.784 * move,
          1.36 + 0.224 * raised - 0.368 * move,
          -4.44 + 0.093 * move,
        );
        brush.rotation.z = 1.19 * move;
        paste.visible = t < 0.6;
        paste.scale.setScalar(0.42 * (1 - interval(t, 0.41, 0.6)));
      },
      {
        second: anchor(faucet, 0, 0.065, 0.108),
        otherGrip: "valve",
        sound: "water",
        distance: 1.12,
      },
    ),
  ];

  // Ceramic mug with an open top and an independent liquid level.
  const mug = prop(4.245, 1.225, 3.94, () => {
    part(0, 0, 0, 0.219, 0.267, 0.219, 0xe4d9bd, "cup", "ceramic");
    part(0, -0.127, 0, 0.219, 0.015, 0.219, 0xd9ccaf, "", "pole");
    part(0, 0.133, 0, 0.228, 0.228, 0.216, 0xf3ecdc, "", "ring", Math.PI / 2);
    part(-0.145, 0.006, 0, 0.151, 0.174, 0.31, 0xe4d9bd, "", "ring");
    for (const y of [-0.079, -0.059])
      part(0, y, 0, 0.222, 0.009, 0.222, 0x6b8c86, "", "pole");
  });
  const liquid = prop(
    0,
    -0.12,
    0,
    () => part(0, 0, 0, 0.217, 0.008, 0.217, 0x452413, "", "pole"),
    mug,
  );
  liquid.visible = false;
  const brew = prop(4.8, 1.6, 3.926, () => {
    part(0, 0, 0, 0.115, 0.063, 0.037, 0x984330);
    part(0.03, 0, -0.023, 0.02, 0.02, 0.01, 0xefd9a2, "lit");
  });
  const pour = prop(4.8, 1.36, 4.01, () =>
    part(0, 0, 0, 0.022, 1, 0.022, 0xab6c3d, "", "pole"),
  );
  pour.visible = false;
  const handle = anchor(mug, -0.21, 0.006, 0);
  const coffee = [
    step(
      "left",
      "Place mug",
      0.68,
      handle,
      "mug",
      (t) => {
        const m = smooth(t);
        mug.position.set(
          4.245 + 0.555 * m,
          1.225 + 0.018 * lift(m),
          3.94 + 0.07 * m,
        );
      },
      { sound: "ceramic" },
    ),
    step(
      "hold",
      "brew coffee",
      2.38,
      anchor(brew, 0, 0, -0.02),
      "press",
      (t) => {
        brew.position.z =
          3.926 + 0.026 * (interval(t, 0, 0.1) - interval(t, 0.89, 1));
        liquid.visible = t > 0.1;
        liquid.position.y = -0.12 + 0.211 * interval(t, 0.1, 0.91);
        const h = 1.535 - (1.225 + liquid.position.y);
        pour.visible = t > 0.08 && t < 0.92;
        pour.scale.set(1 + 0.14 * Math.sin(t * 115), h, 1);
        pour.position.y = 1.535 - 0.5 * h;
      },
      { sound: "brew", second: handle, otherGrip: "mug", distance: 0.91 },
    ),
    step(
      "down",
      "Pull mug out",
      0.56,
      handle,
      "mug",
      (t) => {
        mug.position.z = 4.01 - 0.32 * smooth(t);
      },
      { sound: "ceramic" },
    ),
    step(
      "up",
      "Take a sip",
      1.52,
      handle,
      "mug",
      (t) => {
        mug.position.set(4.8, 1.225 + 0.19 * lift(t), 3.69);
        mug.quaternion.identity();
        liquid.position.y = 0.091 - 0.063 * interval(t, 0.42, 0.68);
        liquid.rotation.x =
          -0.22 * (interval(t, 0.3, 0.52) - interval(t, 0.63, 0.83));
      },
      { near: "sip", node: mug, sound: "sip", distance: 0.87 },
    ),
  ];

  const sandwich = prop(3.09, 1.236, 4.16, () => {
    part(0, 0, 0, 0.329, 0.064, 0.284, 0xb7783e);
    part(0, 0.032, 0, 0.31, 0.009, 0.267, 0xf3d596);
    for (const s of [-1, 1])
      part(
        0.012 * s,
        0.052,
        0,
        0.322,
        0.023,
        0.274,
        0x71833a,
        "",
        "box",
        0,
        0.13 * s,
      );
  });
  const cheese = prop(
    0.019,
    0.031,
    -0.386,
    () => {
      part(0, 0, 0, 0.29, 0.023, 0.256, 0xf3b446, "", "box", 0, -0.17);
      for (const s of [-1, 1]) {
        part(s * 0.072, 0.024, 0, 0.146, 0.031, 0.146, 0xbf422c, "", "pole");
        part(s * 0.072, 0.04, 0, 0.115, 0.005, 0.115, 0xe0774b, "", "pole");
      }
    },
    sandwich,
  );
  part(3.109, 1.166, 3.774, 0.37, 0.18, 0.347, 0x94613a, "wood");
  const bread = prop(
    -0.414,
    -0.042,
    0,
    () => {
      part(0, 0, 0, 0.329, 0.063, 0.284, 0xbf8248);
      part(0, 0.033, 0, 0.303, 0.01, 0.26, 0xf4d9a5);
      for (let i = 0; i < 9; i++)
        part(
          0.11 * Math.cos(i * 11),
          0.04,
          0.1 * Math.sin(i * 8),
          0.018,
          0.004,
          0.01,
          0xd1a163,
          "",
          "round",
        );
    },
    sandwich,
  );
  part(2.675, 1.12, 4.16, 0.355, 0.078, 0.32, 0x94613a, "wood");
  const clip = prop(3.7, 1.43, 4.142, () => {
    part(0, -0.045, 0, 0.101, 0.11, 0.021, 0xd8c69c);
    part(0, -0.086, -0.012, 0.068, 0.027, 0.02, 0x6e492c);
  });
  clip.rotation.x = 1.43;
  clip.visible = false;
  const lidEdge = anchor(lid, 0, 0.02, -0.294);
  const lunch = [
    step(
      "up",
      "Add cheese & tomato",
      0.81,
      anchor(cheese, -0.113, 0, -0.044),
      "fabric",
      (t) => {
        const m = smooth(t);
        cheese.position.set(
          0.019 * (1 - m),
          0.031 + 0.19 * lift(m) + 0.044 * m,
          -0.386 * (1 - m),
        );
      },
      { sound: "cloth" },
    ),
    step(
      "left",
      "Top sandwich",
      0.7,
      anchor(bread, -0.112, 0.015, 0),
      "food",
      (t) => {
        const m = smooth(t);
        bread.position.set(
          -0.414 * (1 - m),
          -0.042 + 0.19 * lift(m) + 0.186 * m,
          0,
        );
        bread.rotation.y = 0.12 * lift(t);
      },
      { sound: "cloth" },
    ),
    step(
      "left",
      "Pack sandwich",
      1.05,
      anchor(sandwich, -0.128, 0.093, -0.055),
      "food",
      (t) => {
        const m = interval(t, 0.25, 0.74);
        sandwich.position.set(
          3.09 + 0.61 * m,
          1.236 + 0.326 * interval(t, 0, 0.28) - 0.424 * interval(t, 0.73, 1),
          4.16 + 0.19 * m,
        );
      },
      { second: lidEdge, otherGrip: "bar", sound: "cloth", distance: 1.16 },
    ),
    step(
      "down",
      "Close lid",
      0.73,
      lidEdge,
      "bar",
      (t) => {
        lid.rotation.x = 1.68 * (1 - smooth(t));
        clip.visible = t >= 0.995;
      },
      { sound: "lid" },
    ),
    step(
      "down",
      "Snap latch",
      0.43,
      anchor(clip, 0, -0.075, -0.015),
      "press",
      (t) => {
        clip.rotation.x = 1.43 * (1 - smooth(t));
      },
      { sound: "click" },
    ),
  ];

  part(5.2, 2.06, -4.25, 0.068, 0.067, 1.24, 0x92928a);
  part(5.2, 1.995, -3.62, 0.405, 0.09, 0.405, 0xafada8, "", "pole");
  const valve = prop(5.48, 1.34, -3.57, () => {
    part(0, 0, 0, 0.163, 0.163, 0.096, 0xb9baba, "", "round");
    part(0, 0.058, 0.058, 0.046, 0.166, 0.045, 0x7f8486);
    part(0, 0.12, 0.084, 0.025, 0.025, 0.01, 0xa53c24);
  });
  part(5.48, 1.34, -4.2, 0.05, 0.05, 1.26, 0x777b7d);
  const tap = anchor(valve, 0, 0.084, 0.067);
  const turn = (t) => {
    valve.rotation.z = -1.73 * smooth(t);
    spray.visible = t > 0.29;
    spray.scale.y = 0.68 + 0.32 * smooth(t);
    spray.position.y = 1.95 - 0.77 * spray.scale.y;
  };
  const shower = [
    step(
      "left",
      "Open curtain",
      0.77,
      anchor(curtain, 1.145, 1.47, -3.11),
      "fabric",
      (t) => {
        curtain.scale.x = 1 - 0.82 * smooth(t);
      },
      { sound: "cloth", distance: 1.14 },
    ),
    step("right", "Turn on water", 0.53, tap, "valve", turn, {
      sound: "click",
    }),
    step(
      "scrub",
      "Wash up",
      2.17,
      anchor(spray, 0, 0.17, 0.05),
      "wash",
      (t) => {
        spray.scale.y = 1 + 0.043 * Math.sin(t * 42);
      },
      { sound: "water", second: anchor(spray, 0, 0.17, 0.05), distance: 0.83 },
    ),
    step("left", "Turn off water", 0.54, tap, "valve", (t) => turn(1 - t), {
      sound: "click",
    }),
  ];
  return {
    "Get dressed": dress,
    "Brush teeth": teeth,
    "Make coffee": coffee,
    "Pack lunch": lunch,
    Shower: shower,
  };
}

// Bring held objects to the player's face or chest regardless of approach angle.
// Reverse the scenery shader's displacement before transforming into room space.
export function bringClose(g, camera, relative, bend) {
  const { near, node, pose } = g.step,
    t = g.value;
  const m =
    near === "shirt"
      ? interval(t, 0.33, 0.93)
      : near === "brush"
        ? interval(t, 0.12, 0.28) - interval(t, 0.76, 0.89)
        : interval(t, 0.08, 0.43) - interval(t, 0.65, 0.95);
  if (!m) return;
  pose(t);
  let target, rotation;
  if (near === "brush") {
    const stroke = 0.044 * (g.rub ?? Math.sin(12 * Math.PI * t));
    target = relative(
      0.024 + stroke,
      -0.125 + 0.009 * Math.cos(12 * Math.PI * t),
      -0.332,
    );
    rotation = new T.Euler(0.63, 0, 1.39 + stroke * 2.4, "ZXY");
  } else if (near === "sip") {
    const tip = interval(t, 0.32, 0.56) - interval(t, 0.61, 0.79);
    target = relative(-0.052, -0.204 + 0.06 * tip, -0.365 + 0.077 * tip);
    rotation = new T.Euler(0.43 * tip, Math.PI, 0, "XYZ");
  } else {
    target = relative(
      0,
      -0.173 - 0.44 * interval(t, 0.78, 1),
      -0.678 + 0.21 * interval(t, 0.77, 1),
    );
    rotation = new T.Euler(0, Math.PI / 2, Math.PI / 2, "YXZ");
  }
  const raw = target.clone();
  for (let i = 0; i < 3; i++) raw.add(target.clone().sub(bend(raw.clone())));
  node.position.lerp(node.parent.worldToLocal(raw), m);
  const q = node.parent.getWorldQuaternion(new T.Quaternion()).invert();
  q.multiply(camera.quaternion).multiply(
    new T.Quaternion().setFromEuler(rotation),
  );
  node.quaternion.slerp(q, m);
}
