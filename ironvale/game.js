'use strict';
const $=id=>document.getElementById(id), C=$('world'), g=C.getContext('2d'), clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), rand=Math.random;
const colors=['#69e2cd','#fc8266'], cloth=['#226f70','#ae3930'], dark=['#143c47','#6b2224'], ink='#110f10', gold='#f1bb62';
const names=['Guard','Spearman','Archer','Gunner','Musket','Titan'], roles=['Shield & sword','Long reach','Volley fire','Field cannon','Line infantry','Hammer sweep'];
const stats=[[125,48,25,25,.82],[93,52,44,31,1],[65,45,233,22,1.45],[160,23,365,56,4.6],[78,40,262,48,3.6],[1180,34,56,75,2.25]];
let W,H,scale,dpr,cam={x:0,y:0,z:1},units=[],squads=[],history=[],shots=[],fx=[],playing=false,paused=false,chosen=null,hero=null,kind=0,shape=0,count=8,elapsed=0,rate=1,ended=false;
const size=u=>u.k===5?2.05:1;
const forms=['Line','Block','Wedge','Loose'],keys={},pad={x:0,y:0},pointers=new Map();
let sound=true,ctx;
function beep(freq=300,len=.08,vol=.025,type='triangle'){
 if(!sound||!ctx)return;
 let o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.35,ctx.currentTime+len);a.gain.value=vol;a.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);o.connect(a);a.connect(ctx.destination);o.start();o.stop(ctx.currentTime+len)
}
document.addEventListener('pointerdown',e=>{if(!ctx&&window.AudioContext)ctx=new AudioContext();if(ctx?.state==='suspended')ctx.resume();if(e.target.closest('button'))beep(480)},true)
function soundIcon(){$('audio').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="'+(sound?'M15 8Q19 12 15 16M18 4Q26 12 18 20':'M15 9L22 16M22 9L15 16')+'"/></svg>'}
$('audio').onclick=()=>{sound=!sound;soundIcon()};soundIcon()
function controlZoom(){return clamp(Math.min(5,H/(138*size(hero)),W/(174*size(hero)))/scale,.9,5.6)}
function resize(){
 const rotating=W&&H&&(W>H)!==(C.clientWidth>C.clientHeight);
 W=C.clientWidth;H=C.clientHeight;dpr=Math.min(devicePixelRatio,2);C.width=W*dpr;C.height=H*dpr;
 scale=Math.min(W/660,H/395);if(W/H<1)scale=W/606;
 g.setTransform(dpr,0,0,dpr,0,0);if(hero)cam.z=controlZoom();else if(rotating&&!tracking)fit()
}
new ResizeObserver(resize).observe(C);resize();
function fit(){
 tracking=false;$('follow').classList.remove('on');
 let w=258,h=135;
 for(let u of units)if(u.hp>0){
  w=Math.max(w,Math.abs(u.x)+34);h=Math.max(h,Math.abs(u.y)+18*size(u))
 }
 cam={x:0,y:0,z:clamp(Math.min(1.22,W/(w*2.42*scale),H/(h*2.34*scale)),.48,1.22)}
}
function constrain(){cam.x=clamp(cam.x,-410,410);cam.y=clamp(cam.y,-255,255)}
function zoom(z,x=W/2,y=H/2){tracking=false;$('follow').classList.remove('on');let [a,b]=project(x,y);cam.z=clamp(z,.48,5.6);let [c,d]=project(x,y);cam.x+=a-c;cam.y+=b-d;constrain()}
$('plus').onclick=()=>zoom(cam.z*1.35);$('minus').onclick=()=>zoom(cam.z/1.35);$('fit').onclick=fit;
let timer;
function loadPreset(list,map=0){
 change();squads=list;if(map!==biome)terrain(map);reset();fit();save()
}
function host(t,k,x,groups,n,spacing){
 return Array.from({length:groups},(_,i)=>({k,t,x:(t?1:-1)*x,y:(i-(groups-1)/2)*spacing,s:1,n}))
}
$('armies').onclick=()=>modal('CHOOSE ARMIES','<p>Each battle loads a new formation and terrain. Undo restores yours.</p>',[
 ['Matched armies',generator],['Last Beacon',survival],
 ['Shield lines',()=>loadPreset(defaults())],
 ['Steel vs powder',()=>loadPreset([
 ...[0,1,2].flatMap((k,i)=>host(0,k,135+52*i,2,12,124)),
 ...host(1,4,160,2,12,124),...host(1,3,220,1,3,0),...host(1,0,96,1,10,0)],1)],
 ['Titan at dusk',()=>loadPreset([...host(0,5,146,1,1,0),...host(0,4,223,2,5,100),
 ...host(1,0,100,2,12,116),...host(1,1,186,2,8,104),...host(1,2,238,1,6,0)],2)],
 ['Grand melee · 320',()=>loadPreset([0,1].flatMap(t=>[0,0,1,2].flatMap((k,i)=>host(t,k,87+82*i,4,10,112))))],
 ['Skirmish',()=>loadPreset([0,1].flatMap(t=>[0,1,2].map((k,i)=>({k,t,x:(t?1:-1)*(85+i*25),y:i*65-65,n:2,s:3}))))],
 ['Cancel']])
$('map').onclick=()=>{change();terrain((biome+1)%3);updateUI();save()}
function message(t){$('msg').textContent=t;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,1700)}
function defaults(){
 return [0,1].flatMap(t=>[[2,215,-45,8],[1,156,-45,8],[0,95,-45,8],[2,215,65,8],[1,156,65,8],[0,95,65,8]].map(([k,x,y,n])=>({k,x:x*(2*t-1),y,t,n,s:1})))
}
function save(){try{localStorage.setItem('ironvale1',JSON.stringify(squads));localStorage.setItem('ironvaleMap',biome)}catch{}}
try{squads=JSON.parse(localStorage.getItem('ironvale1'))||defaults()}catch{squads=defaults()}
let mapId=0,drops=[];
try{mapId=Number(localStorage.getItem('ironvaleMap'))}catch{}
terrain(biomes[mapId]?mapId:0);
function reset(){
 marks=[];clouds=[];drops=[];shake=0;tracking=false;
 clearTimeout(timer);$('msg').hidden=true;
 units=[];fx=[];shots=[];elapsed=0;ended=false;rate=1;paused=false;chosen=hero=null;
 for(let q of squads){
 q.order=null;let rows=q.s===0?Math.min(q.n,9):q.s===1?Math.ceil(Math.sqrt(q.n*1.5)):q.s===2?q.n:Math.ceil(Math.sqrt(q.n));
 let spread=q.k===5?52:q.s===3?38:q.k===3?36:23;
 for(let j=0;j<q.n;j++){
 let r=j%rows-(rows-1)/2,col=Math.floor(j/rows)-(Math.ceil(q.n/rows)-1)/2;
 let x=q.x+(r%2)*3+Math.sin(j*87+q.x)*4+(q.s===2?(Math.abs(r)-rows/4)*(q.t?1:-1)*19:col*spread*1.22),y=q.y+r*spread+Math.sin(j*49+q.y)*1.5;
 let veteran=q.veterans?.[j];
 units.push({id:units.length+1,kills:0,shield:veteran?.shield??(q.k===0?58:0),stun:0,special:0,scanLoot:0,variant:j%3,lane:y,swing:0,vx:0,vy:0,q,t:q.t,k:q.k,banner:j===0&&q.n>4&&q.k===0,x:clamp(x,q.t?11:-445,q.t?445:-11),y:clamp(y,-268,268),hp:veteran?.hp??stats[q.k][0],face:q.t?-1:1,pace:.81+rand()*.34,cd:rand()*1.3,step:rand()*8,walk:false,hit:0,attack:0,dead:0,target:null,scan:0,say:0,block:false})
 }}
 updateUI()
}
function updateUI(){
 $('map').textContent=biomes[biome]+'  ›';
 $('follow').hidden=!!hero;$('follow').classList.toggle('on',tracking);
 let a=0,b=0;for(let u of units)if(u.hp>0)u.t?b++:a++;
 $('left').textContent=a;$('right').textContent=b;$('balance').style.width=(a+b?a*100/(a+b):50)+'%';$('total').textContent=a+b+' / 320'
 $('clock').textContent=playing?String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0'):'DEPLOY';
 $('battlebar').hidden=!playing;$('side').hidden=playing;$('pause').textContent=paused?'Play':'Pause';$('speed').textContent=rate+'×';
 $('stick').hidden=$('ctrl').hidden=$('leave').hidden=!hero;$('zoom').hidden=!!hero;
 $('cmd').hidden=!chosen||!!hero;
 $('hold').classList.toggle('on',!!chosen?.q.order?.hold);$('charge').classList.toggle('on',!!chosen?.q.order?.charge);
 if(chosen)$('cmdTitle').textContent=intel(chosen);
 if(hero){
  let label=hero.shield?'Bash':hero.k===5?'Stomp':'Kick';
  $('special').textContent=hero.special>0?hero.special.toFixed(1):label;
  $('special').disabled=hero.special>0||paused;
  $('block').textContent=hero.shield?'Block':'Guard'
 }
 $('tip').textContent=!playing?'Tap either side to deploy · Pinch to zoom':hero?names[hero.k]+'  '+Math.ceil(hero.hp)+' HP'+(hero.shield?' · '+Math.ceil(hero.shield)+' shield':''):chosen?'Tap ground to move squad':wave?'Wave '+wave.number+' · Defend Tide':'Tap a soldier to command'
 if(playing&&!ended&&(!a||!b)){ended=true;
 if(wave)return waveResult(a);
 const best=units.slice().sort((x,y)=>y.kills-x.kills)[0];
 let tally=[0,1].map(t=>names.map((name,k)=>{let team=units.filter(u=>u.t===t&&u.q.k===k);return team.length?'<div>'+name+' · '+team.reduce((sum,u)=>sum+u.kills,0)+'</div>':''}).join(''));
 modal(a||b?(a?'Tide':'Ember')+' wins':'Draw','<p>'+Math.max(a,b)+' survivors after '+elapsed.toFixed(1)+' seconds of combat.</p><p><b>Top fighter</b> · '+(best.t?'Ember ':'Tide ')+names[best.k]+' #'+best.id+' · '+best.kills+' kills</p><div class="setup results"><div><b>Tide kills</b>'+tally[0]+'</div><div><b>Ember kills</b>'+tally[1]+'</div></div>',[['Rematch',start],['Deploy',deploy]])}
}
function change(){history.push({list:squads.slice(),map:biome});if(history.length>32)history.shift()}
function place(x,y){
 let n=quantity();
 if(units.length+n>320)return message('320 unit limit')
 if(Math.abs(x)>445||Math.abs(y)>268)return message('Deploy inside the field')
 change();squads.push({k:kind,t:+(x>0),x,y,n,s:shape});reset();save();beep(240)
}
function quantity(){return kind===5?Math.ceil(count/8):kind===3?Math.ceil(count/4):count}
function toolbar(){
 for(let i=0;i<names.length;i++)$('u'+i).classList.toggle('on',kind===i)
 $('amount').textContent=quantity()+(quantity()>1?' units':' unit');
 $('form').textContent=['▥','▦','⋀','⠿'][shape]+'  '+forms[shape]+'  ›'
}
for(let i=0;i<names.length;i++){
 let b=document.createElement('button');b.id='u'+i;b.innerHTML='<canvas width="56" height="56"></canvas><div>'+names[i]+'<small>'+roles[i]+'</small></div>';
 let p=b.firstChild.getContext('2d');p.imageSmoothingEnabled=false;
 let z=i===5?.99:i===1?1.04:1.16;
 p.drawImage(sprite(i,0,-1,0),(i===1||i===3||i===4?17:23)-31*z,54-63*z,92*z,66*z);
 b.onclick=()=>{kind=i;toolbar();message(names[i]+' · '+roles[i])};$('units').append(b)
}
$('form').onclick=()=>{shape=(shape+1)%4;toolbar()}
$('less').onclick=()=>{count=Math.max(1,count-(kind===5?8:kind===3?4:1));toolbar()};$('more').onclick=()=>{count=Math.min(16,count+(kind===5?8:kind===3?4:1));toolbar()}
$('undo').onclick=()=>{if(history.length){let h=history.pop();squads=h.list;if(biome!==h.map)terrain(h.map)}else if(squads.length)squads.pop();reset();fit();save()}
$('clear').onclick=()=>modal('BATTLEFIELD','<p>Clear both armies or restore the opening formation?</p>',[['Cancel'],['Restore',()=>{loadPreset(defaults())}],['Clear',()=>{change();squads=[];reset();save()}]])
function modal(name,html,buttons){
 $('title').textContent=name;$('copy').innerHTML=html;$('choices').replaceChildren();
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('veil').hidden=true;fn?.()};$('choices').append(b)}
 $('choices').lastChild.className='action';$('veil').hidden=false;release()
}
$('help').onclick=()=>modal('FIELD GUIDE','<p><b>Deploy</b> · Pick a unit and formation, then tap left for Tide or right for Ember. Gunners and Titans deploy in smaller teams. Tap the terrain name to change the map. Armies offers presets, equal point budgets and Last Beacon survival. Your layout saves on this device.</p><p><b>Camera</b> · Drag to pan. Pinch or scroll to zoom. The four corners button fits both armies. Follow tracks the front line.</p><p><b>Command</b> · Tap a fighter, then tap ground to move the squad. Hold defends a position. Charge restores pursuit.</p><p><b>Control</b> · Move with the stick or WASD. Hold Strike or Space to attack the nearest enemy. Block or Shift reduces damage. Bash, Kick or Stomp with the upper button. Shields can break. Passing over a dropped musket equips it automatically for melee infantry. Exit unit returns to command.</p>',[['Got it']])
function start(){
 if(![0,1].every(t=>squads.some(q=>q.t===t)))return message('Place units on both sides')
 playing=true;reset();resize();fit();beep(190,.6,.08,'sawtooth')
}
function deploy(){if(wave){squads=wave.saved;if(biome!==wave.map)terrain(wave.map);wave=null}playing=false;reset();resize();fit();release()}
$('start').onclick=start;$('back').onclick=deploy;$('speed').onclick=()=>{rate=rate===1?2:rate===2?3:rate===3?.5:1;updateUI()}
$('pause').onclick=()=>{paused=!paused;updateUI()}
$('deselect').onclick=()=>{chosen=null;updateUI()}
$('hold').onclick=()=>{chosen.q.order={hold:true};message('Hold · Keep position and fire in range');updateUI()}
$('charge').onclick=()=>{chosen.q.order={charge:true};message('Charge!');updateUI()}
$('possess').onclick=()=>{$('msg').hidden=true;hero=chosen;chosen=null;tracking=false;cam={x:hero.x,y:hero.y-16*size(hero),z:controlZoom()};paused=false;rate=1;$('attack').textContent=hero.k===5?'Smash':hero.k>1?'Fire':'Strike';updateUI()}
$('follow').onclick=()=>{if(tracking)fit();else{tracking=true;chosen=null}updateUI()}
$('special').onclick=()=>{
 if(!hero||hero.special>0||paused||ended)return;
 let bash=hero.shield>0,titan=hero.k===5,hits=0;
 for(let a of units){
  if(a.hp<=0||a.t===hero.t||Math.hypot(hero.x-a.x,hero.y-a.y)>(titan?68:bash?40:34))continue;
  if(!titan&&hits>=(bash?3:1))break;
  hero.face=a.x>=hero.x?1:-1;
  hurt(a,titan?43:bash?31:19,hero,true);a.stun=.65;a.swing=0;hits++
 }
 if(hits){
  if(bash){hero.brace=.32;hero.shield=Math.max(0,hero.shield-9)}
  hero.special=titan?4:2.15;hero.attack=.2;impact(.3,.28,820);
  if(titan)blast(hero.x,hero.y,true)
 }else message('Move closer')
 updateUI()
}
function leave(){hero=null;fit();release();updateUI()}
$('leave').onclick=leave;
function tap(x,y){
 if(hero)return;
 if(!playing)return place(x,y);
 const [px,py]=toScreen(x,y);let near=null,best=Infinity;
 for(let u of units)if(u.hp>0){let [X,Y,Z]=toScreen(u.x,u.y),s=Z*size(u),d=Math.hypot(X-px,Y-py-18*s);if(d<Math.max(19,19*s)&&d<best){near=u;best=d}}
 if(near&&near===chosen){$('possess').click();return}
 if(near){tracking=false;chosen=near;beep(500)}
 else if(chosen){
 let group=units.filter(u=>u.q===chosen.q&&u.hp>0)
 group.forEach((u,i)=>{u.goal={x:clamp(x+Math.floor(i/5)*21,-450,450),y:clamp(y+((i%5)-(Math.min(5,group.length)-1)/2)*15,-270,270)}})
 chosen.q.order={x,y};message('Move order issued')
 }
 updateUI()
}
function pointer(e){let r=C.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
let dragged=false;
C.onpointerdown=e=>{C.setPointerCapture(e.pointerId);let p=pointer(e);p.start=p.x;p.top=p.y;pointers.set(e.pointerId,p);dragged=pointers.size>1}
C.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p||hero)return;let v=pointer(e),other=[...pointers.values()].find(a=>a!==p)
 if(other){let d=Math.hypot(other.x-p.x,other.y-p.y);if(d>1)zoom(cam.z*Math.hypot(other.x-v.x,other.y-v.y)/d,(v.x+other.x)/2,(v.y+other.y)/2)}
 else if(dragged||Math.hypot(v.x-p.start,v.y-p.top)>6){dragged=true;tracking=false;$('follow').classList.remove('on');cam.x-=(v.x-p.x)/scale/cam.z;cam.y-=(v.y-p.y)/scale/cam.z/depth();constrain()}
 Object.assign(p,v)
}
C.onpointerup=e=>{let p=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(!dragged&&p)tap(...project(p.x,p.y))}
C.onpointercancel=e=>pointers.delete(e.pointerId)
C.onwheel=e=>{e.preventDefault();let p=pointer(e);zoom(cam.z*Math.exp(-e.deltaY*.001),p.x,p.y)}
function stick(e){let r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.max(34,Math.hypot(x,y));pad.x=x/d;pad.y=y/d;$('nub').style.transform='translate('+pad.x*32+'px,'+pad.y*32+'px)'}
$('stick').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);stick(e)}
$('stick').onpointermove=e=>{if(e.buttons)stick(e)}
$('stick').onlostpointercapture=()=>{pad.x=pad.y=0;$('nub').style.transform=''}
for(let id of ['attack','block']){$(id).onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys[id]=true};$(id).onlostpointercapture=()=>keys[id]=false}
function release(){for(let k in keys)keys[k]=false;$('stick').onlostpointercapture();pointers.clear()}
onkeydown=e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()};onkeyup=e=>keys[e.code]=false;onblur=release;
toolbar();reset();fit()
let noiseBuffer,quietUntil=0;
function impact(volume,len,frequency){
 if(!sound||!ctx||ctx.currentTime<quietUntil)return;
 quietUntil=ctx.currentTime+.045;
 if(!noiseBuffer){
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  let data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*rand()-1
 }
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
 src.buffer=noiseBuffer;filter.type='lowpass';filter.frequency.setValueAtTime(frequency,now);
 filter.frequency.exponentialRampToValueAtTime(100,now+len);
 gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+len);
 src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();src.stop(now+len)
}
function particles(x,y,h,n,col,power=1){
 for(let i=0;i<n&&fx.length<560;i++)fx.push({x,y,h,vx:(rand()-.5)*133*power,vy:(rand()-.5)*65,vh:rand()*86*power,life:.19+rand()*.31,col,size:1+rand()*2.7})
}
function smoke(x,y,h,r,n,color){
 for(let i=0;i<n&&clouds.length<130;i++){
  let a=rand()*6.28;
  clouds.push({x:x+Math.cos(a)*r*.35,y,h:h+Math.sin(a)*r*.34,r:r*(.55+rand()*.65),drift:rand()*22+6,age:0,life:.55+rand()*.83,color})
 }
}
function mark(x,y,blast=false){
 if(marks.length>450)marks.shift();
 marks.push({x,y,blast,angle:rand()*6.28})
}
function blast(x,y,hammer){
 mark(x,y,true);particles(x,y,2,19,hammer?'#caad78':'#ffb748',1.5);
 smoke(x,y,6,21,6,hammer?'#c3ac89':'#5b5146');
 shake=Math.max(shake,hammer?3:5);impact(.55,.65,1450);beep(90,.36,.085)
}
function hurt(u,damage,from,heavy=false){
 if(u.hp<=0)return;
 let guarded=u.block||(u.shield>0&&rand()<.35&&Math.sign(from.x-u.x)===u.face);
 let power=guarded?(u.shield?.18:.55):1;
 if(guarded&&u.shield>0){
  u.shield=Math.max(0,u.shield-damage*.72);
  if(u.shield===0){u.say=.8;u.line='Shield lost!';particles(u.x,u.y,20,10,gold)}
 }
 let dir=Math.atan2(u.y-from.y,u.x-from.x),force=power*(heavy?226:36)/size(u);
 u.hp-=damage*power;u.hit=.13;u.vx+=Math.cos(dir)*force;u.vy+=Math.sin(dir)*force;
 if(guarded)u.brace=.19;
 particles(u.x,u.y,19*size(u),guarded?5:7,guarded?'#ffe78d':'#a23029');
 if(u.hp<=0){
  from.kills++;
  if(u.k===4)drops.push({x:u.x,y:u.y});
  u.dead=.001;u.say=0;u.face=from.x>u.x?1:-1;u.throw=heavy?94:damage>37?50:22;
  mark(u.x,u.y);
  if(hero===u){hero=null;release();fit();message('Unit fallen · Tap another fighter')}
  if(chosen===u)chosen=units.find(a=>a.hp>0&&a.q===u.q)||null;
 }
}
function nearest(u){
 let best=Infinity,v=null;
 for(let a of units){
  if(a.hp<=0||a.t===u.t)continue;
  let dx=u.x-a.x,dy=u.y-a.y,d=dx*dx+dy*dy;
  if(d>best)continue;
  if(u!==hero&&u.k<2&&d>900)d+=Math.min(6000,(a.y-u.lane)**2*.45)+a.pursuers*325;
  if(d<best){best=d;v=a}
 }
 return v
}
function fire(u,v,d){
 let cannon=u.k===3,bow=u.k===2,st=stats[u.k],dmg=st[3]*(.82+rand()*.4)*(hero===u?1.6:1);
 u.cd=st[4]*(.89+rand()*.22)*(hero===u?.65:1);u.attack=u.k===5?.49:.27;
 if(cannon||bow||u.k===4){
  let duration=Math.max(.1,d/(cannon?348:bow?270:740));
  let lead=duration*(bow?.68:.53);
  shots.push({x:u.x+(cannon?30:bow?12:24)*u.face,y:u.y,h:cannon?16:26,tx:v.x+rand()*10-5+v.mx*lead,ty:v.y+v.my*lead,th:15*size(v),t:0,duration,u,dmg,cannon,bow})
  if(!bow){
   let x=u.x+(cannon?30:25)*u.face,h=cannon?16:26;
   particles(x,u.y,h,cannon?15:6,'#ffcf75',.7);
   smoke(x,u.y,h,cannon?21:11,cannon?6:3,'#ffeac4');
   impact(cannon?.42:.2,cannon?.54:.23,3200);beep(cannon?98:177,.21,cannon?.07:.023,'sawtooth')
  }else if(rand()<.1||hero===u)beep(630,.12,.012)
 }else if(u.k===5){
  let x=u.x+u.face*38,y=u.y+clamp(v.y-u.y,-32,32);
  for(let a of units)if(a.hp>0&&a.t!==u.t&&Math.hypot(x-a.x,y-a.y)<62)hurt(a,dmg,u,true);
  blast(x,y,true)
 }else{
  hurt(v,dmg,u);
  if(rand()<.18||hero===u){impact(.11,.12,3650);beep(350+rand()*420,.09,.035)}
 }
}
// Neighbouring grid cells bound the cost of separating dense front ranks.
const grid=new Map();
function separate(dt){
 grid.clear();
 for(let u of units){
  if(u.hp<=0)continue;
  let cell=Math.floor(u.x/44)+64*Math.floor(u.y/44);
  for(let j=-64;j<=64;j+=64)for(let i=-1;i<=1;i++){
   let group=grid.get(cell+i+j);if(!group)continue;
   for(let a of group){
    let dx=u.x-a.x,dy=(u.y-a.y)*.94;
    let dist=dx*dx+dy*dy,min=(u.t===a.t?9:10.4)*(size(u)+size(a));
    if(dist>=min*min)continue;
    if(!dist){dx=.1;dist=.01}
    let f=(min/Math.sqrt(dist)-1)*Math.min(.48,dt*16);
    let mu=size(u)*(u.q.order?.hold?6:1),ma=size(a)*(a.q.order?.hold?6:1);
    let weight=2*ma/(mu+ma);
    u.x+=dx*f*weight;u.y+=dy*f*weight;a.x-=dx*f*(2-weight);a.y-=dy*f*(2-weight)
   }
  }
  if(!grid.has(cell))grid.set(cell,[]);
  grid.get(cell).push(u)
 }
 for(let u of units){u.x=clamp(u.x,-460,460);u.y=clamp(u.y,-280,280)}
}
function simulate(dt){
 elapsed+=dt;shake=Math.max(0,shake-dt*17);
 for(let u of units){u.pursuers=0;u.mx??=0;u.my??=0}
 for(let u of units)if(u.hp>0&&u.target)u.target.pursuers++;
 for(let u of units){
  u.x+=dt*u.vx;u.y+=dt*u.vy;u.vx*=Math.exp(-8*dt);u.vy*=Math.exp(-8*dt);
  if(u.hp<=0){u.dead+=dt;if(u.dead<.35)u.x-=u.face*dt*u.throw;continue}
  u.special-=dt;u.stun-=dt;u.scanLoot-=dt;
  if(u.k<2&&u.scanLoot<=0&&drops.length){
   u.scanLoot=.18;
   let gun=drops.findIndex(a=>Math.hypot(a.x-u.x,a.y-u.y)<24);
   if(gun!==-1){
    drops.splice(gun,1);u.k=4;u.shield=0;u.cd=.4;u.swing=0;u.say=1.2;u.line='Got a musket!';
    if(u===hero){$('attack').textContent='Fire';message('Musket equipped')}
   }
  }
  u.cd-=dt;u.attack-=dt;u.hit-=dt;u.scan-=dt;u.say-=dt;u.block=false;u.brace=(u.brace||0)-dt;
  if(u.stun>0){u.walk=false;u.mx=u.my=0;continue}
  if(u.scan<=0||!u.target||u.target.hp<=0){u.target=nearest(u);u.scan=u===hero?.04:.15+rand()*.17}
  let v=u.target;if(!v)continue;
  let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||.001,st=stats[u.k],mx=0,my=0,speed=st[1]*u.pace*.84,order=u.q.order,canAttack=d<st[2]+(size(v)-1)*11,attack=true;
  u.waiting=!order&&u.q.stance===1&&elapsed<6&&d>Math.max(st[2],118)&&u.hp===stats[u.k][0];
  u.flanking=!order&&u.q.stance===2&&u.k<2&&elapsed<5&&Math.abs(u.x)>42&&d>65;
  if(u===hero){
   mx=pad.x+(keys.KeyD?1:0)-(keys.KeyA?1:0);my=pad.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
   u.block=keys.block||keys.ShiftLeft;speed*=u.block?.57:1.55;attack=(keys.attack||keys.Space)&&!u.block;
  }else if(order&&!order.hold&&u.goal){
   let ax=u.goal.x-u.x,ay=u.goal.y-u.y,dist=Math.hypot(ax,ay);
   if(dist>5){mx=ax/dist;my=ay/dist}else u.goal=null
  }else if(u.waiting){
   mx=my=0
  }else if(u.flanking){
   mx=u.t?-.91:.91;my=clamp(((u.lane<0?-1:1)*156-u.y)/68,-1,1)
  }else if((!order||order.charge)&&!canAttack){
   mx=dx/d;my=dy/d;
   if(u.k<2&&d<78&&v.pursuers>2){
    my+=((u.y-v.y)||u.lane||1)>0?.76:-.76;
    mx*=.74
   }
  }
  if(u.block)u.swing=0;
  if(u.swing>0){
   u.swing-=dt;
   if(u.swing<=0){
    if(d<st[2]+14*size(v))fire(u,v,d);
    else u.cd=.08
   }
  }else if(canAttack&&attack&&u.cd<=0)u.swing=[.16,.14,.32,.19,.22,.58][u.k];
  if(canAttack&&attack||Math.abs(mx)<.05)u.face=dx>=0?1:-1;else u.face=Math.sign(mx);
  let norm=Math.max(1,Math.hypot(mx,my));u.walk=!!(mx||my);
  if(biome===1&&u.x<-264)speed*=.62;
  if(u.walk){
   let next=u.step+dt*speed*.36/size(u);
   if(Math.floor(next/4)!==Math.floor(u.step/4)&&rand()<.13&&clouds.length<45)smoke(u.x,u.y,1,4,1,'#bda781');
   u.step=next%8
  }
  if(u.say<0&&rand()<dt*.024&&d<135){u.line=(u.k===0?'Brace!|Push!':u.k===1?'Forward!|Charge!':u.k===5?'Stand back!|Crush!':'Fire!|Loose!').split('|')[rand()<.5?0:1];u.say=1.05}
  u.mx=speed*mx/norm;u.my=speed*my/norm;
  u.x+=dt*u.mx;u.y+=dt*u.my
 }
 separate(dt);
 shots=shots.filter(s=>{
  s.t+=dt/s.duration;if(s.t<1)return true;
  let nearestHit=null,best=Infinity;
  for(let a of units)if(a.t!==s.u.t&&a.hp>0){
   let d=Math.hypot(a.x-s.tx,a.y-s.ty);
   if(s.cannon){if(d<46)hurt(a,s.dmg,s.u,true)}
   else if(d<17*size(a)&&d<best){best=d;nearestHit=a}
  }
  if(nearestHit)hurt(nearestHit,s.dmg,s.u);
  if(s.cannon)blast(s.tx,s.ty,false);
  return false
 });
 fx=fx.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;p.vh-=339*dt;p.life-=dt;return p.life>0&&p.h>0});
 clouds=clouds.filter(p=>(p.age+=dt)<p.life);
 if(hero){cam.x=hero.x;cam.y=hero.y-16*size(hero)}
 if(Math.floor(elapsed*8)!==Math.floor((elapsed-dt)*8))updateUI()
}
function followAction(dt){
 let w=0,x=0,y=0;
 for(let u of units)if(u.hp>0&&u.target?.hp>0){
  let n=1/(500+((u.x-u.target.x)**2+(u.y-u.target.y)**2));
  x+=n*(u.x+u.target.x)*.5;y+=n*(u.y+u.target.y)*.5;w+=n
 }
 if(!w)return;
 let a=1-Math.exp(-dt*2.7);
 cam.x+=(x/w-cam.x)*a;cam.y+=(y/w-16-cam.y)*a;
 cam.z+=(Math.min(3.9,H/190/scale,W/250/scale)-cam.z)*a
}

