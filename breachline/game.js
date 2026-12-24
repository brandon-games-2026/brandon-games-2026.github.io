const bg=terrain()
const kinds={
 bow:['Autocannon',70,'Fast volleys • picks off stragglers',123],
 bomb:['Mortar',100,'Explosive shells • breaks clusters',134],
 arc:['Tesla coil',115,'Chain lightning • slows survivors',115]
}
const talents=[
 ['bow','AP rounds','+15% turret damage'],
 ['coin','Supply drop','+30 starting credits'],
 ['heart','Fortify','+50 base health'],
 ['ice','Rapid support','15% faster support recharge'],
 ['fire','High explosives','+10% blast radius'],
 ['gem','Optics','+6% tower range']
]
let meta={skills:[0,0,0,0,0,0],gems:0,best:0,mute:false}
try{Object.assign(meta,JSON.parse(localStorage.getItem('breachline1')))}catch{}
function save(){try{localStorage.setItem('breachline1',JSON.stringify(meta))}catch{}}
const skill=meta.skills, sounds=[0,1,2,3].map(i=>new Audio(i+'.mp3')),lastSound=[-500,-500,-500,-500]
// Decode the bundled effects on a user gesture for Safari audio playback.
let mixer,clips=[]
function enableAudio(){
 try{
 if(!mixer){
 mixer=new AudioContext()
 sounds.forEach(async(a,i)=>{
 try{clips[i]=await mixer.decodeAudioData(await (await fetch(a.src)).arrayBuffer())}catch{}
 })
 }
 if(mixer.state!=='running')mixer.resume().catch(()=>{})
 }catch{}
}
document.addEventListener('click',enableAudio,true)
function play(i){
 if(meta.mute||performance.now()-lastSound[i]<[100,130,400,210][i])return
 lastSound[i]=performance.now()
 const volume=[.66,.23,.6,.38][i]
 if(clips[i]&&mixer.state==='running'){
 let source=mixer.createBufferSource(),gain=mixer.createGain()
 source.buffer=clips[i];gain.gain.value=volume;source.connect(gain);gain.connect(mixer.destination);source.start()
 }else{
 let a=sounds[i];a.volume=volume;a.currentTime=0;a.play().catch(()=>{})
 }
}
let strike=null,marks=[];
let units=[],towers=[],effects=[],wave,hp,gold,kills,total,waiting,clock,freeze,cd,mode,aim,selected=-1,rate=1,modal='',spawnTime,earned,serial=0,waveKills
const waves=[2650,3100,3800,4550,5500,6600,7900,9400,11200,13500]
const panel=document.querySelector('article')
function init(){
 units=[];towers=sites.map(([x,y],i)=>i===1?{x,y,type:"bow",level:1,timer:0,angle:0,paid:0}:null);effects=[];wave=1;hp=150+skill[2]*50;gold=175+skill[1]*30
 kills=earned=0;rate=1;prepare();closePanel()
}
function create(x,y,t){
 let hp=[1,1,3.5,145][t]*(1+.185*(wave-1))
 units.push({x,y,lane:x,previous:9999,check:serial%60,repath:0,t,vx:0,vy:0,speed:([27,46,23,19][t]+wave*1.15)*(.86+Math.random()*.28),id:serial++,r:[1.64,1.59,1.86,3.4][t],inv:[1,1,.55,.14][t],hp,max:hp,flash:0,chill:0})
}
function row(n,y){
 for(let i=0;i<n;i++){
 let r=Math.random(),t=wave>=3&&r<.025*wave?2:wave>=2&&r<.32?1:0
 if(wave%5===0&&waiting===Math.floor(total*.36))t=3
 create(81+(i+.5)*258/n+(Math.random()-.5)*1.5,y+Math.random()*2,t)
 waiting--
 }
}
function prepare(){
 strike=null;marks=[];effects=[];mode='ready';clock=freeze=spawnTime=waveKills=0;cd={fire:0,ice:0};aim='';total=waiting=waves[wave-1]
 units=[]
 for(let j=0;j<35;j++){
 let y=5+j*3.32
 for(let x=79-j*.25;x<348+j*.25;x+=3.51){
 let u=x+Math.random()*1.6,v=y+Math.random()*1.8
 if(waiting<=240||mask[index(u,v)]<2||v>95+16*Math.sin(u*.046)+11*Math.sin(u*.09)+Math.random()*9||Math.random()<.055)continue
 create(u,v,wave>1&&Math.random()<.19?1:0);waiting--
 }
 }
 towers.forEach(t=>{if(t)t.timer=0})
 ui()
}
function ui(){
 $('hp').textContent=hp;$('gold').textContent=gold;$('gems').textContent=meta.gems
 $('speed').textContent=rate+'×'
 $('wave').firstElementChild.textContent='Wave '+wave+' / 10'
 $('meter').style.setProperty('--p',100*(1-(units.length+waiting)/total)+'%')
 $('start').className=mode==='ready'?'':'active'
 $('start').innerHTML=mode==='ready'?'<span>Start wave</span><small>'+(wave%5===0?'BOSS • ':'')+total+' HOSTILES</small>':'<span>'+ (waiting+units.length)+'</span><small>REMAINING</small>'
 $('tips').hidden=!aim&&(wave!==1||mode!=='ready'||towers.filter(Boolean).length>2)
 $('tips').innerHTML=aim?'Tap target or Airstrike to cancel':'Tap <strong>+</strong> to build'
 $('forge').className=talents.some((t,i)=>canLearn(i))?'selected':''
 for(let k of ['fire','ice']){
 let b=$(k);b.className=aim===k?'selected':''
 b.lastChild.nodeValue=cd[k]>0?Math.ceil(cd[k])+'s':k==='fire'?'Airstrike':'Cryo'
 b.disabled=cd[k]>0||mode==='end'
 }
}
function show(type,title,html){
 modal=type;$('shade').hidden=false
 panel.innerHTML='<h2>'+title+'</h2>'+html
 panel.scrollTop=0;icons()
}
function closePanel(){modal='';$('shade').hidden=true;selected=-1;ui()}
function btn(label,action,cls='',disabled=false){
 return '<button '+(disabled?'disabled ':'')+'class="'+cls+'" data-action="'+action+'">'+label+'</button>'
}
const pic=t=>'<i data-art="'+t+'"></i>'
const option=(img,name,note,price,action,off=false,money='coin')=>btn(pic(img)+'<span class="desc">'+name+'<small>'+note+'</small></span><span class="price">'+(price==='Max'?'':pic(money))+price+'</span>',action,'',off)
const cancel=()=>btn('Back','back')
function towerMenu(i){
 selected=i;aim='';ui()
 let a=towers[i],s=''
 if(!a){
 for(let [k,[name,cost,desc]] of Object.entries(kinds))s+=option(k,name,desc,cost,k,cost>gold)
 show('tower','Deploy turret • '+gold+' credits',s+cancel())
 }else{
 let [name,cost,desc]=kinds[a.type],fee=upgrade(a)
 s='<p>'+desc+'<br>Range '+Math.round(range(a))+' • '+gold+' credits</p>'
 if(a.level<3)s+=option(a.type,'Upgrade to level '+(a.level+1),'More damage, shots and range',fee,'upgrade',gold<fee)
 else s+='<p>Fully upgraded</p>'
 show('tower',name+' • Level '+a.level,s+btn('Sell for '+Math.floor(a.paid*.75)+' credits','sell')+cancel())
 }
}
const price=i=>2+skill[i]*3
function canLearn(i){return skill[i]<4&&meta.gems>=price(i)&&(i<3||skill[i-3]>0)}
function forge(){
 let s='<p>Keep upgrades across runs. Earn tech cores for waves and every 900 kills, even on defeat.</p>'
 talents.forEach(([img,title,desc],i)=>{
 let need=i>=3&&skill[i-3]===0
 s+=option(img,title+' '+skill[i]+'/4',need?'Requires '+talents[i-3][1]:desc,skill[i]===4?'Max':price(i),'learn'+i,!canLearn(i),'gem')
 })
 show('forge','Tech lab • <em>'+meta.gems+' tech cores</em>',s+btn('Done','back','credits'))
}
function pause(){
 aim='';ui()
 show('pause','Breachline','<p>Red Basin • Best wave cleared '+meta.best+'/10</p><p>Hold the gate for 10 waves. Tap a + to build or a turret to upgrade. Airstrike sweeps vertically through your target. Cryo slows the entire horde.</p>'+btn('Resume','back','credits')+btn('Sound '+(meta.mute?'off':'on'),'mute')+btn('Restart run','ask')+btn('Game library','library'))
}
function results(win){
 mode='end';aim='';ui()
 show('end',win?'Pass defended!':'The gate fell','<p>Wave '+wave+' / 10 • '+kills+' defeated<br><em>'+earned+' tech cores earned this run</em></p>'+btn('Research tech','forge')+btn('New run','reset','credits'))
}
function reward(n){earned+=n;meta.gems+=n;save()}
function upgrade(t){return Math.floor(kinds[t.type][1]*(t.level===1?1.15:1.9))}
function range(t){return kinds[t.type][3]*(1+.06*skill[5])+8*(t.level-1)}
panel.onclick=e=>{
 let b=e.target.closest('button');if(!b||b.disabled)return
 let k=b.dataset.action,a=towers[selected]
 if(k==='back'){
 if(mode==='end')results(hp>0);else closePanel()
 }else if(k==='ask')show('confirm','Abandon run?','<p>Keep your tech cores and start again at wave 1.</p>'+btn('Restart','reset','credits')+cancel())
 else if(k==='mute'){meta.mute=!meta.mute;save();play(0);pause()}
 else if(k==='library')location.assign('https://brandon-games-2026.github.io/')
 else if(k==='reset')init()
 else if(k==='forge')forge()
 else if(k.startsWith('learn')){
 let i=+k.slice(5)
 if(!canLearn(i))return
 meta.gems-=price(i);skill[i]++
 if(i===2&&mode!=='end')hp+=50
 if(i===1&&wave===1&&mode==='ready')gold+=30
 save();play(0);ui();forge()
 }else{
 let i=selected,[x,y]=sites[i]
 if(k==='sell'){gold+=Math.floor(a.paid*.75);towers[i]=null}
 else if(k==='upgrade'){let v=upgrade(a);gold-=v;a.paid+=v;a.level++}
 else{let cost=kinds[k][1];gold-=cost;towers[i]={x,y,type:k,level:1,angle:0,timer:0,paid:cost}}
 burst(x,y,31,'#fff08a');play(0);closePanel()
 }
}
$('shade').onclick=e=>{if(e.target===$('shade')&&mode!=='end')closePanel()}
$('pause').onclick=pause
$('forge').onclick=forge
$('speed').onclick=()=>{rate=rate===1?2:1;ui()}
$('start').onclick=()=>{
 if(mode==='ready'){mode='battle';play(0);ui()}
 else pause()
}
let toastTimer
function notify(s){let el=$('toast');el.textContent=s;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='',1700)}
$('fire').onclick=()=>{
 if(mode!=='battle')return notify('Start a wave to call an airstrike')
 aim=aim?'':'fire';ui()
}
$('ice').onclick=()=>{
 if(mode!=='battle')return notify('Start a wave to freeze')
 freeze=4.5;cd.ice=18/(1+.15*skill[3]);play(2);ui()
}
field.onclick=e=>{
 let r=field.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/sx+210,y=(e.clientY-r.top)/sy
 if(aim){
 if(x<0||x>420)return notify('Target the pass')
 strike={x,y,time:0,index:0,hits:0};cd.fire=14/(1+.15*skill[3]);aim='';play(2);ui();return
 }
 let i=-1,near=Infinity
 sites.forEach(([u,v],j)=>{
 let d=Math.hypot((x-u)*sx,(y-v)*sy)
 if(d<near&&d<=Math.max(26,28*Math.min(sx,sy))){i=j;near=d}
 })
 if(i!==-1)towerMenu(i)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal&&mode==='battle')pause()})
