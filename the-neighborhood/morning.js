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
  const shirt = prop(-0.851, 0.755, -3.366, () => {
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
  shirt.scale.set(0.75, 0.68, 0.55);
  function open(t) {
    drawer.position.x = -1.108 - 0.443 * t;
    if (shirt.visible) shirt.position.x = -0.851 - 0.443 * t;
  }
  const pull = anchor(drawer, -0.09, 0, 0);
  const dress = [
    step("down", "Pull drawer open", 0.44, pull, "bar", (t) => open(t), {
      sound: "wood",
    }),
    step(
      "up",
      "Put on work shirt",
      1.08,
      anchor(shirt, -0.043, 0.048, 0.26),
      "fabric",
      (t) => {
        shirt.visible = t < 0.997;
        shirt.position.set(
          -1.294 - 0.117 * interval(t, 0, 0.28),
          0.755 + 0.434 * interval(t, 0.05, 0.44),
          -3.366,
        );
        shirt.rotation.set(0, 0, 1.02 * interval(t, 0.28, 0.6));
        shirt.scale.set(
          0.75 + 0.51 * interval(t, 0.35, 0.72),
          0.68 - 0.28 * interval(t, 0.28, 0.62),
          0.55 + 0.21 * interval(t, 0.36, 0.7),
        );
      },
      {
        second: anchor(shirt, -0.043, 0.048, -0.26),
        near: "shirt",
        node: shirt,
        sound: "cloth",
      },
    ),
    step("up", "Push drawer shut", 0.39, pull, "bar", (t) => open(1 - t), {
      sound: "wood",
    }),
  ];
  // Bristles, toothpaste and basin.
  const tube = prop(1.564, 1.007, -4.392, () => {
    part(0, 0, 0, 0.097, 0.235, 0.069, 0xf2ebdc);
    part(0, -0.021, 0, 0.1, 0.09, 0.071, 0x337e83);
    part(0, 0.121, 0, 0.11, 0.018, 0.027, 0xbbc8c2);
    part(0, -0.132, 0, 0.056, 0.042, 0.056, 0xb3c5c2, "", "pole");
    part(0, -0.163, 0, 0.032, 0.028, 0.032, 0xfdf9ef, "", "pole");
  });
  tube.scale.set(0.49, 0.53, 0.53);
  brush.scale.setScalar(0.57);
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
  const faucet = prop(1.825, 0.992, -4.554, () => {
    part(0, 0, 0, 0.109, 0.135, 0.109, 0x989d9f, "", "pole");
    part(0, 0.062, 0.056, 0.045, 0.033, 0.158, 0xbdbfbc);
  });
  faucet.scale.setScalar(0.75);
  // A single grip carries from the tube to the mouth to the running tap.
  const grip = anchor(brush, 0, -0.068, 0);
  function liftBrush(t) {
    brush.position.set(
      2.492 - 0.388 * interval(t, 0.33, 1),
      1.061 + 0.176 * t + 0.064 * lift(t),
      -4.391 + 0.37 * t,
    );
    brush.rotation.set(0, 0, 1.53 * interval(t, 0.38, 1));
  }
  const teeth = [
    step(
      "hold",
      "squeeze toothpaste",
      1.32,
      grip,
      "brush",
      (t) => {
        liftBrush(interval(t, 0, 0.46));
        const m = interval(t, 0, 0.49) - interval(t, 0.74, 1);
        tube.position.set(
          1.564 + 0.463 * m,
          1.007 + 0.36 * m + 0.057 * lift(m),
          -4.392 + 0.371 * m,
        );
        tube.scale.z =
          0.53 - 0.14 * (interval(t, 0.48, 0.68) - interval(t, 0.73, 1));
        paste.visible = t > 0.48;
        paste.scale.setScalar(interval(t, 0.48, 0.72));
      },
      {
        second: anchor(tube, 0, 0, 0.025),
        otherGrip: "tube",
        sound: "paste",
        carry: liftBrush,
      },
    ),
    step(
      "scrub",
      "Brush teeth",
      1.94,
      grip,
      "brush",
      (t) => {
        liftBrush(1);
        paste.scale.setScalar(1 - 0.62 * interval(t, 0.16, 0.86));
      },
      {
        near: "brush",
        node: brush,
        sound: "brush",
        carry: liftBrush,
        pickup: liftBrush,
      },
    ),
    step(
      "hold",
      "rinse and put away",
      1.45,
      grip,
      "brush",
      (t) => {
        const tap = interval(t, 0, 0.2) - interval(t, 0.67, 0.87);
        const m = interval(t, 0.13, 0.4) - interval(t, 0.65, 0.81);
        liftBrush(1 - interval(t, 0.81, 1));
        brush.position.x -= 0.028 * m;
        brush.position.y -= 0.196 * m;
        brush.position.z -= 0.369 * m;
        faucet.rotation.y = -1.28 * tap;
        water.visible = tap > 0.32;
        water.scale.y = tap;
        paste.visible = t < 0.63;
        paste.scale.setScalar(0.38 * (1 - interval(t, 0.41, 0.63)));
      },
      {
        second: anchor(faucet, 0, 0.065, 0.105),
        otherGrip: "valve",
        sound: "water",
        pickup: liftBrush,
      },
    ),
  ];
  // Ceramic mug with an open top and an independent liquid level.
  const mug = prop(4.47, 0.995, 4.006, () => {
    part(0, 0, 0, 0.219, 0.267, 0.219, 0xe4d9bd, "cup", "ceramic");
    part(0, -0.127, 0, 0.219, 0.015, 0.219, 0xd9ccaf, "", "pole");
    part(0, 0.133, 0, 0.228, 0.228, 0.216, 0xf3ecdc, "", "ring", Math.PI / 2);
    part(-0.145, 0.006, 0, 0.151, 0.174, 0.31, 0xe4d9bd, "", "ring");
    for (const y of [-0.079, -0.059])
      part(0, y, 0, 0.222, 0.009, 0.222, 0x6b8c86, "", "pole");
  });
  mug.scale.setScalar(0.449);
  const liquid = prop(
    0,
    -0.12,
    0,
    () => part(0, 0, 0, 0.217, 0.008, 0.217, 0x452413, "", "pole"),
    mug,
  );
  liquid.visible = false;
  const brew = prop(4.8, 1.298, 3.972, () => {
    part(0, 0, 0, 0.115, 0.063, 0.037, 0x984330);
    part(0.03, 0, -0.023, 0.02, 0.02, 0.01, 0xefd9a2, "lit");
  });
  brew.scale.setScalar(0.62);
  const pour = prop(4.8, 1.165, 4.076, () =>
    part(0, 0, 0, 0.011, 1, 0.011, 0xab6c3d, "", "pole"),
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
          4.47 + 0.33 * m,
          0.995 + 0.042 * m + 0.042 * lift(m),
          4.006 + 0.07 * m,
        );
      },
      { sound: "ceramic" },
    ),
    step(
      "hold",
      "brew coffee",
      1.84,
      anchor(brew, 0, 0, -0.02),
      "press",
      (t) => {
        brew.position.z =
          3.972 + 0.011 * (interval(t, 0, 0.1) - interval(t, 0.89, 1));
        liquid.visible = t > 0.1;
        liquid.position.y = -0.12 + 0.211 * interval(t, 0.1, 0.91);
        const h = 1.22 - (1.037 + 0.449 * liquid.position.y);
        pour.visible = t > 0.08 && t < 0.92;
        pour.scale.set(1 + 0.14 * Math.sin(t * 115), h, 1);
        pour.position.y = 1.22 - 0.5 * h;
      },
      { sound: "brew", distance: 0.91 },
    ),
    step(
      "up",
      "Lift and sip",
      1.52,
      handle,
      "mug",
      (t) => {
        mug.position.set(
          4.8 - 0.16 * interval(t, 0.68, 0.99),
          1.037 + 0.112 * interval(t, 0.12, 0.38) - 0.154 * interval(t, 0.7, 1),
          4.076 -
            0.281 * interval(t, 0, 0.18) +
            0.066 * interval(t, 0.74, 0.95),
        );
        mug.quaternion.identity();
        liquid.position.y = 0.091 - 0.076 * interval(t, 0.43, 0.68);
        liquid.rotation.x =
          -0.22 * (interval(t, 0.3, 0.52) - interval(t, 0.63, 0.83));
      },
      { near: "sip", node: mug, sound: "sip" },
    ),
  ];
  const sandwich = prop(3.24, 0.99, 4.185, () => {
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
  sandwich.scale.setScalar(0.44);
  const cheese = prop(
    0.019,
    -0.02,
    -0.413,
    () => {
      part(0, 0, 0, 0.29, 0.023, 0.256, 0xf3b446, "", "box", 0, -0.17);
      for (const s of [-1, 1]) {
        part(s * 0.072, 0.024, 0, 0.146, 0.031, 0.146, 0xbf422c, "", "pole");
        part(s * 0.072, 0.04, 0, 0.115, 0.005, 0.115, 0xe0774b, "", "pole");
      }
    },
    sandwich,
  );

  const bread = prop(
    -0.524,
    0,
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

  const clip = prop(3.736, 1.126, 4.028, () => {
    part(0, -0.045, 0, 0.101, 0.11, 0.021, 0xd8c69c);
    part(0, -0.086, -0.012, 0.068, 0.027, 0.02, 0x6e492c);
  });
  clip.scale.setScalar(0.661);
  clip.rotation.x = 1.43;
  clip.visible = false;
  const lidEdge = anchor(lid, 0, 0.011, -0.21);
  const lunch = [
    step(
      "up",
      "Add cheese & tomato",
      0.56,
      anchor(cheese, -0.113, 0, -0.044),
      "fabric",
      (t) => {
        const m = smooth(t);
        cheese.position.set(
          0.019 * (1 - m),
          -0.02 + 0.206 * lift(m) + 0.095 * m,
          -0.413 * (1 - m),
        );
      },
      { sound: "cloth" },
    ),
    step(
      "left",
      "Top sandwich",
      0.5,
      anchor(bread, -0.112, 0.015, 0),
      "food",
      (t) => {
        const m = smooth(t);
        bread.position.set(-0.524 * (1 - m), 0.23 * lift(m) + 0.144 * m, 0);
        bread.rotation.y = 0.12 * lift(t);
      },
      { sound: "cloth" },
    ),
    step(
      "left",
      "Pack sandwich",
      0.78,
      anchor(sandwich, -0.128, 0.093, -0.055),
      "food",
      (t) => {
        const m = interval(t, 0.25, 0.74);
        sandwich.position.set(
          3.24 + 0.496 * m,
          0.99 + 0.218 * interval(t, 0, 0.28) - 0.204 * interval(t, 0.73, 1),
          4.185 - 0.04 * m,
        );
      },
      { second: lidEdge, otherGrip: "bar", sound: "cloth", distance: 1.16 },
    ),
    step(
      "down",
      "Close lid",
      0.48,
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
  part(5.2, 1.995, -3.62, 0.255, 0.047, 0.255, 0xafada8, "", "pole");
  const valve = prop(5.48, 1.34, -3.57, () => {
    part(0, 0, 0, 0.163, 0.163, 0.096, 0xb9baba, "", "round");
    part(0, 0.058, 0.058, 0.046, 0.166, 0.045, 0x7f8486);
    part(0, 0.12, 0.084, 0.025, 0.025, 0.01, 0xa53c24);
  });
  part(5.48, 1.34, -4.2, 0.05, 0.05, 1.26, 0x777b7d);
  valve.scale.setScalar(0.71);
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
    const stroke = 0.024 * (g.rub ?? Math.sin(12 * Math.PI * t));
    target = relative(
      0.005 + stroke,
      -0.08 + 0.007 * Math.cos(12 * Math.PI * t),
      -0.217,
    );
    rotation = new T.Euler(0.63, 0, 1.39 + stroke * 2.4, "ZXY");
  } else if (near === "sip") {
    const tip = interval(t, 0.32, 0.56) - interval(t, 0.61, 0.79);
    target = relative(-0.021, -0.115 + 0.038 * tip, -0.219 + 0.051 * tip);
    rotation = new T.Euler(0.43 * tip, Math.PI, 0, "XYZ");
  } else {
    target = relative(
      0,
      -0.173 - 0.44 * interval(t, 0.78, 1),
      -0.485 + 0.174 * interval(t, 0.77, 1),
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