function ellipse(x,y,w,h,color,outline=false){g.beginPath();g.ellipse(x,y,w,h,0,0,7);if(outline){g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}}
function line(x,y,X,Y,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function bubble(text,x,y,col,fill){
 g.font='15px pixel,monospace';g.textAlign='center';let w=g.measureText(text).width+18;g.fillStyle=ink;g.fillRect(x-w/2-1,y-18,w+2,25);g.fillStyle=fill;g.fillRect(x-w/2,y-17,w,23);g.fillStyle=col;g.fillText(text,x,y)
}
function banner(u,time){
 line(-6,-13,-6,-57,ink,2);line(-6,-13,-6,-57,'#94613c',1);
 g.fillStyle=gold;g.fillRect(-7,-58,3,3);
 for(let j=0;j<17;j++){
  let top=-54+Math.round(1.3*Math.sin(j*.25+time*.004));
  let tall=j>11?12-Math.round((j-11)*.8):12;
  g.fillStyle=ink;g.fillRect(-7-j,top-1,1,tall+2);
  g.fillStyle=cloth[u.t];g.fillRect(-7-j,top,1,tall);
  g.fillStyle=gold;g.fillRect(-7-j,top,1,1);
  if(j>3&&j<11)g.fillRect(-7-j,top+3+Math.abs(j-7),1,2)
 }
}
function fighter(u,time){
 const [x,y,z]=toScreen(u.x,u.y),s=z*size(u);
 if(s<=0||x<-60*s||x>W+60*s||y<-16*s||y>H+64*s)return;
 g.save();g.translate(x,y);g.scale(u.face*s,s);
 if(!u.dead){
  if(hero===u||chosen?.q===u.q){g.lineWidth=1.4;ellipse(0,0,15,5,hero===u||chosen===u?'#ffea9c':colors[u.t],true)}
  if(u.banner)banner(u,time);
  if(u===hero){g.fillStyle='#ffe380';for(let i=0;i<5;i++)g.fillRect(-5+i,-54+i,10-2*i,1)}
  if(u.hit>0){g.rotate(-.12);g.translate(-2,0)}
  if(u.attack>0&&(u.k<2||u.k===5))g.translate(Math.sin(u.attack*8)*2,0);
 }else{
  let r=Math.min(1,u.dead*3.2);g.translate(15*r,-Math.sin(r*Math.PI)*(u.throw*.16));g.rotate(-r*1.56);g.globalAlpha=.75
 }
 let pose=u.dead?0:u.block||u.brace>0?2:u.swing>0?3:u.attack>(u.k===5?.21:.11)?1:u.attack>0?4:0;
 if(pose===1&&(u.k===0||u.k===5)){
  g.strokeStyle='#ffedb770';g.lineWidth=2;
  g.beginPath();g.arc(5,-25,23,-1.3,u.k===5?.78:.1);g.stroke()
 }
 g.drawImage(sprite(u.k,u.t,u.walk&&!u.dead?Math.floor(u.step):-1,pose,u.variant,u.k===0&&!u.shield),-31,-63);
 g.restore();
 if(u.hp>0&&(u===hero||u===chosen)){
  g.fillStyle=ink;g.fillRect(x-12*s,y-47*s,24*s,4*s);g.fillStyle=colors[u.t];g.fillRect(x-11*s,y-46*s,22*s*u.hp/stats[u.k][0],2*s)
 }
}
function effects(){
 for(let s of shots){
  let t=s.t,h=s.h+(s.th-s.h)*t+(s.cannon?9:s.bow?37:0)*4*t*(1-t);
  let [x,y,z]=toScreen(s.x+(s.tx-s.x)*t,s.y+(s.ty-s.y)*t);
  if(z<=0)continue;
  y-=h*z;
  if(!s.bow&&s.duration*t<.11){
   let [X,Y,Z]=toScreen(s.x,s.y);
   glow(X,Y-s.h*Z,Z*(s.cannon?42:22),'#ffaf29ea');
   ellipse(X,Y-s.h*Z,6*Z,3*Z,'#fff8cf')
  }
  if(s.cannon)ellipse(x,y,3*z,2*z,ink);
  else {
   let a=Math.atan2((s.ty-s.y)*depth()+s.h-s.th-(s.bow?148:0)*(1-2*t),s.tx-s.x),r=(s.bow?14:22)*z;
   line(x,y,x-r*Math.cos(a),y-r*Math.sin(a),s.bow?'#3e2917':'#ffbd5a',z);
   g.fillStyle='#faf2cd';g.fillRect(x,y,2*z,2*z)
  }
 }
 for(let p of fx){
  let [x,y,z]=toScreen(p.x,p.y);
  g.fillStyle=p.col;g.fillRect(x,y-p.h*z,p.size*z,p.size*z)
 }
 for(let p of clouds){
  let [x,y,z]=toScreen(p.x,p.y),t=p.age/p.life;
  if(z<=0||x<-65*z||x>W+65*z)continue;
  g.globalAlpha=.77*(1-t)**1.6;
  glow(x+p.age*p.drift*z,y-(p.h+p.age*p.r*1.5)*z,p.r*z*(.84+t*1.64),p.color+'fc')
 }
 g.globalAlpha=1
}
function deployment(){
 g.setLineDash([5,6]);
 for(let [x,y,X,Y] of [[0,-268,0,268],[-445,-268,445,-268],[-445,268,445,268],[-445,-268,-445,268],[445,-268,445,268]]){
  let [a,b]=toScreen(x,y),[c,d]=toScreen(X,Y);line(a,b,c,d,'#ffe8ae9a',1.3)
 }
 g.setLineDash([]);
 for(let t of [0,1]){
  let list=units.filter(u=>u.t===t),y=Math.min(-126,...list.map(u=>u.y-68*size(u))),[X,Y]=toScreen(t?165:-165,y);
  if(Y<41&&H<430||cam.z>1.4)continue;
  g.fillStyle='#101511cc';g.fillRect(X-36,Y-16,72,22);g.fillStyle=colors[t];g.font='15px pixel,monospace';g.textAlign='center';g.fillText(t?'EMBER':'TIDE',X,Y)
 }
}
function draw(time){
 if(tracking&&!hero)followAction(Math.min(.06,(time-(draw.prev||time))*.001));
 draw.prev=time;
 let z=cam.z*scale;
 g.save();
 if(shake&&!paused)g.translate(Math.cos(time*.18)*shake,Math.sin(time*.23)*shake*.6);
 drawGround();
 for(let p of props)if(p.y<0)drawProp(p,time);
 for(let m of marks){
  let [x,y,s]=toScreen(m.x,m.y);
  if(s<=0||x<-30*s||x>W+30*s||y<-20*s||y>H+20*s)continue;
  if(m.blast){ellipse(x,y,22*s,14*s,'#3a251762');ellipse(x,y,15*s,10*s,'#251b1b80')}
  else{
   ellipse(x,y,12*s,5*s,'#661515ac');g.fillStyle='#751922aa';
   for(let j=0;j<9;j++)g.fillRect(x+Math.cos(j*13+m.angle)*s*j*2,y+Math.sin(j*5+m.angle)*s*j,4*s,3*s)
  }
 }
 for(let drop of drops){
  let [x,y,z]=toScreen(drop.x,drop.y);
  line(x-12*z,y+3*z,x+11*z,y-3*z,ink,4*z);line(x-11*z,y+3*z,x+10*z,y-3*z,'#e6bb77',1.7*z)
 }
 if(!playing)deployment();
 if(chosen?.q.order&&!chosen.q.order.hold){
  for(let u of units)if(u.q===chosen.q&&u.hp>0&&u.goal){
   let [x,y]=toScreen(u.x,u.y),[X,Y,S]=toScreen(u.goal.x,u.goal.y);
   line(x,y,X,Y,colors[chosen.t]+'bd',1.5);ellipse(X,Y,6*S,4*S,colors[chosen.t],true)
  }
 }
 let queue=units.slice().sort((a,b)=>(a.hp<=0?0:1)-(b.hp<=0?0:1)||a.y-b.y);
 if(hero){queue.splice(queue.indexOf(hero),1);queue.push(hero)}
 for(let u of queue)if(u.hp>0){
  let [x,y,s]=toScreen(u.x,u.y);s*=size(u);
  if(s<=0||x<-30*s||x>W+30*s||y<-10*s||y>H+30*s)continue;
  g.beginPath();g.ellipse(x+5*s,y+1*s,16*s,4*s,.18,0,7);g.fillStyle='#19151352';g.fill();
  ellipse(x,y,8*s,2.8*s,'#17131668')
 }
 for(let u of queue)fighter(u,time);
 effects();
 for(let p of props)if(p.y>=0){
  if(p.k!=='stone'&&Math.abs(p.x-cam.x)<W/z&&units.some(u=>u.hp>0&&Math.abs(p.x-u.x)<45*p.size&&p.y-u.y>-24&&p.y-u.y<125*p.size))g.globalAlpha=.21;
  drawProp(p,time);g.globalAlpha=1
 }
 let haze=g.createLinearGradient(0,0,0,H*.56);
 haze.addColorStop(0,['#f5daa75c','#ffe5c383','#80b5e653'][biome]);haze.addColorStop(1,'#bfbba800');
 g.fillStyle=haze;g.fillRect(0,0,W,H);
 let shade=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.22,W/2,H/2,Math.hypot(W,H)*.58);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#0b1113bc');g.fillStyle=shade;g.fillRect(0,0,W,H);
 if(biome===2){
  g.fillStyle='#b5fcff99';
  for(let i=0;i<55;i++)g.fillRect((i*173.6+time*.016)%W,(i*43.2+Math.sin(i+time*.002)*9+H)%H,2,2)
 }
 let bubbles=[];
 for(let u of queue)if(!paused&&u.say>0&&u.hp>0&&(!hero||Math.abs(u.x-hero.x)>42)){
  let [x,y,s]=toScreen(u.x,u.y);y-=49*s*size(u);
  if(x<40||x>W-40||y<33||y>H-20||bubbles.some(p=>Math.abs(p.x-x)<108&&Math.abs(p.y-y)<32))continue;
  bubbles.push({x,y});bubble(u.line,x,y,'#502b23','#f9edd5');if(bubbles.length===3)break
 }
 g.restore();
 if(playing&&cam.z>1.25&&!chosen){
  const w=Math.min(126,W*.22),h=w*.59,x=W-w-12,y=W>650?12:105;
  g.fillStyle='#121a15ce';g.fillRect(x,y,w,h);g.strokeStyle='#c79555';g.lineWidth=1;g.strokeRect(x,y,w,h)
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  for(let u of units)if(u.hp>0){g.fillStyle=colors[u.t];g.fillRect(x+w*(.5+u.x/940),y+h*(.5+u.y/570),2,2)}
  g.strokeStyle='#fff2c4ab';g.strokeRect(x+w*(.5+(cam.x-W/2/z)/940),y+h*(.5+(cam.y-H/2/z/depth())/570),W*w/z/940,H*h/z/depth()/570);g.restore()
 }
 if(hero&&(hero.cd>0||hero.swing>0)){
  let progress=hero.swing>0?0:1-clamp(hero.cd/(stats[hero.k][4]*.7),0,1);g.fillStyle='#1b1e19';g.fillRect(W/2-55,H-11,110,5);
  g.fillStyle=gold;g.fillRect(W/2-55,H-11,110*progress,4)
 }
}

let last=performance.now();
function loop(now){
 let dt=Math.min(.08,(now-last)/1000)*rate;last=now;
 if(playing&&!paused&&!ended&&$('veil').hidden)while(dt>.00001&&!ended){let step=Math.min(1/48,dt);simulate(step);dt-=step}
 draw(now);requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
