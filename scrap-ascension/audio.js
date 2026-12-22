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
function tone(f, end, d = 0.12, g = 0.1, type = "sine", delay = 0) {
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
  v.gain.linearRampToValueAtTime(g, t + 0.006);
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
setInterval(() => {
  if (!ac || !save.sound || !save.music || document.hidden) return;
  let t = ac.currentTime;
  if (next < t) next = t;
  while (next < t + 0.12) {
    let n = beat++ % 64,
      k = n % 16,
      r = [55, 41.2, 49, 36.71][n >> 4],
      d = next - t;
    if (!k) {
      tone(r * 2, r * 2.01, 2.5, 0.077, "triangle", d);
      tone(r * 3, r * 2.99, 2, 0.05, "sine", d);
    }
    if (mode === "play") {
      if ([0, 3, 6, 8, 11, 14].includes(k))
        tone(r * (k === 11 ? 2 : 1), r, 0.26, 0.19, "triangle", d);
      if (k % 4 === 0) tone(130, 37, 0.22, 0.25, "sine", d);
      if (k % 8 === 4) tone(1900, 200, 0.17, 0.12, "noise", d);
      if (k % 2) tone(5400, 230, 0.045, 0.04, "noise", d);
      if (s.stage > 2 && k % 2 === 0)
        tone(
          r * [8, 12, 16, 12, 8, 9, 6, 12][k / 2],
          r * 8,
          0.21,
          0.047,
          "triangle",
          d,
        );
    }
    next += 0.14;
  }
}, 70);