window.onkeydown=e=>{if(e.key==='Escape'&&mode!=='end')modal?closePanel():pause()}
function burst(x,y,r,color){
 effects.push({x,y,r,color,life:.39,max:.39})
}
function hit(a,d){
 if(a.hp<=0)return
 a.hp-=d;a.flash=.08
 if(a.hp<=0){
 kills++;waveKills++
 if(kills%900===0)reward(1)
 if(kills%42===0)gold++
 if(a.t===3){gold+=70;reward(3);burst(a.x,a.y,40,'#ffe770')}
 }
}
function blast(x,y,r,d,air=false){
 r*=1+.10*skill[4]
 let n=0
 for(let a of units){
 let u=a.x-x,v=a.y-y,s=u*u+v*v
 if(a.hp>0&&s<=r*r){
 hit(a,d);n++
 let impulse=(air?210:100)*a.inv/(Math.sqrt(s)||1)
 a.vx+=u*impulse;a.vy+=v*impulse
 }
 }
 burst(x,y,r,'#ff922c')
 marks.push({x,y,r,life:5})
 return n
}
function attack(t){
 let best=1e6,target=null,r=range(t),l=t.level
 for(let a of units){
 if(a.hp<=0||(a.x-t.x)**2+(a.y-t.y)**2>r*r)continue
 let score=dist[index(a.x,a.y)]
 if(score<best){best=score;target=a}
 }
 if(!target){t.timer=.07;return}
 let x=t.x,y=t.y,a=target
 t.angle=Math.atan2(a.x-x,y-a.y)
 let d=(1+.15*skill[0])*(1+.48*(l-1)),bow=t.type==='bow',bomb=t.type==='bomb'
 t.timer=(bow?.09:bomb?1.11:.45)/(1+.14*(l-1))
 play(bow?1:bomb?3:1)
 for(let j=0;j<(bow?l+4:bomb?1:21+6*l);j++){
 effects.push({x,y,tx:a.x,ty:a.y-3,life:.13,max:.13,color:bow?'#fff5aa':bomb?'#ffa546':'#98faff',width:bow?.85:bomb?2:1.15})
 if(bomb){blast(a.x,a.y,26+3*l,2.05*d);break}
 hit(a,d*(bow?2.15:1.65))
 if(!bow){a.chill=1.4;x=a.x;y=a.y-3}
 let next=null,min=bow?r*r:52**2
 for(let b of units){
 if(b.hp<=0||(!bow&&b.chill>1.38))continue
 let dd=(b.x-x)**2+(b.y-y)**2
 if(dd<min){min=dd;next=b}
 }
 if(!next)break
 a=next
 }
}
function step(dt){
 clock+=dt;freeze=Math.max(0,freeze-dt)
 for(let k of ['fire','ice'])cd[k]=Math.max(0,cd[k]-dt)
 if(strike){
 let p=strike
 p.time+=dt
 if(p.index<7&&p.time>.3+p.index*.1){
 let offset=(3-p.index)*25
 p.hits+=blast(p.x+Math.sin(p.index*5)*9,p.y+offset,49,50,true)
 play(3);p.index++
 if(p.index===7)notify('Airstrike • '+p.hits+' hits')
 }
 if(p.time>1.6)strike=null
 }
 spawnTime-=dt
 if(waiting>0&&spawnTime<=0&&units.length<3800){
 row(Math.min(67,waiting),-39);spawnTime= .36-wave*.016
 }
 crowd(dt)
 for(let t of towers)if(t&&(t.timer-=dt)<=0)attack(t)
 let alive=0
 for(let a of units)if(a.hp>0){
 if(a.y>=530){
 hp=Math.max(0,hp-(a.t===3?100:a.t+1))
 if(hp===0){units.length=0;results(false);return}
 }else units[alive++]=a
 }
 units.length=alive
 if(!alive&&!waiting){
 meta.best=Math.max(meta.best,wave);reward(2+Math.floor(wave/3))
 if(wave===waves.length){results(true);return}
 let bonus=85+wave*7
 gold+=bonus;wave++;prepare();notify('Wave cleared!  +'+bonus+' credits')
 }
}

