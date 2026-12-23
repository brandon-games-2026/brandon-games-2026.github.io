// Visual timing uses the battle clock, so a paused fight freezes at contact.
const clashes=[],dust=[], ripples=[];
let rankScale=1;
function figureSize(u){return size(u)*(huge(u.k)||mount(u.k)?1:rankScale)}
let clashCount=0,lastRing=-1,lastThud=-1,accent=-10,lastAccent=-10;
function resetClash(){
 clashes.length=dust.length=ripples.length=0;
 clashCount=0;lastRing=lastThud=-1;accent=lastAccent=-10;
 resetView()
}
function footDust(u,power){
 if(dust.length>=68||u.k===22)return;
 const x=u.x-u.face*6,y=u.y,at=elapsed;
 const dir=1-2*((u.id+Math.floor(u.step))%2);
 dust.push({x,y,at,dir,power,life:.34+power*.11})
}
function groundShock(x,y,power){
 if(ripples.length>12||ripples.some(p=>elapsed-p.at<.16&&(p.x-x)**2+(p.y-y)**2<48**2))return;
 ripples.push({x,y,at:elapsed,power})
}
function drawDust(){
 const light=biome===3?'#dfedff':biome===2?'#b2ae96':biome===4?'#eba567':'#e5ca92';
 for(const f of dust){
  const [x,y,s]=toScreen(f.x,f.y);
  if(x<0||x>W||y<0||y>H)continue;
  const t=clamp((elapsed-f.at)/f.life,0,1),r=s*f.power*(.4+t);
  g.globalAlpha=.39*(1-t);
  for(let j=0;j<3;j++){
   const a=x+(j-1)*7*r+t*f.dir*7*s,b=y-(3+j)*t*r*1.5;
   ellipse(a,b,(5+j)*r,(2+j)*r,light)
  }
 }
 for(const f of ripples){
  const [x,y,s]=toScreen(f.x,f.y),t=clamp((elapsed-f.at)/.44,0,1);
  const r=s*f.power*(.15+.85*Math.sqrt(t));
  g.globalAlpha=.68*(1-t)**2;g.strokeStyle=light;g.lineWidth=Math.max(1,s*(2-t));
  for(let j=0;j<11;j++){
   const a=j*.571;
   g.beginPath();g.ellipse(x,y,r,r*.74,0,a,a+.36);g.stroke();
   const d=r*(1+.18*Math.sin(j*4));
   g.fillStyle=light;g.fillRect(x+d*Math.cos(a),y+d*.74*Math.sin(a),s*(3+t*3),2*s)
  }
 }
 g.globalAlpha=1
}
// Decaying partials give blocks a different sound from a body hit or a shot.
function clang(x,heavy){
 if(!sound||ctx?.state!=='running'||ctx.currentTime<lastRing+(demo?.32:.105))return;
 const now=ctx.currentTime;lastRing=now;
 const freq=(heavy?337:675)+Math.abs((x*31)%176);
 const mix=demo?farField:output,pan=ctx.createStereoPanner?.();
 if(pan){pan.pan.value=clamp((x-cam.x)*cam.z*scale/W*1.5,-.84,.84);pan.connect(mix)}
 for(const ratio of [1,1.48,2.71]){
  const o=ctx.createOscillator(),gain=ctx.createGain();
  o.frequency.value=freq*ratio;
  gain.gain.setValueAtTime((heavy?.038:.023)/ratio,now);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.34/ratio);
  o.connect(gain);gain.connect(pan||mix);o.start(now);o.stop(now+.36)
 }
}
// Plant the front foot on a block and check the attacker's stride. A hard
// running blow can put an unbraced foot soldier down once per recovery window.
function meetLine(u,from,dir,blocked,heavy,rush,damage){
 const fixed=u.dug||u.command==='hold'||u.command==='dig';
 if(blocked){
  if(from.hp>0&&from!==hero&&!from.goal&&!from.air&&!huge(from.k)&&!armor(from.k)){
   from.vx-=dir*(riding(from)?96:rush?57:31);
   from.checked=elapsed+(riding(from)?.4:.25)
  }
  if(u.shield)u.setHeel=elapsed+.32
 }
 if(!rush&&!heavy||Math.abs(u.x-from.x)<Math.abs(u.y-from.y)*.65)return;
 if(!heavy&&!blocked&&damage>=30&&!fixed&&!u.air&&u.hp>0&&!mount(u.k)&&!huge(u.k)&&
    u!==hero&&!u.lunge&&u.action<=0&&!(u.steadyUntil>elapsed)&&
    (from.k===7||from.k===33||from.k===25||from.k===18||from.k===1&&size(u)<1.1)){
  u.flightDir=dir;u.steadyUntil=elapsed+3.6;
  u.felled=elapsed;u.gettingUp=elapsed+.62;u.stun=.51;u.swing=0;u.attack=0;
  u.vx+=dir*39;footDust(u,1.04)
 }
 // The shock travels back through up to two files, losing strength each step.
 // This is a check in their stride, never extra damage or a cancelled attack.
 let prev=u;
 for(let i=1;i<=2;i++){
  let next=null,nearest=47*47;
  const cell=Math.floor(prev.x/52)+64*Math.floor(prev.y/52);
  for(let j=-64;j<=64;j+=64)for(let l=-1;l<=1;l++){
   const group=grid.get(cell+l+j);if(!group)continue;
   for(const a of group){
    const dx=(a.x-prev.x)*dir,dy=a.y-prev.y;
    if(a.t!==u.t||a.hp<=0||a.air||a.crossing||a===hero||dx<10||Math.abs(dy)>22)continue;
    const r=dx*dx+dy*dy*2;
    if(r<nearest){next=a;nearest=r}
   }
  }
  if(!next||next.bumpEnd>elapsed||armor(next.k)||huge(next.k)||mount(next.k))break;
  next.bumpStart=elapsed+i*.075;next.bumpEnd=next.bumpStart+.29;
  next.bumpDir=dir;next.bumpPower=(heavy?1.15:blocked?.72:1)/i;
  prev=next
 }
}
function makeContact(u,from,blocked,heavy,projectile,damage){
 const melee=!projectile&&(!ranged(from)||from.close||from.action>0);
 const direction=Math.sign(u.x-from.x)||-u.face;
 u.recoilDir=direction;
 u.recoil=blocked?.58:heavy?1.25:clamp(damage/35,.35,1);
 u.lastBlock=blocked;
 if(blocked&&projectile&&(from.k===2||from.k===28||from.k===9)&&u.shield)u.arrows=Math.min(2,(u.arrows||0)+1);
 // A running front rank can drive a defender back, without dislodging a held line.
 const rushing=melee&&from.runUp>32&&from!==hero&&!mount(from.k)&&!huge(from.k);
 if(melee)meetLine(u,from,direction,blocked,heavy,rushing,damage);
 if(rushing){
  from.runUp=0;
  if(u.command!=='hold'&&!u.dug&&!armor(u.k)&&!u.air&&u.hp>0){
   const impulse=(blocked?35:77)/size(u);
   u.vx+=direction*impulse;u.vy+=clamp((u.y-from.y)*2,-23,23);
  }
  footDust(from,1.28)
 }
 if(melee){
  let close=0;
  for(const f of clashes)if(f.melee&&elapsed-f.at<.29&&Math.abs(f.x-u.x)<98&&Math.abs(f.y-u.y)<102&&++close>=2)break;
  if((close>=2||heavy||rushing&&blocked)&&elapsed-lastAccent>4.8){
   lastAccent=elapsed;accent=elapsed;
   if(elapsed-lastThud>1){impact(.35,.28,730);lastThud=elapsed}
   groundShock(u.x,u.y,heavy?43:26)
  }
 }
 if(heavy&&!projectile||blocked&&melee)footDust(u,heavy?1.5:.85);
 if(blocked||melee&&u.k!==16&&u.k!==17&&(heavy||rushing||from.strikes%3===1))clang(u.x,heavy);
 if(!blocked&&!melee&&!heavy)return;
 if(clashes.length>=48)return;
 const metal=blocked||armor(u.k)||melee&&!!arms[from.k]&&!from.close&&![16,17,42,46].includes(u.k);
 const x=u.x-direction*(blocked?12:3)*figureSize(u),y=u.y;
 // Give a single prominent glint to each local knot of fighters.
 const strong=metal&&!clashes.some(c=>c.strong&&elapsed-c.at<.12&&(x-c.x)**2+(y-c.y)**2<32**2);
 clashes.push({x,y,melee,metal,strong,blocked,heavy,at:elapsed,dir:direction,h:chest(u.k)*figureSize(u),
  seed:++clashCount,life:heavy?.31:blocked?.245:.19,weight:heavy?1.16:blocked?1:.78})
}
function advanceClashes(){
 for(const group of [dust,ripples,clashes])for(let i=group.length-1;i>=0;i--){
  if(elapsed-group[i].at>=(group[i].life||.44))group.splice(i,1)
 }
}
function drawContacts(){
 for(const f of clashes){
  const [x,base,s]=toScreen(f.x,f.y),y=base-s*f.h;
  if(x<-30||x>W+30||y<-30||y>H+30)continue;
  const t=clamp((elapsed-f.at)/f.life,0,1),z=clamp(s,.68,3.5)*f.weight;
  // At distance, give the brightest part of a block a two-pixel minimum.
  if(f.strong&&t<.54){
   const length=(f.blocked?13:9)*z*(1-t/.54);
   g.globalAlpha=.93*(1-t);
   const tilt=f.dir*(f.blocked?.96:.38);
   line(x-length,y+length*tilt,x+length,y-length*tilt,f.blocked?'#fff3ac':'#ffca57',z*2.1);
   line(x-length*.32,y-length*.75,x+length*.32,y+length*.75,'#fff6cc',z*1.4);
   const core=Math.max(1,z*2);
   g.fillStyle='#fffee5';g.fillRect(x-core,y-core,core*2,core*2)
  }
  g.globalAlpha=(1-t)*.94;
  // A shield sheds sparks back at the attacker. Softer hits follow the blow.
  const count=f.strong?(f.blocked?7:5):2;
  for(let j=0;j<count;j++){
   const a=f.seed*2.3+j*2.39,v=(8+Math.abs(Math.sin(a*4))*17)*z;
   const vx=v*(f.blocked?-f.dir*(.18+Math.abs(Math.cos(a))*.85):Math.cos(a)+f.dir*.52);
   const vy=v*(Math.sin(a)*.81-(f.blocked?.89:.55));
   const X=x+vx*t,Y=y+vy*t+z*13*t*t;
   line(X,Y,X-vx*.14,Y-(vy+z*26*t)*.14,f.metal?(j%2?'#fff7c1':f.blocked?'#ffd45e':'#ffac38'):'#c99d73',Math.max(1,z*1.2))
  }
 }
 g.globalAlpha=1
}
function bodyMotion(u,state){
 const k=u.k;
 if(u.gettingUp>elapsed&&!u.air&&state===pose.rise){
  // Land on a hip, fold the rear leg under the body, then press up to one knee.
  const down=ease((u.gettingUp-elapsed-.12)/.24)*(u.felled!=null&&u.felled>elapsed-.18?ease((elapsed-u.felled)/.18):1);
  g.translate(2*down,-3*down);
  g.rotate(u.flightDir*facing(u)*down*1.27);
  return
 }
 if(!u.air&&u.checked>elapsed){
  const phase=(u.checked-elapsed)/(riding(k)?.4:.25);
  const set=Math.sin(phase*Math.PI);
  g.translate(-3*set,0);g.rotate(-(riding(k)?.26:.105)*set)
 }
 if(!u.air&&u.setHeel>elapsed&&state===pose.guard){
  g.rotate(.14*Math.sin(Math.PI*(u.setHeel-elapsed)/.32))
 }
 if(!u.air&&u.bumpStart<=elapsed&&u.bumpEnd>elapsed&&u.swing<=0&&u.attack<=0){
  const t=(elapsed-u.bumpStart)/.29;
  const pulse=u.bumpPower*Math.sin(Math.PI*t);
  g.translate(u.bumpDir*facing(u)*3*pulse,1.7*pulse);
  g.rotate(u.bumpDir*facing(u)*.17*pulse)
 }
 if(u.hit>0&&!u.air){
  const t=1-clamp(u.hit/.14,0,1);
  const push=(1-ease(t))*(.65+.65*Math.sin(t*3.14));
  const back=u.recoilDir*facing(u)*u.recoil*push;
  if(!mount(k)){
   // Feet stay planted on a blocked hit. The shield and shoulder take it.
   if(u.lastBlock)g.transform(1,0,-.18*back,1-.13*push,0,0);
   else if(u.id%3===1&&!u.swing)g.transform(1,0,.093*back,1-.14*push,0,0);
   else g.rotate(.18*back)
  }
  g.translate((u.lastBlock?1.2:1.8)*back,0)
 }
 if(u.air||k===15||k===22||riding(u))return;
 if(state===pose.jab)g.translate(2,0);
 if(u.attack>0&&!u.close&&!arms[k]&&![pose.flinch,pose.guard].includes(state)){
  const phase=clamp(u.attack/returnTime[k],0,1);
  if(!ranged(u))g.translate((k===16?5:2)*phase,0);
  else if(k===3||k===38)g.rotate(-.085*phase**2)
 }
 if(u.arrows&&u.shield&&state!==pose.bash){
  const dx=state===pose.guard?14:state===pose.hit?2:10;
  for(let j=0;j<u.arrows;j++){
   const y=-20+6*j;
   line(dx,y,dx+14,y-5,ink,2.5);line(dx,y,dx+14,y-5,'#c99858',1);
   g.fillStyle='#eeeece';g.fillRect(dx+12,y-6,3,2)
  }
 }
}
function fallPose(u){
 const t=clamp(u.dead/(u.fallTime||.36),0,1);
 const settle=u.air?0:Math.sin(Math.max(0,t-.77)*Math.PI/.23);
 if(u.k===15){g.rotate(-.09*t);g.scale(1,1-.29*t)}
 else if(mount(u.k)||u.k===16||u.k===42){
  const fold=ease(t/.78);
  g.translate(10*fold,(horse(u.k)?10:u.k===22?17:1)*fold-settle*2);
  g.rotate((horse(u.k)?-.63:u.k===42?.11:-.32)*fold)
 }
 else{
  // Three readable silhouettes: knees buckle, pitch forward, or
  // tumble backwards. A launched body always follows the impulse.
  const mode=u.throw>36?0:u.id%3;
  const r=ease((t-(mode===1?.27:.1))/(mode===1?.51:.68));
  const fold=mode===1?Math.sin(Math.PI*t):0,sign=mode===2?1:-1;
  g.translate(-sign*(mode===2?14:9)*r,3*r+fold*3-Math.sin(r*Math.PI)*(mode===1?1:4)-settle*1.4);
  g.rotate(sign*(r*(1.49+(u.id%5)*.044)-settle*.09)-fold*.18);
  if(mode===1)g.scale(1,1-.23*fold)
 }
 g.globalAlpha=u.air?1:u.rise?.45:1-(.55+(1-rankScale))*clamp((u.dead-.34)*1.8,0,1)
}

