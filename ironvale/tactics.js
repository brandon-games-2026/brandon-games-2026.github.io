// Battlefield cover is evaluated along the shot direction. The protected side matters.
let works=[],fields=[],ordersAll=false,armySide=0,report=[],fallen=[],lastCall=-10;
const braceWeapon=k=>k===1||k===25;
const horse=k=>k===6||k===26||k===36||k===37;
const disciplined=k=>k===17||k===23||k===15||k===22||k===42||k===46;
const coverable=k=>!huge(k)&&!mount(k)&&k!==16;
const abilityNames=['Rush','Thrust','Volley','Shell','Volley','Quake','Rush','Cleave','Lunge','Volley','Bomb','Frag','Barrage','Heal','Snipe','Shell','Leap','Frenzy','Rage','Rush','Freeze','Storm','Flare','Quake','Rally','Thrust','Burst','Build','Flare','Heal','Raise','Frenzy'];
function initField(){
 works=[];fields=[];fallen=[];ordersAll=false;armySide=0;report=[];lastCall=-10;
 if(mission?.c.historic==='nagashino')for(const y of [-97,0,97])works.push({x:-114,y,len:77,hp:150,field:true});
 if(mission?.c.front){
  for(const [x,y,len] of mission.c.walls)works.push({x,y,len,hp:120,field:true});
  for(const [x,y,k] of mission.c.cache||[])drops.push({x,y,k})
 }
 if(mission?.c.historic==='gettysburg')for(const y of [-108,108])works.push({x:143,y,len:164});
 if(mission?.c.historic==='thermopylae')works.push({x:-18,y:0,len:106});
 if(mission?.id===3)works.push({x:191,y:-66,len:106},{x:191,y:104,len:106});
 if(biome===7)for(let x of [-199,35])for(let y of [-65,91])works.push({x,y,len:100});
 if(expedition||(!mission&&!wave&&(rules||settings).barricades)){
  for(let sign of [-1,1]){
   works.push({x:sign*114,y:-99*sign,len:109},{x:sign*202,y:67*sign,len:106})
  }
 }
}
function logEvent(title,t){
 if(report.length===36)report.shift();
 report.push({title,t,time:Math.floor(elapsed)})
}
function behindCover(u,source){
 if(!coverable(u.k)||!source)return false;
 if(terrainGuard(u))return true;
 if(biome===10&&u.x<gateX&&wallBetween(u,source))return true;
 if(u.dug&&u.goal&&Math.abs(u.x-u.goal.x)<11&&Math.abs(u.y-u.goal.y)<11)return true;
 for(const w of works){
  if((u.x-w.x)*(source.x-w.x)<0&&Math.abs(u.x-w.x)<47){
   const y=u.y+(source.y-u.y)*(w.x-u.x)/(source.x-u.x);
   if(Math.abs(y-w.y)<w.len/2)return true
  }
 }
 return false
}
function safeSpot(u,v){
 let dest=null,best=87;
 for(const w of works){
  const x=w.x+(v.x>w.x?-17:17),y=clamp(u.y,w.y-w.len*.42,w.y+w.len*.42);
  const d=Math.hypot(x-u.x,y-u.y);
  if(d<best&&Math.abs(x-v.x)>85){best=d;dest={x,y}}
 }
 return dest
}
function coverDamage(u,from,dmg){
 if(!coverable(u.k))return dmg;
 const protectedSide=behindCover(u,from);
 if(protectedSide&&(Math.abs(u.x-from.x)>44||biome===10&&wallBetween(u,from))){
  particles(u.x,u.y,10,3,'#c4ab76');dmg*=u.dug?.59:.52;
  if(u.say<-.5&&rand()<.2){u.say=.68;u.line='In cover!'}
 }
 if(u!==hero&&!disciplined(u.k)&&!u.dug&&(expedition||(rules||settings).morale)&&!mission&&!wave){
  u.pressure=Math.min(110,u.pressure+dmg*.8+(from.k===12?17:4))
 }
 return dmg
}
function casualty(u,from){
 gapLeft(u);
 if(!disciplined(u.k)&&!mount(u.k)&&u.k!==30&&!u.summoned&&fallen.length<96)fallen.push(u);
 if(huge(u.k)||u.k===15||u.k===24||from.kills===5||from===hero){
  logEvent(names[from.k]+' #'+from.id+' defeated '+names[u.k]+' #'+u.id,from.t)
 }
 if(mission||wave||(!expedition&&!(rules||settings).morale))return;
 for(const other of units)if(other.hp>0&&other.t===u.t&&!disciplined(other.k)&&
  (other.x-u.x)**2+(other.y-u.y)**2<82**2)other.pressure=Math.min(100,other.pressure+(u.k===24||u.k===32?48:12)/other.courage)
}
function rally(u){
 for(const a of units){
  if(a.t!==u.t||a.hp<=0||Math.hypot(u.x-a.x,u.y-a.y)>128)continue;
  a.pressure=0;a.shaken=0;a.inspired=elapsed+4;a.cd=Math.min(a.cd,.33)
 }
 u.say=1;u.line='With me!';pulse(u,118,'#ffd877')
}
function pulse(u,r,color){
 fields.push({x:u.x,y:u.y,r,color,until:elapsed+.65,life:.65})
}
function makeWall(u){
 const x=clamp(u.x+u.face*17,-807,807),y=u.y;
 if(works.some(a=>Math.abs(x-a.x)<30&&Math.abs(y-a.y)<46)||works.length>=24)return false;
 works.push({x,y,len:73,t:u.t,born:elapsed,hp:120});
 particles(x,y,4,9,'#c7a574');u.line='Wall up!';u.say=.7;return true
}
function resurrect(u){
 if(units.length>=1000)return false;
 let d=158,idx=-1;
 for(let j=0;j<fallen.length;j++){
  const a=fallen[j],dist=Math.hypot(a.x-u.x,a.y-u.y);
  if(dist<d){idx=j;d=dist}
 }
 if(idx<0)return false;
 const body=fallen.splice(idx,1)[0];body.consumed=true;
 const q={t:u.t,k:17,s:1,n:1,x:body.x,y:body.y};
 spawn([q]);const a=units[units.length-1];
 Object.assign(a,{x:body.x,y:body.y,hp:44,risen:true,summoned:true,stun:.37,homeX:body.x,lane:body.y});
 arc(u,a,'#c8ff8a');pulse(a,32,'#c8ff8a');u.say=1;u.line='Rise!';
 logEvent('Gravebinder raised a fighter',u.t);return true
}
function healPulse(u){
 for(let a of units)if(a.hp>0&&a.t===u.t&&!armor(a.k)&&Math.hypot(a.x-u.x,a.y-u.y)<98){
  if(a.hp<a.maxHp)arc(u,a,'#78ffad','heal');a.hp=Math.min(a.hp+32,a.maxHp)
 }
 pulse(u,98,'#a7ffc9')
}
function tacticalStep(u,dt){
 u.pressure=Math.max(0,u.pressure-dt*(u.inspired>elapsed?66:13));
 if(u.command==='dig'&&u.goal&&Math.hypot(u.goal.x-u.x,u.goal.y-u.y)<9){
  u.digTime+=dt;u.dug=u.digTime>=1.1;
  if(u.dug)u.pressure=0
 }else{u.dug=false;u.digTime=0}
 if(u.support<=elapsed&&(u.k===32||u.k===39||u.k===45||u.k===47))aidHost(u,false);
 if(u!==hero&&u.hp>0){
  if(u.pressure>=68*u.courage&&!(u.resolve>elapsed)&&!u.command&&u.target){
   u.shaken=elapsed+1.38;u.resolve=elapsed+5;u.swing=0;u.pressure=38;
   u.shelter=safeSpot(u,u.target);u.line=u.shelter?'To cover!':'Fall back!';u.say=.9
  }
  if(u.support<=elapsed){
   u.support=elapsed+.6;
   if(u.k===24){rally(u);u.support=elapsed+8}
   if(u.k===27){
    const machine=units.find(a=>a.t===u.t&&a.hp>0&&armor(a.k)&&a.hp<a.maxHp&&Math.hypot(a.x-u.x,a.y-u.y)<100);
    if(machine){machine.hp=Math.min(machine.maxHp,machine.hp+34);arc(u,machine,gold,'heal');u.support=elapsed+2.4}
    else if(!u.walk&&u.target&&Math.abs(u.target.x-u.x)>110&&makeWall(u))u.support=elapsed+13
   }
   if(u.k===29&&units.some(a=>a.t===u.t&&a.hp>0&&a.maxHp-a.hp>19&&Math.hypot(a.x-u.x,a.y-u.y)<98)){healPulse(u);u.support=elapsed+6}
   if(u.k===30&&resurrect(u))u.support=elapsed+6.8
  }
 }
}
function burn(x,y,u){
 if(fields.length>80)return;
 for(const b of shelters)if((x-b.x)**2+(y-b.y)**2<68**2)b.lit=elapsed+9;
 fields.push({x,y,u,r:36,color:'#ff9438',life:2.4,until:elapsed+2.4,tick:elapsed});
 burst(x,y,14,40,'#ff8939')
}
function fieldStep(){
 fields=fields.filter(f=>f.until>elapsed);
 for(const f of fields)if(f.u&&f.tick<=elapsed){
  f.tick=elapsed+.45;
  for(let a of units)if(a.hp>0&&a.t!==f.u.t&&Math.hypot(a.x-f.x,a.y-f.y)<f.r)hurt(a,6,f.u);
  particles(f.x,f.y,9,3,'#ffac46',.55)
 }
}
function drawWorks(){
 for(const w of works){
  if(!w.field&&w.t===undefined&&(mission||biome===7&&(w.x===-199||w.x===35)))continue;
  const rows=Math.ceil(w.len/11);
  for(let i=0;i<rows;i++){
   let [x,y,z]=toScreen(w.x,w.y+(i/rows-.5)*w.len);
   if(x<0||x>W||y<-10*z||y>H+20*z)continue;
   const h=(w.hp<45?7:w.hp<90?12:16)*(w.born===undefined?1:clamp((elapsed-w.born)*3,0,1));
   ellipse(x,y,11*z,6*z,'#15171955');
   for(let j=0;j<2;j++){
    const Y=y-h*z*.48*(j+1),X=x-(j?7:9)*z;
    g.fillStyle='#32251f';g.fillRect(X,Y,17*z,10*z);
    g.fillStyle=biome===3?'#9caabd':'#94744f';g.fillRect(X+z,Y+z,14*z,6*z);
    g.fillStyle=biome===3?'#e8f8ff':'#cab584';g.fillRect(X+z,Y+z,12*z,2*z)
   }
   if(i%4===0){g.fillStyle=w.t===undefined?'#583e2b':colors[w.t];g.fillRect(x-2*z,y-19*z,3*z,18*z)}
  }
 }
 for(const f of fields){
  const [x,y,z]=toScreen(f.x,f.y),s=clamp(1-(f.until-elapsed)/f.life,0,1);
  g.globalAlpha=1-s;
  if(f.u){
   ellipse(x,y,f.r*z,f.r*z*.83,'#fa642543');
   for(let i=0;i<12;i++){
    const X=x+Math.sin(i*31)*z*30,Y=y+Math.cos(i*83)*z*19;
    const h=z*(8+9*Math.abs(Math.sin(elapsed*8+i)));
    g.fillStyle=i%2?'#ff8225':'#ffce55';g.fillRect(X,Y-h,5*z,h)
   }
  }else{g.lineWidth=2;ellipse(x,y,f.r*z*s,f.r*z*s*.82,f.color,true)}
  g.globalAlpha=1
 }
}
function ability(u){
 if(!u||paused||ended||u.skill>elapsed||u.air||u.stun>0)return;
 const v=nearest(u),d=v?Math.hypot(v.x-u.x,v.y-u.y):Infinity;
 if(u.k>=32){if(!hostSkill(u,v,d))return}
 else if(u.k===24)rally(u);
 else if(u.k===27){if(!makeWall(u))return message('Move clear of other walls')}
 else if(u.k===30){if(!resurrect(u))return message('Move near a fallen soldier')}
 else if(u.k===13||u.k===29)healPulse(u);
 else if(u.k===17||u.k===18||u.k===31){
  u.fury=elapsed+4;u.cd=0;pulse(u,37,'#fba373')
 }else{
  if(d>Math.max(stats[u.k][2]+28,huge(u.k)?99:75))return message('Move closer to your target');
  u.face=v.x>=u.x?1:-1;lockStrike(u,v);
  if([3,10,11,15,22,28].includes(u.k)){
   shots.push({x:u.x,y:u.y,h:27,tx:v.x,ty:v.y,th:6,t:0,duration:.51,u,dmg:61,cannon:true,bow:false,arc:58});
   u.attack=returnTime[u.k];beep(179,.18)
  }else if(ranged(u)){
   const nearby=units.filter(a=>a!==v&&a.hp>0&&a.t!==u.t&&Math.hypot(a.x-u.x,a.y-u.y)<stats[u.k][2]+28);
   const list=[v,...nearby.slice(0,2)];
   if(u.k===14){hurt(v,104,u,false,true);arc(u,v,'#fffccc','burst')}
   else for(const a of list){
    arc(u,a,boltColor[u.k]||'#ffe996',boltColor[u.k]?'arc':'burst');
    hurt(a,38,u,false,true);if(u.k===20)a.frozen=elapsed+4
   }
   u.attack=returnTime[u.k];impact(.31,.2,1900)
  }else{
   u.lunge={v,until:elapsed+.23};u.swing=0;u.action=.1;u.actionKind=pose.swing
  }
 }
 u.skill=elapsed+8;updateUI()
}
function lunge(u,dt){
 const {v,until}=u.lunge;
 if(u.hp<=0||v.hp<=0||u.air||u.stun>0){u.lunge=null;return}
 const d=Math.hypot(v.x-u.x,v.y-u.y)||1;
 if(d<stats[u.k][2]+10||until<=elapsed){
  u.lunge=null;u.action=0;
  if(d<stats[u.k][2]+21){
   lockStrike(u,v);u.attack=returnTime[u.k];u.close=false;impact(.3,.24,1750);
   for(const a of units)if(a.hp>0&&a.t!==u.t&&(a===v||Math.hypot(a.x-v.x,a.y-v.y)<(huge(u.k)?60:27)))
    hurt(a,(a===v?1:.54)*Math.max(44,stats[u.k][3]*1.65),u,true)
  }
 }else{u.x+=dt*275*(v.x-u.x)/d;u.y+=dt*275*(v.y-u.y)/d}
}
