const { webkit, chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  for (const [engine, width, height] of [
    [webkit, 390, 844],
    [webkit, 820, 1180],
    [chromium, 390, 844],
  ]) {
    const b = await engine.launch({
      executablePath: engine === webkit ? process.env.WK : process.env.CHROME,
    });
    try {
      for (const count of (process.env.COUNTS || "0,300,500")
        .split(",")
        .map(Number)) {
        const p = await b.newPage({
          viewport: { width, height },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.addInitScript((stop) => {
          let seed = 316;
          Math.random = () =>
            (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
          if (stop) window.requestAnimationFrame = () => 1;
        }, !count);
        await p.goto(
          process.env.URL || "http://127.0.0.1:3000/scrap-ascension/",
        );
        await p.tap("[data-action=new]");
        const id = engine.name() + width + "-" + count;
        if (!count) {
          let series = [];
          for (let i = 0; i < 60; i++) {
            let r = await p.evaluate(() => {
              save.sound = false;
              for (let j = 0; j < 60 && save.run; j++) {
                if (s.choice) {
                  let c = s.choice;
                  pick(
                    c === "form"
                      ? "form1"
                      : "pick" +
                          [1, 0, 5, 6, 2, 3, 7, 4].find((j) =>
                            c.options.includes(j),
                          ),
                  );
                }
                stick = {
                  x: 34 * Math.cos(s.t * 0.53),
                  y: 34 * Math.sin(s.t * 0.53),
                  ox: 0,
                  oy: 0,
                  moved: true,
                };
                step(1 / 60);
                fx = fx.filter((f) => (f.t -= 1 / 60) > 0);
              }
              if ([12, 24, 39, 55].includes(Math.round(s.t))) draw(0);
              return [
                s.enemy.filter(
                  (e) =>
                    Math.abs(e.x - s.x) < cx / Z &&
                    Math.abs(e.y - s.y) < cy / Z,
                ).length,
                s.enemy.length,
                s.kills,
                s.hp,
                s.level,
              ];
            });
            series.push(r);
            if ([12, 24, 39, 55].includes(i + 1))
              await p.screenshot({
                path: process.env.SHOTS + "/" + id + "-" + (i + 1) + ".png",
              });
          }
          const totals = series.map((r) => r[1]),
            vis = series.map((r) => r[0]);
          console.log(
            id,
            "mean / peak visible, peak active, end",
            Math.round(vis.reduce((a, b) => a + b) / 60),
            Math.max(...vis),
            Math.max(...totals),
            series[59],
          );
          assert(series[59][3] > 0);
          if (await p.evaluate(() => typeof hordeLimit !== "undefined")) {
            assert(Math.max(...vis) >= 200);
            assert(Math.max(...totals) <= 580);
            const checkpoint = await p.evaluate(() => {
              persist();
              return [s.enemy.length, s.kills, s.packAt, s.packAngle];
            });
            await p.reload();
            await p.tap("[data-action=continue]");
            assert.deepEqual(
              await p.evaluate(() => [
                s.enemy.length,
                s.kills,
                s.packAt,
                s.packAngle,
              ]),
              checkpoint,
            );
          }
        } else {
          const result = await p.evaluate(async (target) => {
            save.sound = false;
            s.hp = s.max = 50000;
            s.form = 3;
            s.rank = 2;
            s.lv = [3, 3, 3, 3, 0, 3, 3, 3];
            s.stage = 8;
            s.boss = true;
            s.t = 262;
            s.stageTime = 6;
            s.packAt = 500;
            s.nextRush = 500;
            s.level = 38;
            let stamps = [],
              sim = 0,
              render = 0,
              prev,
              frames = 0;
            const move = step,
              paint = draw;
            step = (dt) => {
              const t = performance.now();
              move(dt);
              sim += performance.now() - t;
            };
            draw = (dt) => {
              const t = performance.now();
              paint(dt);
              render += performance.now() - t;
              frames++;
            };
            for (let i = 0; i < 160; i++) {
              let stamp = await new Promise(requestAnimationFrame);
              while (s.enemy.length < target) spawn(4, 35 + R() * 315);
              s.xp = 0;
              s.spawn = 1;
              if (i > 39) stamps.push(stamp - prev);
              prev = stamp;
            }
            stamps.sort((a, b) => a - b);
            return {
              median: stamps[60],
              p95: stamps[113],
              sim: sim / frames,
              draw: render / frames,
              D,
              mode,
            };
          }, count);
          console.log(id, JSON.stringify(result));
          assert.equal(result.mode, "play");
        }
        assert.deepEqual(errors, []);
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