const scorch=imageOf(100,100,1,()=>{
 let g=c.createRadialGradient(0,0,0,0,0,50)
 g.addColorStop(0,'#1c1512bb');g.addColorStop(1,'#301b1000');oval(0,0,50,50,g)
 for(let i=0;i<100;i++){let a=rand()*tau,r=rand()*44;oval(r*Math.cos(a),r*Math.sin(a),rand()*2,rand()*2,'#2c211d6b')}
})
let sx,sy,ratio,width,height
function resize(){
 width=field.clientWidth;height=field.clientHeight;ratio=Math.min(2,Math.max(1.5,devicePixelRatio))
 if(!width||!height)return
 field.width=width*ratio;field.height=height*ratio
 sy=height/600;sx=Math.min(width/420,sy*1.12)
 if(modal)render(performance.now(),0)
}
new ResizeObserver(resize).observe(field)
function render(now,dt){
 c.setTransform(ratio*sx,0,0,ratio*sy,(width/2-210*sx)*ratio,0)
 c.drawImage(bg,-240,-50,900,700)
 // Extend the canyon into the wings on wide screens.
 let edge=width/sx/2-210
 for(let k=240;k<edge;k+=150){
 c.drawImage(bg,0,100,300,1200,-k-150,0,150,600)
 c.drawImage(bg,1500,100,300,1200,420+k,0,150,600)
 }
 if(mode==='ready'){
 for(let i=0;i<3;i++){
 let y=233+i*7
 line([173,y,180,y+4,187,y],'rgba(255,246,208,'+(.63+.32*Math.sin(now*.004-i))+')',1.7)
 }
 }
 for(let m of marks){
 m.life-=dt;c.globalAlpha=Math.max(0,Math.min(1,m.life*.4))
 c.drawImage(scorch,m.x-m.r,m.y-m.r,m.r*2,m.r*2)
 }
 c.globalAlpha=1;marks=marks.filter(m=>m.life>0)
 for(let t of towers)if(t)local(t.x,t.y,1,()=>tower(t.type,t.level,t.angle))
 for(let a of units){
 let s=a.t===3?13:a.t===2?6.5:5
 let y=a.y+Math.sin(now*.009+a.id*4)*.44
 c.drawImage(sprites[a.t],a.x-s/2,y-s/2,s,s)
 if(freeze||a.chill>0||a.flash>0){c.fillStyle=a.flash>0?'#fffad6d9':'#78edff99';c.fillRect(a.x-1.4,y-1.4,2.8,2.8)}
 if(a.t===3){box(a.x-15,y-12,30,3,1,ink);box(a.x-15,y-12,30*Math.max(0,a.hp/a.max),3,1,'#ff4848')}
 }
 if(strike){
 let {x,y,time}=strike
 local(x,y,1,()=>{
 c.setLineDash([6,4]);box(-42,-106,84,212,3,'#ff852327','#ffcb61',1.4);c.setLineDash([])
 c.translate(0,195-time*410)
 path([0,-25,4,-16,5,-5,27,8,27,13,4,8,4,18,10,23,10,26,0,23,-10,26,-10,23,-4,18,-4,8,-27,13,-27,8,-5,-5,-4,-16],'#3a4548','#1c2224',1.4)
 line([-2,-16,-2,14],'#afb6a8',1.7)
 for(let d of [-1,1])line([d*12,4,d*12,15],'#212526',4)
 })
 }
 for(let p of effects){
 let f=p.life/p.max;c.globalAlpha=Math.max(0,f)
 if(p.width){
 line([p.x,p.y,p.tx,p.ty],p.color,p.width)
 oval(p.tx,p.ty,p.width*1.8,p.width*1.8,'#fffac5')
 }else{
 let s=(1-f*f)*p.r
 oval(p.x,p.y,s,s,p.color+'77',p.color,4*f)
 oval(p.x,p.y,s*.67,s*.67,'#ffe552a8','#fffdcb',2)
 for(let j=0;j<10;j++)oval(p.x+Math.cos(j*7)*s,p.y+Math.sin(j*7)*s,3*f,3*f,'#fff3ab')
 }
 p.life-=dt
 }
 c.globalAlpha=1;effects=effects.filter(p=>p.life>0)
 if(aim)box(0,0,420,600,0,'#ff982518')
 if(edge>5){
 let grad=c.createLinearGradient(-edge,0,420+edge,0)
 grad.addColorStop(0,'#080f13d4');grad.addColorStop(edge/(420+edge*2),'#080f1300')
 grad.addColorStop(1-edge/(420+edge*2),'#080f1300');grad.addColorStop(1,'#080f13d4')
 c.fillStyle=grad;c.fillRect(-edge,0,420+2*edge,600)
 }
}
let last=0,acc=0,lastUI=0
function frame(now){
 if((mode==="ready"&&now-last<50)||document.hidden){requestAnimationFrame(frame);return}
 let dt=Math.min(.075,(now-last)/1000);last=now
 if(!modal){
 let delta=dt*(aim?.23:rate)
 if(mode==='battle'){
 acc+=delta
 while(acc>=1/60&&mode==='battle'){step(1/60);acc-=1/60}
 if(now-lastUI>150){ui();lastUI=now}
 }else acc=0
 render(now,delta)
 }
 requestAnimationFrame(frame)
}
init();icons();resize();requestAnimationFrame(frame)

