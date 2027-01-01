// The directory, walls, route finder and collision use the same four-metre grid.
import { sidelong } from "./glance.js?v=47";
import * as T from "./three.js";
export const wards = [
  "#########.#########",
  "#.B.#.....#...#.C.#",
  "#...#.###.#.#.#...#",
  "#.....#...#.#.....#",
  "##.##.#.###.###.#.#",
  "#...#...#...#...#.#",
  "#.#.###.#.###.###.#",
  "#.#.....#.....#...#",
  "#.###.#.#.###.#.#.#",
  "#...#.#.M.#...#.#.#",
  "###.#.#####.###.#.#",
  "#...#...#...#.....#",
  "#.###.#.#.###.#.#.#",
  "#.A.#.#...#...#...#",
  "#...#.#.###.###...#",
  "#.....#..M....#...#",
  "#########.#########",
];
export const schoolPlan = [
  "#######G#######",
  "#...#.....#...#",
  "#.#.###.#.#.#.#",
  "#.#...#.#...#.#",
  "#.###.#.#####.#",
  "#...#...#.....#",
  "###.###.#.###.#",
  "#...#...M.#...#",
  "#.#.#.###.#.#.#",
  "#.#...#...#.#.#",
  "#.#####.###.#.#",
  "#.D.#...#...#.#",
  "#...#.###.###.#",
  "#......M......#",
  "#######.#######",
];

const names = {
  A: "03   SLEEP STUDY",
  B: "01   RECORDS",
  C: "05   FAMILY ROOM",
  D: "ROOM  315",
  G: "PICKUP",
};
const digits = { A: 3, B: 1, C: 5 };
const { sin, cos, PI, hypot, abs, min, max } = Math,
  half = PI / 2,
  S = T.MathUtils.smoothstep;
const dirs = [
  [0, -1, 0],
  [-1, 0, half],
  [0, 1, PI],
  [1, 0, -half],
];
const cream = 0xe8e1ca,
  iron = 0x435455,
  red = 0xab3027,
  black = 0x13191b,
  brass = 0xb58b53;
