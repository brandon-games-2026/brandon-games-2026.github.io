// One local recording, with silent handles between takes for MP3 decoder padding.
// Offset, duration, caption, and optional relative level.
const takes = {
  promise: [0.2, 3.3, "Three fifteen… Don’t forget Evie.", 0.94],
  keys: [3.755, 1.22, "Ah, keys.", 0.89],
  locked: [5.23, 1.62, "Of course it’s locked.", 0.87],
  coffee: [7.105, 1.77, "God, I needed that.", 0.82],
  start: [9.13, 1.86, "Oh, come on.", 1.33],
  bus: [
    11.245,
    2.97,
    "Right… I can still catch the bus out on the main road.",
    1.07,
  ],
  bike: [14.47, 2.26, "I swear I left that at the house.", 0.96],
  chalk: [16.985, 2.82, "Hang on, I put that… back there.", 0.96],
  exit: [20.06, 2.58, "Wait, which door did I use?", 0.96],
  wake: [22.895, 3.102, "Three fifteen… Oh, God. I’m late.", 0.94],
  locked2: [26.252, 2.18, "Please, just… open.", 0.92],
  bike2: [28.687, 3.46, "How did she get all the way out here?", 0.96],
  chalk2: [32.402, 2.58, "I haven’t been down here. I know I haven’t.", 0.96],
  exit2: [35.237, 4.154, "No, I came in off… Oh, God.", 0.96],
  hall: [39.646, 1.29, "Is that my room?", 0.96],
  below: [41.191, 3.154, "Just… eyes up. Eyes up.", 0.88],
  home: [44.6, 1.22, "Did I walk in a circle?", 0.96],
  follow: [46.075, 3.38, "They’re my steps. They’re just my steps.", 0.9],
  near: [49.71, 1.06, "Don’t turn around.", 0.87],
  seat: [51.025, 3.374, "Please, let her be on there.", 1.04],
  again: [54.654, 2.26, "I can’t… I can’t keep doing this.", 0.91],
  home2: [57.169, 2.232, "No, I went straight. I went straight.", 0.96],
  hall2: [59.656, 1.22, "I was alone in there.", 0.89],
  bags: [61.131, 1.14, "That’s Evie’s…", 0.96],
  bikeBell: [62.526, 1.54, "I just had my hand on that.", 0.96],
};
const visiting = {
  call: [0.2, 2.1, "Evie? Are you there?", 0.92],
  strap: [2.555, 2.18, "Get it off. Get it off.", 0.92],
  marks: [4.99, 1.38, "That’s my handwriting.", 0.92],
  behind: [6.625, 1.14, "She was just here.", 0.92],
  listen: [8.02, 2.02, "Wait. That’s her.", 0.92],
  answer: [10.295, 1.46, "I’m here, sweetheart.", 0.92],
};
Object.assign(takes, visiting);
export function dialogue($) {
  const button = $("captions"),
    caption = $("subtitle");
  const bytes = fetch(new URL("./dialogue.mp3?v=40", import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
  let audio,
    master,
    buffer,
    chapter,
    loading,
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
          // A slow connection can finish loading during the pause before
          // the first thought. Never start a take over a caption in progress.
          if (current && !current.started && audio.currentTime <= current.start)
            playTake();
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
  const frightened = 8;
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
    start: 0.12,
    keys: 0.31,
    locked: 0.32,
    locked2: 0.11,
    bike: 0.63,
    bike2: 0.28,
    bikeBell: 0.48,
    chalk: 0.51,
    chalk2: 0.21,
    exit: 0.65,
    exit2: 0.19,
    home: 0.42,
    home2: 0.26,
    bags: 0.34,
    hall: 0.53,
    hall2: 0.29,
    below: 0.16,
    follow: 0.27,
    near: 0.11,
    bus: 0.32,
    again: 0.11,
  };
  function secondMorning() {
    loading ??= fetch(new URL("./visiting.mp3?v=41", import.meta.url))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((data) => data && audio.decodeAudioData(data))
      .then((bank) => {
        chapter = bank;
        if (current && !current.started && audio.currentTime <= current.start)
          playTake();
      })
      .catch(() => {});
  }
  function playTake() {
    const audioBank = visiting[current.take] ? chapter : buffer;
    if (!audioBank || current.source) return;
    const [offset, length, , level = 1] = takes[current.take];
    const source = audio.createBufferSource(),
      gain = audio.createGain();
    source.buffer = audioBank;
    gain.gain.value = 0.91 * level;
    source.connect(gain).connect(master);
    source.start(current.start, offset - 0.062, length + 0.166);
    Object.assign(current, { source, gain });
  }
  function say(id) {
    if (!audio) return;
    const now = audio.currentTime;
    if (id === "bus" || id === "bike" || id === "chalk") witness(id);
    if (id === "seat") stress = Math.max(12, stress);
    if (asides.has(id) && now < nextAside) return;
    const take =
      stress >= frightened && alternatives[id]
        ? alternatives[id]
        : id === "bike" && rangBell
          ? "bikeBell"
          : id;
    // A second try at a door can earn a different response much later,
    // but he never recites the same line twice on a walk.
    if (history.has(take)) return;
    if (current && id !== "bus") return;
    // Once he's trying to avoid being heard, keep the hushed reactions
    // even on a short route where he missed earlier street events.
    if (id === "follow" || id === "near" || id === "below")
      stress = Math.max(stress, frightened);
    clear();
    const [, length, line] = takes[take];
    const start = now + (delay[take] ?? 0);
    if (asides.has(id)) nextAside = start + length + (id === "locked" ? 3 : 9);
    if (id === "bus") nextAside = start + length + 1.8;
    current = {
      take,
      line,
      start,
      started: start <= now,
      end: start + Math.max(1.52, length + 0.42),
    };
    history.add(take);
    playTake();
    display();
  }
  return {
    connect,
    secondMorning,
    witness,
    inside,
    wrongExit,
    rememberBell() {
      rangBell = true;
    },
    pursuit() {
      if (stress >= 6 && !history.has("near")) say("follow");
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
