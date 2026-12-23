// node warband/tools/check.mjs (Node 22+)
import assert from "node:assert/strict";
import { stats, settle, items } from "../assets/sky-v1.js";
const unit = { uid: 1, id: "squire", level: 1 };
const make = () => ({
  battle: 5,
  hearts: 1,
  streak: 2,
  coins: 3,
  seed: 10,
  team: [null, unit, null, null, null, null],
  sky: { deck: [], gold: 0, bounties: 0, bosses: 0 },
});
const read = (r, tag = "sun") =>
  stats.call({ tag: () => tag }, r, unit, { hp: 100, atk: 100 });
for (const id of Object.keys(items)) {
  const r = make();
  r.sky.deck = [id];
  if (id === "arrow") r.team.reverse();
  if (id === "crown") r.team.find(Boolean).level = 2;
  if (!["coin", "urn"].includes(id))
    assert.notDeepEqual(
      read(r, id === "moon" ? "moon" : "sun"),
      { hp: 100, atk: 100 },
      id,
    );
  r.daily = "2026-01-01";
  assert.deepEqual(read(r), { hp: 100, atk: 100 });
  unit.level = 1;
}
const r = make();
r.sky.rally = 5;
assert.deepEqual(read(r), { hp: 120, atk: 120 });
r.sky.deck = ["coin", "urn"];
const meta = {};
const base = (run) => {
  run.battle++;
  run.coins = 10;
  run.lastBattle = { coins: 0 };
  return { coins: 0 };
};
const restored = JSON.parse(JSON.stringify(r));
const win = { win: true, dead: [0, 1, 2, 3] };
const out = settle(r, meta, win, base);
assert.equal(out.coins, 8);
assert.equal(r.coins, 18);
assert.equal(r.sky.bounties, 1);
assert.deepEqual(meta.gilded, ["coin", "urn"]);
assert.deepEqual(read(r), { hp: 100, atk: 100 });
settle(restored, {}, win, base);
assert.deepEqual(restored, r);
const loss = settle(r, meta, { win: false, dead: [1] }, base);
assert.equal(loss.coins, 1);
assert.equal(r.sky.bounties, 1);
console.log("Relics, horn, rewards, daily isolation and recovery passed");
