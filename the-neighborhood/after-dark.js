import * as T from "./three.js";
import { immersion, dusk, outage } from "./sky.js?v=18";

// Seconds at the first window, street-wide window light, reserved channel,
// and shadow depth during a pursuit. Shared with exterior materials only.
export const uncanny = { value: new T.Vector4() };
export const watching = { value: new T.Vector4(0, 0, 0, 0) };
const smooth = T.MathUtils.smoothstep;
const between = (a, b) => a + Math.random() * (b - a);

// The only persistent change on a lot is a light going out. Keep the source
// instance so the window is still dark when its street is loaded again.
export function collectWindows(bins, material) {
  const windows = [];
  const matrix = new T.Matrix4();
  for (const bin of bins.values()) {
    for (const mesh of bin.all) {
      if (mesh.material !== material) continue;
      for (let i = 0; i < mesh.count; i++) {
        const color = new T.Color();
        mesh.getColorAt(i, color);
        if (color.r < 0.5) continue;
        mesh.getMatrixAt(i, matrix);
        const m = matrix.elements;
        const normal = new T.Vector3()
          .setFromMatrixColumn(matrix, 2)
          .normalize();
        windows.push({
          mesh,
          i,
          color,
          x: m[12],
          z: m[14],
          nx: normal.x,
          nz: normal.z,
          dark: false,
        });
      }
    }
  }
  return windows;
}

