import * as T from "./three.js";
import { immersion, dusk, outage } from "./sky.js?v=9";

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
  let context, output;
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
    nextBank = 12;
    nextStop = 24;
    nextWindow = 5;
    nextSound = 17;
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
  function extraStep(out) {
    noise(0.32, 0.17, 820, 0, out);
    noise(0.2, 0.075, 1320, 0.09, out);
    tone(108, 0.24, 0.025, 0, out);
    noise(0.38, 0.07, 660, 0.22, out);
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
    mode,
    failed,
    travelled,
    busy,
    audio,
    master,
  }) {
    context = audio;
    output = master;
    const walking = failed && mode === "walk";
    const free = walking && !busy;
    if (walking) time += dt;
    // The car's headlights never come on. Let the daylight die back as
    // the starter struggles, then deepen the shade after stepping out.
    dusk.value =
      smooth(immersion.value, 0.05, 0.87) *
      (0.56 + 0.27 * smooth(time, 0, 2.7) + 0.17 * smooth(meters, 0, 22));
    if (free) {
      meters += travelled;
      stopped = travelled > 0.001 ? 0 : stopped + dt;
    } else stopped = 0;

    if (bankAge !== null) {
      const before = bankAge;
      bankAge += dt;
      const cut = outage.value;
      cut.z = 1 + 14 * smooth(bankAge, 0, 1.37);
      cut.w = smooth(bankAge, 0, 0.19) * (1 - smooth(bankAge, 5.6, 8.6));
      if (free && before < 0.81 && bankAge >= 0.81) relay(source(cut.x, cut.y));
      if (bankAge >= 8.6) bankAge = null;
    }

    if (free && time > quietUntil) {
      const sx = Math.sin(yaw),
        cz = Math.cos(yaw);
      if (
        !locked &&
        meters > 3.8 &&
        Math.hypot(x - home.a + 4.3, z - home.b - 5.05) > 4
      ) {
        latch(source(home.a - 3.4, home.b + 5.34));
        locked = true;
        quietUntil = time + 1.6;
      } else if (meters >= nextBank && bankAge === null && travelled > 0.001) {
        // Anchor a patch of failing fixtures to the ceiling ahead. It stays
        // put even if the player immediately turns around or sprints away.
        const u = 6 * Math.floor((x - 13 * sx) / 6) + 3;
        const v = 6 * Math.floor((z - 13 * cz) / 6) + 3;
        outage.value.set(u, v, 1, 0);
        bankAge = 0;
        relay(source(u, v));
        quietUntil = time + between(6, 9);
        nextBank = meters + between(125, 236);
      } else if (meters > nextStop && stopped > 0.36 && stopped < 0.72) {
        const side = Math.random() < 0.5 ? -3.1 : 3.1;
        extraStep(source(x + 5 * sx + side * cz, z + 5 * cz - side * sx));
        quietUntil = time + between(4, 7);
        nextStop = meters + between(62, 142);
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
          win.dark = true;
          win.mesh.setColorAt(win.i, unlit);
          refresh();
          noise(0.21, 0.102, 1230, 0, source(win.x, win.z));
          nextWindow = meters + between(46, 92);
          quietUntil = time + 2.5;
          break;
        }
      }
    }
    orient(x, z, yaw, walking);
  }
  reset();
  return { reset, update };
}