// Follow the densest active exchange, with a preference for nearby action so the
// camera doesn't ping-pong between flanks. Normal Follow always shows the HUD.
let cinema=false,view=null;
function resetView(){
 view=null;cinema=false;document.body.classList.remove('cinema')
}
function film(on){
 if(on){
  if(!playing||ended||hero)return;
  cinema=true;tracking=true;chosen=null;view=null;
  document.body.classList.add('cinema');
  $('moviePause').textContent=paused?'Play':'Pause';
  release();updateUI()
 }else{resetView();fit();updateUI()}
}
function shotCenter(){
 const fights=[];
 for(const u of units)if(u.hp>0&&u.target?.hp>0){
  const v=u.target,d=Math.hypot(u.x-v.x,u.y-v.y);
  const intensity=(u.attack>0||u.swing>0||u.hit>0?1.52:1)*(huge(u.k)||u.k===15?1.8:1);
  fights.push({x:(u.x+v.x)*.5,y:(u.y+v.y)*.5,w:intensity/(1+d*d/10000),d})
 }
 if(!fights.length)return;
 let best=null,high=0;
 const step=Math.max(1,Math.ceil(fights.length/38));
 for(let i=0;i<fights.length;i+=step){
  const f=fights[i];let score=0;
  for(const a of fights)score+=a.w/(1+((a.x-f.x)**2+(a.y-f.y)**2)/5800);
  if(view)score*=1+.7/(1+((f.x-view.x)**2+(f.y-view.y)**2)/9300);
  if(score>high){best=f;high=score}
 }
 let sum=0,x=0,y=0,range=0;
 for(const a of fights){
  const w=a.w/(1+((a.x-best.x)**2+(a.y-best.y)**2)/9200)**2;
  x+=a.x*w;y+=a.y*w;range+=a.d*w;sum+=w
 }
 let span=clamp((cinema?112:163)+Math.sqrt(high)*(cinema?10:16)+range/sum*.57,cinema?143:180,cinema?292:405);
 // Keep the adjacent files in frame until the line breaks into smaller fights.
 if(cinema&&fights.length>20){
  const spread=clamp((fights.length-20)/74,0,1);
  const wide=clamp(175+Math.sqrt(fights.length)*22+range/sum*.28,220,540);
  span=blend(span,wide,spread);
  let cx=0,cy=0,total=0;
  for(const a of fights){
   const w=a.w/(1+((a.x-best.x)**2+(a.y-best.y)**2)/95000);
   cx+=a.x*w;cy+=a.y*w;total+=w
  }
  x=blend(x,cx/total*sum,spread*.85);y=blend(y,cy/total*sum,spread*.85)
 }
 if(!cinema)span=clamp(span*.71,128,244);
 view={x:x/sum,y:y/sum-heightAt(x/sum,y/sum)-22,z:clamp(Math.min(H/span,W/(span*1.55))/scale,.68,cinema?4.1:3.6),at:elapsed}
}
function followAction(dt){
 if(!view||elapsed-view.at>.22)shotCenter();
 if(!view)return;
 const dx=view.x-cam.x,dy=view.y-cam.y,d=Math.hypot(dx,dy);
 const pan=Math.min(1-Math.exp(-dt*2.8),dt*184/Math.max(1,d));
 cam.x+=dx*pan;cam.y+=dy*pan;
 cam.z+=(view.z-cam.z)*(1-Math.exp(-dt*1.64))
}
function cinemaSpeed(){
 if(!cinema||rate!==1)return 1;
 const t=elapsed-accent;
 if(t<0||t>.51)return 1;
 return .54+.46*clamp((t-.14)/.37,0,1)
}
