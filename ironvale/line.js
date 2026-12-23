// Duels use the battle clock. The two grips travel towards the same point
// in world space, hold under load, then spring apart on different beats.
const footBlade=k=>!!arms[k]&&!mount(k)&&!huge(k)&&k!==40;
// The renderer may anticipate a guard. Only fence() resolves the hit, so
// starting a block, changing target or stepping away can still change it.
function parryBeat(a,b){
 if(!footBlade(a.k)||!footBlade(b.k)||a.air||a.stun>0||a.action>0||
    a.shaken>elapsed||a.openUntil>elapsed||b.openUntil>elapsed||a.attack>.09||
    b.action>0||a.target!==b||a.face===b.face||Math.abs(a.y-b.y)>16||
    Math.abs(a.x-b.x)>36||a.hp<=0||b.hp<=0)return -1;
 const beat=(a.id*17+b.id*3+b.strikes*7+a.strikes)%11;
 const timed=a===hero&&a.block&&a.guardTime<.36;
 return (a===hero?timed:beat<(a.k===8?6:a.swing>0?4:a.shield?2:1))?beat:-1
}
function anticipateParry(u){
 const foe=u.target;
 if(!foe||foe.target!==u||u.dead||u.air||u.crossing||u.stun>0||
    !footBlade(u.k)||u.attack>0||u.close||foe.close)return;
 const attack=u.swing>0&&(!(foe.swing>0)||u.swing<foe.swing);
 const a=attack?foe:u,b=attack?u:foe;
 if(!(b.swing>0)||b.swing>.145||b.heavy||b.air||b.stun>0||b.crossing)return;
 const beat=parryBeat(a,b);
 if(beat<0)return;
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,h:(33+beat%3*2)*rankScale,
   weight:ease(1-b.swing/Math.min(.145,b.wind*.68)),attacking:attack}
}
function fence(a,b,heavy,projectile){
 if(projectile||heavy||b.strike?.at!==elapsed)return false;
 const beat=parryBeat(a,b);
 if(beat<0)return false;
 const timed=a===hero;
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2,h=(33+beat%3*2)*rankScale;
 for(const u of [a,b]){
  u.bind={x,y,h,at:elapsed,duration:u===a?.236:.282,lead:u===a};
  u.openUntil=elapsed+1.35;u.swing=u.attack=u.runUp=0;u.walk=false;
  u.cd=u===a?.235:Math.max(.6,u.cd);u.brace=0;u.block=false;
  u.vx-=u.face*(u===a?14:30);u.stepBack=0;
 }
 a.riposte=elapsed+.77;
 clang(x,false);footDust(b,.67);
 if(clashes.length<48)clashes.push({x,y,h,melee:true,metal:true,strong:true,blocked:true,at:elapsed,dir:b.face,seed:++clashCount,life:.21,weight:1.09});
 if(timed){a.powerUntil=elapsed+1.2;message('Parry · Counter now')}
 return true
}
function boundBlade(u){return u.bind&&footBlade(u.k)&&elapsed-u.bind.at<u.bind.duration&&u.hp>0&&!u.air&&u.stun<=0}
function bladePoint(u,x,y,s,face,f=u.bind){
 const [X,Y,S]=toScreen(f.x,f.y);
 return [(X-x)*face/s,(Y-y-f.h*S)/s,true]
}
function battlePose(u){
 if(boundBlade(u))return pose.drive;
 if(u.walk&&u.hp<u.maxHp*.29&&u.hit<=0&&!u.swing&&u.attack<=0&&coverable(u.k)&&!disciplined(u.k)){
  return pose.duck
 }
 if(u.swing>0||u.attack>0||u.air||u.stun>0||u.action>0||u.crossing||u.gettingUp>elapsed)return;
 if(u.lockedRow&&u.shield>0){
  // Carry the shield normally on the march. Raise it as the front file
  // reaches its opponent, and keep it raised against incoming missiles.
  const v=u.target;
  if(u.block||u.brace>0||!u.walk||v&&(ranged(v)||Math.abs(v.x-u.x)<46+(u.id%7)*7))return pose.guard
 }
 if(footBlade(u.k)&&!u.walk&&!u.shield&&!u.block&&u.hit<=0&&u.target?.target===u&&
    u.target.swing>0&&u.target.swing<.19&&Math.abs(u.x-u.target.x)<58&&footBlade(u.target.k)){
  return braceWeapon(u.k)?pose.plant:pose.raise
 }
}
function duelBody(u){
 if(boundBlade(u))return;
 if(mount(u.k)||u.air||u.stun>0||huge(u.k))return;
 // Ranks that have stopped still lean into an approaching blow. The beat
 // follows the enemy's preparation, with a separate breathing phase per unit.
 if(!u.swing&&u.attack<=0&&u.action<=0&&u.hit<=0&&u.brace<=0&&footBlade(u.k)&&!u.walk){
  const foe=u.target;
  const read=foe?.target===u&&foe.swing>0?ease(1-foe.swing/(foe.wind||.3)):0;
  const sway=Math.sin(elapsed*(3.9+(u.id%5)*.29)+u.id*2.4);
  g.transform(1,0,-.022*sway+(u.shield?-.064:.085)*read,1+.015*sway-.048*read,0,0)
 }
 if(u.walk&&u.hp<u.maxHp*.29&&!disciplined(u.k)){
  const hobble=Math.max(0,Math.sin(u.step*.785));
  g.rotate(.13*hobble)
 }

}
function chooseCut(u){
 const beat=(u.id+u.strikes*3)%7;
 u.cut=beat===1||beat===4?2:beat===3?1:0;
 const swift=u.riposte>elapsed;
 if(swift){u.cut=2;u.riposte=0}
 u.wind=u.close?.16:windTime[u.k]*(footBlade(u.k)?swift?.63:1+(beat-3)*.042:1)+(u.heavy?.13:0);
 u.plantX=u.x;u.missUntil=0;u.swing=u.wind
}
function linkRanks(a,b,dx,dy){
 if(a.shield&&b.shield&&Math.abs(dx)<16&&Math.abs(dy)<34&&a.face===b.face){
  a.lockedRow=b.lockedRow=true;
  const low=a.y<b.y?a:b,high=low===a?b:a;
  low.rightGuard=high;high.leftGuard=low
 }
}
function drillLine(u,v,d,dx,dy){
 if(u===hero||!u.shield||!u.lockedRow||d>97||d<31||u.q.stance===2||u.shaken>elapsed||dx*u.face<0)return;
 const l=u.leftGuard,r=u.rightGuard;
 const neighbor=l&&r?(l.x+r.x)*.5:(l||r).x;
 const gap=(u.x-neighbor)*u.face;
 return [u.face*clamp(.87-gap*.047,.32,1),clamp((u.lane-u.y)*.037+dy*.006,-.4,.4)]
}

