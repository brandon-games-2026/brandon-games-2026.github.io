import * as T from "./three.js";
const { PI, abs } = Math,
  S = T.MathUtils.smoothstep;

// Borrow the actual first lot. No second street, colliders or targets.
// The morning that was behind this door is still playing in its windows.
export function homecoming({
  doors,
  bicycle,
  part,
  prop,
  world,
  parkedLights,
  evening,
  tone,
  addresses,
}) {
  const home = doors[0],
    root = new T.Group();
  const facade = home.facade.clone(),
    door = home.pivot.clone(),
    bike = bicycle.bike.clone();
  facade.position.set(-home.a, 0, -home.b);
  door.position.set(
    home.pivot.position.x - home.a,
    home.pivot.position.y,
    home.pivot.position.z - home.b,
  );
  bike.position.set(-1.56, 0.096, 3.1);
  bike.rotation.set(0.067, -0.18, 0, "YXZ");
  root.add(facade, door, bike, addresses.homePlate);
  world.add(root);
  prop(
    0,
    0,
    0,
    () => {
      part(-4.3, 0, 5.05, 1, 1, 1, 0x9f2722, "lacquer", "sedan");
      part(
        -4.3,
        0.104,
        5.05,
        4.16,
        7.9,
        1,
        0x120d09,
        "shade",
        "plane",
        -PI / 2,
      );
      part(0, 0.16, -3.2, 3, 0.046, 6.45, 0x895641, "wood");
      for (const side of [-1, 1]) {
        part(side * 1.1, 1.43, -3, 0.07, 2.86, 6, 0x835938);
        for (let i = 1; i < 5; i++)
          part(side * 0.94, 1.33, -1.4 * i, 0.13, 2.39, 0.14, 0xeab87d, "lit");
      }
      part(0, 1.4, -6.1, 2.1, 2.5, 0.1, 0xffddb5, "lit");
    },
    root,
  );
  const light = prop(
    0,
    0,
    0,
    () => {
      for (const side of [-1, 1]) {
        part(
          -4.3 + side * 0.72,
          0.674,
          7.434,
          0.347,
          0.159,
          0.054,
          0xff3d14,
          "lit",
        );
        part(
          -4.3 + side * 0.72,
          0.68,
          7.49,
          1.7,
          1.47,
          1,
          0xff230b,
          "glow",
          "plane",
        );
      }
    },
    root,
  );
  const windows = prop(
    0,
    0,
    0,
    () => {
      // Left window wakes in bed. Right window has already tried the key.
      part(2.98, 1.81, 0.211, 1.57, 1.46, 1, 0xffe1a8, "feed0", "plane");
      part(5.65, 1.81, 0.211, 1.57, 1.46, 1, 0xe5eedd, "feed1", "plane");
    },
    root,
  );
  function hide() {
    root.visible = false;
  }
  hide();
  function place(e) {
    const { x, z, angle, dx, dz, start } = e.lane;
    // Fit the driveway and the back wall between real parked vehicles.
    const cars = [];
    for (const [a, b] of parkedLights) {
      if (abs((a - x) * dz - (b - z) * dx) < 7)
        cars.push((a - x) * dx + (b - z) * dz);
    }
    let d = Math.min(start + 38, 21);
    for (let k = 0; k < 48; k++) {
      const v = d + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
      if (
        v > 25 ||
        v - start < 23 ||
        cars.some((c) => c > v - 10 && c < v + 13)
      )
        continue;
      d = v;
      break;
    }
    e.distance = d;
    root.position.set(x + dx * d, 0, z + dz * d);
    root.rotation.y = angle + PI;
  }
  function tick(e, along, blink, shoes) {
    if (e.distance === undefined) place(e);
    const { t, lane } = e,
      gap = e.distance - along;
    const { x, z } = root.position;
    if (!e.call && t >= 0.29) {
      e.call = true;
      evening.bell(x, z);
    }
    if (!e.shut && (gap < 20 || t >= 5.21)) e.shut = t;
    const shut = e.shut ? t - e.shut : -1;
    door.rotation.y = 1.52 * (1 - S(shut, 0, 0.36));
    if (shut >= 0.34 && !e.slam) {
      e.slam = true;
      const out = evening.source(x, z);
      shoes.play(10, 0.74, 0.79, out, 0, 1120);
      tone(63, 0.42, 0.14, 0, out);
    }
    light.visible = shut >= 0.34;
    windows.visible = shut < 0.34;
    if (!e.cut && (gap < 12.6 || shut > 1.78)) e.cut = t;
    const age = e.cut ? t - e.cut : -1;
    blink.value = Math.max(
      S(t, 0, 0.22) * (1 - S(t, 0.33, 0.76)),
      S(age, 0, 0.19) * (1 - S(age, 0.34, 0.84)),
    );
    root.visible = t >= 0.26 && age < 0.24;
    if (age >= 0.25 && !e.reply) {
      e.reply = true;
      // The same bell answers from directly behind the listener.
      evening.bell(
        lane.x + lane.dx * (along - 3),
        lane.z + lane.dz * (along - 3),
      );
    }
    return age > 0.85;
  }
  return { tick, hide };
}
