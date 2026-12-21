// One local recording, with silent handles between takes for MP3 decoder padding.
// Offset, duration, caption, and optional relative level.
const takes = {
  promise: [0.2, 2.926, "Three fifteen… Don’t forget Evie.", 0.96],
  keys: [3.381, 1.506, "Ah, keys.", 0.91],
  locked: [5.142, 1.406, "Of course it’s locked.", 0.86],
  coffee: [6.803, 1.781, "God, I needed that.", 0.8],
  start: [8.839, 1.106, "Oh, come on.", 1.17],
  bus: [
    10.2,
    3.426,
    "Right… I can still catch the bus out on the main road.",
    1.08,
  ],
  bike: [13.881, 1.876, "I swear I left that at the house.", 0.96],
  chalk: [16.012, 3.288, "Hang on, I put that… back there.", 0.96],
  exit: [19.555, 2.392, "Wait, which door did I use?", 0.96],
  wake: [22.202, 3.276, "Three fifteen… Oh, God. I’m late.", 0.87],
  locked2: [25.733, 2.462, "Please, just… open.", 0.96],
  bike2: [28.45, 1.676, "How’d she get all the way out here?", 0.96],
  chalk2: [30.381, 2.496, "I haven’t been down here. I know I haven’t.", 0.96],
  exit2: [33.132, 3.318, "No, I came in off… Oh, God.", 0.96],
  hall: [36.705, 1.186, "Is that my room?", 0.96],
  below: [38.146, 2.582, "Just… eyes up. Eyes up.", 0.81],
  home: [40.983, 1.956, "Did I walk in a circle?", 0.96],
  follow: [43.194, 2.732, "They’re my steps. They’re just my steps.", 0.88],
  near: [46.181, 1.456, "Don’t turn around.", 0.84],
  seat: [47.892, 2.206, "Please, let her be on there.", 1.04],
  again: [50.353, 2.706, "I can’t… I can’t keep doing this.", 0.96],
  home2: [53.314, 3.098, "No, I went straight. I went straight.", 0.96],
  hall2: [56.667, 1.506, "I was alone in there.", 0.86],
  bags: [58.428, 1.216, "That’s Evie’s…", 0.96],
  bikeBell: [59.899, 1.656, "I just had my hand on that.", 0.96],
};
export function dialogue($) {
  const button = $("captions"),
    caption = $("subtitle");
  const bytes = fetch(new URL("./dialogue.mp3?v=39", import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
  let audio,
    master,
    buffer,
    current,
    muted = false,
    cc = false;
  const history = new Set();
  function display() {
    caption.textContent =
      current && current.started && (cc || muted || !current.source)
        ? current.line
        : "";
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
    escapes = 0,
    rangBell = false;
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
  // Recognition can take a beat. Urgent lines and the timed bench
  // sequence stay close to the action. Times use the pause-aware audio clock.
  const delay = {
    promise: 0.54,
    coffee: 0.52,
    keys: 0.31,
    locked: 0.32,
    locked2: 0.11,
    bike: 0.63,
    bikeBell: 0.48,
    chalk: 0.51,
    exit: 0.65,
    home: 0.42,
    bags: 0.34,
    hall: 0.53,
    below: 0.16,
    follow: 0.27,
    near: 0.11,
    bus: 0.32,
    again: 0.11,
  };
  function say(id) {
    if (!audio) return;
    const now = audio.currentTime;
    if (id === "bus" || id === "bike" || id === "chalk") witness(id);
    if (id === "seat") stress = Math.max(12, stress);
    if (asides.has(id) && now < nextAside) return;
    const take =
      stress >= 8 && alternatives[id]
        ? alternatives[id]
        : id === "bike" && rangBell
          ? "bikeBell"
          : id;
    // A second try at a door can earn a different response much later,
    // but he never recites the same line twice on a walk.
    if (history.has(take)) return;
    if (current && id !== "bus") return;
    clear();
    const [offset, length, line, level = 1] = takes[take];
    const start = now + (delay[take] ?? 0);
    if (asides.has(id)) nextAside = start + length + (id === "locked" ? 3 : 9);
    if (id === "bus") nextAside = start + length + 1.8;
    current = {
      line,
      start,
      started: start <= now,
      end: start + Math.max(1.52, length + 0.42),
    };
    history.add(take);
    if (buffer) {
      const source = audio.createBufferSource(),
        gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = 0.91 * level;
      source.connect(gain).connect(master);
      source.start(start, offset - 0.062, length + 0.166);
      Object.assign(current, { source, gain });
    }
    display();
  }
  return {
    connect,
    witness,
    inside,
    wrongExit,
    rememberBell() {
      rangBell = true;
    },
    pursuit() {
      if (stress >= 6 && witness("overtake")) say("follow");
    },
    say,
    clear,
    reset() {
      clear();
      history.clear();
      rangBell = false;
      seen.clear();
      rooms.clear();
      stress = escapes = nextAside = 0;
    },
    tick() {
      if (!current) return;
      if (audio.currentTime >= current.end) clear();
      else if (!current.started && audio.currentTime >= current.start) {
        current.started = true;
        display();
      }
    },
    get speaking() {
      return !!current;
    },
  };
}
