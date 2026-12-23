'use strict';
// Each thumb owns a pointer. Store edges in addition to held state so a tap
// shorter than one simulation tick still reaches the fighter and the replay.
const touchDrive={move:null,action:null,aim:null};
function activeDrive(){return hero&&!paused&&!ended&&!playback&&$('veil').hidden}
function pilotMode(){return !playback||playback.melee>=18}
function driveDown(name){
 if(!activeDrive())return;
 if(name==='attack')keys.tapStrike=true;
 if(name==='block')keys.tapGuard=true;
 if(name==='dodge')keys.evade=true
}
function stickPosition(e){
 const r=$('stick').getBoundingClientRect();
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const len=Math.hypot(x,y),reach=r.width*.32;
 const amount=clamp((len-5)/(reach-5),0,1);
 pad.x=x/(len||1)*amount;pad.y=y/(len||1)*amount;
 $('nub').style.transform='translate('+pad.x*reach+'px,'+pad.y*reach+'px)'
}
function clearStick(){
 touchDrive.move=null;pad.x=pad.y=0;$('nub').style.transform=''
}
function clearAction(){
 touchDrive.action=touchDrive.aim=null;keys.attack=keys.block=false;
 $('attack').classList.remove('held');$('block').classList.remove('held')
}
function clearDrive(){
 clearStick();clearAction();keys.tapStrike=keys.tapGuard=keys.evade=false
}
function installDrive(){
 const stick=$('stick');
 stick.onpointerdown=e=>{
  if(!activeDrive()||touchDrive.move!==null)return;
  touchDrive.move=e.pointerId;stick.setPointerCapture(e.pointerId);stickPosition(e)
 };
 stick.onpointermove=e=>{if(e.pointerId===touchDrive.move)stickPosition(e)};
 stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
  if(e.pointerId===touchDrive.move)clearStick()
 };
 for(const id of ['attack','block']){
  const el=$(id);
  el.onpointerdown=e=>{
   if(!activeDrive()||touchDrive.action) return;
   el.setPointerCapture(e.pointerId);
   touchDrive.action={id,p:e.pointerId,x:e.clientX,y:e.clientY};
   keys[id]=true;driveDown(id);el.classList.add('held')
  };
  el.onpointermove=e=>{
   const a=touchDrive.action;
   if(!a||a.p!==e.pointerId)return;
   // Slide a charged guard across to strike in one motion.
   if(a.id==='block'){
    const r=$('attack').getBoundingClientRect();
    if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)>r.width*.49)return;
    $('block').classList.remove('held');$('attack').classList.add('held');
    keys.block=keys.tapGuard=false;keys.attack=true;driveDown('attack');
    a.id='attack';a.x=e.clientX;a.y=e.clientY;return
   }
   const x=e.clientX-a.x,y=e.clientY-a.y;
   touchDrive.aim=Math.hypot(x,y)>15?Math.round(Math.atan2(y,x)*32/Math.PI):null
  };
  el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>{
   if(touchDrive.action?.p!==e.pointerId)return;
   if(e.type==='pointercancel')keys.tapStrike=keys.tapGuard=false;
   clearAction()
  }
 }
 $('dodge').onclick=()=>driveDown('dodge');
 // Mobile browsers only synthesize a click for the primary touch.
 // Trigger secondary actions immediately, while the stick is still held.
 for(const id of ['skill','special','dodge']){
  const el=$(id),act=el.onclick;
  el.onpointerdown=e=>{
   if(!el.disabled&&activeDrive()){e.preventDefault();act()}
  };
  el.onclick=e=>{if(!e.detail&&activeDrive())act()}
 }
}
function driveVector(){
 return [pad.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),pad.y+(keys.KeyS?1:0)-(keys.KeyW?1:0)]
}
function acceptDrive(u,tap,guard,evade,angle){
 if(!u)return;
 if(tap){u.pressUntil=elapsed+.34;u.guardUntil=0}
 if(guard){u.guardUntil=elapsed+.105;u.pressUntil=0}
 if(evade)u.dodgeRequest=elapsed+.18;
 if(angle!==u.aimAngle){
  u.aimAngle=angle;u.scan=0;
  // Correct the opening aim as the thumb starts dragging. The final
  // part of the swing stays committed to the selected opponent.
  if(angle!=null&&u.swing>u.wind*.46){
   const v=pickFoe(u);
   if(v&&Math.hypot(v.x-u.x,v.y-u.y)<pilotReach(u,v))u.target=v
  }
 }
}
function startDrive(u){
 u.locked=null;u.scan=u.guardTime=u.guardUntil=u.powerUntil=u.pressUntil=u.dodgeRequest=0;
 // The random delay on a fresh deployment staggers AI openings.
 // A player can act immediately, but taking over never skips a reload.
 if(!u.strikes&&!u.swing&&!u.reload&&!u.pickup&&u.action<=0)u.cd=Math.min(u.cd,.08);
 u.aimAngle=null;u.heavy=false;u.skip=null
}
function pilotReach(u,v){return stats[u.k][2]+(size(v)-1)*11+(mount(v.k)?6:0)}
function pickFoe(u){
 if(u.aimAngle==null&&u.locked?.hp>0&&!u.locked.crossing)return u.locked;
 if(u.locked?.hp<=0||u.locked?.crossing)u.locked=null;
 const aimed=u.aimAngle!=null,a=u.aimAngle*Math.PI/32,ax=Math.cos(a),ay=Math.sin(a);
 const blade=!ranged(u);
 let best=Infinity,pick=null;
 for(const v of units){
  if(v.t===u.t||v.hp<=0||v.crossing)continue;
  const dx=v.x-u.x,dy=v.y-u.y,d=Math.sqrt(dx*dx+dy*dy)||.01;
  const reach=pilotReach(u,v),inRange=d<reach;
  let score=d;
  if(aimed){
   const dot=(dx*ax+dy*ay)/d;
   score+=(1-dot)*(blade?72:285)
  }else{
   if(inRange)score-=16;
   if(v===u.target)score-=blade?6:21;
   if(v.swing>0&&v.target===u&&d<reach+7)score-=13
  }
  if(blade&&biome===10&&wallBetween(u,v))score+=220;
  if(score<best){pick=v;best=score}
 }
 return pick
}
// Change direction with the stick. A neutral dodge retreats from the target.
// Travel goes through the standard movement, terrain and collision pass.
function slowStep(u){return huge(u.k)||armor(u.k)||u.k===3||u.k===38}
function pilotMove(u,v,dx,dy,d,reach){
 let [x,y]=driveVector();
 const len=Math.hypot(x,y);
 if(u.dodgeRequest>elapsed&&!(u.skipReady>elapsed)&&!(u.snared>elapsed)){
  const heavy=slowStep(u);
  u.skip={at:elapsed,x:len>.12?x/len:-dx/d,y:len>.12?y/len:-dy/d,heavy};
  u.skipReady=elapsed+(heavy?3.1:2.1);
  u.dodgeRequest=u.swing=u.guardUntil=u.pressUntil=u.guardTime=0;
  u.attack=0;u.heavy=false;u.runUp=0;u.cd=Math.max(.19,u.cd);
  footDust(u,1);beep(165,.095,.03,'sine')
 }
 const t=u.skip?(elapsed-u.skip.at)/.225:1;
 if(t>=0&&t<1){
  u.block=false;
  return [u.skip.x,u.skip.y,(u.skip.heavy?88:149)*(.47+.83*Math.sin(t*Math.PI)),false]
 }
 u.skip=null;
 u.block=!!(keys.block||keys.ShiftLeft||u.guardUntil>elapsed&&!(keys.attack||keys.Space||u.pressUntil>elapsed));
 if(u.block)u.pressUntil=0;
 const attack=!u.block&&(keys.attack||keys.Space||u.pressUntil>elapsed);
 // A short step bridges the last sword length. Never steer against the stick.
 if(attack&&len<.09&&!ranged(u)&&!u.swing&&u.attack<=0&&d>=reach&&d<reach+19&&
   !(biome===10&&wallBetween(u,v))){x=dx/d;y=dy/d}
 return [x,y,0,attack]
}
function pilotCamera(u,dt){
 const v=u.target,shoot=ranged(u),sizeFactor=size(u);
 const dx=v?.hp>0?v.x-u.x:0,dy=v?.hp>0?v.y-u.y:0;
 const z0=Math.min(4.4,H/(166*sizeFactor),W/(208*sizeFactor));
 // Long shots need extra room. Limit zoom changes when aim crosses a crowd.
 const horizon=v?.hp>0?dy-heightAt(v.x,v.y)+heightAt(u.x,u.y):0;
 const span=dx>0&&W<720?.33:.39;
 const scaleTo=shoot?Math.min(z0,Math.max(.66,Math.min(W*span/(Math.abs(dx)||1),H*.39/(Math.abs(horizon)||1)))):z0;
 const k=1-Math.exp(-dt*7.6);
 const leadX=shoot?clamp(dx*(dx>0?.55:.45)+u.mx*.045,-W*.175/scaleTo,W*.198/scaleTo):
                   clamp(dx*.18+u.mx*.095,-W*.12/scaleTo,W*.12/scaleTo);
 const leadY=clamp(horizon*(shoot?.48:.11)+u.my*.07,-H*.18/scaleTo,H*.18/scaleTo);
 cam.leadX=(cam.leadX||0)+(leadX-(cam.leadX||0))*k;
 cam.leadY=(cam.leadY||0)+(leadY-(cam.leadY||0))*k;
 cam.x=u.x+cam.leadX;cam.y=u.y-heightAt(u.x,u.y)-18*sizeFactor+cam.leadY;
 cam.z+=(scaleTo/scale-cam.z)*k
}

