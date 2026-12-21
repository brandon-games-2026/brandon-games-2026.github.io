// One local recording, with silent handles between takes for MP3 decoder padding.
// Offset, duration, caption, and optional relative level.
const takes = {
  promise: [0.22, 2.7752, "Three fifteen… I told Evie I’d be there."],
  keys: [3.2352, 0.8775, "Oh, my keys."],
  locked: [4.3527, 0.7326, "It’s locked."],
  dressed: [5.3253, 0.9076, "Yeah, that’ll do."],
  teeth: [6.4729, 0.7589, "Mm. Better."],
  shower: [7.4718, 1.0735, "Okay, I’m awake."],
  coffee: [8.7853, 1.0897, "Oh, I needed that."],
  lunch: [10.115, 0.9818, "That should hold me."],
  start: [11.3368, 0.895, "Oh, come on…", 1.2],
  bus: [
    12.4719,
    3.3418,
    "Okay… Guess I’ll catch the bus out on the main road.",
  ],
  bike: [16.0537, 2.7227, "Evie’s bike? I left it by the porch."],
  chalk: [19.0164, 1.6535, "Wait… I drew that."],
  exit: [20.9098, 1.3512, "This isn’t where I came in."],
  wake: [22.501, 2.7242, "Three fifteen? No, I was just…"],
  locked2: [25.4652, 1.8994, "Please… open."],
  bike2: [27.6046, 1.5429, "Evie? Where are you?"],
  chalk2: [29.3875, 1.8959, "No. I left that way back there."],
  exit2: [31.5234, 2.1562, "No, no, no… Where’s my street?"],
  hall: [33.9196, 1.4795, "How’d they get those pictures?"],
  below: [35.6391, 2.158, "Oh God… Don’t look down."],
  home: [38.0371, 1.2118, "I’m back at my house?"],
  follow: [39.4889, 2.3313, "Just keep walking. Keep walking."],
  near: [42.0603, 1.2385, "Stay away from me!"],
  seat: [43.5387, 2.2124, "Evie? Baby, can you hear me?"],
  again: [45.9911, 1.67, "No! Let me out of here!"],
  home2: [47.9012, 1.6875, "No. I can’t be back here."],
  hall2: [49.8287, 2.2616, "Who took those? Who’s here?"],
  bags: [52.3303, 2.3337, "That's her bag… They're all hers."],
};
export function dialogue($) {
  const button = $("captions"),
    caption = $("subtitle");
  const bytes = fetch(new URL("./dialogue.mp3?v=38", import.meta.url))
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
  // A single event can last hundreds of frames. Repeated visits, idle
  // time and retrying a locked door never build fear by themselves.
  const seen = new Set(),
    rooms = new Map();
  let stress = 0,
    nextAside = 0,
    escapes = 0;
  function witness(name, weight = 1) {
    if (seen.has(name)) return false;
    seen.add(name);
    stress += weight;
    return true;
  }
  function inside(id, dt) {
    const time = (rooms.get(id) || 0) + dt;
    rooms.set(id, time);
    if (time >= 3.4) witness("room" + id, 2);
  }
  function wrongExit(id) {
    if (!witness("exit" + id, 2)) return;
    escapes++;
    if (escapes === 1) say("exit");
    else if (stress >= 10) say("again");
  }
  const alternatives = {
    locked: "locked2",
    exit: "exit2",
    bike: "bike2",
    chalk: "chalk2",
    home: "home2",
    hall: "hall2",
  };
  const asides = new Set([
    "bags",
    "hall",
    "below",
    "home",
    "follow",
    "again",
    "near",
    "bike",
    "chalk",
    "exit",
    "locked",
  ]);
  function say(id) {
    if (!audio) return;
    const now = audio.currentTime;
    if (id === "bus" || id === "bike" || id === "chalk") witness(id);
    if (id === "seat") stress = Math.max(12, stress);
    const limit = id === "keys" ? 9 : Infinity;
    if (asides.has(id) && now < nextAside) return;
    if (history.has(id) && now - history.get(id) < limit) return;
    // Preserve the route cue, even on a very quick exit from the car.
    if (current && id !== "bus") return;
    clear();
    const take = stress >= 8 && alternatives[id] ? alternatives[id] : id;
    const [offset, length, line, level = 1] = takes[take];
    if (asides.has(id)) nextAside = now + length + (id === "locked" ? 3 : 9);
    if (id === "bus") nextAside = now + length + 1.8;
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
    witness,
    inside,
    wrongExit,
    pursuit() {
      if (stress >= 6 && witness("overtake")) say("follow");
    },
    say,
    clear,
    reset() {
      clear();
      history.clear();
      seen.clear();
      rooms.clear();
      stress = escapes = nextAside = 0;
    },
    tick() {
      if (current && audio.currentTime >= current.end) clear();
    },
    get speaking() {
      return !!current;
    },
  };
}