// Vision is directional under the optional scouting rule. A shout or nearby
// clash still alerts a soldier who is looking the other way.
let woods=[];
function treeScreen(u){
 if(!woods.length)return false;
 for(const p of woods)if((p.x-u.x)**2+(p.y-u.y)**2<31**2)return true;
 return false
}
function canDetect(u,a,dx,dy,d){
 if(u===hero||d<58**2||a.revealed>elapsed||a===u.attacker&&u.alert>elapsed)return true;
 if(a.hiddenInBrush&&d>92**2)return false;
 return !(rules||settings).sight||mission||wave||expedition||dx*u.face>=Math.abs(dy)*.24
}
function scout(u,dt){
 if(!u.searchUntil||elapsed>u.searchUntil){u.face=-u.face;u.searchUntil=elapsed+.65+u.pace*.3;u.scan=0}
 if(!u.goal&&u!==hero&&!u.command){
  u.x-=Math.sign(u.x)*dt*14;u.y-=Math.sign(u.y)*dt*8;u.walk=true;u.step=(u.step+dt*3.5)%8
 }
}
function awareness(u){
 if(u.thinkAt>elapsed)return;
 u.thinkAt=elapsed+.32+.041*(u.id%5);
 let allies=0,foes=0,screen=null,dist=137*137;
 const cell=Math.floor(u.x/52)+64*Math.floor(u.y/52);
 for(let row=-128;row<=128;row+=64)for(let col=-2;col<=2;col++){
  const group=grid.get(cell+row+col);if(!group)continue;
  for(const a of group){
   if(a.hp<=0||a===u)continue;
   const d=(a.x-u.x)**2+(a.y-u.y)**2;
   if(d>125*125)continue;
   if(u.t!==a.t){foes++;continue}
   allies++;
   if(d<dist&&a.shield&&a.x*u.face<u.x*u.face+40){screen=a;dist=d}
  }
 }
 u.screen=screen;u.allies=allies;u.foes=foes;
 u.inBrush=treeScreen(u);
 u.hiddenInBrush=!u.command&&u!==hero&&u.q.stance===3&&elapsed<8&&u.hp===u.maxHp&&!u.strikes&&!foes;
 if(u.hiddenInBrush&&!u.inBrush&&!u.hideAt)u.hideAt=woods.find(p=>(p.x-u.x)**2+(p.y-u.y)**2<94**2);
 if(u.hiddenInBrush&&!u.inBrush&&u.hideAt)u.hiddenInBrush=false;
 if(!(rules||settings).morale||mission||wave||expedition||u===hero||disciplined(u.k)||!coverable(u.k)||u.command||u.inspired>elapsed)return;
 if(!allies&&foes>=4&&u.hp<u.maxHp*.26&&u.courage<.91&&u.pressure>23){
  u.hp=0;u.dead=.001;u.surrendered=true;u.throw=0;u.fallTime=.3;u.swing=u.attack=0;
  if(u.shield)fling(u,'shield');
  logEvent(names[u.k]+' #'+u.id+' surrendered',u.t);
  if(chosen===u)chosen=null;
  return
 }
 if(foes>allies+3)u.pressure+=6/u.courage
}
function tacticsMove(u,d,v){
 if(u.command||u===hero||u.shaken>elapsed||u.action>0||u.swing>0)return;
 if(u.q.stance===3&&elapsed<8&&!u.strikes&&u.hp===u.maxHp&&d>123&&!u.foes){
  if(u.inBrush||!u.hideAt){u.waiting=u.cover=true;return [0,0,false]}
  const dx=u.hideAt.x-u.x,dy=u.hideAt.y-u.y,r=Math.hypot(dx,dy)||1;
  return [dx/r,dy/r,false]
 }
 if(handBow(u.k)&&u.k!==36&&d<102&&d>30&&u.screen?.hp>0&&u.cd>.12){
  const dx=u.screen.x-29*u.face-u.x,dy=u.screen.y-u.y;
  if(dx*u.face<0&&Math.abs(dx)>7){u.fallingBack=elapsed+.35;return [dx/64,dy/64,false]}
 }
 if(u.fill&&u.fill.until>elapsed&&d>stats[u.k][2]+6&&!ranged(u)){
  const dx=u.fill.x-u.x,dy=u.fill.y-u.y;
  if(dx*u.face>4)return [dx/28,dy/28,true]
 }
}
function gapLeft(u){
 if(ranged(u)||mount(u.k))return;
 const cell=Math.floor(u.x/52)+64*Math.floor(u.y/52);
 let best=4200,relief;
 for(let i=-64;i<=64;i+=64)for(let j=-1;j<=1;j++){
  const g=grid.get(cell+i+j);if(!g)continue;
  for(let a of g){
   const dx=(u.x-a.x)*a.face,dy=u.y-a.y,cost=dx*dx+dy*dy*2;
   if(a.hp>0&&a.t===u.t&&dx>9&&!ranged(a)&&!a.command&&cost<best){best=cost;relief=a}
  }
 }
 if(relief)relief.fill={x:u.x,y:u.y,until:elapsed+1.1}
}

