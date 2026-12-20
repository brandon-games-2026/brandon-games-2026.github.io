// A single mono recording bank, with 400 ms per slot. Decode once after
// the user gesture that unlocks Web Audio, including on iOS.
const data = fetch("./footfalls.mp3")
  .then((r) => (r.ok ? r.arrayBuffer() : null))
  .catch(() => null);

export function foley(audio, master) {
  let bank;
  const ready = data
    .then((bytes) => bytes && audio.decodeAudioData(bytes.slice(0)))
    .then((buffer) => (bank = buffer))
    .catch(() => null);

  function play(slot, vol, rate, dest = master, delay = 0, cutoff = 0) {
    const at = audio.currentTime + delay,
      gain = audio.createGain();
    gain.gain.value = vol;
    gain.connect(dest);
    if (!bank) {
      // Keep the controls playable even if the audio request failed.
      const thud = audio.createOscillator();
      thud.frequency.setValueAtTime(149 * rate, at);
      thud.frequency.exponentialRampToValueAtTime(57, at + 0.078);
      gain.gain.setValueAtTime(0.14 * vol, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
      thud.connect(gain);
      thud.start(at);
      thud.stop(at + 0.11);
      return;
    }
    const src = audio.createBufferSource();
    src.buffer = bank;
    src.playbackRate.value = rate;
    if (cutoff) {
      const filter = audio.createBiquadFilter();
      filter.frequency.value = cutoff;
      src.connect(filter);
      filter.connect(gain);
    } else src.connect(gain);
    src.start(at, slot * 0.4, 0.398);
  }

  const recent = [-1, -1];
  function step(surface, run, side, dest = master, other = 0) {
    const n = surface === 8 ? 2 : 4;
    const voice = other > 0 ? 1 : 0;
    let slot = surface + Math.floor(Math.random() * n);
    if (slot === recent[voice])
      slot =
        surface +
        ((slot - surface + 1 + Math.floor(Math.random() * (n - 1))) % n);
    recent[voice] = slot;
    const variation = Math.random() * 0.07 + side * 0.019;
    const rate = (voice ? 0.8 : 0.87 + 0.19 * run) + variation;
    const volume =
      (voice ? other : 0.29 + 0.09 * run) * (0.93 + Math.random() * 0.12);
    play(slot, volume, rate, dest, 0, voice ? 1250 : surface === 0 ? 4200 : 0);
  }
  return { play, step, ready };
}
