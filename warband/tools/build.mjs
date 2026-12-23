// Run with node warband/tools/build.mjs. Keep the published engine intact.
// Adapter for the original Vite build. Replace this binding table if the engine changes.
import { readFileSync, writeFileSync } from "node:fs";
const asset = (name) => new URL("../assets/" + name, import.meta.url);
let engine = readFileSync(asset("index-By6fefOs.js"), "utf8");
if (!engine.trimEnd().endsWith(",Fy();"))
  throw Error("Unexpected engine version");
for (const original of ["browserAll-WN_QMraK.js", "webworkerAll-Dv1_ECuF.js"]) {
  const name = "sky-" + original;
  writeFileSync(
    asset(name),
    readFileSync(asset(original), "utf8").replaceAll(
      "index-By6fefOs.js",
      "warband-v1.js",
    ),
  );
  engine = engine.replaceAll(original, name);
}
const bridge = `
import {createSky} from './sky-v1.js';
import {meadow,fitArena} from "./meadow-v1.js";
const stone=sm,layout=Cg;
sm=(...args)=>meadow(stone(...args));
Cg=(top,bottom,battle)=>{layout(top,bottom,battle);fitArena(hg,vg,yg,top,battle,G_)};
const sky = createSky({
  run: Z, meta:b_, screen:()=>Q, busy:()=>C_, save:x_,
  tag:id=>Nu[id].tag, shuffle:(seed,stage,ids)=>new ju(Au(seed,stage,'relics')).shuffle(ids),
  refresh(){nv();Dv();Z_();},
  hints:()=>py(), hush:o_, tap:dh, chime:hh, money:Kh
});
const baseStats=zd, baseResult=sf, baseHud=nv, baseView=rv, baseShop=ly,
  baseTitle=Ty, baseEnd=Cy, baseHints=py, baseIdle=hy;
zd=(run,unit)=>sky.stats(run,unit,baseStats(run,unit));
sf=(run,meta,result)=>sky.settle(run,meta,result,baseResult);
nv=(...args)=>{baseHud(...args);sky.render()};
rv=(...args)=>{baseView(...args);sky.render()};
ly=(...args)=>{baseShop(...args);sky.shop()};
Ty=()=>{baseTitle();sky.title()};
Cy=(...args)=>{baseEnd(...args);sky.end()};
py=()=>{if(!sky.modal() && !Z()?.pendingItem)baseHints()};
hy=()=>{if(!sky.modal())baseIdle()};
Fy();
`;
writeFileSync(
  asset("warband-v1.js"),
  engine.trimEnd().slice(0, -6) + ";\n" + bridge,
);
