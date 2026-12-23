// Run with node warband/tools/build.mjs. Keep the published engine intact.
// Adapter for the original Vite build. Replace this binding table if the engine changes.
import { readFileSync, writeFileSync } from "node:fs";
const asset = (name) => new URL("../assets/" + name, import.meta.url);
let engine = readFileSync(asset("index-By6fefOs.js"), "utf8");
if (!engine.trimEnd().endsWith(",Fy();"))
  throw Error("Unexpected engine version");
for (const original of ["browserAll-WN_QMraK.js", "webworkerAll-Dv1_ECuF.js"]) {
  const name = "sky2-" + original;
  writeFileSync(
    asset(name),
    readFileSync(asset(original), "utf8").replaceAll(
      "index-By6fefOs.js",
      "warband-v2.js",
    ),
  );
  engine = engine.replaceAll(original, name);
}
// Assert every replay binding before producing an asset for a new engine.
function patch(from, to) {
  if (engine.split(from).length !== 2) throw Error("Engine mismatch: " + from);
  engine = engine.replace(from, () => to);
}
patch(
  "switch(e.k){case`lunge`:",
  "arts.cue(e,a,t,r,C);switch(e.k){case`lunge`:",
);
patch(
  "s.push({s:c,a:t,b:r,t0:i.t",
  "s.push({feather:n===`arrow`&&a.kind===`unit`,s:c,a:t,b:r,t0:i.t",
);
patch(
  "Math.atan2(o.y-a.y,o.x-a.x),n.s.position.set(c,l)",
  "Math.atan2(o.y-a.y-(n.feather?Math.PI*n.arc*Math.cos(Math.PI*r):0),o.x-a.x),n.s.position.set(c,l),arts.arrow(n,c,l,r,n.s.rotation)",
);
// Replace the knight's static blade with the articulated version.
patch(
  "zf([44.6,53,47.4,53,47.4,20,46,15,44.6,20],F()),Hf(45.6,26,1)",
  "void 0",
);
const bridge = `
import {finish,face,effects} from "./figures-v2.js";
const arts=effects({texture:Zh,Sprite:m,layer:()=>J.fx,tween:dg,linear:ug.lin});
const drawFigure=rp,drawFace=Yf,baseUpdate=Hg.prototype.update;
xf=2;
Mf[1]='#a7a1bd';
Nf[1]='#ffdabd';
P=(slot)=>{const color=Cf[slot]||'#cccddd';return N===1?kf(Of(color,.13),.05):color};
Gf=()=>{};
Yf=(x,y,k=1,opts={})=>face(M,x,y,k,Sf,opts,()=>drawFace(x,y,k,opts));
rp=(id,rank,pose='idle')=>finish(drawFigure(id,rank,pose),id,rank,pose);
Hg.prototype.update=function(dt){baseUpdate.call(this,dt);arts.pose(this)};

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
  asset("warband-v2.js"),
  engine.trimEnd().slice(0, -6) + ";\n" + bridge,
);
