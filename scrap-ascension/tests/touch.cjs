const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    let p = await b.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    p.on("pageerror", console.error);
    await p.goto(process.env.URL || "http://127.0.0.1:3000/scrap-ascension/");
    await p.tap("[data-action=new]");
    let c = await p.context().newCDPSession(p);
    let a = { id: 0, x: 80, y: 495 },
      m = { id: 0, x: 128, y: 475 };
    let touch = (type, ...touchPoints) =>
      c.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", a);
    await touch("touchMove", m);
    let target = await p.evaluate(() => ({
      id: 1,
      x: cx + (s.enemy[1].x - s.x) * Z,
      y: cy + (s.enemy[1].y - s.y) * Z,
    }));
    await touch("touchStart", m, target);
    await touch("touchEnd", target);
    await p.waitForTimeout(270);
    console.log(await p.evaluate(() => [s.x, s.y, s.focused, s.moving]));
    assert(await p.evaluate(() => s.moving && s.focused && s.x > 5));
    await touch("touchEnd");
    await p.waitForFunction(() => s.choice?.type === "upgrade");
    assert(await p.evaluate(() => s.level === 3));
    const t = await p.evaluate(() => s.t);
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(() => s.t), t);
    await p.tap(".reward:first-of-type");
    assert(
      await p.evaluate(
        () => mode === "play" && s.lv.reduce((a, b) => a + b, 0) === 2,
      ),
    );
    await p.waitForFunction(() => !!s.crate || !!s.choice);
    if (await p.evaluate(() => !!s.choice))
      await p.tap(".reward:first-of-type");
    await p.waitForFunction(() => !!s.crate);
    let f = await p.evaluate(() =>
      Math.atan2(s.crate.y - s.y, s.crate.x - s.x),
    );
    await touch("touchStart", a);
    await touch("touchMove", {
      id: 0,
      x: 80 + Math.cos(f) * 55,
      y: 495 + Math.sin(f) * 55,
    });
    await p.waitForFunction(() => s.boost > 0, null, { timeout: 5000 });
    await touch("touchEnd");
    console.log(await p.evaluate(() => [s.t, s.boost, s.kills]));
    await p.screenshot({ path: process.env.SHOTS + "/boost.png" });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
