// One local recording, with silent handles between takes for MP3 decoder padding.
// Offset, duration, caption, and optional relative level.
const takes = {
  promise: [0.2, 2.923, "Three fifteen… I promised Evie I’d be there."],
  keys: [3.463, 0.981, "My keys…"],
  locked: [4.784, 0.768, "Locked."],
  dressed: [5.892, 1.387, "Okay. Ready for work."],
  teeth: [7.619, 0.747, "Minty."],
  shower: [8.705, 1.045, "That woke me up."],
  coffee: [10.091, 0.896, "That’s better."],
  lunch: [11.327, 1.045, "Lunch is packed."],
  start: [12.712, 0.96, "Come on…", 1.24],
  bus: [14.012, 2.432, "Guess I’ll catch the bus out on the main road."],
  bike: [16.784, 2.368, "Evie’s bike? I left it by the porch.", 0.91],
  chalk: [19.492, 1.365, "Wait… I drew that.", 0.82],
  exit: [21.197, 1.579, "This isn’t where I came in.", 0.83],
  wake: [23.116, 1.195, "Three fifteen?", 0.8],
};
export function dialogue($) {
  const button = $("captions"),
    caption = $("subtitle");
  const bytes = fetch(new URL("./dialogue.mp3", import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
  let audio,
    master,
    buffer,
    current,
    muted = false,
    cc = false;
  const history = new Map();
  function display() {
    caption.textContent =
      current && (cc || muted || !current.source) ? current.line : "";
  }
  button.onclick = () => {
    cc = !cc;
    button.setAttribute("aria-pressed", String(cc));
    display();
  };
  function connect(ctx, destination, silent) {
    if (!audio) {
      audio = ctx;
      master = destination;
      bytes
        .then((data) => data && audio.decodeAudioData(data))
        .then((decoded) => {
          buffer = decoded;
        })
        .catch(() => {});
    }
    muted = silent;
    display();
  }
  function clear() {
    if (current?.source) {
      const now = audio.currentTime;
      current.gain.gain.setTargetAtTime(0, now, 0.009);
      current.source.stop(now + 0.04);
    }
    current = null;
    display();
  }
  function say(id) {
    if (!audio) return;
    const now = audio.currentTime;
    const limit = id === "locked" ? 14 : id === "keys" ? 6 : Infinity;
    if (history.has(id) && now - history.get(id) < limit) return;
    // Preserve the route cue, even on a very quick exit from the car.
    if (current && id !== "bus") return;
    clear();
    const [offset, length, line, level = 1] = takes[id];
    current = { id, line, end: now + Math.max(1.52, length + 0.42) };
    history.set(id, now);
    if (buffer) {
      const source = audio.createBufferSource(),
        gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = 0.91 * level;
      source.connect(gain).connect(master);
      source.start(now, offset - 0.062, length + 0.166);
      Object.assign(current, { source, gain });
    }
    display();
  }
  return {
    connect,
    say,
    clear,
    reset() {
      clear();
      history.clear();
    },
    tick() {
      if (current && audio.currentTime >= current.end) clear();
    },
    get speaking() {
      return !!current;
    },
  };
}
