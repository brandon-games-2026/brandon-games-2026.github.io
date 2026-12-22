// Seeded runs against a served build. Advance gameplay time directly but use touch UI for choices.
const { webkit, chromium } = require("playwright"),
  assert = require("node:assert/strict");
const url = process.env.URL || "http://127.0.0.1:3000/scrap-ascension/";
async function play(engine, device, width, height, form) {
  const b = await engine.launch({
    executablePath: engine === webkit ? process.env.WK : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5500);
    await p.addInitScript(() => {
      let seed = 472;
      Math.random = () =>
        (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
      window.requestAnimationFrame = () => 1;
    });
    const ev = (x) => p.evaluate(x),
      tap = (id) => p.tap('[data-action="' + id + '"]:visible');
    const snap = async (id) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: process.env.SHOTS + "/" + device + "-" + id + ".png",
      });
    };
    await p.goto(url);
    await tap("help");
    await tap("home");
    await tap("new");
    assert(await ev('!document.querySelector("#forge")&&!s.loot&&!s.cash'));
    let picked = 0,
      bosses = 0,
      first,
      ascended = false;
    const order = [
      [],
      [1, 0, 6, 2, 5, 3, 4, 7],
      [5, 6, 7, 0, 1, 3, 4, 2],
      [3, 2, 0, 1, 5, 7, 6, 4],
    ][form];
    for (let tick = 0; tick < 95; tick++) {
      let state = await ev(`(()=>{
     const start=s.t;
     while(mode==="play"&&s.t<start+4&&s.t<320){
       if(s.t<100&&${form}!==1){
         let a=s.t*.63;stick={x:42*Math.cos(a),y:42*Math.sin(a),ox:0,oy:0,moved:true}
       }else stick=null;
       step(1/60)
       fx=fx.filter(f=>(f.t-=1/60)>0)
     }
     draw(0);return {c:s.choice,level:s.level,t:s.t,kills:s.kills,alive:!!save.run,b:s.bosses,stage:s.stage}
   })()`);
      let { c, level, t, kills, alive, b, stage } = state;
      if (!alive || t >= 320) {
        console.log(device, "end", Math.round(t), kills, b, stage);
        break;
      }
      if (!c) {
        if (t >= 4 && t < 5) await snap("opening");
        if (t > 44 && t < 51) await snap("siege");
        if (t > 110 && (await ev("s.enemy.some(e=>e.queen)")))
          await snap("queen");
        if (t > 87 && t < 95) await snap("horde");
        continue;
      }
      if (c === "form") {
        if (!ascended) {
          assert.equal(level, 9);
          await snap("evolution");
          console.log(device, "chassis", t);
        }
        await tap("form" + form);
        ascended = true;
        continue;
      }
      if (c.type === "upgrade") {
        assert.equal(level % 3, 0);
        assert.equal(new Set(c.options).size, 3);
        if (!first) {
          first = t;
          assert.equal(level, 3);
          await snap("draft");
          console.log(device, "first", t);
          await p.reload();
          await tap("continue");
          assert.deepEqual(await ev("s.choice"), c);
          await p.setViewportSize({ width: height, height: width });
          await ev("size();draw(0)");
          await snap("wide");
          await p.setViewportSize({ width, height });
          await ev("size();draw(0)");
        }
        const i = order.find((n) => c.options.includes(n)),
          before = await ev("s.lv[" + i + "]");
        await tap("pick" + i);
        assert.equal(await ev("s.lv[" + i + "]"), before + 1);
        picked++;
      } else {
        bosses++;
        assert.equal(b, bosses);
        assert(await ev("s.hp===s.max&&!!s.prize"));
        if (bosses === 1) {
          console.log(device, "boss", t);
          await snap("boss");
          await p.reload();
          await tap("continue");
          assert.deepEqual(await ev("s.choice"), c);
        }
        await tap("pick" + c.options[0]);
        assert(await ev("!s.prize&&!s.choice"));
      }
    }
    assert(first < 12 && ascended && bosses && picked > 2);
    if (await ev("!!save.run")) {
      await tap("pause");
      await tap("end");
      await tap("die");
    }
    const cores = await ev("save.cores");
    assert.equal(cores, await ev("1+Math.floor(s.kills/250)+s.bosses*3"));
    await ev("die()");
    assert.equal(await ev("save.cores"), cores);
    await snap("end");
    await tap("lab");
    await tap("tech0");
    await p.reload();
    await tap("new");
    assert(await ev("power()===21.6&&s.level===1&&s.bosses===0"));
    assert.equal(await ev("save.cores"), cores - 1);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
(async () => {
  await play(webkit, "iphone", 390, 844, 1);
  await play(webkit, "ipad", 820, 1180, 3);
  await play(chromium, "phone", 375, 667, 2);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
