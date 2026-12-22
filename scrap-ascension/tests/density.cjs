const { webkit, chromium } = require("playwright");
(async () => {
  for (const engine of [chromium, webkit]) {
    const name = engine.name();
    const b = await engine.launch({
      executablePath: engine === webkit ? process.env.WK : process.env.CHROME,
    });
    try {
      const p = await b.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      p.on("pageerror", console.error);
      await p.goto(process.env.URL || "http://127.0.0.1:3000/scrap-ascension/");
      await p.tap("[data-action=new]");
      const result = await p.evaluate(async () => {
        save.sound = false;
        s.hp = 50000;
        s.max = s.hp;
        s.form = 3;
        s.rank = 2;
        s.lv = [3, 3, 3, 3, 0, 3, 3, 3];
        s.stage = 9;
        s.t = 262;
        s.stageTime = 6;
        s.nextRush = 500;
        s.level = 38;
        const counts = [],
          intervals = [];
        let lastTime;
        for (let i = 0; i < 130; i++) {
          let t = await new Promise(requestAnimationFrame);

          while (s.enemy.length < 300) spawn(4, 35 + R() * 315);
          s.xp = 0;
          counts.push(s.enemy.length);
          if (i > 10) intervals.push(t - lastTime);
          lastTime = t;
        }
        intervals.sort((a, b) => a - b);
        return [
          Math.min(...counts),
          Math.max(...counts),
          intervals[59],
          intervals[112],
          s.kills,
          mode,
          D,
        ];
      });
      console.log(
        name,
        "min and max crowd, median and p95 ms, kills, mode, scale",
        result,
      );
      await p.screenshot({
        path: process.env.SHOTS + "/" + name + "stress.png",
      });
      for (let [w, h] of [
        [320, 568],
        [568, 320],
        [852, 320],
        [390, 720],
      ]) {
        await p.setViewportSize({ width: w, height: h });
        for (let c of [
          { type: "upgrade", options: [7, 4, 3] },
          { type: "relic", options: [0, 1, 2] },
          "form",
        ]) {
          await p.evaluate((c) => {
            s.choice = c;
            s.prize = "Kiln Queen";
            s.form = 0;
            s.rank = 0;
            s.lv = [1, 1, 2, 0, 0, 1, 1, 0];
            choose();
          }, c);
          await p.waitForTimeout(80);
          const clipped = await p.evaluate(() =>
            Array.from(document.querySelectorAll("article button"))
              .filter(
                (e) =>
                  e.getBoundingClientRect().bottom > innerHeight ||
                  e.scrollWidth > e.offsetWidth + 1,
              )
              .map((e) => e.innerText),
          );
          if (clipped.length) throw Error([w, h, ...clipped].join(" "));
          if (engine === webkit && c.type === "upgrade")
            await p.screenshot({
              path: process.env.SHOTS + "/" + w + "-links.png",
            });
        }
      }
    } finally {
      await b.close();
    }
  }
})();