function pilotHit(u,blocked,n){
 u.hitNote={until:elapsed+.51,label:blocked?'Block':'−'+Math.ceil(n)};
 if(u===hero&&!blocked)u.redEdge=elapsed+.23
}
function pilotHUD(u){
 if(playback||!u)return;
 const write=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
 const v=u.target,d=v?.hp>0?Math.hypot(v.x-u.x,v.y-u.y):Infinity;
 const live=Number.isFinite(d),reach=live?pilotReach(u,v):0;
 const wind=u.swing>0,load=Math.max(0,u.cd,u.attack);
 const counter=u.powerUntil>elapsed;
 const heavy=!ranged(u)&&!mount(u.k)&&!huge(u.k)&&u.k!==16;
 write('pilotName',u.callsign||names[u.k]);
 write('dodge',slowStep(u)?'Dash':'Dodge');
 $('skill').classList.toggle('longLabel',abilityNames[u.k].length>7);
 write('pilotVitals',Math.max(0,Math.ceil(u.hp))+' HP'+(u.shield?'  ·  '+Math.ceil(u.shield)+' shield':rangedKit[u.k]?'  ·  '+u.rounds+' shots':''));
 const bar=$('pilotBar').firstChild,value=Math.ceil(100*clamp(u.hp/u.maxHp,0,1))+'%';
 if(bar.style.width!==value)bar.style.width=value;
 bar.style.backgroundColor=u.hp<u.maxHp*.3?'#ff8269':'#79e1bc';
 let text=live?(u.locked===v?'Locked':u.aimAngle!=null?'Aiming':'Auto')+' · '+names[v.k]:'Searching';
 if(live&&d>reach+1)text=(u.locked===v?'Locked':'Move closer')+' · '+Math.ceil(d-reach)+' steps';
 if(live&&biome===10&&!ranged(u)&&wallBetween(u,v))text='Wall in the way';
 if(u.block)text=counter?'Heavy ready':heavy?'Charging heavy…':'Guarding';
 else if(u.dodged>elapsed)text='Evaded';
 else if(u.skip)text=slowStep(u)?'Dashing':'Dodging';
 else if(u.stun>0||u.air)text='Staggered';
 else if(counter)text='Heavy ready';
 if(u.pressUntil>elapsed&&!u.block&&!wind&&load>0)text='Attack queued';
 if(paused)text='Paused · Tap Play';
 write('pilotHint',text);
 const meter=(id,fill,wait)=>{
  const el=$(id),pct=Math.floor(100*clamp(fill,0,1))+'%';
  if(pct!==el.style.getPropertyValue('--fill'))el.style.setProperty('--fill',pct);
  const time=wait>.04?wait.toFixed(1):'';
  if(el.dataset.wait!==time)el.dataset.wait=time
 };
 meter('skill',1-((u.skill||0)-elapsed)/8,u.skill-elapsed);
 meter('special',1-u.special/(huge(u.k)?4:2.15),u.special);
 meter('dodge',1-((u.skipReady||0)-elapsed)/(slowStep(u)?3.1:2.1),(u.skipReady||0)-elapsed);
 meter('block',u.block&&heavy?u.guardTime/.65:1,0);
 meter('attack',wind?1-u.swing/u.wind:1-load/Math.max(u.reload||0,returnTime[u.k],.01),wind?0:load);
 $('dodge').disabled=paused||u.skipReady>elapsed||!!u.crossing||!!u.air;
 $('attack').classList.toggle('busy',!!(load||wind));
}
function pilotOverlay(u){
 const v=u.target;
 g.save();
 if(u.redEdge>elapsed){
  g.strokeStyle='rgba(255,87,45,'+clamp((u.redEdge-elapsed)*2.5,0,.5)+')';
  g.lineWidth=8;g.strokeRect(0,0,W,H)
 }
 const [px,py,ps]=toScreen(u.x,u.y);
 const cy=py-chest(u.k)*ps*size(u);
 if(u.aimAngle!=null){
  const a=u.aimAngle*Math.PI/32,x=Math.cos(a),y=Math.sin(a);
  g.setLineDash([4,6]);line(px+22*x,cy+22*y,px+109*x,cy+109*y,'#fff4b3df',2);g.setLineDash([])
 }
 if(v?.hp>0){
  let [x,y,z]=toScreen(v.x,v.y);
  const mid=y-(v.air+chest(v.k)*size(v))*z;
  const inRange=Math.hypot(v.x-u.x,v.y-u.y)<pilotReach(u,v)&&
   (ranged(u)||biome!==10||!wallBetween(u,v));
  const locked=u.locked===v;
  const color=locked?'#ffde77':inRange?'#ff926e':'#e1dac5';
  const r=clamp(13*z*size(v),11,45);
  const top=mid-r*1.6;
  if(x<13||x>W-13||mid<9||mid>H-9){
   const a=Math.atan2(mid-cy,x-px);
   g.save();g.translate(px+Math.cos(a)*67,cy+Math.sin(a)*67);
   g.rotate(a);g.beginPath();g.moveTo(10,0);g.lineTo(-4,-7);g.lineTo(-1,0);g.lineTo(-4,7);g.closePath();
   g.strokeStyle=ink;g.lineWidth=3;g.stroke();g.fillStyle=color;g.fill();g.restore()
  }else{
   const w=clamp(r*1.55,29,54),h=Math.max(8,top);
   g.fillStyle=ink;g.fillRect(x-w/2-1,h-1,w+2,6);g.fillStyle=color;g.fillRect(x-w/2,h,w*clamp(v.hp/v.maxHp,0,1),4);
   if(v.target===u&&v.swing>0){
    g.fillStyle='#ffef98';g.fillRect(x-w/2,h+5,w*(1-v.swing/v.wind),3)
   }
   if(locked||u.aimAngle!=null){
    for(const i of [-1,1])for(const j of [-1,1]){
     const a=x+i*r,b=mid+j*r*.95;
     line(a,b,a-7*i,b,color,2);line(a,b,a,b-7*j,color,2)
    }
   }
   g.lineWidth=2;ellipse(x,y,r,r*.32,color,true)
  }
 }
 // Only show feedback for the player and the current opponent.
 for(const a of [u,v]){
  const note=a?.hitNote;
  if(!(note?.until>elapsed))continue;
  const [x,y,z]=toScreen(a.x,a.y);
  const h=y-(chest(a.k)*size(a)+a.air)*z-25-49*(.51+elapsed-note.until);
  g.font='bold 15px monospace';g.textAlign='center';g.lineWidth=3;g.strokeStyle=ink;
  g.strokeText(note.label,x,h);g.fillStyle=a===u?'#ffb59b':'#fff3b4';g.fillText(note.label,x,h)
 }
 g.restore()
}