// One fixed-size sample per occupied district for distant threats.
// All close targets are still checked individually.
const farCells=[new Map(),new Map()],targets=[];
let refreshAt=0;
function refreshRanks(){
 if(units.length<240||elapsed<refreshAt)return;
 refreshAt=elapsed+.24;
 farCells[0].clear();farCells[1].clear();
 for(const a of units)if(a.hp>0&&!a.crossing){
  const id=Math.floor(a.x/116)+Math.floor(a.y/116)*32;
  const other=farCells[a.t].get(id);
  if(!other||(other.x-a.x)*(a.t?1:-1)>0)farCells[a.t].set(id,a)
 }
}
function localFoes(u){
 if(units.length<240||u===hero||!grid.size)return units;
 targets.length=0;
 const cx=Math.floor(u.x/52)+64*Math.floor(u.y/52);
 for(let j=-128;j<=128;j+=64)for(let i=-2;i<=2;i++){
  const list=grid.get(cx+i+j);
  if(list)for(let k=0;k<list.length;k++)if(list[k].t!==u.t)targets.push(list[k])
 }
 if(!targets.length||ranged(u))for(const a of farCells[1-u.t].values())targets.push(a);
 if(u.target?.hp>0)targets.push(u.target);
 return targets.length?targets:units
}
function grandRanks(){
 const result=[];
 for(let t=0;t<2;t++)for(let row=0;row<5;row++)for(let i=0;i<5;i++){
  const k=(t?[19,7,1,0,2]:[0,0,25,1,2])[i];
  // Offset the five columns so the middle commits before the wings.
  // Leave space for archers inside the sandbox boundary at x = 790.
  const lead=(t?[183,174,128,220,236]:[212,118,128,134,265])[row];
  const setback=lead+i*(i===4?116:120);
  result.push({t,k,n:20,x:(t?1:-1)*setback,y:(row-2)*167,s:1})
 }
 return result
}

// One marching pulse for the group. Metallic hits have their own positional
// channel in clash.js, so a thousand fighters never generate a thousand voices.
let nextFoot=0,signalAt=-12;
function fieldAudio(){
 if(demo||!sound||!ctx||ctx.state!=='running'||ctx.currentTime<nextFoot)return;
 if(elapsed<.45||signalAt>elapsed)signalAt=-12;
 let count=0,horses=0;
 for(const a of units)if(a.hp>0&&a.walk){
  count++;if(horse(a.k))horses++
 }
 const now=ctx.currentTime;
 nextFoot=now+(horses>5?.195:.305);
 if(count<6)return;
 function voice(hz,end,delay,duration,gain,type){
  const o=ctx.createOscillator(),v=ctx.createGain(),t=now+delay;
  o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.018);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(output);
  o.start(t);o.stop(t+duration+.02)
 }
 const loud=Math.min(.042,.008+count*.00037);
 voice(128,51,0,.137,loud,'sine');
 voice(horses>4?215:99,63,.062,.131,loud*.58,'triangle');
 if(count>=36&&elapsed>.46&&elapsed<2.2&&signalAt<0){
  signalAt=elapsed;for(const f of [1,1.49,2]){
   voice(172*f,182*f,0,.52,.031/f,'triangle');voice(226*f,219*f,.37,1.3,.03/f,'triangle')
  }
 }
}
