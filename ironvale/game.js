'use strict';
const $=id=>document.getElementById(id), C=$('world'), g=C.getContext('2d'), clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), rand=Math.random;
const colors=['#69e2cd','#fc8266'], cloth=['#226f70','#ae3930'], dark=['#143c47','#6b2224'], ink='#110f10', gold='#f1bb62';
const names=['Guard','Spearman','Archer','Gunner','Musketeer'], roles=['Shield & sword','Long reach','Volley fire','Field cannon','Line infantry'];
const stats=[[125,48,25,25,.82],[93,52,44,31,1],[65,45,233,22,1.45],[160,23,365,56,4.6],[78,40,262,48,3.6]];
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
let seed=23;function rng(){seed=seed*16807%2147483647;return seed/2147483647}
const cache=new Map();
function sprite(k,t,frame,pose,aim=0){
 const key=[k,t,frame,pose,aim].join();if(cache.has(key))return cache.get(key);
 let c=canvas(84,52),p=c.getContext('2d');cache.set(key,c);p.translate(30,47)
 function box(x,y,w,h,color){p.fillStyle=color;p.fillRect(Math.round(x),Math.round(y),w,h)}
 function stroke(x,y,X,Y,w,color){let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=n;i++)box(x+(X-x)*i/n-(w>>1),y+(Y-y)*i/n-(w>>1),w,w,color)}
 function limb(x,y,X,Y,w,col){stroke(x,y,X,Y,w+2,ink);stroke(x,y,X,Y,w,col)}
 const skin='#d4976b', iron='#a4a6a8',shirt=cloth[t],shade=dark[t],boot='#49332b',strike=pose===1,guard=pose===2;
 const walk=frame<0?0:Math.sin(frame*Math.PI/4), lean=strike?3:guard?-1:1,h=-18+(frame<0?0:Math.round(Math.abs(walk)*1.6))+(guard?2:0);
 function leg(f){
 let foot=f*(4+walk*4),lift=frame<0?0:Math.round(4*Math.max(0,-f*Math.cos(frame*Math.PI/4))),knee=foot*.5+3+lift*.7;
 limb(0,h+1,knee,-10-lift*.5,4,k>=3?'#d8d1b1':f===1?skin:'#9a674c');limb(knee,-10-lift*.5,foot,-3-lift,3,k>=3?'#c3beaa':f===1?skin:'#9a674c');
 box(foot-2,-5-lift,5,5,ink);box(foot-2,-3-lift,8,3,ink);box(foot-1,-4-lift,3,3,boot);box(foot+2,-2-lift,3,1,boot)
 }
 leg(-1);leg(1);
 limb(0,h-2,lean,h-10,6,k>1?shirt:iron);
 if(k<2)for(let j=0;j<3;j++){box(lean-3,h-10+j*3,6,1,'#ece1d1');box(lean-3,h-9+j*3,6,1,'#686b70')}
 box(-5,h-2,10,5,ink);box(-4,h,8,2,shirt);box(1,h-2,2,2,gold);
 let x=lean+1,y=h-18;
 box(x-4,y+1,8,7,ink);box(x-3,y+1,6,6,skin);box(x+1,y+3,2,3,'#edb88a');box(x+2,y+3,1,1,ink);
 if(k>=3){box(x-5,y-4,9,7,ink);box(x-4,y-3,7,4,shade);box(x,y-2,2,2,gold);box(x+2,y+1,4,2,ink)}
 else{box(x-4,y-1,8,5,ink);box(x-2,y-2,5,2,ink);box(x-5,y+1,10,3,ink);box(x-4,y+2,2,5,ink);box(x-3,y,6,3,k===2?shirt:iron);box(x-2,y-1,4,2,k===2?shirt:iron);box(x-2,y,2,2,k===2?colors[t]:'#fff3d9');box(x-3,y+3,1,4,'#686465');box(x-4,y+2,8,1,k===2?shade:'#626468')}
 let a=lean,b=h-9;
 function arm(ex,ey,dx,dy){limb(a,b,ex,ey,3,skin);limb(ex,ey,dx,dy,3,skin);stroke(a,b,ex,ey,3,skin);box(a-2,b-2,5,4,shirt);box(a-2,b-2,5,1,colors[t])}
 if(k===0){
 let xx=strike?17:8,yy=b+(strike?0:5)
 arm(a+5,b+3,xx,yy);limb(xx,yy,xx+(strike?13:8),yy-(strike?1:9),2,'#e5e1ce');limb(xx-2,yy-2,xx+2,yy+2,1,gold);
 let sx=guard?12:strike?3:9,sy=b-(guard?6:2);arm(3,b+4,sx,b+3);
 box(sx-4,sy,10,18,ink);box(sx-3,sy+1,8,16,gold);box(sx-2,sy+2,6,14,shade);box(sx-2,sy+2,5,13,shirt);box(sx-2,sy+3,5,1,colors[t]);box(sx-2,sy+14,5,1,colors[t]);
 stroke(sx+2,sy+5,sx-1,sy+9,1,'#ffe998');stroke(sx-1,sy+9,sx+2,sy+9,1,gold);stroke(sx+2,sy+9,sx,sy+13,1,gold)
 }else if(k===1){
 let u=strike?8:0, tip=b+(strike?0:-5)+aim;
 arm(6,b+1,10+u,b+2);limb(-10+u,b+6,30+u,tip,1,'#ad7c4a');limb(30+u,tip,35+u,tip-1,2,'#d3d5cd');arm(0,b+6,6+u,b+3);
 }else if(k===2){
 box(-7,b-4,4,11,ink);box(-6,b-3,2,9,boot);arm(7,b,13,b);let pull=strike?0:9;
 stroke(10,b-10,pull,b,1,'#f4dba9');stroke(10,b+10,pull,b,1,'#f4dba9');
 limb(10,b-10,15,b,1,'#c28b50');limb(15,b,10,b+10,1,'#c28b50');arm(-3,b+3,pull,b);if(strike)limb(0,b,21,b,1,'#dad4b6')
 }else if(k===4){
 stroke(a-3,b-2,a+2,b+6,1,'#fff1ce');
 let recoil=strike?-3:0;
 arm(9,b+3,14+recoil,b);
 limb(-2,b+1,14+recoil,b-1,2,'#784930');limb(14+recoil,b-1,27+recoil,b-1,1,iron);
 arm(0,b+5,6+recoil,b)
 }else{
 arm(5,b+6,10,b+7);limb(2,-3,18,-10,3,boot);limb(8,-12,30,-16,6,'#424345');stroke(7,-14,30,-18,1,'#888789');box(28,-21,4,10,ink);box(29,-20,2,8,'#575858');
 for(let i=0;i<3;i++){p.fillStyle=[ink,'#bd9256','#563c26'][i];p.beginPath();p.arc(14,-8,8-i*1.7,0,7);p.fill()}
 for(let i=0;i<6;i++)stroke(14,-8,Math.round(14+5*Math.cos(i*1.047)),Math.round(-8+5*Math.sin(i*1.047)),1,gold);
 box(12,-10,4,4,ink)
 }
 return c
}
const land=canvas(2048,1536),L=land.getContext('2d');
function terrain(){
 let a=canvas(1024,768),p=a.getContext('2d'),im=p.createImageData(1024,768),d=im.data,ns=Float32Array.from({length:65536},rng);
 function noise(x,y){let i=(x|0)+256*(y|0),u=x%1,v=y%1;i&=32767;return (ns[i]*(1-u)+ns[i+1]*u)*(1-v)+(ns[i+256]*(1-u)+ns[i+257]*u)*v}
 for(let y=0,i=0;y<768;y++)for(let x=0;x<1024;x++){
 let n=noise(x/77,y/57)*.52+noise(x/26,y/18)*.29+noise(x/7,y/4)*.13+noise(x/3,y/2)*.06;
 let road=Math.abs(x-516-27*Math.sin(y*.013)-13*Math.cos(y*.024)+9*noise(x/15,y/14));
 let dirt=clamp((n-.58)*5,0,.9)+clamp((29-road)/17,0,1)*.76;dirt=Math.min(1,dirt)
 let r=15*(rng()-.5)+24*(noise(x/4,y/3)-.5)+90*n
 d[i++]=28+r+dirt*58;d[i++]=49+r+dirt*14;d[i++]=23+r*.69+dirt*13;d[i++]=255}
 p.putImageData(im,0,0);L.drawImage(a,0,0,2048,1536);
 for(let i=0;i<3850;i++){
 let x=rng()*2048|0,y=rng()*1536|0,c=rng();
 L.fillStyle='#24271a55';L.fillRect(x-3,y,7,2);
 for(let j=0;j<3;j++){let h=2+(rng()*4|0),X=x+j*3-3;L.fillStyle=['#6a753d','#959755','#9e9b62','#555d32'][rng()*4|0];L.fillRect(X,y-h,2,h);if(c<.075){L.fillStyle=c<.04?'#b2a2cb':'#d9c47c';L.fillRect(X,y-h,3,2)}}
 }
 function polygon(x,y,w,points,col){L.fillStyle=col;L.beginPath();for(let [u,v] of points)L.lineTo(x+w*u,y+w*v);L.fill()}
 for(let i=0;i<63;i++){
 let x=rng()*2048,y=rng()*1536;
 if(Math.abs(x-1024)<510&&Math.abs(y-768)<280)continue;
 for(let j=0;j<3;j++){let w=7+rng()*34;x+=w*.72;y+=rng()*14-7;
 polygon(x,y,w,[[-1,.13],[-.65,-.25],[.33,-.2],[.52,.12]],'#1f251c77')
 polygon(x,y,w,[[-.63,0],[-.42,-.56],[.22,-.69],[.54,-.34],[.44,.08],[-.2,.16]],'#43413a')
 polygon(x,y,w,[[-.63,0],[-.42,-.56],[.22,-.69],[.05,-.32]],'#777466')
 polygon(x,y,w,[[.05,-.32],[.22,-.69],[.54,-.34],[.44,.08]],'#55534d')}
 }
}
terrain();
let W,H,scale,dpr,cam={x:0,y:0,z:1},units=[],squads=[],history=[],shots=[],fx=[],playing=false,paused=false,chosen=null,hero=null,kind=0,shape=0,count=8,elapsed=0,rate=1,ended=false;
const forms=['Line','Block','Wedge','Loose'],keys={},pad={x:0,y:0},pointers=new Map();
let sound=true,ctx;
function beep(freq=300,len=.08,vol=.025,type='triangle'){
 if(!sound||!ctx)return;
 let o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.35,ctx.currentTime+len);a.gain.value=vol;a.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);o.connect(a);a.connect(ctx.destination);o.start();o.stop(ctx.currentTime+len)
}
document.addEventListener('pointerdown',e=>{if(!ctx&&window.AudioContext)ctx=new AudioContext();if(ctx?.state==='suspended')ctx.resume();if(e.target.closest('button'))beep(480)},true)
function soundIcon(){$('audio').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="'+(sound?'M15 8Q19 12 15 16M18 4Q26 12 18 20':'M15 9L22 16M22 9L15 16')+'"/></svg>'}
$('audio').onclick=()=>{sound=!sound;soundIcon()};soundIcon()
function resize(){
 W=C.clientWidth;H=C.clientHeight;dpr=Math.min(devicePixelRatio,2);C.width=W*dpr;C.height=H*dpr;
 scale=Math.min(W/685,H/392);if(W/H<1)scale=W/593;
 g.setTransform(dpr,0,0,dpr,0,0)
}
new ResizeObserver(resize).observe(C);resize();
function fit(){cam={x:0,y:0,z:1}}
function depth(){return Math.min(1.62,1+(cam.z-1)*.32)}
function project(x,y){return [(x-W/2)/scale/cam.z+cam.x,(y-H/2)/scale/cam.z/depth()+cam.y]}
function constrain(){cam.x=clamp(cam.x,-410,410);cam.y=clamp(cam.y,-255,255)}
function zoom(z,x=W/2,y=H/2){let [a,b]=project(x,y);cam.z=clamp(z,.7,5.6);let [c,d]=project(x,y);cam.x+=a-c;cam.y+=b-d;constrain()}
$('plus').onclick=()=>zoom(cam.z*1.35);$('minus').onclick=()=>zoom(cam.z/1.35);$('fit').onclick=fit;
let timer;
function loadPreset(list){
 change();squads=list;reset();fit();save()
}
$('armies').onclick=()=>modal('CHOOSE ARMIES','<p>Pick a battle to set up. Use Undo to return to your previous deployment.</p>',[
 ['Shield lines',()=>loadPreset(defaults())],
 ['Steel vs powder',()=>loadPreset([
 ...[0,1,2].flatMap((k,i)=>[-59,60].map(y=>({k,t:0,x:-135-52*i,y,s:1,n:12}))),
 ...[-75,75].map(y=>({k:4,t:1,x:160,y,n:12,s:1})),
 {k:3,t:1,x:217,y:0,n:3,s:0},{k:0,t:1,x:96,y:0,n:10,s:1}])],
 ['Skirmish',()=>loadPreset([0,1].flatMap(t=>[0,1,2].map((k,i)=>({k,t,x:(t?1:-1)*(85+i*25),y:i*65-65,n:2,s:3}))))],
 ['Cancel']])

function message(t){$('msg').textContent=t;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,1700)}
function defaults(){
 return [0,1].flatMap(t=>[[2,215,-45,8],[1,156,-45,8],[0,95,-45,8],[2,215,65,8],[1,156,65,8],[0,95,65,8]].map(([k,x,y,n])=>({k,x:x*(2*t-1),y,t,n,s:1})))
}
function save(){try{localStorage.setItem('ironvale1',JSON.stringify(squads))}catch{}}
try{squads=JSON.parse(localStorage.getItem('ironvale1'))||defaults()}catch{squads=defaults()}
function reset(){
 clearTimeout(timer);$('msg').hidden=true;
 units=[];fx=[];shots=[];elapsed=0;ended=false;rate=1;paused=false;chosen=hero=null;
 for(let q of squads){
 q.order=null;let rows=q.s===0?Math.min(q.n,9):q.s===1?Math.ceil(Math.sqrt(q.n*1.5)):q.s===2?q.n:Math.ceil(Math.sqrt(q.n));
 let spread=q.s===3?38:q.k===3?35:24;
 for(let j=0;j<q.n;j++){
 let r=j%rows-(rows-1)/2,col=Math.floor(j/rows)-(Math.ceil(q.n/rows)-1)/2;
 let x=q.x+(r%2)*2+(q.s===2?(Math.abs(r)-rows/4)*(q.t?1:-1)*19:col*spread*1.22),y=q.y+r*spread;
 units.push({q,t:q.t,k:q.k,banner:j===0&&q.n>4&&q.k===0,x:clamp(x,q.t?11:-445,q.t?445:-11),y:clamp(y,-268,268),hp:stats[q.k][0],face:q.t?-1:1,pace:.81+rand()*.34,cd:rand()*1.3,step:rand()*8,walk:false,hit:0,attack:0,dead:0,target:null,scan:0,say:0,block:false})
 }}
 updateUI()
}
function updateUI(){
 let a=0,b=0;for(let u of units)if(u.hp>0)u.t?b++:a++;
 $('left').textContent=a;$('right').textContent=b;$('balance').style.width=(a+b?a*100/(a+b):50)+'%';$('total').textContent=a+b+' / 320'
 $('clock').textContent=playing?String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0'):'DEPLOY';
 $('battlebar').hidden=!playing;$('side').hidden=playing;$('pause').textContent=paused?'Play':'Pause';$('speed').textContent=rate+'×';
 $('stick').hidden=$('ctrl').hidden=$('leave').hidden=!hero;$('zoom').hidden=!!hero;
 $('cmd').hidden=!chosen||!!hero;
 if(chosen)$('cmdTitle').textContent=names[chosen.k]+' × '+units.filter(u=>u.q===chosen.q&&u.hp>0).length;
 $('tip').textContent=!playing?'Tap either side to deploy · Pinch to zoom':hero?names[hero.k]+'  '+Math.ceil(hero.hp)+' HP':chosen?'Tap ground to move squad':'Tap a soldier to command'
 if(playing&&!ended&&(!a||!b)){ended=true;modal(a||b?(a?'Tide':'Ember')+' wins':'Draw','<p>'+Math.max(a,b)+' survivors after '+elapsed.toFixed(1)+' seconds of combat.</p>',[['Rematch',start],['Deploy',deploy]])}
}
function change(){history.push(squads.slice());if(history.length>32)history.shift()}
function place(x,y){
 let n=kind===3?Math.max(1,Math.ceil(count/4)):count;
 if(units.length+n>320)return message('320 unit limit')
 if(Math.abs(x)>445||Math.abs(y)>268)return message('Deploy inside the field')
 change();squads.push({k:kind,t:+(x>0),x,y,n,s:shape});reset();save();beep(240)
}
function toolbar(){
 for(let i=0;i<4;i++)$('u'+i).classList.toggle('on',kind===i||kind===4&&i===2)
 $('amount').textContent=(kind===3?Math.ceil(count/4):count)+' units';
 $('form').textContent=['▥','▦','⋀','⠿'][shape]+'  '+forms[shape]+'  ›'
}
for(let i=0;i<4;i++){
 let b=document.createElement('button');b.id='u'+i;b.innerHTML='<canvas width="56" height="56"></canvas><div>'+names[i]+'<small>'+roles[i]+'</small></div>';
 let p=b.firstChild.getContext('2d');p.imageSmoothingEnabled=false;p.drawImage(sprite(i,0,-1,0),i===1?-27:i===3?-23:-19,-4,98,61);b.onclick=()=>{
 if(i===2&&(kind===2||kind===4)){
 kind=kind===2?4:2;p.clearRect(0,0,56,56);p.drawImage(sprite(kind,0,-1,0),-21,-4,98,61);
 b.lastChild.innerHTML=(kind===4?'Musket':'Archer')+'<small>'+roles[kind]+'</small>'
 }else kind=i===2&&b.textContent.startsWith('Musket')?4:i;
 toolbar();message(kind===2?'Tap Archer again for muskets':kind===4?'Tap Musket again for archers':'Tap to place '+(i===3?Math.ceil(count/4):count)+' units')};$('units').append(b)
}
$('form').onclick=()=>{shape=(shape+1)%4;toolbar()}
$('less').onclick=()=>{count=Math.max(1,count-1);toolbar()};$('more').onclick=()=>{count=Math.min(16,count+1);toolbar()}
$('undo').onclick=()=>{if(history.length)squads=history.pop();else if(squads.length)squads.pop();reset();save()}
$('clear').onclick=()=>modal('BATTLEFIELD','<p>Clear both armies or restore the opening formation?</p>',[['Cancel'],['Restore',()=>{change();squads=defaults();reset();fit();save()}],['Clear',()=>{change();squads=[];reset();save()}]])
function modal(name,html,buttons){
 $('title').textContent=name;$('copy').innerHTML=html;$('choices').replaceChildren();
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('veil').hidden=true;fn?.()};$('choices').append(b)}
 $('choices').lastChild.className='action';$('veil').hidden=false;release()
}
$('help').onclick=()=>modal('FIELD GUIDE','<p><b>Deploy</b> · Pick a unit and formation, then tap left for Tide or right for Ember. Gunners deploy in smaller teams. Tap the selected Archer again for muskets. Armies loads preset battles. Your layout saves on this device.</p><p><b>Camera</b> · Drag to pan. Pinch or scroll to zoom. The four corners button resets the view.</p><p><b>Command</b> · Tap a fighter, then tap ground to move the squad. Hold defends a position. Charge restores pursuit.</p><p><b>Control</b> · Move with the stick or WASD. Hold Strike or Space to attack the nearest enemy. Block or Shift reduces damage. Exit unit returns to command.</p>',[['Got it']])
function start(){
 if(![0,1].every(t=>squads.some(q=>q.t===t)))return message('Place units on both sides')
 playing=true;reset();resize();fit();beep(190,.6,.08,'sawtooth')
}
function deploy(){playing=false;reset();resize();fit();release()}
$('start').onclick=start;$('back').onclick=deploy;$('speed').onclick=()=>{rate=rate===1?2:rate===2?.5:1;updateUI()}
$('pause').onclick=()=>{paused=!paused;updateUI()}
$('deselect').onclick=()=>{chosen=null;updateUI()}
$('hold').onclick=()=>{chosen.q.order={hold:true};message('Holding position');updateUI()}
$('charge').onclick=()=>{chosen.q.order=null;message('Charge!');updateUI()}
$('possess').onclick=()=>{$('msg').hidden=true;hero=chosen;chosen=null;cam={x:hero.x,y:hero.y-10,z:clamp(Math.min(5,H/108)/scale,1.45,5.6)};paused=false;rate=1;$('attack').textContent=hero.k>1?'Fire':'Strike';updateUI()}
function leave(){hero=null;fit();release();updateUI()}
$('leave').onclick=leave;
function tap(x,y){
 if(hero)return;
 if(!playing)return place(x,y);
 let near=null,best=Math.max(14,20/scale/cam.z);
 for(let u of units)if(u.hp>0){let d=Math.hypot(u.x-x,(u.y-y)*depth()-15);if(d<best){near=u;best=d}}
 if(near&&near===chosen){$('possess').click();return}
 if(near){chosen=near;beep(500)}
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
 else if(dragged||Math.hypot(v.x-p.start,v.y-p.top)>6){dragged=true;cam.x-=(v.x-p.x)/scale/cam.z;cam.y-=(v.y-p.y)/scale/cam.z/depth();constrain()}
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
toolbar();reset()
function particles(x,y,n,col,power=1){
 for(let i=0;i<n;i++)fx.push({x,y,vx:(rand()-.5)*90*power,vy:-rand()*80*power,life:.18+rand()*.24,col,size:1+rand()*3})
}
function hurt(u,damage,from){
 if(u.hp<=0)return;
 let guarded=u.block||(u.k===0&&rand()<.33&&Math.sign(from.x-u.x)===u.face);
 u.hp-=damage*(guarded?.24:1);u.hit=.13;
 u.x+=Math.sign(u.x-from.x)*(guarded?1:3);
 particles(u.x,u.y-19/depth(),guarded?4:6,guarded?'#ffd372':'#9f3529')
 if(u.hp<=0){u.dead=.001;u.say=0;u.face=from.x>u.x?1:-1;u.throw=damage>37?72:22;
 if(hero===u){hero=null;release();fit();message('Unit fallen · Tap another fighter')}
 if(chosen===u)chosen=units.find(a=>a.hp>0&&a.q===u.q)||null;
 }
}
function nearest(u){
 let best=Infinity,v=null;
 for(let a of units){if(a.hp<=0||a.t===u.t)continue;let d=(u.x-a.x)**2+1.6*(u.y-a.y)**2;if(d<best){best=d;v=a}}
 return v
}
function fire(u,v,d){
 let cannon=u.k===3,bow=u.k===2,st=stats[u.k],dmg=st[3]*(.82+rand()*.4)*(hero===u?1.8:1);
 u.cd=st[4]*(.89+rand()*.22)*(hero===u?.63:1);u.attack=.32;
 if(cannon||bow||u.k===4){
 let duration=Math.max(.15,d/(cannon?310:bow?236:740));
 shots.push({x:u.x+(cannon?30:bow?12:24)*u.face,y:u.y-(cannon?16:26),tx:v.x+rand()*10-5,ty:v.y-16,t:0,duration,u,dmg,cannon})
 if(cannon){particles(u.x+30*u.face,u.y-15/depth(),18,'#ead7ab',1.4);beep(100,.42,.09,'sawtooth')}
 else if(!bow){particles(u.x+25*u.face,u.y-26/depth(),8,'#ddd9c8',.6);beep(168,.12,.03,'sawtooth')}
 else if(rand()<.12||hero===u)beep(630,.12,.012)
 }else{
 hurt(v,dmg,u)
 if(rand()<.16||hero===u)beep(300+rand()*360,.074,.022,'square')
 }
}
function simulate(dt){
 elapsed+=dt;
 for(let u of units){
 if(u.hp<=0){u.dead+=dt;if(u.dead<.4)u.x-=u.face*dt*u.throw;continue}
 u.cd-=dt;u.attack-=dt;u.hit-=dt;u.scan-=dt;u.say-=dt;u.block=false;
 if(elapsed<.06&&u.k===0&&rand()<.6){u.y+=(rand()-.5)*6;u.x+=(rand()-.5)*6}
 if(u.scan<=0||!u.target||u.target.hp<=0){u.target=nearest(u);u.scan=u===hero?.04:.15+rand()*.17}
 let v=u.target;if(!v)continue;
 let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy),st=stats[u.k],mx=0,my=0,speed=st[1]*u.pace*.78,order=u.q.order,canAttack=d<st[2],attack=true;
 if(u===hero){
 mx=pad.x+(keys.KeyD?1:0)-(keys.KeyA?1:0);my=pad.y+(keys.KeyS?1:0)-(keys.KeyW?1:0)
 u.block=keys.block||keys.ShiftLeft;speed*=u.block?.57:1.55;attack=(keys.attack||keys.Space)&&!u.block;
 }else if(order&&!order.hold&&u.goal){
 let ax=u.goal.x-u.x,ay=u.goal.y-u.y,dist=Math.hypot(ax,ay)
 if(dist>5){mx=ax/dist;my=ay/dist}else u.goal=null
 }else if(!order&&!canAttack){mx=dx/d;my=dy/d+Math.sin(u.pace*105+elapsed*2)*.16}
 if(canAttack&&attack&&u.cd<=0)fire(u,v,d)
 if(canAttack&&attack||Math.abs(mx)<.05)u.face=dx>0?1:-1;else u.face=Math.sign(mx)
 let norm=Math.max(1,Math.hypot(mx,my));u.walk=!!(mx||my);if(u.walk)u.step=(u.step+dt*speed*.32)%8;
 if(u.say<0&&rand()<dt*.022&&d<135){u.line=(u.k===0?'Brace!|Push!':u.k===1?'Forward!|Charge!':'Fire!|Loose!').split('|')[rand()<.5?0:1];u.say=1.1}
 u.x+=dt*speed*mx/norm;u.y+=dt*speed*my/norm
 }
 for(let i=0;i<units.length;i++){
 let u=units[i];if(u.hp<=0)continue
 for(let j=i+1;j<units.length;j++){
 let a=units[j],dx=u.x-a.x;if(a.hp<=0||Math.abs(dx)>25)continue;
 let dy=(u.y-a.y)*1.3,dist=dx*dx+dy*dy,min=u.t===a.t?20:22;
 if(dist>=min*min)continue;if(!dist){dx=.1;dist=.01}
 let f=(min/Math.sqrt(dist)-1)*Math.min(.48,dt*15);
 u.x+=dx*f;u.y+=dy*f;a.x-=dx*f;a.y-=dy*f
 }
 u.x=clamp(u.x,-460,460);u.y=clamp(u.y,-280,280)
 }
 shots=shots.filter(s=>{
 s.t+=dt/s.duration;if(s.t<1)return true
 for(let a of units)if(a.t!==s.u.t&&a.hp>0&&Math.hypot(a.x-s.tx,a.y-16-s.ty)<(s.cannon?44:17)){hurt(a,s.dmg,s.u);if(!s.cannon)break}
 if(s.cannon){particles(s.tx,s.ty,22,'#fab652',1.6);beep(82,.28,.06)}
 return false
 })
 fx=fx.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=286*dt;p.life-=dt;return p.life>0})
 if(hero){cam.x=hero.x;cam.y=hero.y-10}
 if(Math.floor(elapsed*8)!==Math.floor((elapsed-dt)*8))updateUI()
}
function ellipse(x,y,w,h,color,outline=false){g.beginPath();g.ellipse(x,y,w,h,0,0,7);if(outline){g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}}
function line(x,y,X,Y,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function bubble(text,x,y,col,fill){
 g.font='15px pixel,monospace';g.textAlign='center';let w=g.measureText(text).width+18;g.fillStyle=ink;g.fillRect(x-w/2-1,y-18,w+2,25);g.fillStyle=fill;g.fillRect(x-w/2,y-17,w,23);g.fillStyle=col;g.fillText(text,x,y)
}
function draw(time){
 let z=cam.z*scale,dep=depth();
 g.save();g.translate(W/2-cam.x*z,H/2-cam.y*z*dep);g.scale(z,z*dep);
 g.fillStyle='#465235';g.fillRect(-2200,-2000,4400,4000);g.imageSmoothingEnabled=true;
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)g.drawImage(land,-768+1536*x,-576+1152*y,1536,1152);
 if(!playing){
 g.setLineDash([6,7]);g.lineWidth=1.5;g.strokeStyle='#fce8b055';g.strokeRect(-445,-268,890,536);
 line(0,-268,0,268,'#ffe8ae99',1.4);g.setLineDash([]);
 for(let t of [0,1]){
 let x=(t?1:-1)*160;
 g.save();g.translate(x,-147);
 g.fillStyle='#101511aa';g.fillRect(-45,-16,90,22);g.fillStyle=colors[t];g.font='15px pixel,monospace';g.textAlign='center';g.fillText(t?'EMBER':'TIDE',0,0);g.restore()
 }
 }
 let queue=units.slice().sort((a,b)=>(a.hp<=0?0:1)-(b.hp<=0?0:1)||a.y-b.y);
 if(chosen&&chosen.q.order&&!chosen.q.order.hold){
 let q=chosen.q.order;
 for(let u of units)if(u.q===chosen.q&&u.hp>0&&u.goal){
 line(u.x,u.y,u.goal.x,u.goal.y,colors[chosen.t]+'9c',1.5);ellipse(u.goal.x,u.goal.y,6,4,colors[chosen.t],true)
 }
 }
 g.imageSmoothingEnabled=false;
 if(hero){queue.splice(queue.indexOf(hero),1);queue.push(hero)}
 for(let u of queue){
 let x=u.x,y=u.y;
 if(Math.abs(x-cam.x)>W/2/z+64||Math.abs(y-cam.y)>H/2/z+50)continue;
 if(u.dead){ellipse(x,y,14,4,'#47151394')}
 else{
 ellipse(x-2,y,12,3,'#14130e66');
 if(hero===u||chosen?.q===u.q){g.lineWidth=1.4;ellipse(x,y,14,5,hero===u||chosen===u?'#ffea9c':colors[u.t],true)}
 }
 g.save();g.translate(x,y);g.scale(u.face,1/dep);
 if(u.banner&&!u.dead){
 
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
 if(u===hero){g.fillStyle='#ffe380';for(let i=0;i<5;i++)g.fillRect(-5+i,-55+i,10-2*i,1)}
 if(u.hit>0&&!u.dead)g.rotate(-.12);
 if(u.attack>0&&u.k<2)g.translate(Math.sin(u.attack*9)*2,0);
 if(u.dead){let r=Math.min(1,u.dead*3.6);g.translate(16*r,-Math.sin(r*3.14)*(u.throw*.16));g.rotate(-r*1.56);g.globalAlpha=.71}
 if(u.hit>0&&u.hp>0)g.translate(-2,0)
 g.drawImage(sprite(u.k,u.t,u.walk?Math.floor(u.step):-1,u.block?2:u.attack>.12?1:0,u.k===1&&playing?Math.round((u.pace-1)*31):0),-30,-47);
 g.restore();
 if(u.hp>0&&(u===hero||u===chosen)){g.save();g.translate(x,y);g.scale(1,1/dep);
 g.fillStyle=ink;g.fillRect(-12,-46,24,4);g.fillStyle=colors[u.t];g.fillRect(-11,-45,22*u.hp/stats[u.k][0],2);g.restore()
 }
 }
 for(let s of shots){let x=s.x+(s.tx-s.x)*s.t,y=s.y+(s.ty-s.y)*s.t+(1-1/dep)*(20-4*s.t)-(s.cannon?8:s.u.k===4?0:34)*4*s.t*(1-s.t);if(s.cannon){
 if(s.t<.23){let glow=g.createRadialGradient(s.x,s.y+16*(1-1/dep),0,s.x,s.y+16*(1-1/dep),38);glow.addColorStop(0,'#fff9cd');glow.addColorStop(.2,'#ffad43aa');glow.addColorStop(1,'#ffa24400');g.fillStyle=glow;g.fillRect(s.x-40,s.y-40,80,95)}
 ellipse(x,y,3,2,ink)
 }else if(s.u.k===4)ellipse(x,y,1,1,gold);else{let a=Math.atan2(s.ty-s.y-136*(1-2*s.t),s.tx-s.x);line(x,y,x-12*Math.cos(a),y-12*Math.sin(a),'#382515',.8);g.fillStyle='#faf2cd';g.fillRect(x,y,2,2)}}
 for(let p of fx){g.fillStyle=p.col;g.fillRect(p.x,p.y,p.size,p.size)}
 for(let u of queue)if(u.say>0&&u.hp>0&&(!hero||Math.abs(u.x-hero.x)>42)){g.save();g.translate(u.x,u.y);let sc=Math.min(1,1.5/z);g.scale(sc,sc/dep);bubble(u.line,0,-54,'#502b23','#f9edd5');g.restore()}
 g.restore();
 let shade=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,Math.hypot(W,H)*.54);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#0c0e0ba8');g.fillStyle=shade;g.fillRect(0,0,W,H);
 if(playing&&cam.z>1.25&&!chosen){
 const w=Math.min(126,W*.22),h=w*.59,x=W-w-12,y=W>650?12:105;
 g.fillStyle='#121a15ce';g.fillRect(x,y,w,h);g.strokeStyle='#c79555';g.lineWidth=1;g.strokeRect(x,y,w,h)
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 for(let u of units)if(u.hp>0){g.fillStyle=colors[u.t];g.fillRect(x+w*(.5+u.x/940),y+h*(.5+u.y/570),2,2)}
 g.strokeStyle='#fff2c4ab';g.strokeRect(x+w*(.5+(cam.x-W/2/z)/940),y+h*(.5+(cam.y-H/2/z/dep)/570),W*w/z/940,H*h/z/dep/570);g.restore()
 }
 if(hero&&hero.cd>0){
 let progress=1-clamp(hero.cd/(stats[hero.k][4]*.7),0,1);g.fillStyle='#1b1e19';g.fillRect(W/2-55,H-11,110,5);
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
