'use strict';
let single=false, debris=[],flashes=[];
const ranged=u=>stats[u.k][2]>100;
const riding=u=>horse(u.k);
const closeWeapon=u=>[34,35,39,43].includes(u.k)||u.k===2||u.k===28||u.k===4||u.k>=9&&u.k<=14;
function selectedGroup(){return units.filter(u=>u.hp>0&&(ordersAll?u.t===chosen.t:single?u===chosen:u.q===chosen.q))}
function orders(mode,x,y){
 if(!chosen||expedition&&chosen.t)return;
 if(mode==='dig'&&!selectedGroup().some(a=>coverable(a.k)))return message('Only foot troops can dig in');
 logInput('order',chosen.id,single,ordersAll,mode,x,y);
 const group=selectedGroup(),cx=group.reduce((a,u)=>a+u.homeX,0)/group.length,cy=group.reduce((a,u)=>a+u.lane,0)/group.length;
 for(let u of group){
  u.priority=null;u.dashUntil=0;u.dug=false;u.digTime=0;u.stepBack=0;u.rideThrough=0;u.runUp=0;u.shaken=0;u.pressure=0;
  u.command=mode==='dig'&&!coverable(u.k)?'hold':mode;
  u.goal=mode==='charge'?null:(mode==='hold'||mode==='dig')?{x:u.x,y:u.y}:
   {x:clamp(x+u.homeX-cx,-800,800),y:clamp(y+u.lane-cy,-450,450)};
  if(mission?.c.historic&&mode==='move')boundPass(u.goal,mission.c.historic);
  if(biome===10&&mode==='move'&&wallBand(u.goal.y)&&Math.abs(u.goal.x-gateX)<19){
   u.goal.x=gateX+20*(Math.sign(u.goal.x-gateX)||u.bank)
  }
  u.scan=0;u.retreat=0
 }
 message((ordersAll?'Army':single?'Fighter':'Squad')+({dig:' · Dig in against ranged fire',charge:' · Charge',hold:' · Hold and engage in range',move:' · Move and hold'})[mode]);updateUI()
}
function fling(u,what){
 if(debris.length>=180)debris.shift();
 debris.push({what,x:u.x,y:u.y,h:(what==='helm'?36:21)*size(u),vx:-u.face*(22+rand()*40),vy:rand()*44-22,vh:55+rand()*46,angle:rand()*3,spin:rand()*12-6,t:u.t,bounce:1})
}
function burst(x,y,h,r,color='#ffaf34'){
 if(flashes.length<64)flashes.push({x,y,h,r,color,age:0})
}
function particlesStep(dt){
 for(let i=debris.length-1;i>=0;i--){
  const p=debris[i];
  if(p.until<=elapsed){debris.splice(i,1);continue}
  if(p.h<=0)continue;
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;p.vh-=350*dt;p.angle+=p.spin*dt;
  if(p.h<=0&&p.bounce){p.h=.1;p.vh*=-.32;p.vx*=.35;p.bounce--}
 }
 flashes=flashes.filter(p=>(p.age+=dt)<.19);
 fx=fx.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;p.vh-=339*dt;p.life-=dt;return p.life>0&&p.h>0});
 clouds=clouds.filter(p=>(p.age+=dt)<p.life)
}
function hurt(u,damage,from,heavy=false,projectile=false){
 if(u.hp<=0||u.crossing)return;
 if(u===hero&&u.skip&&!u.skip.heavy&&!heavy&&!projectile&&elapsed-u.skip.at<.14){
  u.dodged=elapsed+.38;return
 }
 u.attacker=from;u.alert=elapsed+1.6;
 if(projectile&&u.prone&&!heavy)damage*=.7;
 if(projectile&&u.wardUntil>elapsed)damage*=u.fortUntil>elapsed?.5:.76;
 if(biome===10&&!projectile&&!ranged(from)&&wallBetween(u,from))return;
 if(fence(u,from,heavy,projectile))return;
 if(u.k===8&&!heavy&&!(u.dodge>elapsed)&&!u.air&&!(u.stun>0)){
  u.dodge=elapsed+3;u.vy+=(u.id%2?1:-1)*95;u.say=.58;u.line='Dodge!';u.brace=.18;return
 }
 if(projectile&&!heavy){damage=coverDamage(u,from,damage);pressureHit(u,from)}
 if(armor(u.k)&&!heavy)damage*=u.k===15?.52:.73;
 if(from.k===9&&u.shield)damage*=1.15;
 const frontal=(from.x-u.x)*u.face>=-2;
 const guarded=from.k!==9&&!u.air&&frontal&&(u.block||u.shield>0&&rand()<(u.lockedRow?(projectile?.81:.51):(projectile?.63:.33)));
 const power=guarded?(u.shield?.18:.53):1;
 if(guarded&&u.shield>0){
  u.shield=Math.max(0,u.shield-damage*(from.k===7||from.k===25?1.7:.74));
  if(!u.shield){u.line='Shield lost!';u.say=.85;fling(u,'shield');particles(u.x,u.y,20,8,gold)}
 }
 let dir=Math.atan2(u.y-from.y,u.x-from.x),mass=armor(u.k)?3:riding(u)?1.68:size(u);
 const force=power*(heavy?158:30)/mass;
 const dealt=Math.min(u.hp,damage*power);from.damage=(from.damage||0)+dealt;u.hp-=damage*power;u.hit=.14;u.vx+=Math.cos(dir)*force;u.vy+=Math.sin(dir)*force;
 if(from.strike?.at===elapsed&&from.strike.x===u.x&&from.strike.y===u.y)from.strike.blocked=guarded;
 if(hero&&(u===hero||from===hero))pilotHit(u,guarded,dealt);
 makeContact(u,from,guarded,heavy,projectile,dealt);
 if(guarded){u.brace=.21;impact(.08,.15,4600)}
 if(heavy&&!guarded&&!huge(u.k)&&!mount(u.k)&&!u.air){
  u.air=.01;u.vh=(huge(from.k)?167:106)+rand()*24;u.stun=.34;u.swing=0;u.action=0;
  u.flightDir=from.x<u.x?1:-1
 }
 particles(u.x,u.y,20*size(u),guarded?2:heavy?7:4,guarded?'#ffe78d':'#a23029');
 if((u.k===3||u.k===38)&&u.hp>0&&u.hp<u.maxHp*.28&&!mission&&!u.command&&u!==hero&&!u.bailed){
  abandonGun(u)
 }
 if(horse(u.k)&&(u.hp<=0||heavy||u.hp<u.maxHp*.32&&damage>=23))unseat(u,true);
 if(u.hp>0){
  if(guarded&&!projectile&&!heavy&&u.shield&&u!==hero&&u.special<=0&&u.id%3!==1&&
   from.hp>0&&!mount(from.k)&&!huge(from.k)&&!u.swing&&u.attack<=0){
   u.counter=elapsed+.15;u.counterFoe=from
  }
  return
 }
 from.kills++;casualty(u,from);
 if(mission?.id===1&&!u.t)mission.infected.push({x:u.x,y:u.y,at:elapsed+1.7});
 if(u.k===17&&!u.risen){u.rise=elapsed+1.65;u.risen=true}
 if(u.k===15){smoke(u.x,u.y,18,28,9,'#443c38');burst(u.x,u.y,16,85);blast(u.x,u.y,false)}
 if(canSwap(u.k)&&u.rounds!==0)stash(u);
 if((u.k===3||u.k===38)&&!heavy)drops.push({x:u.x,y:u.y,k:u.k,artillery:true});
 if(u.shield&&drops.length<230)drops.push({x:u.x,y:u.y,shield:u.shield});
 if(u.shield)fling(u,'shield');
 if(u.k===1||u.k===25||u.k===6)fling(u,'spear');
 if(u.k===0||u.k===7)fling(u,'blade');
 if((heavy||u.id%5===1)&&[0,1,11,12,13,19,24,25,27].includes(u.k))fling(u,'helm');
 u.fallTime=heavy?.29:.32+(u.id%5)*.041;
 u.dead=.001;u.say=0;u.face=from.x>u.x?1:-1;u.throw=heavy?77:damage>37?36:16;
 mark(u.x,u.y);
 if(hero===u){u.locked=null;hero=null;release();fit();message('Unit fallen · Tap another fighter')}
 if(chosen===u)chosen=single?null:units.find(a=>a.hp>0&&a.q===u.q)||null
}
function nearest(u){
 if(u===hero&&pilotMode())return pickFoe(u);
 if(u===hero&&u.locked){
  if(u.locked.hp>0&&!u.locked.crossing)return u.locked;
  u.locked=null
 }
 const marked=priorityTarget(u);
 if(marked)return marked;
 let best=Infinity,v=null;
 for(let a of localFoes(u)){
  if(a.hp<=0||a.t===u.t||a.crossing)continue;
  let dx=u.x-a.x,dy=u.y-a.y,d=dx*dx+dy*dy;
  if(!canDetect(u,a,dx,dy,d))continue;
  // Prefer threats to the file, without ignoring an immediate opponent.
  if(d>45**2&&u!==hero){
   if(u.attacker===a&&u.alert>elapsed)d*=.59;
   if(ranged(u)&&(a.k===3||a.k===12||a.k===24||a.k===38))d*=.72;
   if(a===u.target)d*=.84
  }
  if(u.pressed>=2&&u!==hero&&!ranged(u)&&d<55*55&&!u.command){
   if(a.target===u&&a.swing>0)d*=.45;
   if(a===u.target)d*=.8
  }
  if(d>best)continue;
  if(u!==hero&&d>900&&u.command!=='hold'){
   if(!ranged(u)){
    const approach=!u.strikes&&units.length>24&&!mount(u.k)&&!u.q.stance;
    // Followers converge on a shared stretch of ground. Once in reach,
    // they can switch to an immediate threat regardless of the file.
    if(approach&&d>52*52&&d<238*238&&fieldMelee()&&marchingFoot(u)&&!u.command&&biome!==10){
     const lane=Math.floor((u.lane+512+u.t*46)/87);
     const center=(lane+.5)*87-512-u.t*46+Math.sin(lane*4.23+u.t*1.83)*18;
     d+=Math.min(13200,(a.y-center)**2*2.1)+Math.max(0,a.pursuers-2)*520
    }else d+=Math.min(approach?16200:5100,(a.y-u.lane)**2*(approach?1.4:.33))+Math.min(6,a.pursuers)*344
   }
   else if(u.k!==3)d+=Math.min(5,a.pursuers)*940
  }
  if(d<best){best=d;v=a}
 }
 return v
}
function shove(u){
 let bash=u.shield>0,titan=huge(u.k)||u.k===15,reach=titan?68:bash?39:u.k===16||u.k===22?52:38;
 let victims=units.filter(a=>a.hp>0&&a.t!==u.t&&Math.hypot(a.x-u.x,a.y-u.y)<=reach);
 if(!victims.length)return false;
 victims.sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y));
 u.face=victims[0].x>=u.x?1:-1;
 for(let a of victims.slice(0,titan?Infinity:bash?3:1)){
  hurt(a,titan?43:bash?31:19,u,true);a.stun=.65;a.swing=0
 }
 if(bash){u.shield=Math.max(0,u.shield-9);if(!u.shield)fling(u,'shield')}
 u.actionKind=bash?pose.bash:pose.kick;u.action=.24;u.swing=0;
 u.special=titan?4:2.15;u.cd=Math.max(.35,u.cd);impact(.3,.28,820);
 if(titan)blast(u.x,u.y,true);
 return true
}
function fire(u,v,d,extra=false){
 if(rangedKit[u.k]&&!u.close){
  if(u.rounds<=0){u.burstLeft=0;return}
  u.rounds--;u.practice=(u.practice||0)+1
 }
 u.revealed=elapsed+1.45;
 let cannon=[3,10,15,22].includes(u.k),bow=u.k===2||u.k===9||u.k===28,st=stats[u.k],damage=st[3]*(.87+rand()*.28)*(hero===u?1.45:1);
 const heavy=u===hero&&u.heavy&&!ranged(u);
 if(u.regiment!=null&&u.k===rigOf(u.regiment))damage*=stats[u.regiment][3]/st[3];
 if(u.pattern)damage*=[1,1.18,.88,1][u.pattern.temper];
 damage*=1+(u.rank||0)*.12;
 if(heavy){
  damage*=1.85;u.heavyAt=elapsed;u.heavy=false;u.followThrough=elapsed+returnTime[u.k];
  impact(.32,.22,1080);groundShock(v.x,v.y,24)
 }
 if(u.k===18&&u.hp<76)damage*=1.53;
 if(!extra){
 u.cd=(u.close?1.05:st[4])*(.93+rand()*.14)*(hero===u?.69:1);
 if(u.k===31&&u.hp<u.maxHp*.55)u.cd*=.55;
 if((u.k===3||u.k===38)&&u.hp<=u.maxHp*.43)u.cd*=1.55;
 if(u.pattern?.temper===2)u.cd*=.85;
 u.reload=u.close?0:u.cd;
 if(u.k===12&&!u.close){u.burstLeft=2;u.nextShot=elapsed+.105}
 }
 u.attack=returnTime[u.k];lockStrike(u,v);
 if(u.k===20||u.k===21||u.k===29||u.k===30){impact(.13,.33,4800);beep(u.k===20?870:420,.28,.025);channel(u,v,damage);return}
 if(u.k>=32&&ranged(u)&&!u.close&&u.k!==39){hostShot(u,v,damage);return}
 if(u.k===33){
  hurt(v,damage,u,heavy);
  const side=nearbyUnits(u,47).filter(a=>a!==v&&(a.x-u.x)*u.face>=-4);
  for(const a of side.slice(0,2))hurt(a,damage*.7,u);
  impact(.23,.18,1470);return
 }
 if(u.k===42)v.hobbled=elapsed+1.6;
 if(ranged(u)&&!u.close){
  const duration=Math.max(.12,d/(u.k===10?206:u.k===9?463:cannon?348:bow?285:740)),lead=duration*(bow?.76:.61);
  const sx=u.x+({26:22,27:22,10:10,13:16,14:32,15:48,22:27}[u.k]||(cannon?30:bow?14:23))*u.face,h=({26:42,27:27,10:37,15:33,22:41}[u.k]||(cannon?16:27));
  let scatter=u.k===14?1.5:(bow?7:cannon?10:4)*(d/st[2]);
  if(rangedKit[u.k]&&!u.professional)scatter+=Math.max(0,13-u.practice);
  const tx=v.x+(rand()-.5)*2*scatter+v.mx*lead,ty=v.y+(rand()-.5)*2*scatter+v.my*lead;
  const muzzle=shotOrigin(u,v,sx,h);
  shots.push({muzzle,x:sx,y:u.y,h,tx,ty,th:16*size(v),t:0,duration,u,dmg:damage,cannon,bow,arc:({9:10,10:60,22:13})[u.k]});
  if(u.k===11||u.k===12||u.k===14)ejectCase(u);
  if(u.k===3||u.k===15)powderSmoke(muzzle.x,u.y,muzzle.h,u.face);
  if(u.k===10){beep(255,.075,.017);return}
  if(!bow){
   particles(muzzle.x,u.y,muzzle.h,cannon?14:4,'#ffcf75',.7);
   smoke(muzzle.x+u.strike.face*4,u.y,muzzle.h,cannon?24:u.k===4?14:9,cannon?6:3,u.k===22?'#fc9351':'#ffeac4');
   burst(muzzle.x,u.y,muzzle.h,cannon?39:gunLengths[u.k]?10:22);
   if(u.k===22)impact(.34,.39,880);
   else{impact(cannon?.46:.2,cannon?.52:.22,3300);beep(cannon?98:177,.2,cannon?.07:.018,'sawtooth')}
  }else if(rand()<.13||hero===u)beep(630,.12,.014)
 }else if(huge(u.k)||u.k===7){
  let titan=huge(u.k),x=u.x+u.face*(titan?39:21),y=u.y+clamp(v.y-u.y,-30,30);
  for(let a of units)if(a.hp>0&&a.t!==u.t&&(a===v||Math.hypot(x-a.x,y-a.y)<(titan?55:19))){
   hurt(a,a===v?damage:damage*.76,u,titan||heavy&&a===v)
  }
  if(titan){groundShock(x,y,61);blast(x,y,true)}else impact(.2,.17,1300)
 }else{
  let charge=riding(u)&&u.momentum>38||u.k===40&&u.runUp>33;
  if(charge&&braceWeapon(v.k)&&(v.command==='hold'||v.dug||v.cover||v.swing>0)&&(u.x-v.x)*v.face>0){
   hurt(u,55,v,true);u.stun=.52;u.momentum=0;u.runUp=0;u.checked=elapsed+.42;v.say=.72;v.line='Braced!';return
  }
  hurt(v,u.close?(bow?16:23):damage*(charge?2.45:1),u,charge||heavy);
  if(charge&&(u.k===37||u.k===40)){
   for(const a of nearbyUnits(v,35,true).filter(a=>a!==v).slice(0,2))hurt(a,damage*.55,u,true);
   groundShock(v.x,v.y,34)
  }
  if(charge&&riding(u)&&u!==hero&&!u.goal&&!u.strike.blocked&&!armor(v.k)&&!huge(v.k)){
   // Carry the rider beyond the impact on a shallow diagonal. They still
   // collide with troops and fortifications and cannot chain free hits.
   u.rideThrough=elapsed+.49;u.rideFace=u.strike.face;
   u.rideSide=Math.sign(u.y-v.y)||Math.sign(u.lane)||1
  }
  if(charge){u.runUp=0;u.say=.72;u.line='Through!';impact(.3,.24,1200)}
  u.momentum=0;
  if(rand()<.16||hero===u){impact(.12,.12,3650);beep(350+rand()*420,.09,.032)}
 }
}
// A shield wall can intercept a musket shot before it reaches the rear rank.
function projectileStep(dt){
 shots=shots.filter(s=>{
  let old=s.t;s.t=Math.min(1,s.t+dt/s.duration);
  if(!s.bow&&!s.cannon){
   const dx=s.tx-s.x,dy=s.ty-s.y,length=dx*dx+dy*dy||1;
   let first=2,hit=null;
   for(let a of units){
    if(a.t===s.u.t||a.hp<=0||a.crossing)continue;
    let t=((a.x-s.x)*dx+(a.y-s.y)*dy)/length;
    if(t<old||t>s.t||t>=first)continue;
    if((s.x+dx*t-a.x)**2+(s.y+dy*t-a.y)**2<(9*size(a))**2){hit=a;first=t}
   }
   if(hit){hurt(hit,s.dmg,s.u,false,true);return false}
  }
  if(s.t<1)return true;
  let nearestHit=null,best=Infinity;
  for(let a of units)if(a.t!==s.u.t&&a.hp>0&&!a.crossing){
   let d=Math.hypot(a.x-s.tx,a.y-s.ty);
   if(s.cannon){
    let radius=({10:51,22:39,15:49})[s.u.k]||43;
    if(d<radius)hurt(a,s.dmg*(1.15-d*.01),s.u,s.u.k!==22,true)
   }
   else if(d<15*size(a)&&d<best){best=d;nearestHit=a}
  }
  if(s.u.k===28)burn(s.tx,s.ty,s.u);
  if(nearestHit&&s.shaft)shaftImpact(s,nearestHit);
  else if(nearestHit)hurt(nearestHit,s.dmg,s.u,false,true);
  else if(s.bow&&(!s.shaft||s.shaft===36)&&debris.length<180)debris.push({x:s.tx,y:s.ty,h:0,what:'arrow',angle:s.u.face*.65});
  if(s.cannon){shellTerrain(s.tx,s.ty);shellDamage(s.tx,s.ty);groundShock(s.tx,s.ty,52);burst(s.tx,s.ty,5,48);blast(s.tx,s.ty,false)}
  return false
 })
}
function motion(u,dt){
 let drag=Math.exp(-(u.air?1.65:9)*dt);
 u.x+=dt*u.vx;u.y+=dt*u.vy;u.vx*=drag;u.vy*=drag;
 if(u.air){
  u.vh-=437*dt;u.air+=u.vh*dt;
  if(u.air<=0){
   u.air=0;u.vh=0;u.stun=.19;u.felled=null;u.gettingUp=elapsed+.37;footDust(u,1.45);
   smoke(u.x,u.y,3,7,2,'#c8a47c');if(u.hp<=0)mark(u.x,u.y)
  }
 }
 if(u.hp<=0){
  u.dead+=dt;
  if(!u.air&&u.dead<.34)u.x-=u.face*dt*u.throw;
  if(!u.air&&u.dead>=u.fallTime*.77&&u.dead-dt<u.fallTime*.77)footDust(u,1.08)
 }
}
// A follower checks its pace behind an engaged ally. Adjacent files pause at
// different beats and look for an open shoulder if the gap stays closed.
function filePace(u,d,reach,dx,dy){
 const a=u.fileAhead;
 if(!a||a.hp<=0||a.air||a.crossing||dx*(u.t?-1:1)<0||d<=reach||d>158||
    Math.abs(dy)>Math.abs(dx)||Math.abs(a.y-u.y)>16||a===hero)return null;
 const gap=Math.abs(a.x-u.x),space=mount(a.k)?42:32;
 if(gap>space+4||a.mx*dx>Math.abs(dx)*25)return null;
 if(!(u.queuedUntil>elapsed))u.queueStart=elapsed;
 u.queuedUntil=elapsed+.14;
 const pivot=elapsed-u.queueStart>.38+(u.id%5)*.085;
 const side=Math.abs(u.y-a.y)>3?Math.sign(u.y-a.y):Math.sign(u.lane)||1;
 // Step out toward the nearer shoulder, then reacquire a target in the opening.
 return [dx/d*clamp((gap-space+3)/8,0,1),pivot?side*.84:clamp((u.lane-u.y)/24,-.2,.2)]
}
// Keep the v18 speed curve and attack windows for existing recordings.
function mobileAttack(u){return u===hero&&(!playback||playback.melee>=19)}
function advanceFighter(u,dt){
 if(u.crossing){crossStep(u);return}
 if(u.venom&&u.nextVenom<=elapsed){
  if(u.venomUntil>=elapsed){u.nextVenom=elapsed+.5;hurt(u,4,u.venom,false,true);if(u.hp<=0)return}
  else{u.venom=null;u.nextVenom=null}
 }
 u.special-=dt;u.action-=dt;u.stun-=dt;u.scanLoot-=dt;
 u.cd-=dt*(u.fury>elapsed?2:u.inspired>elapsed?1.42:1);
 if(u.lunge){u.action=.08;lunge(u,dt);return}
 u.attack-=dt;u.hit-=dt;u.scan-=dt;u.say-=dt;u.brace-=dt;u.retreat-=dt;
 u.block=u.cover=u.waiting=u.flanking=u.walk=false;u.mx=u.my=0;
 const movingAttack=mobileAttack(u);
 const shoving=movingAttack&&u.action>0&&(u.actionKind===pose.bash||u.actionKind===pose.kick);
 if(u.stun>0||u.air||u.action>0&&!shoving)return;
 if(boundBlade(u))return;
 if(u.pressed>=3&&checkRush(u))return;
 if(u.counter&&elapsed>=u.counter){
  const other=u.counterFoe;u.counter=0;u.counterFoe=null;
  if(u!==hero&&other.hp>0&&u.shield&&u.special<=0&&!u.swing&&Math.hypot(other.x-u.x,other.y-u.y)<32&&
     !(biome===10&&wallBetween(u,other))&&shove(u))return
 }
 awareness(u);if(u.hp<=0)return;
 tacticalStep(u,dt);tend(u);
 if(dryWeapon(u)||looseWeapon(u))return;
 if(!u.target||u.target.hp<=0||u.target.crossing||u.scan<=0&&u.swing<=0){u.target=nearest(u);u.scan=u===hero?.04:.14+rand()*.16}
 let v=u.target;
 if(!v&&mission&&(u===hero||u.goal||scenarioMotion(u,990)))v={x:u.x+(u.t?-990:990),y:u.y,hp:0,k:0,mx:0,my:0,pursuers:0};
 if(!v&&!mission&&u!==hero&&!u.goal){scout(u,dt);return}
 if(!v&&!mission&&u.goal)v={x:u.x+u.face*990,y:u.y,k:0,hp:0,mx:0,my:0,pursuers:0};
 if(!v&&u===hero)v={x:u.x+u.face*990,y:u.y,k:0,hp:0};
 if(!v){u.waiting=true;return}
 let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||.001,st=stats[u.k],mx=0,my=0;
 let speed=st[1]*u.pace*.86*(u.frozen>elapsed||u.hobbled>elapsed?.43:1),reach=st[2]+(size(v)-1)*11+(mount(v.k)?6:0),canAttack=d<reach,attack=true;
 u.sheltered=behindCover(u,v);
 const route=scenarioMotion(u,d);
 const free=!u.command||u.command==='charge';
 const walled=biome===10&&wallBetween(u,v);
 if(walled&&!ranged(u))canAttack=false;
 const manual=u===hero&&pilotMode();
 if(manual){
  let dash;
  [mx,my,dash,attack]=pilotMove(u,v,dx,dy,d,reach);
  if(shoving){attack=false;u.block=false}
  speed=dash||speed*(u.block?.77:1.69);
  // Start the windup on approach so contact can happen during the pass.
  // Never extend weapon reach. Check walls and distance again at impact.
  if(movingAttack&&attack&&!canAttack&&!walled&&!ranged(u)&&v.hp>0&&d<reach+36){
   const travel=speed*Math.min(.42,windTime[u.k])/Math.max(1,Math.hypot(mx,my));
   canAttack=Math.hypot(dx-mx*travel,dy-my*travel)<reach
  }
 }else if(u===hero){
  mx=pad.x+(keys.KeyD?1:0)-(keys.KeyA?1:0);my=pad.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
  u.block=keys.block||keys.ShiftLeft;speed*=u.block?.57:1.55;attack=(keys.attack||keys.Space)&&!u.block
 }else if(route){[mx,my]=route}
 else if(u.shaken>elapsed&&!u.command){
  const ax=u.shelter?u.shelter.x-u.x:-dx,ay=u.shelter?u.shelter.y-u.y:-dy,r=Math.hypot(ax,ay);
  if(r>4){mx=ax/r;my=ay/r}
  attack=false;speed*=.83
 }
 else if(u.goal&&!free){
  let ax=u.goal.x-u.x,ay=u.goal.y-u.y,dist=Math.hypot(ax,ay);
  if(dist>(u.command==='move'?4:8)){mx=ax/dist;my=ay/dist}
  else if(u.command!=='dig')u.command='hold';
  u.cover=u.command==='hold'&&(u.k===1||u.k===4)
 }else if(!u.command&&u.q.stance===1&&elapsed<6&&d>Math.max(st[2],118)&&u.hp===st[0]){
  u.waiting=true;u.cover=true
 }else if(!u.command&&u.q.stance===2&&!ranged(u)&&elapsed<5&&Math.abs(u.x)>42&&d>65){
  u.flanking=true;mx=u.t?-.91:.91;my=clamp(((u.lane<0?-1:1)*156-u.y)/68,-1,1)
 }else if(closeWeapon(u)&&u.retreat>0&&d<82){
  mx=-dx/d;my=-dy/d;speed*=.73
 }else if(!canAttack){
  mx=dx/d;my=dy/d;
  if(!ranged(u)&&d<87&&v.pursuers>2){
   // Move around the occupied contact point rather than pushing through allies.
   let side=Math.sign(dy)||((u.id%2)*2-1);
   mx=dx/d*.76+Math.abs(dy/d)*.22*Math.sign(dx);my=dy/d*.78-side*.94*Math.abs(dx/d)
  }else if(elapsed<6&&d>104&&!riding(u)&&!ranged(u)){
   my=my*.46+clamp((u.lane-u.y)/70,-.35,.35)
  }
  if(u.k===0&&u.shield&&d<167&&ranged(v))u.brace=.1
 }
 // Keep pursuing in open ground. In a scrum, step off the line after
 // committing a blow, leaving a gap for a neighbour or a counterstrike.
 if(u!==hero&&!route&&free&&u.shaken<=elapsed&&!ranged(u)&&!mount(u.k)&&!huge(u.k)&&u.k!==16){
  // Adjacent files arrive in small surges. Leave explicit orders and defenders alone.
  if(!u.command&&!u.q.stance&&!u.strikes&&d>reach+8&&d<218&&units.length>24){
   speed*=1+.22*Math.sin(u.lane/48+u.t*Math.PI)
  }
  if(!u.flanking&&!u.waiting&&d>reach+7&&d<105&&u.swing<=0&&u.attack<=0){
   const side=u.lane>2?1:u.lane<-2?-1:u.id%2?1:-1;
   if(v.pursuers>1&&d>reach+14)my+=side*.46;
   if(u.cd<=0&&u.runUp>25)speed*=1.18
  }
  // A long weapon needs some space behind the cutting edge. Give ground
  // during recovery, keeping the point toward the opponent.
  if(braceWeapon(u.k)&&d<reach-8&&u.swing<=0&&u.cd>.25){
   mx=-dx/d;my=-dy/d;u.stepBack=elapsed+.09
  }else if(u.stepBack>elapsed&&d<reach+8&&u.swing<=0&&u.cd>.13){
   const side=u.id%2?1:-1;
   mx=-dx/d*.64-side*dy/d*.61;my=-dy/d*.64+side*dx/d*.61
  }
 }
 if(!route&&free&&u!==hero&&!u.waiting&&!u.flanking&&u.shaken<=elapsed&&!u.swing&&u.attack<=0){
  if(!ranged(u)&&!mount(u.k)&&!huge(u.k)&&u.k!==16&&u.k!==42){
   const slot=filePace(u,d,reach,dx,dy);
   if(slot)[mx,my]=slot
  }
 }
 if(!route&&u.k===26&&u!==hero&&free&&d<128&&d>44&&u.cd>.38){
  mx=-dy/d;my=dx/d;if(u.id%2){mx=-mx;my=-my}
 }
 if(!route&&u!==hero&&!u.command&&u.dashUntil>elapsed&&d>66){
  const coverMove=moveToCover(u);
  if(coverMove){[mx,my]=coverMove;speed*=1.25;if(mx||my)attack=false}
 }
 // Turn a blocked file into an oblique attack. A clear shoulder gives the second rank room.
 if(u!==hero&&!route&&free&&!ranged(u)&&!mount(u.k)&&!huge(u.k)&&!u.swing&&u.attack<=0&&
    !u.waiting&&!u.flanking&&u.shaken<=elapsed&&v.pursuers>=3&&d>reach+7&&d<90&&u.queuedUntil>elapsed){
  const side=u.lane>v.y?1:-1;
  mx=.5*dx/d-.66*side*dy/d;my=.5*dy/d+.66*side*dx/d;u.flanking=true
 }
 const passing=u.rideThrough>elapsed&&free&&!route&&u!==hero&&!mission&&!walled&&u.shaken<=elapsed;
 if(passing){
  mx=u.rideFace;my=u.rideSide*.57
 }
 if(u.marchUntil>elapsed)speed*=1.27;
 if(u.bumpStart<=elapsed&&u.bumpEnd>elapsed&&free&&!route&&u!==hero)speed*=1-.82*Math.sin(Math.PI*(elapsed-u.bumpStart)/.29);
 if(u.snared>elapsed)speed=0;
 if(!route&&free&&u!==hero&&u.shaken<=elapsed&&!u.waiting&&v.hp>0){
  if(u.k===36&&d<173&&d>40&&u.cd>.18){
   const side=u.id%2?1:-1;
   mx=(-dx*.52-dy*side*.71)/d;my=(-dy*.52+dx*side*.71)/d;
   speed*=.64
  }
  if((u.k===41||u.k===44)&&d<116&&d>54&&!(u.nextCross>elapsed)&&!walled&&speed&&startCrossing(u,v,d,false))return;
  if(u.k===40&&d<120&&d>45)speed*=1.36
 }
 if(u.k===16&&d>60&&d<152)speed*=1.32;
 if(braceWeapon(u.k)&&d<90&&!mx&&!my)u.cover=true;
 if(!route&&free){
  const move=tacticsMove(u,d,v);if(move)[mx,my,attack]=move
 }
 if(u===hero)powerGuard(u,dt);
 if(u===hero&&closeWeapon(u)){
  const label=d<31?'Jab':'Fire';if($('attack').textContent!==label)$('attack').textContent=label
 }
 if(u.k===4&&u!==hero&&!u.strikes&&!u.command&&canAttack&&d>93){
  if(u.q.volley==null)u.q.volley=elapsed+.48;
  if(elapsed<u.q.volley+u.id%4*.04)attack=false
 }
 const press=!route&&free&&!walled&&!(u.dashUntil>elapsed)&&fieldMelee()&&pressStep(u,v,d,dx,dy,reach);
 if(press&&u.sector>=0&&u.around===v&&u.arcUntil>elapsed&&d>reach-3&&
    -(u.edgeX*dx+u.edgeY*dy)<.79*d)attack=false;
 if(u.block){u.swing=0;u.burstLeft=0}
 if(u.swing>0){
  // Commit to the angle at impact, even if the next target is elsewhere.
  if(u.k===0||u.k===1||u.k===6||u.k===25){
   const difference=(riding(u)?14:0)-(riding(v)?14:0)+20*(size(u)-size(v));
   u.aim=clamp(Math.round((dy*depth()+difference)/(u.k===0?7:10)),-2,2)
  }else u.aim=0;
  u.swing=Math.max(0,u.swing-dt);
  if(u.swing<=0){
   // A shot drawn in range can finish as the shooter backs away.
   // Target changes still require a new range check.
   const drawn=movingAttack&&ranged(u)&&!u.close&&u.drawnTarget===v&&v.hp>0;
   u.drawnTarget=null;
   if((drawn||d<(u.close?36:reach+8))&&(!walled||ranged(u)&&!u.close)){
    fire(u,v,d);
    if(!ranged(u)&&u!==hero&&free&&(u.id+u.strikes)%3!==0)u.stepBack=elapsed+.21+u.pace*.12
   }
   else {
    // A missed blow still has weight. Recover toward the last intended point.
    if(arms[u.k]||u.close){lockStrike(u,v);u.missUntil=elapsed+.21}
    u.cd=.08
   }
  }
 }else if(canAttack&&attack&&u.cd<=0&&u.attack<=0){
  u.close=!walled&&closeWeapon(u)&&d<31;
  u.strikes++;u.style=(u.strikes+u.id)%2;
  u.heavy=u===hero&&u.powerUntil>elapsed;
  if(u.heavy)u.powerUntil=0;
  if(manual)u.pressUntil=0;
  if(movingAttack)u.drawnTarget=ranged(u)&&!u.close?v:null;
  chooseCut(u)
 }else if(u!==hero&&u.special<=0&&u.cd>.54&&d<26&&closeWeapon(u)&&u.attack<=0){
  if(shove(u)&&free)u.retreat=.72
 }
 if(boundBlade(u))return;
 const beforeTurn=u.face;
 if(u.swing>0&&Math.abs(dx)>2)u.face=Math.sign(dx);
 else if((canAttack&&attack)||Math.abs(mx)<.05||u.retreat>0||u.stepBack>elapsed){
  if(Math.abs(dx)>2||Math.abs(dy)<5)u.face=dx>=0?1:-1
 }else u.face=Math.sign(mx);
 if(press){
  // Side steps and withdrawals keep the opponent in view.
  u.face=Math.abs(dx)>5?Math.sign(dx):beforeTurn
 }
 if(manual&&(u.locked||u.aimAngle!=null||u.block||attack||u.swing>0||u.skip||d<reach+21)){
  u.face=Math.abs(dx)>2?Math.sign(dx):beforeTurn
 }
 if(passing)u.face=u.rideFace;
 if(biome===10&&!route&&u!==hero&&((free&&!canAttack)||u.command==='move')){
  const detour=gateRoute(u,free?v:u.goal);
  if(detour)[mx,my]=detour
 }
 const file=!press&&!route&&free&&!walled&&!(u.dashUntil>elapsed)&&fieldMelee()&&fileAdvance(u,v,d,dx,dy,reach);
 if(file){mx=file[0];my=file[1];speed*=file[2]}
 else if(press)[mx,my]=press;
 else if(!route&&free&&!walled){
  const direction=drillLine(u,v,d,dx,dy);if(direction)[mx,my]=direction
 }
 if(u.hp<u.maxHp*.29&&coverable(u.k)&&!disciplined(u.k))speed*=.76+.19*Math.abs(Math.cos(u.step*.393));
 if(biome===12){
  if((mx||my)&&(!canAttack||u.goal)){
   const bridge=ford(u,u.goal||v);if(bridge)[mx,my]=bridge
  }
  if(Math.abs(u.x-riverX(u.y))<69&&!bridges.some(y=>Math.abs(y-u.y)<39))speed*=.31
 }
 const norm=Math.max(1,Math.hypot(mx,my));
 if(hills.length&&(mx||my)){
  const slope=(heightAt(u.x+mx*7/norm,u.y+my*7/norm)-heightAt(u.x,u.y))/7;
  speed*=clamp(1-slope*.91,.64,1.14)
 }
 if(biome===1&&u.x<coast(u.y))speed*=.62;
 if(mission?.c.historic)speed*=historicalPace(mission.c,u);
 else if(biome===6&&riding(u))speed*=1-.25*fieldMud(u.x,u.y);
 if(!movingAttack&&!route&&!riding(u)&&(u.swing>0||u.attack>0))speed*=manual?(u.swing>0?.68:.84):.45;
 if(riding(u)&&u.momentum>38)speed*=1.19;
 u.mx=speed*mx/norm;u.my=speed*my/norm;u.walk=Math.abs(u.mx)+Math.abs(u.my)>1;
 u.prone=d>52&&[4,11,12,14].includes(u.k)&&(u===hero?!!u.layLow:!u.walk&&(u.dug||u.sheltered&&u.id%2===0));
 if(fieldMelee()&&u.walk&&!riding(u)&&u!==hero){
  const lateral=(u.my*dx-u.mx*dy)/d;
  if(press&&Math.abs(lateral)>9){u.crossFoot=elapsed+.16;u.crossDir=Math.sign(lateral)}
 }
 if(u.prone&&u.walk){u.mx*=.35;u.my*=.35}
 if(u.walk){
  const travel=dt*Math.hypot(u.mx,u.my);
  if(riding(u)&&!(u.rideThrough>elapsed))u.momentum=Math.min(80,u.momentum+travel);
  if(!ranged(u)&&!u.swing&&u.attack<=0&&u.mx*dx+u.my*dy>0)u.runUp=Math.min(64,u.runUp+travel);
  const stride=fieldMelee()&&u.cadence?u.cadence*(u.crossFoot>elapsed?.73:1):1;
  let next=u.step+travel/(riding(u)?6:4*figureSize(u)*stride);
  if(Math.floor(next/4)!==Math.floor(u.step/4)&&(riding(u)||huge(u.k)||(u.id+Math.floor(next/4)+Math.floor(elapsed*2))%5===0))
   footDust(u,riding(u)?1.13:huge(u.k)?1.48:.65);
  u.step=(u.mx*u.face<-.3*speed&& !riding(u)?u.step-(next-u.step)+8:next)%8
 }else if(!u.swing){u.momentum=Math.max(0,u.momentum-dt*64);u.runUp=Math.max(0,u.runUp-dt*74)}
 if(u.say<0&&rand()<dt*.017&&d<130){
  u.line=pick(u.k===0?['Brace!','Push!']:u.k===5?['Stand back!','Crush!']:ranged(u)?['Aim!','Fire!']:['Forward!','Charge!']);u.say=.94
 }
 u.x+=dt*u.mx;u.y+=dt*u.my
}
function simulate(dt){
 ridersStep(dt);elapsed+=dt;shake=Math.max(0,shake-dt*17);
 for(let u of units){u.pursuers=0;motion(u,dt)}
 for(let u of units)if(u.hp>0&&u.target)u.target.pursuers++;
 refreshRanks();
 if(fieldMelee()&&Math.floor(elapsed*6)!==Math.floor((elapsed-dt)*6))wrapPlan();
 for(let u of units)if(u.hp>0)advanceFighter(u,dt);
 separate(dt);if(biome===10)for(const u of units)enforceGate(u);projectileStep(dt);earthStep();extraStep(dt);fieldStep();scenarioStep(dt);
 if(mission?.id===2)for(const u of units)if(Math.abs(u.x)<180)u.y=clamp(u.y,-90,90);particlesStep(dt);advanceClashes();
 if(hero&&pilotMode())pilotCamera(hero,dt);
 else if(hero){cam.x=hero.x;cam.y=hero.y-heightAt(hero.x,hero.y)-16*size(hero)}
 if(Math.floor(elapsed*8)!==Math.floor((elapsed-dt)*8))updateUI()
}
