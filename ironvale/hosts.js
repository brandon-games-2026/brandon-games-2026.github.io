'use strict';
// Highguard and Hollowfen. Slots match the troop index in companies.js.
const hostSkills=[
 ['Fortify','Reduce incoming missile damage for nearby allies by half for 4s.'],
 ['Reap','Swing in a full circle. Strike everyone within 54 reach.'],
 ['Scatter','Sling stones at up to three enemies and slow them for 3s.'],
 ['Split','Throw a heavy javelin that destroys a shield on impact.'],
 ['Fan','Shoot up to three arrows at different enemies while riding.'],
 ['Break','Charge a nearby enemy and knock back the surrounding group.'],
 ['Salvo','Launch three explosive shells in a line across the target.'],
 ['Volley','Give nearby shooters 4s of rapid fire and clear their reloads.'],
 ['Stampede','Charge a nearby enemy and scatter nearby foes.'],
 ['Vault','Jump past an enemy within 160 reach and strike on landing.'],
 ['Snare','Immobilize nearby enemies for 2s.'],
 ['Blight','Poison up to three targets for 5s.'],
 ['Tunnel','Pass underground to a point behind a foe within 160 reach.'],
 ['Chime','Repair 60 shield points and clear panic and slows for nearby allies.'],
 ['Siphon','Drain life from up to three foes and absorb half the damage.'],
 ['March','Speed up nearby allies and double their attack recovery for 4s.']
];
abilityNames.push(...hostSkills.map(s=>s[0]));
// Three files a side with cavalry on the wings. Leave broken ground between
// the companies so a pocket can fold without pulling the whole line sideways.
function shieldbreakArmies(){
 const ranks=(t,k,x,n)=>host(t,k,x,3,n,174).map((q,i)=>({...q,s:0,x:q.x*(i===1?.84:1)}));
 return [
  ...ranks(0,0,132,7),...ranks(0,1,178,7),...ranks(0,2,274,5),
  ...host(0,6,273,2,3,630),
  ...ranks(1,19,128,7),...ranks(1,7,169,7),...ranks(1,18,221,6),
  ...host(1,37,284,2,3,630)
 ]
}
function bannerfallArmies(){
 // Separate the cavalry wings so both sides have a clear route to the rear.
 return [
  ...host(0,33,169,2,5,121),...host(0,32,221,2,1,121),
  ...host(0,37,181,2,2,388),...host(0,36,283,2,3,394),
  ...host(0,35,263,2,5,120),...host(0,34,327,2,5,117),
  ...host(0,39,318,1,2,0),...host(0,38,400,2,1,120),
  ...host(1,40,160,2,5,132),...host(1,42,229,2,10,130),
  ...host(1,41,180,2,6,400),...host(1,44,256,2,4,391),
  ...host(1,45,278,2,2,108),...host(1,47,294,2,1,328),
  ...host(1,43,341,2,8,125),...host(1,46,363,1,5,0)
 ]
}
function bannerfall(){
 loadPreset(bannerfallArmies(),11);
 message('Bannerfall · Highguard vs Hollowfen')
}
function nearbyUnits(u,r,allies=false){
 return units.filter(a=>a.hp>0&&(a.t===u.t)===allies&&!a.crossing&&(a.x-u.x)**2+(a.y-u.y)**2<=r*r)
}
function aidHost(u,active){
 const bell=u.k===45,drum=u.k===47,flag=u.k===32;
 const radius=active?145:105;
 for(const a of nearbyUnits(u,radius,true)){
  if(flag){
   a.wardUntil=elapsed+(active?4:1.1);
   if(active)a.fortUntil=elapsed+4
  }else if(bell){
   a.shaken=a.pressure=0;
   if(active){a.snared=a.frozen=a.hobbled=0}
   if(a.shield<shieldHP(a.k)){
    a.shield=Math.min(shieldHP(a.k),a.shield+(active?60:20));
    arc(u,a,gold,'heal')
   }
  }else if(drum){
   a.marchUntil=elapsed+(active?4:1.25);
   if(active)a.fury=elapsed+4
  }else if(ranged(a)){
   a.inspired=elapsed+(active?4:2.8);
   if(active)a.cd=0
  }
 }
 if(active||bell||u.k===39&&u.target&&Math.hypot(u.target.x-u.x,u.target.y-u.y)<250){
  pulse(u,radius,bell?'#ffce70':colors[u.t]);
  u.say=.76;u.line=flag?'Stand fast!':drum?'Onward!':bell?'Hold firm!':'Take aim!';
  if(bell)beep(590,.44,.023)
 }
 u.support=elapsed+(bell?5:u.k===39?6:.92)
}
function startCrossing(u,v,d,active){
 if(biome===10&&(wallBetween(u,v)||Math.abs(u.x-gateX)<165&&wallBand(u.y)))return false;
 const dig=u.k===44,dx=(v.x-u.x)/(d||1),dy=(v.y-u.y)/(d||1);
 const x=clamp(v.x+dx*(dig?42:24),-797,797),y=clamp(v.y+dy*(dig?42:24),-440,440);
 if(biome===10&&(u.x-gateX)*(x-gateX)<=0)return false;
 u.crossing={x,y,ox:u.x,oy:u.y,start:elapsed,span:dig?.9:.64,active};
 u.nextCross=elapsed+6+u.id%4;u.face=dx>=0?1:-1;u.swing=u.attack=0;
 u.mx=u.my=0;u.walk=false;u.block=false;footDust(u,1.1);return true
}
function crossStep(u){
 const c=u.crossing,t=clamp((elapsed-c.start)/c.span,0,1);
 u.x=c.ox+(c.x-c.ox)*t;u.y=c.oy+(c.y-c.oy)*t;
 if(u.k===44&&t>(c.dust||0)){footDust(u,1.4);c.dust=t+.11}
 if(t<1)return;
 u.crossing=null;u.scan=0;u.attack=returnTime[u.k];u.cd=.38;
 groundShock(u.x,u.y,32);footDust(u,1.5);
 const targets=nearbyUnits(u,47).slice(0,3);
 if(targets.length)lockStrike(u,targets[0]);else u.strike=null;
 for(const a of targets)hurt(a,c.active?43:18,u,c.active)
}
function crossingPose(u){
 const c=u.crossing,t=clamp((elapsed-c.start)/c.span,0,1);
 if(u.k===41){g.translate(0,-42*Math.sin(Math.PI*t));g.rotate(.35*Math.sin(t*Math.PI*2))}
 else{
  const sink=clamp(Math.min(t,1-t)*6,0,1);
  for(let i=-2;i<=2;i++)ellipse(i*6,-2,6,3+Math.sin(i+t*21)*2,'#886139');
  g.beginPath();g.rect(-50,-82,108,82);g.clip();g.translate(0,60*sink)
 }
}
function hostSkill(u,v,d){
 if(u.crossing)return false;
 if([32,39,45,47].includes(u.k))aidHost(u,true);
 else{
  const range=[41,44].includes(u.k)?160:[37,40].includes(u.k)?85:!ranged(u)?54:stats[u.k][2]+28;
  if(!v||d>range){message('Move closer to your target');return false}
  u.face=v.x>=u.x?1:-1;lockStrike(u,v);u.close=false;u.swing=0;
  if(u.k===41||u.k===44){
   if(!startCrossing(u,v,d,true)){message('Move clear of the wall');return false}
  }else if(u.k===37||u.k===40){
   u.lunge={v,until:elapsed+.33};u.action=.1;u.actionKind=pose.swing
  }else if(u.k===33||u.k===42){
   for(const a of nearbyUnits(u,54)){
    if(u.k===42)a.snared=elapsed+2;
    hurt(a,u.k===33?67:24,u,u.k===33)
   }
   pulse(u,54,u.k===42?'#bcdf69':gold);u.attack=returnTime[u.k]
  }else{
   const list=[v,...nearbyUnits(u,range).filter(a=>a!==v)].slice(0,3);
   if(u.k===38){
    for(const offset of [-45,0,45])hostShot(u,v,50,true,offset)
   }else if(u.k===35)hostShot(u,v,72,true);
   else for(const a of list)hostShot(u,a,u.k===46?38:30,true);
   u.attack=returnTime[u.k]
  }
 }
 return true
}
function hostShot(u,v,dmg,active=false,offset=0){
 const k=u.k,mortar=k===38,shaft=mortar?0:k;
 const d=Math.hypot(u.x-v.x,u.y-v.y);
 const duration=Math.max(.12,d/(mortar?245:k===35?255:k===36?330:k===46?290:382));
 const h=({34:34,35:32,36:42,38:25,43:31,46:29})[k];
 const x=u.x+u.face*({34:13,35:17,36:15,38:22,43:31,46:20})[k];
 shots.push({x,y:u.y,h,muzzle:k===36?shotOrigin(u,v,x,h):null,tx:v.x+v.mx*duration*.67,ty:v.y+v.my*duration*.67+offset,th:mortar?3:17*size(v),
  duration,t:0,u,dmg,cannon:mortar,bow:!mortar,shaft,active,arc:({34:24,35:21,36:38,38:96,43:4,46:12})[k]});
 if(mortar){
  powderSmoke(x,u.y,h,u.face);burst(x,u.y,h,32);smoke(x,u.y,h,18,5,'#f9dbb0');impact(.42,.39,920)
 }else if(active||u===hero)beep(k===46?720:480,.1,.015)
}
function shaftImpact(s,a){
 const k=s.shaft,u=s.u;
 if(k===35&&a.shield){
  a.shield=Math.max(0,a.shield-(s.active?999:52));
  if(!a.shield){fling(a,'shield');particles(a.x,a.y,20,6,gold)}
 }
 const hp=a.hp;hurt(a,s.dmg,u,false,true);
 if(a.hp>=hp)return;
 if(k===34)a.hobbled=elapsed+(s.active?3:1);
 if(k===43){a.venom=u;a.venomUntil=elapsed+(s.active?5:2.6);a.nextVenom??=elapsed+.5}
 if(k===46&&u.hp>0){
  u.hp=Math.min(u.maxHp,u.hp+(hp-a.hp)*.5);arc(a,u,'#8deccf','heal')
 }
}
function drawShaft(s,x,y,z){
 const k=s.shaft;
 if(k===46){glow(x,y,13*z,'#9affd8dc');ellipse(x,y,4*z,4*z,'#d5fffa');return}
 if(k===34){ellipse(x,y,3*z,3*z,ink);ellipse(x-z,y-z,1.6*z,1.6*z,'#d8d9bf');return}
 const angle=Math.atan2((s.ty-s.y)*depth()+s.h-s.th-s.arc*4*(1-2*s.t),s.tx-s.x);
 const r=(k===35?26:k===43?9:16)*z,dx=r*Math.cos(angle),dy=r*Math.sin(angle);
 line(x,y,x-dx,y-dy,ink,2.7*z);line(x,y,x-dx,y-dy,k===43?'#aafd52':'#f0ba71',1.2*z);
 line(x,y,x-dx*.19,y-dy*.19,'#fff4da',2.1*z)
}
