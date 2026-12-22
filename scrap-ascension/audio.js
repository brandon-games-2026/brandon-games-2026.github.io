// Short synthesized transients and a clocked bass / percussion sequence.
let ac,
  master,
  noise,
  beat = 0,
  next = 0;
function wake() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    let b = noise.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  }
  ac.resume().catch(() => {});
  master.gain.value = save.sound ? 0.55 : 0;
}
function tone(
  f,
  end,
  d = 0.12,
  g = 0.1,
  type = "sine",
  delay = 0,
  attack = 0.006,
) {
  if (!ac || !save.sound || document.hidden) return;
  let t = ac.currentTime + delay,
    v = ac.createGain(),
    o;
  if (type === "noise") {
    o = ac.createBufferSource();
    o.buffer = noise;
    let l = ac.createBiquadFilter();
    l.frequency.value = f;
    o.connect(l);
    l.connect(v);
  } else {
    o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    o.connect(v);
  }
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(g, t + attack);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  v.connect(master);
  o.start(t);
  o.stop(t + d + 0.01);
}
function chord(big = false) {
  (big ? [110, 165, 220, 330, 440, 554, 660, 880] : [330, 494, 660]).forEach(
    (n, i) => tone(n * 0.94, n, 0.43, 0.16, "triangle", i * 0.072),
  );
  tone(1200, 90, 0.32, 0.24, "noise");
  if (big) tone(165, 38, 0.85, 0.44, "sine", 0.4);
}

// Four districts, related minor-key phrases. Each row has one bass note per bar,
// a two-bar lead (rests are null), and its own sixteenth-note duration.
const score = [
  [
    [0, -5, -2, -7, 0, -5, 3, -2],
    [12, null, 19, 15, 14, null, 12, 7, 10, null, 14, 12, null, 7, 10, null],
    0.143,
  ],
  [
    [-2, -2, -3, -5, -2, 1, -3, -7],
    [7, 10, 12, null, 15, 14, 12, 7, 10, 12, null, 7, 6, 7, 10, 6],
    0.118,
  ],
  [
    [3, 0, -5, -2, 3, 0, 5, -2],
    [19, null, 15, null, 12, 19, 22, null, 24, 22, 19, 17, 14, null, 10, null],
    0.134,
  ],
  [
    [-5, -7, 0, 3, -5, -7, 0, -2],
    [12, 7, null, 14, 15, null, 19, 22, 19, null, 17, 15, 14, 12, 10, 7],
    0.125,
  ],
];
const hz = (n) => 110 * 2 ** (n / 12);
setInterval(() => {
  if (
    !ac ||
    !save.sound ||
    !save.music ||
    document.hidden ||
    ac.state !== "running"
  )
    return;
  const t = ac.currentTime;
  if (next < t) next = t;
  const playing = mode === "play",
    intensity = playing ? phase() : 0;
  const [roots, line, tempo] = score[save.run && s ? zone() : 0];
  while (next < t + 0.12) {
    const n = beat++ % 128,
      k = n % 16,
      root = roots[n >> 4],
      f = hz(root),
      d = next - t;
    if (k === 0) {
      // Hovering fifths persist under a paused draft.
      tone(f, f * 1.006, 3.6, 0.095, "triangle", d, 0.25);
      tone(f * 1.5, f * 1.493, 3.5, 0.078, "sine", d, 0.33);
      tone(f * 3, f * 3.01, 2.8, 0.032, "sine", d, 0.43);
    }
    if (playing) {
      if ((intensity ? [0, 3, 6, 8, 10, 14] : [0, 8]).includes(k)) {
        let pitch = f * (k === 10 ? 0.75 : k === 6 ? 1 : 0.5);
        tone(pitch, pitch * 0.98, 0.38, 0.22, "triangle", d);
      }
      if (
        k % 8 === 0 ||
        (intensity >= 2 && k % 4 === 0) ||
        (intensity === 3 && k === 11)
      )
        tone(151, 39, 0.26, 0.3, "sine", d);
      if (intensity && k % 8 === 4) {
        tone(138, 73, 0.21, 0.15, "triangle", d);
        tone(2200, 220, 0.19, 0.12, "noise", d);
      }
      if (intensity >= 2 && k % 2) tone(4900, 220, 0.05, 0.044, "noise", d);
      if (intensity === 3 && k >= 12) tone(107, 53, 0.14, 0.14, "triangle", d);
      const note = line[(n >> 1) % 16];
      if (note !== null && k % (intensity >= 2 ? 2 : intensity ? 4 : 8) === 0) {
        const pitch = hz(note + 12);
        tone(pitch, pitch, 0.54, 0.087, "triangle", d, 0.022);
        tone(pitch, pitch * 0.997, 0.65, 0.032, "sine", d + tempo * 3, 0.04);
      }
    }
    next += tempo * (intensity === 3 ? 0.9 : 1);
  }
}, 60);
