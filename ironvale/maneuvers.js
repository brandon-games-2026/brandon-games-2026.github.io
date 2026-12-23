// A long press marks an opponent without changing ordinary tap-to-select.
function markTarget(x,y){
 if(!chosen||hero||!playing||ended||cinema||!$('veil').hidden)return;
 let foe=null,best=Infinity;
 for(const a of units){
  if(a.t===chosen.t||a.hp<=0||a.crossing)continue;
  const [X,Y,z]=toScreen(a.x,a.y),d=Math.hypot(X-x,Y-y-chest(a.k)*z*figureSize(a));
  if(d<best&&d<Math.max(23,21*z*figureSize(a))){foe=a;best=d}
 }
 if(!foe)return;
 dragged=true;
 const clear=chosen.priority===foe;
 for(const a of selectedGroup()){
  a.priority=clear?null:foe;
  if(!a.swing){a.target=null;a.scan=0}
 }
 beep(clear?280:725,.12);
 message(clear?'Focus cleared':'Focus · '+names[foe.k]+' #'+foe.id);
 updateUI()
}
function priorityTarget(u){
 const v=u.priority;
 if(!v||u===hero)return null;
 if(v.hp<=0){u.priority=null;return null}
 // A guard never leaves a post to chase a marked opponent.
 if(v.crossing||u.goal&&Math.hypot(u.x-v.x,u.y-v.y)>stats[u.k][2])return null;
 return v
}
function focusMark(){
 const v=chosen?.priority;
 if(!v||v.hp<=0||cinema)return;
 const [x,y,z]=toScreen(v.x,v.y),r=clamp(z*17*size(v),10,38);
 const Y=y-z*chest(v.k)*figureSize(v);
 for(const s of [-1,1])for(const d of [-1,1]){
  const a=x+r*s,b=Y+r*d;
  line(a,b,a-6*s,b,'#ffdc86',2);line(a,b,a,b-6*d,'#ffdc86',2)
 }
}
function looseWeapon(u){
 if(u.scanLoot>0||!drops.length||![0,1,7,8,18,25,31,33].includes(u.k))return false;
 u.scanLoot=.17;
 let best=22,gun=-1;
 for(let i=0;i<drops.length;i++){
  const a=drops[i],d=Math.hypot(a.x-u.x,a.y-u.y);
  if(d<best&&(biome!==10||!wallBetween(u,a))){gun=i;best=d}
 }
 if(gun<0)return false;
 const found=drops.splice(gun,1)[0];
 u.outfit=u.k;
 if(u.shield)fling(u,'shield');
 fling(u,braceWeapon(u.k)?'spear':'blade');
 u.shield=0;u.k=found.k;u.swing=u.attack=u.reload=u.burstLeft=0;
 u.lunge=null;u.close=false;u.strike=null;u.cd=.55;u.scan=0;
 u.pickup=elapsed+.39;u.actionKind=pose.duck;u.action=.39;
 u.say=1.1;u.line=({4:'Musket!',11:'Rifle!',12:'Machine gun!',14:'Long rifle!'})[u.k];
 logEvent(names[u.outfit]+' #'+u.id+' took a '+({4:'musket',11:'rifle',12:'machine gun',14:'long rifle'})[u.k],u.t);
 if(u===hero){$('attack').textContent='Fire';message(u.line)}
 return true
}
function weaponGlint(x,y,z){
 const t=(elapsed+x*.001+y*.002)%1.9;
 if(t<0||t>.36)return;
 const r=Math.sin(Math.PI*t/.36)*clamp(6*z,3,10);
 line(x-r,y,x+r,y,'#ffd879',1.5);line(x,y-r,x,y+r,'#fffada',1.7)
}
// Movement and cover data are computed independently of camera zoom.
function shellDamage(x,y){
 for(let i=works.length-1;i>=0;i--){
  const w=works[i];if(!w.hp)continue;
  const dy=Math.max(0,Math.abs(y-w.y)-w.len/2);
  if((w.x-x)**2+dy*dy>46**2)continue;
  w.hp-=45;
  particles(w.x,clamp(y,w.y-w.len/2,w.y+w.len/2),14,9,'#dfbf91');
  if(w.hp<=0){
   works.splice(i,1);smoke(w.x,w.y,5,19,5,'#b9956c');
   logEvent('Barricade destroyed',w.t??0)
  }
 }
}
function pressureHit(u,from){
 if(u.hp<=0||u===hero||u.command||u.q.stance===2||u.dug||u.inspired>elapsed||
    u.regroupUntil>elapsed||!coverable(u.k)||disciplined(u.k)||!ranged(u)||
    (!mission&&!wave&&!expedition&&!settings.morale)||!works.length)return;
 if(Math.abs(u.x-from.x)<110||behindCover(u,from))return;
 const cover=safeSpot(u,from);
 if(!cover)return;
 u.shelter=cover;u.dashUntil=elapsed+1.45;u.regroupUntil=elapsed+6;
 u.line='Take cover!';u.say=.73
}
function moveToCover(u){
 const spot=u.shelter;
 if(!spot||u.dashUntil<=elapsed||u.shaken>elapsed)return null;
 const x=spot.x-u.x,y=spot.y-u.y,d=Math.hypot(x,y);
 if(d<6||u.settleAtCover>elapsed){
  if(!(u.settleAtCover>elapsed))u.dashUntil=u.settleAtCover=elapsed+1.8;
  u.cover=true;return [0,0]
 }
 return [x/d,y/d]
}
// Kick a few brass casings out of automatic weapons. They tumble and then settle.
function ejectCase(u){
 if(debris.length>164)return;
 debris.push({what:'case',x:u.x+6*u.face,y:u.y,h:25,vx:-u.face*(22+u.id%13),vy:(u.id%3-1)*18,
  vh:48,angle:0,spin:18,t:u.t,bounce:1,until:elapsed+1.4})
}
function powderSmoke(x,y,h,face){
 const room=Math.min(5,130-clouds.length);
 for(let j=0;j<room;j++){
  const r=12+j*1.6;
  clouds.push({x:x+face*(6+j*4),y:y+Math.sin(j*3.4)*7,h:h+Math.sin(j*7)*5,
   r,drift:face*(27-j*3)+7,age:0,life:.95+j*.21,color:'#ffe9c0',powder:true})
 }
}
function puff(p,x,y,z,t){
 const alpha=.37*(1-t)**1.55,r=p.r*z*(.55+Math.sqrt(t)*1.62);
 const X=x+p.drift*p.age*z,Y=y-z*(p.h+p.age*p.r*1.55);
 if(alpha<.022)return;
 g.globalAlpha=alpha;
 ellipse(X,Y,r,r*.79,'#ded1b9');
 ellipse(X-r*.41,Y-r*.31,.71*r,.69*r,'#fff2d9');
 g.globalAlpha=alpha*.54;
 ellipse(X+r*.36,Y+r*.17,r*.83,.6*r,'#b3ada5')
}
function crewMotion(u,state){
 if(u===hero&&u.heavy&&u.swing>0){
  const lean=Math.sin(Math.PI*u.swing/(windTime[u.k]+.13));
  g.translate(-4*lean,2*lean);g.rotate(-.16*lean)
 }else if(u.followThrough>elapsed){
  const t=(u.followThrough-elapsed)/returnTime[u.k];
  g.translate(6*t,0);g.rotate(.17*t)
 }
 if(u.pickup>elapsed){
  const bend=Math.sin(Math.PI*(u.pickup-elapsed)/.39);
  g.translate(3*bend,2*bend);g.rotate(.36*bend)
 }
 if((u.k===3||u.k===38)&&u.attack>0){
  const t=1-u.attack/returnTime[u.k];
  g.translate(-6*Math.sin(Math.PI*Math.sqrt(clamp(t,0,1))),0)
 }
 if(u.close&&u.attack>0&&u.k!==3&&u.k!==38&&!u.air){
  const f=clamp(u.attack/returnTime[u.k],0,1);
  g.translate(3*f,0);g.rotate(.09*f)
 }
 if(!u.air&&!u.walk&&u.dug&&u.swing>0&&ranged(u)){
  const t=clamp(u.swing/windTime[u.k],0,1);g.translate(0,5*t*t)
 }
}
function minimapBox(){
 if(demo||cinema||!playing||cam.z<=1.19||chosen)return null;
 const w=Math.min(126,W*.22);
 return {w,h:w*.59,x:W-w-12,y:mission?.c.historic&&W<660?53:W>650?12:mission?9:57}
}
function mapJump(x,y){
 const m=minimapBox();
 if(hero||!m||x<m.x||x>m.x+m.w||y<m.y||y>m.y+m.h)return false;
 tracking=false;cam.x=1640*((x-m.x)/m.w-.5);cam.y=940*((y-m.y)/m.h-.5);constrain();updateUI();return true
}
function mapDetails(x,y,w,h){
 const X=a=>x+w*(.5+a/1640),Y=b=>y+h*(.5+b/940);
 for(const a of works)line(X(a.x),Y(a.y-a.len/2),X(a.x),Y(a.y+a.len/2),'#fce0aa8c',1.5);
 const point=mission?.c.point;
 if(point)ellipse(X(point[0]),Y(point[1]),w*point[2]/1640,h*point[2]/940,gold,true);
 const wave=mission?.c.waves?.[mission.next];
 if(wave&&wave[0]-elapsed<5)for(const [side,,,px,py] of wave.slice(1)){
  ellipse(X(px),Y(py),4+Math.sin(7*elapsed)*2,4+Math.sin(7*elapsed)*2,colors[side],true)
 }
}

// Charge while guarding, then release and attack with the same controls.
function powerGuard(u,dt){
 const attack=$('attack');
 if(ranged(u)||mount(u.k)||huge(u.k)||u.k===16){
  attack.classList.remove('primed');
  u.heavy=u.powerUntil=u.guardTime=0;
  return
 }
 u.guardTime=u.block?(u.guardTime||0)+dt:0;
 if(u.block)u.heavy=false;
 if(u.guardTime>=.65)u.powerUntil=elapsed+1;
 const ready=u.powerUntil>elapsed;
 if(ready!==attack.classList.contains('primed')){
  attack.classList.toggle('primed',ready);
  attack.textContent=ready?'Heavy':'Strike';
  if(ready)beep(640,.13)
 }
}