export function afterDark({ windows, refresh, home, noise, tone }) {
  const unlit = new T.Color(0x202624);
  const voices = new Set();
  const pursuit = { value: new T.Vector4() };
  let time,
    meters,
    quietUntil,
    stopped,
    locked,
    nextBank,
    bankAge,
    nextStop,
    nextWindow,
    nextSound,
    previous;
  const trail = [];
  let context, output, chase, flash, nextFlash, firstPane;
  let watcher, nextCurtain;
  const light = uncanny.value;
  function reset() {
    for (const win of windows) {
      if (!win.dark) continue;
      win.mesh.setColorAt(win.i, win.color);
      win.dark = false;
    }
    refresh();
    for (const v of voices) v.pan.disconnect();
    voices.clear();
    time = meters = stopped = 0;
    quietUntil = 0;
    locked = false;
    light.set(0, 0, 0, 0);
    pursuit.value.set(0, 0, 0, 0);
    trail.length = 0;
    chase = flash = null;
    firstPane = windows.find(
      (w) => Math.hypot(w.x - 12.35, w.z - 15.815) < 0.4,
    );
    nextFlash = 64;
    nextCurtain = 125;
    watcher = null;
    watching.value.set(0, 0, 0, 0);
    nextBank = 83;
    nextStop = 10;
    nextWindow = 5;
    nextSound = 24;
    bankAge = null;
    previous = -1;
    dusk.value = 0;
    outage.value.set(0, 0, 0, 0);
  }
  // Position sounds in the street, not relative to the screen. A turn
  // changes their direction; walking away attenuates their tails.
  function source(x, z, length = 2) {
    const pan = context.createStereoPanner();
    const gain = context.createGain();
    gain.connect(pan);
    pan.connect(output);
    voices.add({ x, z, pan, gain, end: context.currentTime + length });
    return gain;
  }
  function orient(x, z, yaw, walking) {
    for (const v of voices) {
      if (v.end < context.currentTime) {
        v.pan.disconnect();
        voices.delete(v);
        continue;
      }
      const dx = v.x - x,
        dz = v.z - z,
        d = Math.hypot(dx, dz);
      const right = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, d);
      v.pan.pan.setTargetAtTime(0.84 * right, context.currentTime, 0.035);
      v.gain.gain.setTargetAtTime(
        walking ? Math.min(1, 13 / Math.max(1, d)) : 0.08,
        context.currentTime,
        0.065,
      );
    }
  }
  function latch(out) {
    noise(0.12, 0.21, 1920, 0, out);
    noise(0.19, 0.28, 485, 0.088, out);
    tone(176, 0.23, 0.043, 0.091, out);
    noise(0.46, 0.1, 840, 0.275, out);
  }
  function relay(out) {
    noise(0.14, 0.145, 2400, 0, out);
    noise(0.39, 0.23, 470, 0.046, out);
    tone(132, 0.41, 0.033, 0.04, out);
    tone(249, 0.77, 0.012, 0.096, out);
    noise(0.58, 0.088, 1050, 0.215, out);
  }
  // Keep a short history of the actual walk, including turns at intersections.
  // Nothing is spawned behind the player. Only sound follows the path.
  function follow(dt, x, z, yaw, moved, shoes) {
    const last = trail.at(-1);
    if (!last || meters - last.at > 0.32) {
      trail.push({ x, z, at: meters });
      if (trail.length > 48) trail.shift();
    }
    if (
      !chase &&
      meters >= nextStop &&
      moved > 0.001 &&
      trail.length >= 12 &&
      flash === null
    ) {
      chase = { age: 0, beat: 0, count: 0, side: Math.random() < 0.5 ? -1 : 1 };
    }
    if (!chase) return;
    const c = chase;
    c.age += dt;
    c.beat -= dt;
    const close = smooth(c.age, 0, 4.15);
    light.w = smooth(c.age, 0, 1.7);
    const gap = 10 - 7.8 * close;
    let point = trail[0];
    for (let i = trail.length - 1; i >= 0; i--) {
      if (trail[i].at <= meters - gap) {
        point = trail[i];
        break;
      }
    }
    const dx = point.x - x,
      dz = point.z - z;
    const looking =
      -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > 0.13 * Math.hypot(dx, dz);
    if (looking || c.age > 4.8 || stopped > 0.78) {
      chase = null;
      nextStop = meters + between(74, 132);
      quietUntil = time + 3;
      if (!looking && c.age > 2.5)
        shoes.play(11, 0.17, 0.72, source(point.x, point.z), 0.2, 2050);
      return;
    }
    // Headlights left behind at the car have found this stretch of road.
    // Follow the recorded path rather than turning with the camera.
    const onRoad =
      Math.min(
        Math.abs(x - 72 * Math.round(x / 72)),
        Math.abs(z - 72 * Math.round(z / 72)),
      ) < 6.9;
    if (onRoad && Math.hypot(dx, dz) > 1.26) {
      const angle = Math.atan2(-dx, -dz);
      const r = pursuit.value,
        lag = r.w > 0 ? 1 - Math.exp(-dt * 7) : 1;
      r.x += (point.x - r.x) * lag;
      r.y += (point.z - r.y) * lag;
      r.z += Math.atan2(Math.sin(angle - r.z), Math.cos(angle - r.z)) * lag;
      r.w = smooth(c.age, 0.31, 2.99) * (1 - smooth(c.age, 4.45, 4.8));
    }
    if (c.beat > 0) return;
    // Slightly off the player's cadence. Two more strides can land in
    // the silence when they stop, unless they turn towards the sound.
    const len = Math.max(0.1, Math.hypot(dx, dz));
    const offset = c.side * (1.25 + close);
    const out = source(
      point.x + (offset * dz) / len,
      point.z - (offset * dx) / len,
      1,
    );
    shoes.step(0, 0, ++c.count % 2 ? 1 : -1, out, 0.13 + 0.29 * close);
    c.beat = between(0.34, 0.41) - 0.124 * close;
  }

  function blackout(win) {
    win.dark = true;
    win.mesh.setColorAt(win.i, unlit);
    refresh();
  }
  function knocks(shoes, x, z) {
    const wall = source(x, z);
    for (const [d, rate] of [
      [0, 0.77],
      [0.23, 0.81],
      [0.73, 0.69],
    ]) {
      shoes.play(12, 0.68, rate, wall, d, 1700);
      shoes.play(12, 0.14, rate * 0.88, wall, d + 0.128, 960);
    }
  }
  function streetEvents(dt, x, z, yaw, travelled, shoes) {
    const previousTime = time - dt;
    light.x = Math.min(2, time);
    if (previousTime < 0.64 && time >= 0.64) knocks(shoes, 12.35, 15.815);
    if (previousTime < 1.86 && time >= 1.86) {
      if (firstPane) blackout(firstPane);
      shoes.play(10, 0.34, 0.87, source(12.35, 15.815), 0, 1500);
    }
    if (time > quietUntil || chase || meters < 28)
      follow(dt, x, z, yaw, travelled, shoes);
    if (meters >= nextFlash && !chase && flash === null && time > quietUntil) {
      flash = 0;
      nextFlash = meters + between(150, 241);
      quietUntil = time + 6;
      shoes.play(
        11,
        0.24,
        0.61,
        source(x + 9 * Math.cos(yaw), z - 9 * Math.sin(yaw)),
        0,
        2200,
      );
    }
  }
  // Pick a lit house in peripheral vision. Let the curtain follow along
  // the glass until the player turns to get a good look. No figure behind it.
  function curtains(dt, x, z, yaw, pitch, free, blackoutActive) {
    const v = watching.value;
    if (!free || blackoutActive || flash !== null) {
      v.z = Math.max(0, v.z - dt * 4);
      if (watcher) nextCurtain = meters + between(18, 35);
      watcher = null;
      return;
    }
    const sx = Math.sin(yaw),
      cz = Math.cos(yaw);
    if (!watcher && meters > nextCurtain && !chase && time > quietUntil) {
      nextCurtain = meters + 3;
      for (const w of windows) {
        const dx = x - w.x,
          dz = z - w.z;
        if (w.dark || Math.abs(dx) > 32 || Math.abs(dz) > 32) continue;
        const d = Math.hypot(dx, dz);
        const glance = (dx * sx + dz * cz) / d;
        if (
          d < 13 ||
          d > 32 ||
          dx * w.nx + dz * w.nz < 6 ||
          glance < 0.49 ||
          glance > 0.88
        )
          continue;
        watcher = { w, age: 0, shut: false };
        v.set(w.x, w.z, 0, 0);
        break;
      }
    }
    if (!watcher) return;
    const { w } = watcher;
    watcher.age += dt;
    const dx = x - w.x,
      dz = z - w.z,
      d = Math.hypot(dx, dz);
    const glance = ((dx * sx + dz * cz) * Math.cos(pitch)) / Math.max(0.1, d);
    v.w +=
      (Math.tanh((dx * w.nz - dz * w.nx) * 0.12) - v.w) *
      (1 - Math.exp(-dt * 5));
    quietUntil = time + 0.7;
    if (
      watcher.age > 0.8 &&
      (glance > 0.966 || glance < -0.3 || d > 36 || d < 3 || watcher.age > 7.5)
    )
      watcher.shut = true;
    if (!watcher.shut) v.z = smooth(watcher.age, 0.02, 0.72);
    else {
      v.z = Math.max(0, v.z - dt * 5.4);
      if (v.z === 0) {
        for (const win of windows)
          if (!win.dark && Math.hypot(win.x - w.x, win.z - w.z) < 3.1)
            blackout(win);
        nextCurtain = meters + between(53, 118);
        watcher = null;
      }
    }
  }
  function distant(out) {
    // Separate incidents punctuated by long stretches of silence.
    let event = Math.floor(Math.random() * 3);
    if (event === previous) event = (event + 1) % 3;
    previous = event;
    if (event === 0) {
      // A loose garage door catches and settles against its track.
      for (let i = 0; i < 5; i++) {
        const delay = i * 0.133 + 0.013 * i * i;
        noise(0.46, 0.18, 610, delay, out);
        tone(181 + i * 1.7, 0.55, 0.023, delay, out);
      }
      noise(0.94, 0.34, 342, 1.3, out);
      tone(107, 1.04, 0.04, 1.3, out);
    } else if (event === 1) {
      // A short, uneven strain from somewhere in the ceiling.
      for (let i = 0; i < 8; i++) {
        const d = 0.11 * i + between(0, 0.086);
        noise(0.56, 0.086, 810, d, out);
        tone(265 - i * 4, 0.52, 0.013, d, out);
        tone(434 - i * 7, 0.51, 0.006, d, out);
      }
      noise(0.93, 0.21, 460, 1.19, out);
    } else {
      // A muffled fragment of this morning's alarm.
      for (let i = 0; i < 3; i++) {
        tone(950, 0.21, 0.012, 0.19 * i, out);
        tone(944, 0.36, 0.004, 0.19 * i + 0.095, out);
      }
    }
  }
  function update({
    dt,
    x,
    z,
    yaw,
    pitch = 0,
    mode,
    failed,
    travelled,
    shoes,
    busy,
    blackoutActive,
    audio,
    master,
  }) {
    context = audio;
    output = master;
    const walking = failed && mode === "walk";
    pursuit.value.w =
      walking && !blackoutActive ? Math.max(0, pursuit.value.w - dt * 6) : 0;
    const free = walking && !busy;
    if (free) time += dt;
    if (!chase) light.w = Math.max(0, light.w - dt * 0.66);
    // The car's headlights never come on. Let the daylight die back as
    // the starter struggles, then deepen the shade after stepping out.
    dusk.value =
      smooth(immersion.value, 0.05, 0.81) *
      (0.73 + 0.16 * smooth(time, 0, 2.4) + 0.11 * smooth(meters, 0, 22));
    if (free) {
      meters += travelled;
      stopped = travelled > 0.001 ? 0 : stopped + dt;
      // Hold the window and ceiling sequences until they can be seen.
      if (blackoutActive) {
        quietUntil = Math.max(quietUntil, time + 2.1);
        nextStop = Math.max(nextStop, meters + 16);
      }
      streetEvents(dt, x, z, yaw, travelled, shoes);
    } else {
      stopped = 0;
      if (chase) nextStop = meters + between(17, 40);
      chase = null;
      trail.length = 0;
    }
    if (flash !== null) {
      const before = flash;
      flash += dt;
      light.y = smooth(flash, 0.3, 1.37) * (1 - smooth(flash, 3.04, 3.24));
      if (before < 3.06 && flash >= 3.06 && free)
        shoes.play(
          10,
          0.51,
          0.66,
          source(x - 8 * Math.cos(yaw), z + 8 * Math.sin(yaw)),
          0,
          1300,
        );
      if (flash >= 3.3) flash = null;
    }

    if (bankAge !== null) {
      const before = bankAge;
      bankAge += dt;
      const cut = outage.value;
      cut.z = 1 + 23 * smooth(bankAge, 0, 1.86);
      cut.w = smooth(bankAge, 0, 0.19) * (1 - smooth(bankAge, 5.6, 8.6));
      if (free && before < 0.81 && bankAge >= 0.81) relay(source(cut.x, cut.y));
      if (bankAge >= 8.6) bankAge = null;
    }

    if (free && !chase && time > 2.15 && time > quietUntil) {
      const sx = Math.sin(yaw),
        cz = Math.cos(yaw);
      if (
        !locked &&
        meters > 3.8 &&
        Math.hypot(x - home.a + 4.3, z - home.b - 5.05) > 4
      ) {
        latch(source(home.a - 3.4, home.b + 5.34));
        locked = true;
        quietUntil = time + 0.88;
      } else if (meters >= nextBank && bankAge === null && travelled > 0.001) {
        // Anchor a patch of failing fixtures to the ceiling ahead. It stays
        // put even if the player immediately turns around or sprints away.
        const u = 6 * Math.floor((x - 17 * sx) / 6) + 3;
        const v = 6 * Math.floor((z - 17 * cz) / 6) + 3;
        outage.value.set(u, v, 1, 0);
        bankAge = 0;
        relay(source(u, v));
        quietUntil = time + between(6, 9);
        nextBank = meters + between(125, 236);
      } else if (time > nextSound) {
        const angle =
          yaw + (Math.random() < 0.5 ? -1 : 1) * between(1.12, 2.68);
        distant(source(x - 17 * Math.sin(angle), z - 17 * Math.cos(angle), 3));
        nextSound = time + between(24, 49);
        quietUntil = time + between(5, 8);
      } else if (meters > nextWindow && travelled > 0.001) {
        nextWindow = meters + 0.85;
        for (const win of windows) {
          if (win.dark) continue;
          const dx = x - win.x,
            dz = z - win.z;
          if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue;
          const distance = Math.hypot(dx, dz);
          if (
            distance < 7 ||
            distance > 20 ||
            dx * win.nx + dz * win.nz < 3 ||
            dx * sx + dz * cz < 0.67 * distance
          )
            continue;
          blackout(win);
          noise(0.21, 0.102, 1230, 0, source(win.x, win.z));
          nextWindow = meters + between(46, 92);
          quietUntil = time + 2.5;
          break;
        }
      }
    }
    curtains(dt, x, z, yaw, pitch, free, blackoutActive);
    orient(x, z, yaw, mode === "walk" || mode === "room");
  }
  reset();
  function bell(x, z, delay = 0) {
    const metal = source(x, z, 2.6 + delay);
    for (const d of [delay, delay + 0.112]) {
      tone(1293, 0.71, 0.042, d, metal);
      tone(2576, 0.36, 0.018, d, metal);
      tone(1300, 1.3, 0.019, d, metal);
      noise(0.035, 0.045, 3900, d, metal);
    }
    quietUntil = Math.max(time + 3 + delay, quietUntil);
    nextStop = Math.max(nextStop, meters + 10);
    chase = null;
  }
  function latchAt(x, z, delay, shut) {
    const out = source(x, z, delay + 2);
    noise(0.132, 0.39, 1350, delay, out);
    noise(0.285, 0.44, 447, delay + 0.058, out);
    tone(146, 0.4, 0.051, delay + 0.06, out);
    if (shut) {
      noise(0.54, 0.55, 335, delay + 0.095, out);
      tone(92, 0.59, 0.115, delay + 0.089, out);
    } else {
      tone(357, 0.66, 0.019, delay + 0.16, out);
      tone(363, 0.57, 0.021, delay + 0.27, out);
    }
  }
  return { reset, update, bell, latchAt, source, pursuit };
}
