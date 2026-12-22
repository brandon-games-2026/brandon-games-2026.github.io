// Run against the production folder served at /scrap-ascension/.
const { webkit, chromium } = require("playwright"),
  assert = require("node:assert/strict");
const url = process.env.URL || "http://127.0.0.1:3000/scrap-ascension/";
async function play(engine, device, width, height, branch) {
  const b = await engine.launch({
    executablePath: engine === webkit ? process.env.WK : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4500);
    await p.addInitScript(() => {
      let seed = 472;
      Math.random = () =>
        (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
      window.requestAnimationFrame = () => 1;
    });
    const tap = async (id) => p.tap('[data-action="' + id + '"]:visible');
    const snap = async (id) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: process.env.SHOTS + "/" + device + "-" + id + ".png",
      });
    };
    await p.goto(url);
    await snap("title");
    await tap("help");
    await tap("home");
    await tap("settings");
    await tap("reducedOpt");
    await tap("reducedOpt");
    await tap("home");
    await tap("new");
    const ev = (code) => p.evaluate(code);
    await ev("draw(0)");
    await ev(`{
 const pointer=(type,id,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true}))
 canvas.setPointerCapture=()=>{}
 pointer('pointerdown',1,cx,cy+80);pointer('pointermove',1,cx+50,cy+80)
 let e=s.enemy[0];pointer('pointerdown',2,cx+Z*e.x,cy+Z*e.y)
 step(.016);if(!s.focused||!s.moved||!s.x||e.hp>0)throw Error('two pointers')
 pointer('pointerup',1,0,0)
 }`);
    await tap("pause");
    await p.reload();
    await tap("continue");
    assert(await ev("s.focused&&s.moved"));
    await tap("forge");
    await tap("multi");
    assert.equal(await ev("s.multi"), 100);
    await tap("multi");
    await tap("pause");
    await tap("end");
    await tap("die");
    await tap("new");
    // Advance recorded play time at 60 Hz and dispatch real UI purchases.
    let simulate = `window.runUntil=(goal,form=0)=>{
 let log=[],st=0,first=null
 for(let i=0;i<60*350&&s.t<goal;i++){
  if(!save.run)break
  step(1/60)
  if(i%4===0)fx.forEach(f=>f.t-=4/60)
  fx=fx.filter(f=>f.t>0)
  if(st!==s.stage){st=s.stage;log.push([st,+s.t.toFixed(2),s.hp])}
  if(s.choice==='form'&&!s.form)break
  if(s.choice)document.querySelector('[data-action="'+(s.choice==='form'?'form'+s.form:'part'+s.choice[0])+'"]').click()
  if(form&&i%30===0){
    let w=j=>price(j)[0]*(j===form?.42:j===0?.48:1)
    let j=[0,1,2,3,4].sort((a,b)=>w(a)-w(b))[0]
    if(s.cash>=price(j)[0]){if(!first)first=s.t;setShop(true);$('mod'+j).click();setShop(false)}
  }
 }
 draw(0);return {log,t:s.t,kills:s.kills,first,cores:save.cores}
 }`;
    await ev(simulate);
    let opening = await ev("runUntil(100," + branch + ")");
    console.log(device, opening);
    await snap("evolution");
    await tap("form" + branch);
    assert.equal(await ev("s.form"), branch);
    await ev("runUntil(s.t+1," + branch + ")");
    await snap("ascend");
    await ev("runUntil(s.t+18," + branch + ")");
    await snap("game");
    await tap("forge");
    await snap("shop");
    await p.tap("#closeShop");
    await ev("runUntil(s.t+44," + branch + ")");
    await snap("horde");
    await ev("runUntil(s.t+43," + branch + ")");
    await snap("late");
    let end = await ev("runUntil(340," + branch + ")");
    console.log("end", end.t, end.kills, end.cores, await ev("s.stage"));
    assert(await ev("!save.run&&s.stage>4"));
    await snap("end");
    await tap("lab");
    let cores = await ev("save.cores");
    await ev("die()");
    assert.equal(await ev("save.cores"), cores);
    await tap("tech0");
    await snap("lab");
    await p.reload();
    assert.equal(await ev("save.cores"), cores - 1);
    await tap("new");
    assert.equal(await ev("power()"), 21.6);
    await ev(simulate);
    console.log("rebuilt", await ev("runUntil(100," + branch + ")"));
    await tap("form" + branch);
    let perf = await ev(`(()=>{
 s.enemy=[];s.bullets=[];fx=[]
 for(let i=0;i<240;i++)spawn(4,80+Math.random()*290)
 let times=[]
 for(let i=0;i<45;i++){
 let t=performance.now();step(1/60);draw(1/60)
 if(i%10===0)g.getImageData(0,0,1,1)
 times.push(performance.now()-t)
 }
 times.sort((a,b)=>a-b)
 return [times[22],times[42],s.enemy.length]
 })()`);
    console.log("stress median/p95 ms, enemies left", perf);
    await p.setViewportSize({ width: height, height: width });
    await ev("size();draw(0)");
    await snap("rotated");
    await tap("pause");
    await tap("home");
    await snap("wide");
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
