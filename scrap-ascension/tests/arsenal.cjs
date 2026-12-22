// Check gameplay outcomes in a disposable page. Each case starts with a fresh Mite.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    await p.addInitScript(() => {
      let seed = 9;
      Math.random = () =>
        (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
      window.requestAnimationFrame = () => 1;
    });
    await p.goto(process.env.URL || "http://127.0.0.1:3000/scrap-ascension/");
    await p.tap("[data-action=new]");
    const data = await p.evaluate(() => {
      save.sound = false;
      function reset() {
        start();
        s.enemy.length = 0;
        fx.length = 0;
        s.t = 1;
        s.shot = 0;
        s.moving = true;
      }
      function line(rank) {
        reset();
        s.lv[0] = rank;
        for (let i = 0; i < 12; i++) spawn(4, 110, (i * TAU) / 12);
        weapons();
        return s.kills;
      }
      const arc = [1, 2, 5].map(line);
      reset();
      install(5);
      install(1);
      spawn(4, 91, 0);
      spawn(4, 155, 0);
      arsenal(0);
      const sawKills = s.kills;
      reset();
      install(2);
      install(4);
      const slow = spawn(7, 56, 0);
      weapons();
      const repelled = slow.frozen > s.t && slow.x > 100;
      reset();
      install(7);
      install(6);
      spawn(4, 70, 0);
      arsenal(0.01);
      arsenal(1.2);
      const shells = s.bullets.filter((b) => b.ally).length;
      reset();
      install(3);
      spawn(4, 185, 0);
      weapons();
      const droneVolley = [s.bullets.length, s.wasps.length];
      const frames = [1, 2, 3].map((form) => {
        reset();
        s.form = form;
        s.rank = 3;
        s.orb = 0;
        const boss = spawn(7, 192, 0);
        s.mark = boss.id;
        s.lock = 3;
        weapons();
        let out = [s.faults.length, !!s.echoCut, s.wasps.length];
        s.t += 0.3;
        specials(0.3);
        out.push(s.faults.length, !!s.echoCut);
        return out;
      });
      function kills(first) {
        reset();
        s.shot = 0;
        s.moving = false;
        if (first) install(5);
        for (let i = 0; i < 80; i++) {
          let e = spawn(4, 150 + (i % 5) * 32, i * 2.4);
          e.speed = 35;
        }
        for (let i = 0; i < 60 * 4; i++) {
          s.t += 1 / 60;
          s.shot -= 1 / 60;
          arsenal(1 / 60);
          weapons();
          enemies(1 / 60);
        }
        return s.kills;
      }
      const pack = [kills(false), kills(true)];
      return { arc, sawKills, repelled, shells, droneVolley, frames, pack };
    });
    console.log(data);
    assert(
      data.arc[0] < data.arc[1] &&
        data.arc[1] < data.arc[2] &&
        data.arc[2] === 12,
    );
    assert.equal(data.sawKills, 2);
    assert.equal(data.repelled, true);
    assert.equal(data.shells, 6);
    assert.deepEqual(data.droneVolley, [1, 1]);
    assert.deepEqual(data.frames, [
      [2, false, 0, 0, false],
      [0, true, 0, 0, false],
      [0, false, 7, 0, false],
    ]);
    assert(data.pack[1] > data.pack[0]);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
