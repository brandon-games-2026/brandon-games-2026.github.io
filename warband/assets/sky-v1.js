// Sky Relics. Pure combat modifiers keep the preview, replay and save recovery in sync.
export const items = {
  wall: [
    "Dawn Guard",
    "Front row gains 16% more health.",
    "#47d6c8",
    "M24 4 41 10V22Q40 35 24 44 8 35 7 22V10Z M24 11V36L34 24V15Z",
  ],
  arrow: [
    "Starfall",
    "Back row deals 16% more damage.",
    "#a599ff",
    "M41 6 36 24 32 18 17 33 17 40 6 43 8 32 15 31 30 15 24 12Z",
  ],
  sun: [
    "Sunstone",
    "Sun fighters deal 14% more damage.",
    "#ffb74e",
    "M24 3 29 11 39 9 37 19 45 24 37 29 39 39 29 37 24 45 19 37 9 39 11 29 3 24 11 19 9 9 19 11Z M24 15A9 9 0 1 0 24.01 15Z",
  ],
  moon: [
    "Moonveil",
    "Moon fighters gain 18% more health.",
    "#9c99ff",
    "M31 5A20 20 0 1 0 43 31Q15 35 31 5Z M36 10 38 16 44 18 38 20 36 26 34 20 28 18 34 16Z",
  ],
  rose: [
    "Last Bloom",
    "At one heart, gain 18% health and damage.",
    "#ff8297",
    "M24 42 6 23C-4 8 16 0 24 14 32 0 52 8 42 23Z M24 16 18 25 24 25 21 34 31 22 25 22Z",
  ],
  fang: [
    "Wyrm Fang",
    "Deal 18% more damage in boss battles.",
    "#ff8b54",
    "M8 6 40 11 35 18 10 14Z M12 14 36 18Q30 37 10 43 21 28 12 14Z",
  ],
  coin: [
    "Lucky Mint",
    "Win with 2+ coins left to earn 2 extra coins.",
    "#ffcc46",
    "M24 4A20 20 0 1 0 24.01 4Z M24 11 34 24 24 37 14 24Z",
  ],
  flame: [
    "Wildfire",
    "On a win streak of 2+, deal 12% more damage.",
    "#ff7f64",
    "M21 3Q36 11 31 23L38 15C53 44 22 51 10 36Q3 25 15 15L16 24Q26 14 21 3Z M23 24Q12 36 24 40 32 36 23 24Z",
  ],
  root: [
    "Heartwood",
    "Level 1 fighters gain 22% more health.",
    "#82dc83",
    "M22 43V29C8 30 5 21 5 13Q18 13 22 22 23 6 43 5 43 26 28 27V43Z",
  ],
  crown: [
    "Highborn",
    "Level 2+ fighters deal 10% more damage.",
    "#ffd05a",
    "M5 12 16 20 24 6 32 20 43 12 38 35H10Z M10 36H38V41H10Z M24 19 28 25 24 31 20 25Z",
  ],
  star: [
    "North Star",
    "The middle column gains 12% health and damage.",
    "#6ecaff",
    "M24 3 30 17 45 18 34 29 37 44 24 36 11 44 14 29 3 18 18 17Z M24 16 28 24 24 30 20 24Z",
  ],
  urn: [
    "Spirit Flask",
    "Earn 1 extra coin per fallen fighter, up to 3 per fight.",
    "#ff99d7",
    "M16 4H32V11H16Z M18 11H30V18C51 28 38 44 24 44S-3 28 18 18Z M9 29Q17 24 24 29T39 29",
  ],
};
const horn = [
  "War horn",
  "",
  "#ffbe51",
  "M6 23 12 20Q20 33 34 8L44 31Q21 43 10 27L7 29Z M30 9 35 6 45 31 40 33Z M15 25 21 36",
];
const icon = (id) => {
  const [, , color, path] = items[id] || horn;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${path}" fill="${color}" fill-rule="evenodd" stroke="#402c56" stroke-width="2.6" stroke-linejoin="round"/><path d="M14 16L17 13" stroke="white" stroke-width="3" stroke-linecap="round" opacity=".75"/></svg>`;
};
const ids = Object.keys(items);
const skies = [
  "Peachfall",
  "Bluebell Reach",
  "Honey Heights",
  "Rosewater",
  "Night Garden",
];
const stage = (r) => Math.floor((r.battle - 1) / 5);
const enabled = (r) => r && !r.daily && (!r.firstRun || r.battle >= 3);
const owns = (r, id) => r.sky?.deck.includes(id);
const squad = (r) => r.team.filter(Boolean);
const challenges = [
  ["No casualties", (r, n) => !n.dead.length],
  ["Save 3 coins", (r) => r.coins >= 3],
  [
    "Field both rows",
    (r) => r.team.slice(0, 3).some(Boolean) && r.team.slice(3).some(Boolean),
  ],
  ["Skip rerolls", (r) => !r.rerolls],
  ["Spend every coin", (r) => !r.coins],
  ["Fill the front", (r) => r.team.slice(0, 3).every(Boolean)],
  ["2 at level 2+", (r) => squad(r).filter((u) => u.level >= 2).length >= 2],
  ["Fill all 6 slots", (r) => squad(r).length === 6],
];
function quest(r) {
  if (r.battle % 5 === 0) return ["Beat the boss", () => true, 3];
  if (r.battle === 1)
    return ["Field 3 fighters", (r) => squad(r).length >= 3, 2];
  const pool = r.battle < 6 ? 5 : challenges.length;
  const [label, test] = challenges[((r.seed >>> 0) + r.battle * 3) % pool];
  return [label, test, 2];
}
export function stats(r, u, s) {
  if (!enabled(r) || !r.sky) return s;
  const slot = r.team.findIndex((t) => t && t.uid === u.uid);
  if (slot < 0) return s;
  let atk = 1,
    hp = 1;
  if (r.sky.rally === r.battle) {
    atk += 0.2;
    hp += 0.2;
  }
  for (const id of r.sky.deck) {
    if (id === "wall" && slot < 3) hp += 0.16;
    if (id === "arrow" && slot >= 3) atk += 0.16;
    if (id === "fang" && r.battle % 5 === 0) atk += 0.18;
    if (id === "rose" && r.hearts === 1) {
      atk += 0.18;
      hp += 0.18;
    }
    if (id === "root" && u.level === 1) hp += 0.22;
    if (id === "crown" && u.level >= 2) atk += 0.1;
    if (id === "star" && slot % 3 === 1) {
      atk += 0.12;
      hp += 0.12;
    }
    if (id === "flame" && r.streak >= 2) atk += 0.12;
    if (id === "sun" && this.tag(u.id) === "sun") atk += 0.14;
    if (id === "moon" && this.tag(u.id) === "moon") hp += 0.18;
  }
  s.hp = Math.round(s.hp * hp);
  s.atk = +(s.atk * atk).toFixed(2);
  return s;
}
export function settle(r, meta, n, base) {
  if (!enabled(r) || !r.sky) return base(r, meta, n);
  const sk = r.sky,
    [, test, prize] = quest(r);
  const bounty = n.win && test(r, n);
  const bonus =
    (bounty ? prize : 0) +
    (n.win && owns(r, "coin") && r.coins >= 2 ? 2 : 0) +
    (owns(r, "urn") ? Math.min(3, n.dead.length) : 0);
  const boss = n.win && r.battle % 5 === 0;
  const result = base(r, meta, n);
  if (boss) {
    meta.gilded = [...new Set([...(meta.gilded || []), ...sk.deck])];
    sk.bosses++;
  }
  if (!result.over && bonus) {
    sk.gold += bonus;
    if (bounty) sk.bounties++;
    result.coins += bonus;
    r.coins += bonus;
    r.lastBattle.coins += bonus;
    sk.receipt = { battle: r.battle, bounty, bonus };
  }
  return result;
}
export function createSky(api) {
  const $ = (id) => document.getElementById(id);
  const enableScroll = () =>
    document
      .querySelector("#overlay .screen")
      ?.addEventListener("touchmove", (e) => e.stopPropagation(), {
        passive: true,
      });
  const dialog = document.createElement("dialog");
  dialog.id = "skyDialog";
  dialog.addEventListener("touchmove", (e) => e.stopPropagation(), {
    passive: true,
  });
  dialog.setAttribute("aria-labelledby", "skyHeading");
  document.body.append(dialog);
  const belt = document.createElement("div");
  belt.id = "skyBelt";
  $("hud").append(belt);
  const track = document.createElement("div");
  track.id = "skyTrack";
  $("top").after(track);
  const sparkle = document.createElement("div");
  sparkle.id = "skyDust";
  sparkle.innerHTML = Array.from(
    { length: 22 },
    (_, i) =>
      `<i style="left:${(i * 37 + 2) % 100}%;top:${(i * 71) % 94}%;animation-delay:-${i * 0.43}s"></i>`,
  ).join("");
  $("game").after(sparkle);
  function render() {
    const r = api.run(),
      screen = api.screen();
    const visible = r && (screen === "shop" || screen === "battle");
    const show = screen === "shop" && enabled(r) && r.sky;
    document.body.dataset.sky =
      visible && !r.daily ? stage(r) % skies.length : 0;
    document.body.classList.toggle("skyShop", !!show);
    document.body.classList.toggle(
      "skyRally",
      !!(visible && !r.daily && r.sky?.rally === r.battle),
    );
    track.hidden = !visible || !!r.daily;
    if (!track.hidden) {
      const step = (r.battle - 1) % 5;
      track.setAttribute("aria-label", "Boss at battle " + (stage(r) + 1) * 5);
      track.innerHTML = Array.from(
        { length: 5 },
        (_, i) =>
          `<b class="${i === step ? "here" : i < step ? "done" : ""}">${i === 4 ? icon("crown") : ""}</b>`,
      ).join("");
    }
    if (!show) return;
    const sk = r.sky,
      active = sk.rally === r.battle,
      spent = sk.used === stage(r);
    const [label, test, prize] = quest(r);
    const met =
      label !== "No casualties" && label !== "Beat the boss" && test(r);
    belt.innerHTML = `<button id="skyBook" aria-label="Relics and bounties">${icon(sk.deck.at(-1) || "star")}<span>${sk.deck.length}</span></button>
    <button id="skyQuest" class="${met ? "met" : ""}">${r.pendingItem ? "Give item to a fighter" : `${met ? "✓ " : ""}${label} <b>+${prize}<img src="${$("coins").querySelector("img").src}" alt=" coins"></b>`}</button>
    <button id="skyHorn" aria-label="War horn" class="${active ? "active" : spent ? "spent" : ""}">${icon("horn")}<span>${active ? "ON" : spent ? "B" + (stage(r) * 5 + 6) : "Horn"}</span></button>`;
    $("skyBook").onclick = $("skyQuest").onclick = () => journal(r);
    $("skyHorn").onclick = () => rally(r);
  }
  const close = () => {
    dialog.close();
    api.tap();
  };
  function panel(kicker, title, body, required = false) {
    api.hush();
    dialog.innerHTML = `<section><div class="skyKicker">${kicker}</div><h1 id="skyHeading">${title}</h1>${body}</section>`;
    dialog.oncancel = (e) => {
      if (required) e.preventDefault();
    };
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelectorAll(".skyClose").forEach((b) => (b.onclick = close));
  }
  function row(id, button = false) {
    const [name, info] = items[id],
      tag = button ? "button" : "div",
      gold = api.meta().gilded?.includes(id);
    return `<${tag} data-id="${id}" class="skyRow ${gold ? "gilded" : ""}" style="--glow:${items[id][2]}"><i>${icon(id)}</i><span><strong>${name}${gold ? " ★" : ""}</strong>${info}</span>${button ? "<b>›</b>" : ""}</${tag}>`;
  }
  function burst(label) {
    const el = document.createElement("div");
    el.className = "skyBurst";
    el.textContent = label;
    for (let i = 0; i < 20; i++) {
      const bit = document.createElement("i");
      bit.style.cssText = `--angle:${18 * i}deg;--dist:${60 + (i % 5) * 14}px;background:${items[ids[i % 12]][2]}`;
      el.append(bit);
    }
    document.body.append(el);
    setTimeout(() => el.remove(), 1550);
  }
  function draft(r, reward) {
    const sk = r.sky;
    const choices = api
      .shuffle(
        r.seed,
        stage(r),
        ids.filter((id) => !owns(r, id)),
      )
      .slice(0, 3);
    panel(
      `✦ &nbsp; ${skies[stage(r) % 5]} · ${sk.deck.length + 1}/5 &nbsp; ✦`,
      "Choose a relic",
      `<p>${reward ? "+" + reward + " bonus coins · " : ""}Keep this power all run.</p><div class="skyChoices">${choices.map((id) => row(id, true)).join("")}</div>
      <p>Next boss at battle ${stage(r) * 5 + 5} · ${sk.deck.length === 4 ? "Final pick" : "Another pick after the fight"}</p>`,
      true,
    );
    dialog.querySelectorAll("button").forEach(
      (b) =>
        (b.onclick = () => {
          if (!dialog.open || sk.picked === stage(r)) return;
          const id = b.dataset.id;
          sk.deck.push(id);
          sk.picked = stage(r);
          api.meta().foundRelics = [
            ...new Set([...(api.meta().foundRelics || []), id]),
          ];
          api.save();
          dialog.close();
          api.refresh();
          api.chime();
          burst(items[id][0] + " acquired");
          setTimeout(() => {
            if (api.run() === r && api.screen() === "shop") api.hints();
          }, 1600);
        }),
    );
  }
  function shop() {
    const r = api.run();
    if (!enabled(r) || api.screen() !== "shop") return;
    const sk = (r.sky ??= {
      deck: [],
      picked: -1,
      used: -1,
      rally: 0,
      gold: 0,
      bounties: 0,
      bosses: 0,
    });
    render();
    const reward = sk.receipt?.battle === r.battle ? sk.receipt.bonus : 0;
    if (reward) {
      const { bounty, bonus } = sk.receipt;
      delete sk.receipt;
      if (sk.picked === stage(r) || sk.deck.length >= 5) {
        burst((bounty ? "Bounty" : "Relic") + "  +" + bonus + " coins");
        api.money();
      }
    }
    api.save();
    if (sk.picked !== stage(r) && sk.deck.length < 5) draft(r, reward);
  }
  function rally(r) {
    if (api.busy()) return;
    const sk = r.sky,
      spent = sk.used === stage(r),
      active = sk.rally === r.battle;
    panel(
      "Once per island",
      "War horn",
      `<div class="skyHornArt">${icon("horn")}</div>
    <p>Give every fighter <strong>+20% health and damage</strong> for this battle.</p>
    <p>${spent && !active ? "Already sounded. " : ""}Recharges at battle ${stage(r) * 5 + 6}.</p>
    ${!spent || active ? `<button class="btn gold" id="skyBlow">${active ? "Save for later" : "Sound the horn"}</button>` : ""}
    <button class="btn skyClose">Back</button>`,
    );
    if ($("skyBlow"))
      $("skyBlow").onclick = () => {
        sk.rally = active ? 0 : r.battle;
        sk.used = active ? -1 : stage(r);
        dialog.close();
        api.save();
        api.refresh();
        if (!active) {
          api.chime();
          burst("Rally!  +20%");
        } else api.tap();
      };
  }
  function journal(r) {
    if (api.busy()) return;
    const sk = r.sky,
      [label, , coins] = quest(r);
    panel(
      `${skies[stage(r) % 5]} · Boss at ${stage(r) * 5 + 5}`,
      "Your warband",
      `
      <p class="skyContract"><strong>${label} + win → ${coins} coins</strong><br>Optional bounty · Changes every battle</p>
      <p>${sk.bounties} bounties · ${sk.bosses} bosses · ${sk.gold} bonus coins</p>
      ${sk.deck.map((id) => row(id)).join("")}
      <p>${sk.deck.length < 5 ? "Next relic at battle " + (stage(r) * 5 + 6) : "All five relic slots filled"}</p>
      <button class="btn skyClose">Back to shop</button>`,
    );
  }
  function collection() {
    const m = api.meta(),
      found = m.foundRelics || [];
    panel(
      "Sky relics · " + found.length + "/12",
      "Relic collection",
      `
      <p>Pick relics in a regular run. Beat a boss with one to earn its gold star.</p>
      <button class="btn skyClose">Back</button>
      ${ids.map((id) => (found.includes(id) ? row(id) : '<div class="skyRow locked">? &nbsp; Undiscovered</div>')).join("")}`,
    );
  }
  function title() {
    enableScroll();
    const b = document.createElement("button");
    b.id = "skyCollection";
    b.innerHTML =
      icon("star") +
      " Relics · " +
      (api.meta().foundRelics || []).length +
      "/12";
    b.onclick = collection;
    $("tplay").before(b);
    document
      .querySelector(".logo")
      .insertAdjacentHTML(
        "afterend",
        '<div class="skySubtitle">✦ &nbsp; SKY RELICS &nbsp; ✦</div>',
      );
  }
  function end() {
    enableScroll();
    const r = api.run(),
      sk = r.sky;
    if (!sk || r.daily) return;
    const snap = document.querySelector("#overlay .snap");
    snap?.insertAdjacentHTML(
      "afterend",
      `<div class="skyReport">${sk.deck.map(icon).join("")} ${sk.bounties} bounties · +${sk.gold} coins</div>`,
    );
  }
  return {
    render,
    shop,
    title,
    end,
    stats: stats.bind(api),
    settle,
    modal: () => dialog.open,
  };
}