export function wings({
  school,
  art,
  memory,
  panel,
  group,
  block,
  bench,
  clock,
  contact,
  note,
  mark,
  seal,
  noise,
  tone,
  shoes,
}) {
  const { box, plane, label, lamp, shadow, floor, round, texture } = art;
  const grid = school ? schoolPlan : wards,
    rows = grid.length,
    mid = grid[0].length >> 1,
    origin = school ? -56 : -96;
  const X = (c) => (c - mid) * 4,
    Z = (r) => origin + 4 * r;
  const cell = (x, z) => [
    Math.round(x / 4) + mid,
    Math.round((z - origin) / 4),
  ];
  const open = (c, r) => grid[r]?.[c] && grid[r][c] !== "#";
  // Test the short line to the wall edge against the same grid as
  // movement. A sighting in the next corridor must not spend this one.
  const corners = sidelong({
    scene: group(0, 0, 0),
    own: art.own,
    interval: school ? 13 : 17,
    clear(x, z, s) {
      const endX = s.x + 0.22 * s.tx,
        endZ = s.z + 0.22 * s.tz;
      const n = Math.ceil(hypot(endX - x, endZ - z) * 2.5);
      for (let k = 1; k < n; k++) {
        const [c, r] = cell(x + ((endX - x) * k) / n, z + ((endZ - z) * k) / n);
        if (!open(c, r)) return false;
      }
      return true;
    },
  });
  const tint = school ? 0x38636b : 0x50736b;
  const order = (memory.calls ??= []);
  const mapPoints = [],
    targets = [],
    done = new Set(),
    paths = [],
    events = [],
    displays = [];
  const code = order.map((k) => digits[k]);
  let time = 0,
    step = 0,
    unlocked = false,
    slide = -1,
    flash = -10,
    trail = false,
    phone = false,
    wrong = 0;
  const doorZ = origin + (school ? 2 : -1.8);
  const shortcut = school ? [4, 11] : [9, 10];
  let shortcutRise = -1;
  const [sc, sr] = shortcut;
  const circuit = group(X(sc), 0, Z(sr));
  const clear = () => (school ? done.has("D") : done.size === 3);
  // One decal per tile, so the two chevrons don't each require a draw call.
  const stamp = mark();
  const paint = texture(256, 384, (c) => {
    c.drawImage(stamp.image, 17, 157, 222, 222);
    c.strokeStyle = school ? "#fff3c4" : "#a3251d";
    c.lineWidth = 15;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(48, 101);
    c.lineTo(128, 21);
    c.lineTo(208, 101);
    c.stroke();
  });

  const sign = (txt, w = 640) =>
    label([txt], "#172f30", "#ffeed4", false, w, 112);
  const prints = [...memory.morning, memory.bus, memory.cell].filter(Boolean);
  if (!prints.length) prints.push(note(["You were", "here before."]));

  function walk(x, z) {
    if (!school && (z > -30 || z < -98)) return;
    if (school && z > 2) return abs(x) < 1.64 && z < 5.55;
    if (school && z < origin - 1.55) return false;
    if ((!unlocked || time - slide < 1.18) && abs(x) < 2.1 && z < doorZ + 0.36)
      return false;
    for (const a of [-0.31, 0.31])
      for (const b of [-0.31, 0.31]) {
        const [c, r] = cell(x + a, z + b);
        if (c === mid && (r === rows || (!school && r === -1))) continue;
        if (
          c === sc &&
          r === sr &&
          shortcutRise >= 0 &&
          time - shortcutRise > 0.96
        )
          continue;
        if (!open(c, r)) return false;
      }
    return true;
  }
  // Keep a long way around the shortcut. Both sides of each grille open together.
  function grille(parent, z, width) {
    // Flush both sides of the batch boundary. Only these bars should rise.
    art.flush();
    for (let i = -8; i <= 8; i++)
      box((i * width) / 17, 1.56, z, 0.044, 3.12, 0.064, iron);
    for (let y of [0.12, 1.03, 2.14, 3.08])
      box(0, y, z, width, 0.09, 0.09, iron);
    art.flush(parent);
  }
  circuit.rotation.y = school ? half : 0;
  for (let d of [-1, 1]) {
    grille(circuit, d * 2, 4);
    plane(
      0,
      1.57,
      d * 2.08,
      1.7,
      0.32,
      sign("STAFF ONLY"),
      d > 0 ? 0 : PI,
      "glow",
      circuit,
    );
  }
  for (let d of [-1, 1]) {
    const w = school
      ? panel(X(sc), Z(sr) + 2 * d, d > 0 ? PI : 0)
      : panel(X(sc) + 2 * d, Z(sr), -d * half);
    w.box(0, 1.71, -0.1, 4, 3.42, 0.2, tint);
  }
  const gateBars = group(0, 0, doorZ);
  grille(gateBars, 0, 4);
  if (school) seal(0, origin - 2, 0, "MAIN ROAD", 2, "house");
  const extent = rows * 4,
    depth = origin + extent / 2 - 2;
  floor(
    0,
    0,
    depth,
    grid[0].length * 4,
    extent,
    false,
    school ? 0xcab38a : 0xd6ded8,
  );
  floor(0, 3.42, depth, grid[0].length * 4, extent, true);
  if (school) {
    for (let d of [-1, 1])
      panel(2 * d, 4, -d * half).box(0, 1.71, -0.1, 4, 3.42, 0.2, cream);
    panel(0, 6, PI).box(0, 1.71, -0.1, 4, 3.42, 0.2, tint);
    floor(0, 0, 4, 4, 4);
    floor(0, 3.42, 4, 4, 4, true);
    seal(0, 6, PI, "DISMISSAL", null);
  }
  const stripe = school ? 0xc58a34 : 0x78958b;
  const lockerColors = [0x825342, 0xb38b55, 0x496270, 0x597c74];
  const posters = [
    sign("NO VISITORS"),
    sign("QUIET PLEASE"),
    sign("STAFF  /  315"),
  ];
  // The observation glass plays the player's own view several seconds late.
  // Only two old replay slots are reused. No images leave the device.
  function monitor(x, z, ry, y, offset, w, h) {
    const g = group(x, y, z, ry);
    const screen = plane(
      0,
      0,
      offset,
      w,
      h,
      prints[0],
      0,
      "glow",
      g,
      0,
      0,
      0xbbccc0,
    );
    box(
      w * 0.45,
      h * 0.37,
      offset + 0.003,
      0.036,
      0.027,
      0.005,
      red,
      0,
      g,
      "glow",
    );
    g.visible = false;
    displays.push({ g, screen, x, z, nx: sin(ry), nz: cos(ry) });
  }
  let nextCopy = 0,
    previous,
    playback,
    slot = 8,
    recording = false;
  // A single glass panel can hold the last two frames while the rest of
  // the wing continues to run. Never change UVs on a shared replay texture.
  let watching,
    stillSince = 0,
    anchorX = 0,
    anchorZ = 0,
    recalled = false;
  function capture(renderer, frame, remember) {
    if (watching) return;
    if (!recording || time < nextCopy) return;
    nextCopy = time + 1.85;
    playback = previous;
    previous = remember(renderer, frame, slot);
    slot = slot === 8 ? 12 : 8;
    if (playback)
      for (const { screen } of displays) screen.material.map = playback;
  }
  function observe(x, z, yaw) {
    if (!recording || !playback) return;
    if (hypot(x - anchorX, z - anchorZ) > 0.12) {
      anchorX = x;
      anchorZ = z;
      stillSince = time;
    }
    const forwardX = sin(yaw),
      forwardZ = cos(yaw);
    for (const pane of displays) {
      const dx = x - pane.x,
        dz = z - pane.z,
        d2 = dx * dx + dz * dz;
      // Reject the backs of screens before testing how close the player is.
      pane.g.visible = d2 < 13.5 ** 2 && dx * pane.nx + dz * pane.nz > 0.14;
      if (
        !pane.g.visible ||
        school ||
        recalled ||
        d2 > 3.45 ** 2 ||
        d2 < 0.75 ** 2 ||
        time - stillSince < 1.04 ||
        time - flash < 2.5
      )
        continue;
      const range = Math.sqrt(d2);
      if (
        dx * forwardX + dz * forwardZ < range * 0.94 ||
        dx * pane.nx + dz * pane.nz < range * 0.8
      )
        continue;
      recalled = true;
      const geometry = new T.PlaneGeometry(1, 1);
      art.own.add(geometry);
      watching = {
        pane,
        start: time,
        turn: 0,
        original: pane.screen.geometry,
        range,
        dx: dx / range,
        dz: dz / range,
      };
      pane.screen.geometry = geometry;
    }
    if (!watching) return;
    const w = watching,
      { pane, range, dx, dz } = w,
      mesh = pane.screen;
    const elapsed = time - w.start;
    if (elapsed >= 4.7) {
      mesh.geometry = w.original;
      mesh.material.map = playback;
      mesh.material.color.setHex(0xbbccc0);
      nextCopy = time + 0.16;
      watching = null;
      return;
    }
    // Rewind the same approach twice. The third run arrives in the sealed
    // room, and four small soles cross the threshold toward the real player.
    const beat = Math.floor(elapsed / 0.46);
    const third = beat >= 4;
    const last = memory.cell || memory.bus || prints[0];
    mesh.material.map = beat >= 6 ? last : beat % 2 ? previous : playback;
    const t = (elapsed % 0.46) / 0.46;
    const advance = beat >= 6 ? S(elapsed, 2.76, 4.55) : t;
    const lean = 0.011 * sin(PI * 2 * t);
    const halfSpan = 0.48 - advance * (beat >= 6 ? 0.23 : 0.066);
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(
        i,
        0.5 + halfSpan * (i % 2 ? 1 : -1),
        0.5 + lean + halfSpan * (i < 2 ? 1 : -1),
      );
    uv.needsUpdate = true;
    const gain = (1 - S(elapsed, 4.23, 4.67)) * (0.93 + 0.04 * cos(time * 72));
    mesh.material.color.setRGB(0.63 * gain, 0.82 * gain, 0.76 * gain);
    if (w.turn <= beat) {
      w.turn = beat + 1;
      if (beat < 8)
        shoes.step(8, 0, beat % 2 ? 1 : -1, undefined, third ? 0.27 : 0.125);
      if (beat >= 4 && beat < 8) {
        const foot = soles[++beats % soles.length],
          s = beat % 2 ? 1 : -1;
        const dist = 0.32 + ((range - 0.51) * (beat - 4)) / 3;
        foot.position.set(
          pane.x + dx * dist + 0.085 * s * dz,
          0.021,
          pane.z + dz * dist - 0.085 * s * dx,
        );
        foot.rotation.y = Math.atan2(-dx, -dz) + 0.093 * s;
        foot.visible = true;
        delay = time + 1.8;
      }
      if (beat === 8) shoes.play(11, 0.23, 0.55, undefined, 0.1, 910);
    }
  }
  function wall(c, r, dc, dr, ry) {
    const x = X(c) + 2 * dc,
      z = Z(r) + 2 * dr,
      p = panel(x, z, ry);
    p.box(0, 1.71, -0.105, 4.02, 3.43, 0.21, school ? 0xf5e5b8 : 0xe2e2d7);
    p.box(0, 0.62, 0.014, 4, 1.24, 0.033, tint);
    p.box(0, 1.26, 0.025, 4, 0.073, 0.05, stripe);
    p.box(0, 0.075, 0.034, 4, 0.15, 0.08, iron);
    const key = abs(31 * c + 17 * r + dc * 11 + dr * 7);
    if (school && c === 12 && r === 5 && dr === -1) return;
    if (
      grid[r][c] !== "." ||
      r === rows - 1 ||
      r === 0 ||
      ([1, 2, 3, 15, 16, 17].includes(c) &&
        [1, 2, 3, 11, 12, 13, 14, 15].includes(r))
    )
      return;
    if (school && key % 3 === 0) {
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) * 0.53;
        p.box(u, 1.04, 0.098, 0.524, 2, 0.168, lockerColors[(key + i) % 4]);
        p.box(u + 0.184, 1.05, 0.2, 0.048, 0.2, 0.06, brass);
        for (let j = 0; j < 3; j++)
          p.box(u, 1.71 + j * 0.052, 0.185, 0.25, 0.018, 0.014, black);
      }
    } else if (key % 4 === 0) {
      p.box(0, 1.24, 0.05, 1.46, 2.48, 0.092, iron);
      p.box(0, 1.19, 0.105, 1.32, 2.38, 0.068, school ? 0x7e492e : 0x9a8b6e);
      p.box(0, 1.78, 0.15, 0.66, 0.45, 0.04, black);
      monitor(x, z, ry, 1.78, 0.18, 0.59, 0.332);
      p.print(0, 1.38, 0.154, 0.75, 0.146, posters[key % 3]);
      p.box(0.45, 1.08, 0.157, 0.18, 0.067, 0.113, brass);
      p.box(0, 2.63, 0.074, 0.112, 0.122, 0.13, key % 5 ? iron : red);
    } else if (key % 3 === 0) {
      p.box(0, 1.87, 0.057, 2.41, 1.04, 0.096, iron);
      p.box(0, 1.87, 0.112, 2.26, 0.94, 0.018, 0x151d21);
      monitor(x, z, ry, 1.87, 0.127, 1.64, 0.915);
      for (let j = -3; j <= 3; j++)
        p.box(j * 0.31, 1.87, 0.142, 0.029, 0.94, 0.036, iron);
      p.box(0, 1.31, 0.13, 2.53, 0.09, 0.25, cream);
    } else if (!school) p.box(0, 0.91, 0.093, 4, 0.092, 0.147, 0x987655);
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < grid[r].length; c++) {
      if (!open(c, r)) continue;
      const id = grid[r][c],
        x = X(c),
        z = Z(r);
      for (const [dc, dr, ry] of dirs) {
        const a = c + dc,
          b = r + dr;
        if (
          open(a, b) ||
          (a === sc && b === sr) ||
          b === rows ||
          (b < 0 && !school)
        )
          continue;
        wall(c, r, dc, dr, ry);
      }
      // A convex edge where a lit cross-passage joins this corridor.
      for (const [nx, nz] of dirs) {
        if (!open(c + nx, r + nz)) continue;
        for (const side of [-1, 1]) {
          const tx = nz * side,
            tz = -nx * side;
          const u = c + nx - tx,
            v = r + nz - tz;
          if (!open(c - tx, r - tz) || open(u, v) || (u === sc && v === sr))
            continue;
          corners.add(x + 2 * (nx - tx), z + 2 * (nz - tz), nx, nz, tx, tz);
        }
      }
      const long = open(c - 1, r) && open(c + 1, r);
      lamp(x, 3.42, z, long ? 0 : half, id === "." && (c * 7 + r) % 8 === 0);
      if (id === "M") mapPoints.push([c, r]);
      if (names[id]) targets.push({ id, c, r, x, z });
      if ((r + c) % 5 === 1 && id === ".") shadow(x, z, 5, 4);
      if (
        id === "." &&
        r > 0 &&
        r < rows - 1 &&
        dirs.filter(([i, j]) => open(c + i, r + j)).length === 2
      ) {
        for (const [dc, dr] of dirs)
          if (open(c + dc, r + dr))
            box(
              x + dc,
              0.006,
              z + dr,
              dc ? 2.06 : 0.07,
              0.01,
              dr ? 2.06 : 0.07,
              stripe,
            );
      }
    }
  function action(
    label,
    x,
    y,
    z,
    fn,
    pose,
    active = () => true,
    kind = "point",
    node,
    offset = 0,
    height = 0,
  ) {
    const point = node
      ? () => node.localToWorld(new T.Vector3(0, height, offset))
      : null;
    contact(label, x, y, z, label === "Trace" ? 2.95 : 2.02, {
      perform: fn,
      pose,
      active,
      kind,
      point,
    });
  }
  const chart = texture(1024, 704, () => {});
  function refresh() {
    const c = chart.image.getContext("2d");
    c.fillStyle = school ? "#283f38" : "#ece4cc";
    c.fillRect(0, 0, 1024, 704);
    const fg = school ? "#fff6dd" : "#222b2b";
    const text = (t, x, y, size, col = fg) => {
      c.fillStyle = col;
      c.font = "bold " + size + "px sans-serif";
      c.fillText(t, x, y, 420);
    };
    const size = school ? 37 : 30;
    c.fillStyle = school ? "#122a26" : "#7c8a81";
    c.fillRect(27, 66, grid[0].length * size, rows * size);
    grid.forEach((line, r) =>
      [...line].forEach((id, col) => {
        if (id === "#" && !(col === sc && r === sr && shortcutRise >= 0))
          return;
        c.fillStyle = school ? "#ddd0a5" : "#fcf8e9";
        const x = 27 + col * size,
          y = 66 + r * size;
        c.fillRect(x, y, size + 0.5, size + 0.5);
        if (names[id] || id === "M" || (!school && r === 0)) {
          c.fillStyle = done.has(id)
            ? "#318361"
            : id === "M"
              ? "#426780"
              : "#ae3123";
          c.fillRect(x - 4, y - 4, size + 8, size + 8);
          text(
            id === "M" ? "M" : digits[id] || (id === "D" ? "E" : "↑"),
            x + 5,
            y + size - 4,
            size - 4,
            "white",
          );
        }
      }),
    );
    text(school ? "AFTER SCHOOL" : "NIGHT WARD", 620, 101, 48);
    const lines = school
      ? [
          "Find Evie’s desk.",
          "Lift the lid.",
          "Ring the bells",
          "at the pickup gate.",
        ]
      : [
          "Answer all 3 calls.",
          "03    Sleep Study",
          "01    Records",
          "05    Family Room",
        ];
    lines.forEach((t, i) =>
      text(
        t,
        620,
        197 + i * 65,
        35,
        !school && i > 0 && done.has("ABC"[i - 1]) ? "#267753" : fg,
      ),
    );
    text("M     DIRECTORY", 620, 520, 27);
    text("↑      " + (school ? "PICKUP" : "VISITING HOURS"), 620, 567, 27);
    text(school ? "Follow the chalk" : "Pull the red cords", 620, 651, 33);
    chart.needsUpdate = true;
  }
  refresh();
  function route(x, z) {
    // Come down the centre aisle in the classroom and Family Room. The side aisles
    // contain chairs and the model houses that appear after the call.
    const aisle = (c, r) =>
      open(c, r) &&
      (school ? r !== 12 || c > 3 || c === 2 : r > 2 || c < 15 || c === 16);
    const [c, r] = cell(x, z),
      queue = [[c, r, []]],
      seen = new Set();
    for (const [a, b, path] of queue) {
      if (seen.has(a + 100 * b)) continue;
      seen.add(a + b * 100);
      const target = targets.find((o) => o.c === a && o.r === b);
      if (
        clear()
          ? a === mid && b === 0
          : target && !done.has(target.id) && target.id !== "G"
      )
        return path;
      for (const [i, j] of dirs)
        if (
          aisle(a + i, b + j) ||
          (a + i === sc && b + j === sr && shortcutRise >= 0)
        )
          queue.push([a + i, b + j, [...path, [a + i, b + j]]]);
    }
    return [];
  }
  function trace(x, z) {
    const path = [cell(x, z), ...route(x, z)];
    paths.forEach((p) => (p.userData.onRoute = p.visible = false));
    path.forEach(([c, r], i) => {
      if (!paths[i]) {
        const g = group(0, 0.022, 0);
        plane(0, 0, -0.222, 0.715, 1.07, paint, 0, "ink", g, -half);
        paths.push(g);
      }
      const g = paths[i],
        [a, b] = path[i + 1] || [c, r - 1];
      g.userData.onRoute = true;
      g.visible = true;
      g.position.set(X(c), 0.022, Z(r));
      g.rotation.y = Math.atan2(c - a, r - b);
    });
    trail = true;
  }
  for (const [c, r] of mapPoints) {
    const x = X(c),
      z = Z(r) - 1.9;
    box(x, 1.63, z, 3.14, 2.18, 0.14, iron);
    plane(x, 1.63, z + 0.079, 3, 2.04, chart, 0, "glow");
    const px = x - 1.5 + (3 * (27 + (c + 0.5) * (school ? 37 : 30))) / 1024,
      py = 2.65 - (2.04 * (66 + (r + 0.5) * (school ? 37 : 30))) / 704;
    box(px, py, z + 0.093, 0.17, 0.17, 0.012, red, 0, null, "glow");
    plane(px, py, z + 0.105, 0.15, 0.15, sign("X", 112), 0, "glow");
    plane(
      x,
      2.92,
      z + 0.09,
      2.54,
      0.27,
      sign("X   YOU ARE HERE   /   HOLD TO TRACE", 1024),
      0,
      "glow",
    );
    action("Trace", x - 0.61, 1.275, z + 0.123, () => {
      trace(x, z + 1.9);
      noise(0.37, 0.18, 1900);
    });
  }
  // A strip light above each pull changes from red to green. The same
  // sequence becomes the child's combination later in this playthrough.
  function lampBar(g, y = 2.48) {
    const bulb = box(0, y, 0.19, 0.58, 0.114, 0.115, 0xff3020, 0, g, "lamp");
    const halo = plane(
      0,
      y,
      0.28,
      2.22,
      1.16,
      art.flare,
      0,
      "halo",
      g,
      0,
      0,
      0xff2911,
    );
    return (ok) => {
      bulb.material.color.setHex(ok ? 0x59ffaf : 0xff3212);
      halo.material.color.setHex(ok ? 0x4dffa2 : 0xff3014);
    };
  }
  const markers = [];
  let phonePulse = false;
  function pulse(line = false) {
    phonePulse = line;
    flash = time;
    shoes.play(10, 0.33, 0.8);
    noise(0.22, 0.15, 1200);
  }
  function release() {
    unlocked = true;
    slide = time;
    shoes.play(11, 0.49, 0.55);
    tone(72, 0.87, 0.071);
  }
  function resolve(id, x, z) {
    done.add(id);
    if (!school) order.push(id);
    if (done.size === 1) shortcutRise = time;
    pulse();
    refresh();
    for (const m of markers) m.update();
    if (clear() && !school) release();
    if (trail) trace(x, z);
  }
  function bed(x, z) {
    box(x, 0.48, z, 1.18, 0.11, 2.25, iron);
    box(x, 0.64, z, 1.15, 0.24, 2.2, cream, 0, null, "normal", round);
    box(
      x,
      0.82,
      z - 0.73,
      0.94,
      0.19,
      0.52,
      0xfff7dc,
      0,
      null,
      "normal",
      round,
    );
    box(x, 0.77, z + 0.37, 1.2, 0.18, 1.54, 0x879d98, 0, null, "normal", round);
    for (const d of [-1, 1]) {
      box(x, 0.81, z + d * 1.13, 1.18, 0.54, 0.065, 0x597c74);
      for (const i of [-1, 1])
        box(x + i * 0.55, 0.59, z + d * 1.13, 0.064, 1.09, 0.07, iron);
    }
    shadow(x, z, 2.5, 3.7);
    block(x, z, 1.25, 2.38);
  }
  function desk(x, z, d, movable = false) {
    box(x, 0.73, z, 1.32, 0.091, 0.67, 0xb08b56);
    for (const s of [-1, 1])
      for (const i of [-1, 1])
        box(x + 0.56 * s, 0.37, z + 0.24 * i, 0.045, 0.74, 0.044, iron);
    if (!movable) {
      box(x, 0.42, z + d * 0.66, 0.5, 0.07, 0.5, tint);
      box(x, 0.65, z + d * 0.89, 0.52, 0.47, 0.068, tint);
      for (const s of [-1, 1])
        box(x + 0.2 * s, 0.21, z + d * 0.66, 0.044, 0.42, 0.4, iron);
    }
    shadow(x, z, 2.1, 2.4);
    block(x, z + d * 0.27, 1.32, 1.34);
  }
  function picture(x, y, z, w, h, map) {
    box(x, y, z, w + 0.11, h + 0.11, 0.065, 0x463726);
    plane(x, y, z + 0.04, w, h, map, 0, "glow");
  }
  function call({ id, x, z }) {
    const wallZ = z - 1.86;
    const frame = group(x, 0, wallZ),
      signal = lampBar(frame);
    box(x, 1.68, wallZ, 0.62, 0.97, 0.17, cream);
    box(x, 1.66, wallZ + 0.1, 0.51, 0.87, 0.045, iron);
    plane(
      x,
      1.75,
      wallZ + 0.135,
      0.42,
      0.36,
      sign("0" + digits[id], 164),
      0,
      "glow",
    );
    plane(x, 2.2, wallZ + 0.145, 2.86, 0.34, sign(names[id]), 0, "glow");
    const cord = group(x, 1.46, wallZ + 0.18),
      pull = group(x, 1.07, wallZ + 0.205);
    box(0, -0.195, 0, 0.033, 0.41, 0.033, cream, 0, cord);
    box(0, 0, 0, 0.34, 0.109, 0.119, red, 0, pull, "glow", round);
    // Set the shut-off low enough for a hand to clasp, with the cable
    // attached at the same depth and a real socket on the lower lip.
    box(x, 1.455, wallZ + 0.186, 0.074, 0.085, 0.064, brass);
    box(0, 0, 0, 0.052, 0.16, 0.052, red, 0, pull);
    const after = group(x, 0, z);
    after.visible = false;
    const texts = {
      A: ["You walked", "in your sleep."],
      B: ["Dad signed", "me out twice."],
      C: ["You promised.", "3:15 at the gate."],
    };
    plane(
      1.05,
      1.54,
      -1.744,
      1.19,
      0.81,
      note(texts[id]),
      0,
      "glow",
      after,
      0,
      -0.075,
    );
    let when = -1;
    action(
      "Call",
      x,
      1.07,
      wallZ + 0.205,
      () => {
        resolve(id, x, z);
        signal(true);
        when = time;
        after.visible = true;
        tone(893, 0.22, 0.036);
        tone(516, 0.36, 0.042, 0.19);
      },
      (t) => {
        pull.position.y = 1.07 - 0.31 * t;
        cord.scale.y = 1 + 0.78 * t;
      },
      () => when < 0,
      "handle",
      pull,
    );
    // The return view holds something that wasn't there on the way in.
    const reveal = group(x, 0, z);
    reveal.visible = false;
    if (id === "A") {
      for (const d of [-1, 1])
        for (let j = 0; j < 2; j++) {
          bed(x + 4.99 * d, z + j * 4);
          if (!j && d > 0) clock(x + 3.26 * d, 2.12, wallZ, 0);
          const photo = prints[(j + (d > 0 ? 1 : 0)) % prints.length];
          if (photo)
            plane(
              4.99 * d,
              1.32,
              j * 4 - 0.8,
              1.04,
              0.58,
              photo,
              0,
              "glow",
              reveal,
            );
        }
      // An oversized inspection screen at the bedside offers a close look.
      box(x - 1.16, 1.56, wallZ, 1.38, 0.84, 0.14, iron);
      monitor(x - 1.16, wallZ, 0, 1.56, 0.083, 1.26, 0.71);
      // A matching call on the empty bed answers after the player leaves.
      for (const d of [-1, 1])
        box(4.99 * d, 1.29, 5.14, 0.52, 0.09, 0.07, red, 0, reveal, "lamp");
    }
    if (id === "B") {
      const tag = label(
        ["EVIE   /   " + memory.address],
        "#dbc69a",
        "#372f23",
        false,
        256,
        62,
      );
      for (let i = 0; i < 8; i++) {
        const a = x + (i < 4 ? -1 : 1) * (2.2 + (i % 4) * 0.91);
        box(a, 1.14, z - 1.34, 0.88, 2.28, 0.91, iron);
        for (let j = 0; j < 5; j++) {
          box(a, 0.235 + j * 0.45, z - 0.871, 0.828, 0.414, 0.072, 0x899585);
          box(a, 0.18 + j * 0.45, z - 0.794, 0.277, 0.055, 0.113, black);
          plane(a, 0.307 + j * 0.45, z - 0.825, 0.433, 0.092, tag);
        }
      }
      for (let d of [-1, 1]) {
        block(x + 3.54 * d, z - 1.34, 3.69, 0.91);
        for (let j = 0; j < 3; j++) {
          const a = x + d * 4.98,
            b = z + 1.7 + j * 1.86;
          box(a, 1.12, b, 0.71, 2.24, 1.83, 0x626d60);
          block(a, b, 0.71, 1.83);
          for (let k = 0; k < 4; k++)
            box(a - d * 0.345, 0.4 + k * 0.5, b, 0.157, 0.08, 1.82, iron);
        }
      }
      art.flush();
      for (let i = 0; i < 28; i++) {
        const a = sin(i * 42) * 2.36,
          b = 1.72 + i * 0.21;
        plane(
          a,
          0.018 + i * 0.0002,
          b,
          0.46,
          0.325,
          prints[i % prints.length] || tag,
          0,
          "glow",
          null,
          -half,
          i * 2,
        );
      }
      art.flush(reveal);
    }
    if (id === "C") {
      const captions = [
        "I was",
        "in the car",
        "with you.",
        "You left",
        "my door",
        "open.",
      ];
      const family = memory.morning.length >= 3 ? [...new Set(prints)] : [];
      while (family.length < 6)
        family.push(
          label(
            [captions[family.length]],
            "#f4dfaa",
            "#4e322a",
            true,
            412,
            234,
          ),
        );
      for (let i = -3; i <= 3; i++) {
        if (!i) continue;
        const a = x + 1.57 * i;
        picture(
          a,
          1.58,
          wallZ - 0.036,
          1.21,
          0.72,
          family[i + (i > 0 ? 2 : 3)],
        );
        desk(a, z + 1, 1);
      }
      art.flush();
      for (let j = 0; j < 8; j++) {
        const a = (j % 2 ? 1 : -1) * (1.43 + Math.floor(j / 2) * 0.92);
        box(a, 0.42, 5.84, 0.83, 0.84, 0.74, cream, 0, null);
        for (const d of [-1, 1])
          box(
            a + d * 0.225,
            1.02,
            5.84,
            0.58,
            0.09,
            0.85,
            red,
            0,
            null,
            "normal",
            undefined,
            0,
            -d * 0.53,
          );
        box(a, 0.87, 5.84, 0.91, 0.12, 0.8, red, 0, null);
        box(a, 0.38, 5.45, 0.23, 0.59, 0.03, iron, 0, null);
      }
      art.flush(reveal);
    }
    events.push((px, pz, yaw) => {
      if (when < 0) return;
      const t = time - when;
      if (
        !reveal.visible &&
        t > 0.18 &&
        (cos(yaw) > 0.5 || hypot(px - x, pz - z) > 11)
      ) {
        reveal.visible = true;
        if (id === "C")
          for (const d of [-1, 1]) block(x + d * 2.81, z + 5.84, 3.78, 0.8);
        shoes.play(12, 0.29, 0.72, undefined, 0.35, 950);
      }
    });
  }
  function combine() {
    const drawing = texture(600, 380, (c) => {
      c.fillStyle = "#f8e2af";
      c.fillRect(0, 0, 600, 380);
      c.fillStyle = "#554332";
      c.textAlign = "center";
      c.font = "53px Hand, cursive";
      c.fillText("You came when I called", 300, 78, 560);
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(117 + 181 * i, 186);
        c.rotate(0.1 * sin(i * 8));
        c.strokeStyle = "#99432c";
        c.lineWidth = 6;
        c.strokeRect(-64, -64, 128, 128);
        c.font = "bold 106px Hand, cursive";
        c.fillText(code[i], 0, 38);
        c.restore();
      }
      c.font = "51px Hand, cursive";
      c.fillText("Ring them in this order.", 300, 331, 557);
    });
    return drawing;
  }
  const sketch = school ? combine() : null;
  function classroom({ x, z }) {
    const board = z - 1.84;
    box(x, 1.78, board, 6.1, 1.96, 0.132, 0x674526);
    box(x, 1.78, board + 0.08, 5.96, 1.8, 0.054, 0x1b3733);
    box(x, 0.813, board + 0.161, 6.08, 0.053, 0.173, 0x8c6947);
    for (let i = 0; i < 4; i++)
      box(
        x - 1.63 + i * 0.159,
        0.848,
        board + 0.209,
        0.116,
        0.018,
        0.02,
        i === 2 ? 0xfebda7 : cream,
        0.25 * i,
      );
    const register = texture(1024, 312, () => {});
    function write(collected) {
      const c = register.image.getContext("2d");
      c.clearRect(0, 0, 1024, 312);
      c.fillStyle = "#f3dfb2";
      c.textAlign = "center";
      c.font = "bold 38px sans-serif";
      c.fillText("MONDAY     /     DISMISSAL", 512, 51);
      c.strokeStyle = "#f3dfb28a";
      c.lineWidth = 3;
      for (const y of [76, 164, 252]) {
        c.beginPath();
        c.moveTo(37, y);
        c.lineTo(987, y + 2);
        c.stroke();
      }
      c.font = "62px Hand, cursive";
      if (!collected) {
        c.fillText("Evie      •      Dad at the gate", 512, 145);
        c.fillText(
          memory.promise
            ? "3:15       He promised."
            : "3:15       Still waiting.",
          512,
          234,
        );
      } else {
        c.fillText("Evie      •      Taken home by Dad", 512, 145, 929);
        c.fillStyle = "#ffc0a5";
        // The open desk lid sits across the middle of the bottom line.
        c.fillText(memory.promise ? "Then who" : "I waited", 190, 231, 258);
        c.fillText(memory.promise ? "took me?" : "until dark.", 832, 231, 258);
      }
      register.needsUpdate = true;
    }
    write(false);
    const marks = group(x, 1.78, board + 0.16);
    plane(0, 0, 0, 5.87, 1.74, register, 0, "ink", marks);
    shadow(x, z, 2.73, 1.93);
    const lid = group(x, 0.807, z - 0.51);
    // The hinged lid uncovers a real compartment, with a second sign-out card.
    box(x, 0.603, z - 0.18, 1.51, 0.05, 0.74, 0x59422b);
    box(x, 0.659, z + 0.17, 1.51, 0.09, 0.041, 0x8c5d31);
    for (const d of [-1, 1]) {
      box(x + d * 0.731, 0.685, z - 0.174, 0.048, 0.146, 0.71, 0x8c5d31);
      box(x + d * 0.54, 0.79, z - 0.524, 0.193, 0.072, 0.087, brass);
    }
    plane(
      x,
      0.631,
      z - 0.21,
      0.77,
      0.392,
      label(["EVIE", "STILL HERE"], "#ffedba", "#98391c", true, 340, 197),
      0,
      "glow",
      null,
      -half,
      0.063,
    );
    box(0, 0, 0.712, 0.32, 0.059, 0.062, brass, 0, lid);
    for (let d of [-1, 1])
      box(x + d * 0.65, 0.336, z - 0.18, 0.078, 0.67, 0.61, iron);
    box(0, 0, 0.351, 1.54, 0.103, 0.71, 0xbb844e, 0, lid);
    plane(
      0,
      0.056,
      0.37,
      0.561,
      0.24,
      label(["EVIE"], "#f3d399", "#724527", true, 250, 90),
      0,
      "normal",
      lid,
      -half,
    );
    plane(0, -0.056, 0.353, 0.91, 0.56, sketch, 0, "glow", lid, half);
    block(x, z - 0.18, 1.54, 0.74);
    // The chairs pivot about their seats, remaining inside the existing
    // collision boxes. The ones you catch moving stop when you turn to look.
    const seats = [];
    art.flush();
    for (let d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const a = x + d * 3.24,
          b = z + 1.45 + j * 2.13;
        const g = group(a, 0, b + 0.66);
        box(0, 0.42, 0, 0.5, 0.07, 0.5, tint);
        box(0, 0.65, 0.23, 0.52, 0.47, 0.068, tint);
        for (const s of [-1, 1]) box(0.2 * s, 0.21, 0, 0.044, 0.42, 0.4, iron);
        art.flush(g);
        seats.push({
          a,
          b: b + 0.66,
          d,
          g,
          turn: 0,
          delay: 0.64 + 0.23 * j + (d > 0 ? 0.11 : 0),
        });
      }
    for (const seat of seats) desk(seat.a, seat.b - 0.66, 1, true);
    let opened = -1;
    action(
      "Desk",
      x,
      0.856,
      z + 0.19,
      () => {
        resolve("D", x, z);
        opened = time;
        shoes.play(11, 0.31, 0.74);
      },
      (t) => (lid.rotation.x = -t * 1.67),
      () => opened < 0,
      "handle",
      lid,
      0.68,
    );
    let amended = false,
      remaining = seats.length;
    events.push((a, b, yaw, dt) => {
      if (opened < 0 || !remaining) return;
      const age = time - opened;
      if (!amended && age > 0.56) {
        amended = true;
        write(true);
      }
      for (const seat of seats) {
        if (age < seat.delay || seat.turn >= 1) continue;
        const dx = a - seat.a,
          dz = b - seat.b;
        if (dx * sin(yaw) + dz * cos(yaw) > 0.52 * hypot(dx, dz)) continue;
        if (!seat.turn && hypot(dx, dz) < 11)
          shoes.play(10, 0.12, 0.68, undefined, 0, 782);
        seat.turn = min(1, seat.turn + dt * 2.36);
        seat.g.rotation.y = seat.d * 1.48 * S(seat.turn, 0, 1);
        if (seat.turn === 1) remaining--;
      }
    });
  }
  for (const target of targets) {
    if (school) {
      if (target.id === "D") classroom(target);
    } else call(target);
  }
  if (!school) {
    plane(
      0,
      2.51,
      0.081,
      3.49,
      0.386,
      sign("VISITING HOURS    /    CLEAR CALLS", 1000),
      0,
      "glow",
      gateBars,
    );
    for (const [i, id] of [..."ABC"].entries()) {
      const g = group(0, 0, 0);
      gateBars.add(g);
      g.position.set((i - 1) * 1.19, -0.98, 0);
      plane(
        0,
        2.04,
        0.13,
        0.87,
        0.3,
        sign("0" + digits[id], 240),
        0,
        "glow",
        g,
      );
      const light = lampBar(g);
      markers.push({ update: () => light(done.has(id)) });
    }
  } else {
    const sheet = group(0, 0, 0);
    gateBars.add(sheet);
    box(0, 1.42, 0.093, 3.65, 1.68, 0.15, 0x254444, 0, sheet);
    plane(
      0,
      2.52,
      0.1,
      3.32,
      0.434,
      sign("DISMISSAL    /    RING IN ORDER", 900),
      0,
      "glow",
      sheet,
    );
    const receipt = plane(0, 1.87, 0.185, 1.35, 0.83, sketch, 0, "glow", sheet);
    receipt.visible = false;
    const stubs = group(0, -0.11, 0.19);
    sheet.add(stubs);
    stubs.visible = false;
    for (const d of [-1, 1]) {
      const image =
        d < 0
          ? label(
              ["3:15 PM", "SIGNED OUT", "BY DAD"],
              "#eee2c5",
              "#50332c",
              false,
              331,
              211,
            )
          : note(["I’m still", "at the gate."]);
      plane(
        d * 1.22,
        1.88,
        0,
        0.903,
        0.563,
        image,
        0,
        "glow",
        stubs,
        0,
        d * 0.044,
      );
      box(d * 1.22, 2.15, 0.01, 0.08, 0.048, 0.02, red, 0, stubs);
    }
    const locked = plane(
      0,
      1.89,
      0.203,
      3.01,
      0.42,
      sign("FIND EVIE’S DESK"),
      0,
      "glow",
      sheet,
    );
    const lights = [];
    for (const [i, num] of [1, 3, 5].entries()) {
      const u = (i - 1) * 1.07;
      const key = group(u, 1.084, 0.25);
      gateBars.add(key);
      box(0, 0, 0, 0.56, 0.54, 0.14, brass, 0, key, "normal", round);
      plane(
        0,
        0.144,
        0.08,
        0.324,
        0.218,
        sign(String(num), 136),
        0,
        "glow",
        key,
      );
      lights.push(
        box(u, 0.681, 0.18, 0.37, 0.047, 0.039, iron, 0, sheet, "glow"),
      );
      action(
        ["One", "Three", "Five"][i],
        u,
        0.992,
        doorZ + 0.32,
        () => {
          shoes.play(10, 0.27, 1.22);
          if (num === code[step]) {
            lights[step++].material.color.setHex(0x61f5ab);
            tone(652, 0.17, 0.024);
            if (step === 3) release();
          } else {
            wrong++;
            step = 0;
            pulse();
            lights.forEach((m) => m.material.color.setHex(0xe52b1a));
            shoes.play(12, 0.39, 0.67, undefined, 0.44, 760);
          }
        },
        (t) => (key.position.z = 0.25 - 0.061 * sin(t * PI)),
        () => clear() && !unlocked,
        "point",
        key,
        0.08,
        -0.076,
      );
    }
    events.push(() => {
      stubs.visible = receipt.visible = clear();
      locked.visible = !clear();
    });
  }
  // The display lights are landmarks, not a permanent compass.
  for (const { x, z, id } of targets) {
    const v = id === "G" ? z + 4 : z + 3.71;
    const g = group(x, 0, v);
    box(0, 2.83, 0, 3.36, 0.572, 0.111, iron, 0, g);
    const caption = sign(names[id], 640);
    for (const d of [-1, 1])
      plane(
        0,
        2.83,
        0.066 * d,
        3.14,
        0.46,
        caption,
        d === 1 ? 0 : PI,
        "glow",
        g,
      );
    const set = lampBar(g, 3.17);
    markers.push({ update: () => set(done.has(id)) });
  }
  // An optional listening booth. The other end has your room on its screen.
  const fx = school ? X(12) : X(16),
    fz = school ? Z(5) : Z(13);
  const photo = memory.cell || memory.bus || prints[0];
  if (photo) {
    const back = fz - 1.79;
    box(fx, 1.64, back, 1.88, 1.36, 0.18, iron);
    const video = group(fx, 1.74, back + 0.114);
    plane(0, 0, 0, 1.61, 0.89, photo, 0, "glow", video);
    video.visible = false;
    plane(
      fx,
      2.65,
      back,
      2.32,
      0.341,
      sign(school ? "LOST PROPERTY" : "NIGHT PORTER"),
      0,
      "glow",
    );
    const receiver = group(fx, 1.105, back + 0.16);
    box(0, 0, 0, 0.46, 0.071, 0.079, black, 0, receiver, "normal", round);
    for (const d of [-1, 1])
      box(
        0.224 * d,
        0,
        0,
        0.113,
        0.146,
        0.121,
        black,
        0,
        receiver,
        "normal",
        round,
      );
    const strip = group(fx, 1.07, back + 0.105);
    plane(
      0,
      0,
      0,
      1.29,
      0.195,
      sign(school ? "ONE FATHER   /   UNCLAIMED" : "NO OCCUPANTS"),
      0,
      "glow",
      strip,
    );
    strip.visible = false;
    let calls = 0;
    action(
      "Phone",
      fx,
      1.105,
      back + 0.21,
      () => {
        phone = true;
        // A detour to either phone can take you far from the old trail.
        if (trail) trace(fx, fz);
        video.visible = strip.visible = true;
        pulse(true);
        memory.heard = (memory.heard || 0) + 1;
        for (const delay of [0.43, 0.78, 1.6])
          shoes.play(12, 0.28, 0.92, undefined, delay, 1300);
      },
      (t) => {
        receiver.position.y = 1.105 + 0.29 * t;
        receiver.position.z = back + 0.16 + 0.49 * t;
        receiver.rotation.z = t * 1.22;
        receiver.visible = t < 0.99;
      },
      () => !phone,
      "handle",
      receiver,
    );
    events.push((a, b) => {
      if (
        !phone &&
        hypot(a - fx, b - fz) < 11 &&
        calls < 3 &&
        time > nextRing
      ) {
        calls++;
        nextRing = time + 3.3;
        noise(0.41, 0.19, 970);
        tone(921, 0.33, 0.025);
        tone(921, 0.29, 0.02, 0.54);
      }
    });
  }
  let nextRing = 0;
  // Evie's abandoned trail closes on your blind side. It stops the moment
  // you turn around, leaving only the last few prints for you to inspect.
  const soles = [],
    ink = texture(72, 146, (c) => {
      c.fillStyle = school ? "#7b201de7" : "#321c18d9";
      for (const [y, a, b] of [
        [38, 29, 35],
        [109, 22, 29],
      ]) {
        c.beginPath();
        c.ellipse(36, y, a, b, 0, 0, 2 * PI);
        c.fill();
      }
      c.globalCompositeOperation = "destination-out";
      for (let y = 0; y < 146; y += 13) c.fillRect(0, y, 72, 3);
    });
  for (let i = 0; i < 10; i++) {
    const g = group(0, 0, 0);
    plane(0, 0, 0, 0.156, 0.292, ink, 0, "ink", g, -half);
    g.visible = false;
    soles.push(g);
  }
  const history = [];
  let beats = 0,
    delay = 0,
    quiet = 0;
  function haunt(dt, x, z, yaw) {
    const prev = history.at(-1);
    if (!prev || hypot(x - prev.x, z - prev.z) > 0.69) {
      history.push({ x, z, yaw });
      if (history.length > 32) history.shift();
      quiet = 0;
    } else quiet += dt;
    if (watching || history.length < 12 || time < delay) return;
    const distance =
      quiet > 1 ? max(2, 10 - Math.floor(quiet * 3)) : done.size ? 6 : 10;
    const v = history.at(-distance);
    if ((v.x - x) * sin(yaw) + (v.z - z) * cos(yaw) < 0.92 || v.used) return;
    v.used = true;
    beats++;
    const s = beats % 2 ? 1 : -1;
    const foot = soles[beats % soles.length];
    foot.position.set(
      v.x + 0.12 * s * cos(v.yaw),
      0.02,
      v.z - 0.12 * s * sin(v.yaw),
    );
    foot.rotation.y = v.yaw + s * 0.09;
    foot.visible = true;
    delay = time + 0.32;
    if (quiet > 0.34 || beats % 3 === 0)
      shoes.step(8, 0, s, undefined, 0.11 + 0.1 * (1 - distance / 10));
  }
  function tick(dt, x, z, yaw, pitch, busy) {
    time += dt;
    corners.tick(
      dt,
      x,
      z,
      yaw,
      pitch,
      !busy && time - flash > 2.2 && !watching && (school || z < -30),
    );
    if (!school && z > -29.9 && !watching) {
      recording = false;
      return;
    }
    if (shortcutRise >= 0 && circuit.visible) {
      circuit.position.y = 3.56 * S(time - shortcutRise, 0, 1);
      circuit.visible = time - shortcutRise < 1;
    }
    if (slide >= 0 && gateBars.visible) {
      gateBars.position.y = 3.57 * S(time - slide, 0, 1.47);
      gateBars.visible = time - slide < 1.47;
    }
    for (const event of events) event(x, z, yaw, dt);
    recording = school || done.size > 0;
    observe(x, z, yaw);
    if (trail)
      for (const g of paths)
        g.visible =
          g.userData.onRoute && hypot(x - g.position.x, z - g.position.z) < 14;
    // The familiar light ebbs with each answer, including the way back.
    art.dread.value +=
      (min(1, (school ? 0.45 : 0) + done.size * (school ? 0.55 : 0.32)) -
        art.dread.value) *
      (1 - Math.exp(-dt * 0.64));
    if (time - flash < 2.2) {
      art.outage.value =
        S(time - flash, 0, 0.19) * (1 - S(time - flash, 1.26, 2.19));
      art.band.value = z + 4 - 16 * (time - flash);
    } else art.outage.value = 0;
    if (z < Z(rows - 2) + 1) haunt(dt, x, z, yaw);
  }
  function hint(x, z, aimed) {
    if (aimed) return "";
    if (wrong && time - flash < 2 && !unlocked)
      return "Read Evie’s drawing from left to right";
    if (time - flash < 2.8 && !school && !phonePulse)
      return done.size === 3
        ? "Visiting Hours unlocked"
        : done.size + " / 3 calls answered";
    if (!unlocked && abs(x) < 2.65 && abs(z - doorZ) < 5)
      return school
        ? clear()
          ? "Look down at the bells"
          : "Find Evie’s desk in Room 315"
        : "Clear the three red calls";
    if (mapPoints.some(([c, r]) => hypot(x - X(c), z - Z(r)) < 3.3))
      return "Hold the map to trace a route";
    return "";
  }
  return {
    walk,
    tick,
    hint,
    capture,
    canPass: () => unlocked && time - slide > 1.38,
  };
}
