const bg=terrain()
const kinds={
 bow:['Autocannon',70,'Piercing fire • cuts through ranks',123],
 flame:['Flamethrower',90,'Sweeping fire • burns packed ranks',87],
 bomb:['Mortar',100,'Lobbed shells • scatters crowds',134],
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
let strike=null,shots=[],debris=[]
let units=[],towers=[],effects=[],wave,hp,gold,kills,total,waiting,clock,freeze,cd,mode,aim,selected=-1,rate=1,modal='',spawnTime,earned,serial=0,waveKills
const waves=[2650,3100,3800,4550,5500,6600,7900,9400,11200,13500]
const panel=document.querySelector('article')
// A draft never spends credits or changes the live layout. Moving,
// aiming and changing the weapon all share the same paused preview.
const main=document.querySelector('main')
const names={bow:'Cannon',flame:'Flame',bomb:'Mortar',arc:'Tesla'}
let draft=null,gesture=null,dirty=true
$('rack').innerHTML=Object.entries(names).map(([k,n])=>'<button data-gun="'+k+'" aria-label="'+kinds[k][0]+' '+kinds[k][1]+' credits"><i data-art="'+k+'"></i>'+n+'<small>'+kinds[k][1]+'</small></button>').join('')
function weapon(type,x,y,paid=0){
 let facing=Math.atan2((210-x)*.65,Math.max(32,y*.53))
 return {type,x,y,paid,angle:facing,facing,focus:type==='bow'||type==='flame',level:1,timer:0,scan:0}
}
function placeUI(){
 dirty=true
 let edit=draft?.original,deploy=$('deploy')
 main.classList.toggle('planning',!!draft)
 main.classList.toggle('moving',!!edit)
 $('placement').hidden=!draft
 $('tips').className=''
 for(let b of $('rack').children){
 let k=b.dataset.gun
 b.disabled=kinds[k][1]>gold
 b.classList.toggle('selected',draft?.type===k)
 }
 if(!draft)return
 let d=draft,fee=kinds[d.type][1]
 $('tips').hidden=false
 let error=d.placed&&towers.some(t=>t!==edit&&Math.hypot(t.x-d.x,t.y-d.y)<31)
 let note=error?'Too close to another weapon':!d.placed?'Tap anywhere on the map to position':d.focus?'Tap to move • Drag from the gun to aim':'Tap to move • Tracks in every direction'
 $('tips').className=error?'error':''
 $('tips').textContent=note
 deploy.disabled=!d.placed||error||(!edit&&gold<fee)
 deploy.innerHTML=edit?'Apply':'Deploy<small>'+fee+' credits</small>'
 $('focus').innerHTML=d.focus?'90° focus<small>+30% power</small>':'360°<small>Auto track</small>'
 $('focus').setAttribute('aria-pressed',String(d.focus))
}
function plan(type,at,original=null){
 aim=''
 if(original)draft={...original,original,placed:true}
 else if(draft){
 draft.type=type
 if(!draft.custom)draft.focus=type==='bow'||type==='flame'
 }
 else draft={...weapon(type,210,270),placed:false}
 if(at)setPosition(at)
 ui()
}
function setPosition({x,y}){
 let d=draft
 d.x=Math.max(18,Math.min(402,x));d.y=Math.max(19,Math.min(514,y))
 if(!d.custom&&!d.original)d.facing=Math.atan2((210-d.x)*.65,Math.max(32,d.y*.53))
 d.angle=d.facing;d.placed=true
 placeUI()
}
function discard(){
 draft=gesture=null
 ui()
}
$('cancel').onclick=discard
$('focus').onclick=()=>{draft.focus=!draft.focus;draft.custom=true;placeUI()}
$('deploy').onclick=()=>{
 if(!draft||$('deploy').disabled)return
 const {x,y,type,focus,facing,original}=draft
 let cost=original?0:kinds[type][1]
 let updated={...(original||weapon(type,x,y,cost)),x,y,focus,facing,angle:facing,jet:null,ignite:0}
 let layout=original?towers.map(t=>t===original?updated:t):[...towers,updated]
 if(!installLayout(layout))return notify('Leave a route through the pass')
 gold-=cost;discard();play(0);burst(x,y,21,'#ffcf69')
}
function mapPoint(e){
 let r=field.getBoundingClientRect()
 return {x:(e.clientX-r.left-r.width/2)/sx+210,y:(e.clientY-r.top)/sy}
}
function selectWeapon(type){
 if(!draft?.original&&gold>=kinds[type][1])plan(type)
}
for(let b of $('rack').children){
 b.onpointerdown=e=>{
 if(!e.isPrimary||b.disabled)return
 gesture={card:b.dataset.gun,id:e.pointerId}
 b.setPointerCapture(e.pointerId)
 }
 b.onclick=()=>selectWeapon(b.dataset.gun)
}
field.onpointerdown=e=>{
 if(!e.isPrimary||modal||e.button!==0)return
 field.setPointerCapture(e.pointerId)
 let p=mapPoint(e)
 gesture={id:e.pointerId,rotate:draft?.placed&&Math.hypot((p.x-draft.x)*sx,(p.y-draft.y)*sy)<29}
}
function drag(e){
 let g=gesture
 if(!g||g.id!==e.pointerId||modal)return
 let p=mapPoint(e)
 if(g.card){
 if(!g.active&&(p.y<0||p.y>600||p.x<0||p.x>420))return
 if(!g.active){selectWeapon(g.card);g.active=true;resize();p=mapPoint(e)}
 if(draft)setPosition(p)
 return
 }
 if(draft){
 if(g.rotate){
 if(Math.hypot((p.x-draft.x)*sx,(p.y-draft.y)*sy)>12){
 draft.facing=draft.angle=Math.atan2(p.x-draft.x,draft.y-p.y)
 draft.focus=draft.custom=true;placeUI()
 }
 }else setPosition(p)
 return
 }
}
// Open panels on click. iOS dispatches a compatibility click after a tap,
// which would otherwise activate the overlay under the newly lifted finger.
field.onclick=e=>{
 if(draft||modal)return
 let p=mapPoint(e)
 if(aim){
 if(p.x<0||p.x>420)return notify('Target the pass')
 strike={...p,time:0,index:0,hits:0};cd.fire=14/(1+.15*skill[3]);aim='';play(2);ui();return
 }
 let near=Infinity,pick=-1
 towers.forEach((t,j)=>{
 let dist=Math.hypot((p.x-t.x)*sx,(p.y-t.y)*sy)
 if(dist<near&&dist<Math.max(22,15*Math.min(sx,sy))){pick=j;near=dist}
 })
 if(pick>=0)return towerMenu(pick)
 if(gold<70)return notify('Need 70 credits to build')
 plan('bow',p)
}
document.addEventListener('pointermove',e=>drag(e))
document.addEventListener('pointerup',e=>{if(gesture?.id===e.pointerId){drag(e);gesture=null}})
document.addEventListener('pointercancel',()=>{gesture=null})
function init(){
 draft=gesture=null;units=[]
 installLayout([{...weapon('bow',151,143),focus:false}])
 effects=[];wave=1;hp=150+skill[2]*50;gold=190+skill[1]*30
 kills=earned=0;rate=1;prepare();closePanel()
}
function create(x,y,t){
 let hp=[1,1,3.5,145][t]*(1+.185*(wave-1))
 units.push({x,y,face:0,stride:serial%2,heat:false,x0:x,y0:y,kx:0,ky:0,previous:9999,check:serial%36,repath:0,t,vx:0,vy:0,speed:([27,46,23,19][t]+wave*1.15)*(.92+Math.random()*.16)*(wave===1?.89:1),id:serial++,r:[1.64,1.59,1.86,3.4][t],inv:[1,1,.55,.14][t],hp,max:hp,flash:0,chill:0})
}
// Feed a continuous stream into free space behind the last ranks.
// The spawn budget cannot accumulate a burst while frozen or at capacity.
let inlet=0
const rear=new Float32Array(73)
function reinforce(dt){
 if(waiting<=0||units.length>=capacity)return
 spawnTime=Math.min(24,spawnTime+dt*(190+wave*19+wave*wave*1.26)*(1+.13*Math.sin(clock*1.85))*(freeze>0?.15:1))
 if(spawnTime<1)return
 rear.fill(0)
 for(let a of units)if(a.y<0){
 let i=Math.round((a.x-80)/3.6)
 if(i>=0&&i<rear.length)rear[i]=Math.min(rear[i],a.y)
 }
 for(let tries=0;tries<rear.length&&waiting&&spawnTime>=1&&units.length<capacity;tries++){
 inlet=(inlet+29)%rear.length
 let y=rear[inlet]-3.5-Math.random()*1.4
 if(y< -53)continue
 let r=Math.random(),t=wave>=3&&r<.025*wave?2:wave>=2&&r<.32?1:0
 if(wave%5===0&&waiting===Math.floor(total*.36))t=3
 create(80+inlet*3.6+(Math.random()-.5)*2.2,y,t)
 rear[inlet]=y;waiting--;spawnTime--
 }
}
function prepare(){
 resetTraffic();clearDamage();shots=[];strike=null;effects=[];mode='ready';clock=freeze=spawnTime=waveKills=0;cd={fire:0,ice:0};aim='';total=waiting=waves[wave-1]
 units=[]
 for(let j=0;j<35;j++){
 let y=2+j*3.13
 for(let x=79-j*.25;x<348+j*.25;x+=3.27){
 let u=x+Math.random()*1.6,v=y+Math.random()*1.8
 if(waiting<=(wave===1?670:240)||mask[index(u,v)]<2||v>102+12*Math.sin(u*.046)+11*Math.sin(u*.09)+Math.random()*9||Math.random()<.055)continue
 create(u,v,wave>1&&Math.random()<.19?1:0);waiting--
 }
 }
 towers.forEach(t=>{if(t){t.timer=0;t.lock=null;t.scan=0;t.jet=null;t.ignite=0;t.angle=t.facing}})
 ui()
}
function ui(){
 $('hp').textContent=hp;$('gold').textContent=gold;$('gems').textContent=meta.gems
 $('speed').textContent=rate+'×'
 $('wave').firstElementChild.textContent='Wave '+wave+' / 10'
 $('meter').style.setProperty('--p',100*(1-(units.length+waiting)/total)+'%')
 $('start').className=mode==='ready'?'':'active'
 $('start').innerHTML=mode==='ready'?'<span>Start wave</span><small>'+(wave%5===0?'BOSS • ':'')+total+' HOSTILES</small>':'<span>'+ (waiting+units.length)+'</span><small>REMAINING</small>'
 $('tips').hidden=!aim&&(wave!==1||mode!=='ready'||towers.length>1)
 $('tips').innerHTML=aim?'Tap a target':'Select a weapon below'
 $('forge').className=talents.some((t,i)=>canLearn(i))?'selected':''
 for(let k of ['fire','ice']){
 let b=$(k);b.className=aim===k?'selected':''
 b.lastChild.nodeValue=cd[k]>0?Math.ceil(cd[k])+'s':k==='fire'?'Airstrike':'Cryo'
 b.disabled=cd[k]>0||mode==='end'
 }
 placeUI()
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
 let [name,cost,desc]=kinds[a.type],fee=upgrade(a)
 s='<p>'+desc+'<br>Range '+Math.round(range(a))+' • '+gold+' credits</p>'
 if(a.level<3)s+=option(a.type,'Upgrade to level '+(a.level+1),'More damage, shots and range',fee,'upgrade',gold<fee)
 else s+='<p>Fully upgraded</p>'
 show('tower',name+' • Level '+a.level,s+btn('Move or aim','move','credits')+btn('Sell for '+Math.floor(a.paid*.75)+' credits','sell')+cancel())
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
 show('pause','Breachline','<p>Red Basin • Best wave cleared '+meta.best+'/10</p><p>Hold the gate for 10 waves. Pick a weapon and tap the map. Drag from it to aim a 90° sector for 30% more damage, or switch to 360° tracking. Tap a deployed weapon to move, aim or upgrade it. Airstrike sweeps vertically through your target. Cryo slows the entire horde.</p>'+btn('Resume','back','credits')+btn('Sound '+(meta.mute?'off':'on'),'mute')+btn('Restart run','ask')+btn('Game library','library'))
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
 if(k==='move'){closePanel();plan(a.type,null,a);return}
 if(k==='sell'){
 if(!installLayout(towers.filter(t=>t!==a)))return
 gold+=Math.floor(a.paid*.75)
 }else if(k==='upgrade'){let v=upgrade(a);gold-=v;a.paid+=v;a.level++}
 burst(a.x,a.y,24,'#fff08a');play(0);closePanel()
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
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal&&mode==='battle')pause()})
window.onkeydown=e=>{if(e.key==='Escape'&&mode!=='end')modal?closePanel():draft?discard():pause()}
function burst(x,y,r,color){
 effects.push({x,y,r,color,life:.39,max:.39})
}
function hit(a,d,kind="round",u=0,v=0){
 if(a.hp<=0)return
 a.hp-=d;a.heat=kind==='fire';a.flash=a.heat?.045:.08
 if(a.hp<=0){
 kills++;waveKills++
 casualty(a,kind,u,v)
 if(kills%900===0)reward(1)
 if(kills%42===0)gold++
 if(a.t===3){gold+=70;reward(3);detonate(a.x,a.y,40)}
 }
}
// Rebuild after projection so targeting and projectile sweeps see exactly
// the same positions. Only the cells touched by each query are visited.
const first=new Int32Array(cells),link=new Int32Array(capacity),pop=new Uint16Array(cells)
function indexTargets(){
 first.fill(-1);pop.fill(0)
 for(let i=0;i<units.length;i++){
 let a=units[i],j=cellAt(a.x,a.y)
 link[i]=first[j];first[j]=i;pop[j]++
 }
}
function nearby(x,y,r,visit){
 let from=Math.max(0,Math.floor((x+8-r)/8)),to=Math.min(cols-1,Math.floor((x+8+r)/8))
 let top=Math.max(0,Math.floor((y+80-r)/8)),bottom=Math.min(81,Math.floor((y+80+r)/8))
 for(let j=top*cols;j<=bottom*cols;j+=cols){
 for(let k=j+from;k<=j+to;k++){
 for(let i=first[k];i>=0;i=link[i]){
 let a=units[i]
 if(a.hp<=0)continue
 let u=a.x-x,v=a.y-y,s=u*u+v*v
 if(s<=r*r)visit(a,u,v,s,k)
 }
 }
 }
}
function shove(a,u,v,power){
 a.kx=Math.max(-145,Math.min(145,a.kx+u*power*a.inv))
 a.ky=Math.max(-145,Math.min(145,a.ky+v*power*a.inv))
}
function blast(x,y,r,d,air=false){
 r*=1+.10*skill[4]
 let n=0,outer=r+16
 nearby(x,y,outer,(a,u,v,s)=>{
 let radius=Math.sqrt(s)
 if(radius<=r){hit(a,d,'blast',u/(radius||1),v/(radius||1));n++}
 if(a.hp>0){
 let impulse=(air?155:110)*Math.min(1,(outer-radius)/16)/(radius||1)
 shove(a,u,v,impulse)
 }
 })
 detonate(x,y,r,air)
 return n
}
function chain(t,a,d){
 let x=t.x+Math.sin(t.angle)*12,y=t.y-Math.cos(t.angle)*12
 for(let j=0;a&&j<21+6*t.level;j++){
 effects.push({x,y,tx:a.x,ty:a.y,life:.15,max:.15,color:'#98faff',width:1.15})
 hit(a,1.65*d,"arc");a.chill=1.4;x=a.x;y=a.y
 let best=Infinity
 a=null
 const find=(b,u,v,s)=>{if(b.chill<1.39&&s<best){best=s;a=b}}
 nearby(x,y,10,find)
 if(!a)nearby(x,y,43,find)
 }
}
// One angular test for both the range overlay and target acquisition.
const halfArc=Math.PI/4
function insideSector(t,u,v){
 return !t.focus||u*Math.sin(t.facing)-v*Math.cos(t.facing)>=Math.SQRT1_2*Math.sqrt(u*u+v*v)
}
function coverage(t,active){
 let r=range(t),dir=t.facing-Math.PI/2
 let edge=active&&$('deploy').disabled?'#ff6c52':active?'#83ffdf':'#fff8d7'
 c.save()
 c.translate(t.x,t.y)
 c.beginPath()
 if(t.focus){
 c.moveTo(0,0);c.arc(0,0,r,dir-halfArc,dir+halfArc);c.closePath()
 }else c.arc(0,0,r,0,tau)
 c.globalAlpha=active?.13:.04;c.fillStyle=edge;c.fill()
 c.globalAlpha=active?1:.65;c.lineWidth=active?1.6:1;c.strokeStyle=edge;c.stroke()
 if(active){
 c.rotate(t.facing)
 if(t.focus){
 c.setLineDash([3,4]);line([0,-20,0,-r+5],edge,1);c.setLineDash([])
 path([-5,-r+8,0,-r-2,5,-r+8],edge)
 }
 oval(0,0,18,18,'#13282188',edge,1.4)
 oval(0,0,22,22,null,edge,.65)
 }
 c.restore()
}
// A stream takes six physics ticks to cross its range. Each section keeps
// its launch direction so a moving barrel leaves a curved trail of heat.
const jetLength=6
function advanceJet(t,dt){
 let jet=t.jet
 if(!jet&&!t.ignite)return
 if(!jet)jet=t.jet=Array(jetLength).fill(null)
 let section=jet.pop()
 if(t.ignite){
 section=section||{}
 section.angle=t.angle;section.x=Math.sin(t.angle);section.y=-Math.cos(t.angle)
 section.power=t.ignite;section.frame=(clock*30+t.x|0)&15
 }else section=null
 jet.unshift(section)
 if(!jet.some(Boolean)){t.jet=null;return}
 let r=range(t),span=(r-10)/jetLength
 nearby(t.x,t.y,r,(a,u,v,s)=>{
 let len=Math.sqrt(s),k=Math.max(0,Math.min(jetLength-1,Math.floor((len-10)/span)))
 let f=jet[k]
 if(!f||u*f.x+v*f.y<0||Math.abs(u*f.y-v*f.x)>len*.205+1.4||!insideSector(t,u,v))return
 hit(a,dt*f.power*(3.15+.4*t.level)*(1.12-.32*len/r),'fire',f.x,f.y)
 })
}
// Join the traveling sections at shared edges. This preserves the bend
// during a sweep without drawing separate balls of fire along the stream.
const ribbonX=new Float32Array(jetLength+1),ribbonY=ribbonX.slice()
const halfX=ribbonX.slice(),halfY=ribbonX.slice()
function flameStrip(start,end,scale,fill){
 c.beginPath()
 for(let i=start;i<=end;i++)c.lineTo(ribbonX[i]+scale*halfX[i],ribbonY[i]+scale*halfY[i])
 for(let i=end;i>=start;i--)c.lineTo(ribbonX[i]-scale*halfX[i],ribbonY[i]-scale*halfY[i])
 c.closePath();c.fillStyle=fill;c.fill()
}
// Scatter the tips independently of their travel distance. Cache the
// pattern so rendering never advances the simulation's random stream.
const flameSpecks=Array.from({length:16},(_,frame)=>{
 let seed=frame+17
 function next(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
 }
 return Array.from({length:44},(_,n)=>({
 phase:next(),side:2*(n+next())/44-1,length:1+next()*4
 }))
})
function drawJet(t){
 let span=(range(t)-10)/jetLength,jet=t.jet
 c.save();c.translate(t.x,t.y)
 for(let k=0;k<jetLength;){
 if(!jet[k]){k++;continue}
 let start=k
 while(k<jetLength&&jet[k])k++
 for(let j=start;j<=k;j++){
 let a=jet[j===start?j:j-1],b=jet[j===k?j-1:j]
 let x=(a.x+b.x)*.5,y=(a.y+b.y)*.5,d=10+j*span
 let w=Math.max(1.35,(d-10)*.218)+.45*Math.sin(4.7*a.frame+j)
 ribbonX[j]=d*x;ribbonY[j]=d*y
 halfX[j]=-w*y;halfY[j]=w*x
 }
 flameStrip(start,k,1.24,'#ff912e4a')
 flameStrip(start,k,1,'#ffa93280')
 flameStrip(start,k,.86,'#ffdd91a0')
 flameStrip(start,k,.42,'#fff8d9ca')
 // Each packet carries its own seed from the nozzle to the leading edge.
 for(let j=start;j<k;j++){
 let f=jet[j],end=j===k-1
 c.beginPath()
 let pattern=flameSpecks[f.frame]
 for(let n=0;n<pattern.length;n+=end?1:2){
 let speck=pattern[n]
 let d=10+(j+speck.phase*(end?1.34:1))*span
 let side=(d-7)*.226*speck.side
 let x=d*f.x-side*f.y,y=d*f.y+side*f.x,r=speck.length
 c.moveTo(x,y);c.lineTo(x+r*f.x,y+r*f.y)
 }
 c.lineCap='round';c.lineWidth=end?2:1.5
 c.strokeStyle=end?'#ffebbedd':'#fff3c8cc';c.stroke()
 }
 }
 c.restore()
}
function mounts(){
 if(mode==='ready'||draft){
 for(let t of towers)if(t!==draft?.original)coverage(t,false)
 }
 for(let t of towers){
 if(t===draft?.original)continue
 if(t.jet)drawJet(t)
 let recoil=t.type==='bomb'?Math.max(0,3-(clock-(t.fired??-10))*21):0
 local(t.x,t.y,.76,()=>tower(t.type,t.level,t.angle,recoil))
 }
 if(!draft)return
 c.fillStyle='#06100d35';c.fillRect(0,0,420,600)
 c.setLineDash([6,5]);box(3,3,414,527,4,null,'#f6ffe894',1);c.setLineDash([])
 for(let t of towers)if(t!==draft.original)oval(t.x,t.y,30,30,'#ff634016','#ffb27d91',1)
 if(draft.placed){
 coverage(draft,true)
 local(draft.x,draft.y,.76,()=>tower(draft.type,draft.level,draft.facing))
 }
}
function acquire(t,r){
 let target=null,best=Infinity,bomb=t.type==='bomb',u0=Math.sin(t.angle),v0=-Math.cos(t.angle)
 nearby(t.x,t.y,r,(a,u,v,s,k)=>{
 if(!insideSector(t,u,v))return
 // Prefer the advancing edge but avoid whipping the barrel across the
 // pass for two equally threatening targets. Mortars prefer packed ranks.
 let score=dist[index(a.x,a.y)]
 if(t.type==='flame')score-=.82*(pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols])
 else if(bomb)score-=1.8*(pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols])
 else score-=11*(u*u0+v*v0)/(Math.sqrt(s)||1)+(a.t===3?58:0)
 if(score<best){best=score;target=a}
 })
 return target
}
function attack(t,dt){
 t.timer-=dt;t.ignite=0
 if(t.timer>.16||(!t.lock&&clock<t.scan))return
 let l=t.level,r=range(t),a=t.lock,bow=t.type==='bow',bomb=t.type==='bomb'
 if(!a||a.hp<=0||a.y>=530||!insideSector(t,a.x-t.x,a.y-t.y)||(a.x-t.x)**2+(a.y-t.y)**2>r*r||clock>=t.scan){
 a=t.lock=acquire(t,r);t.scan=clock+.19
 if(!a){t.timer=0;return}
 }
 let lead=bomb?.37:bow?Math.hypot(a.x-t.x,a.y-t.y)/575:0
 let tx=a.x+a.vx*lead,ty=a.y+a.vy*lead
 let desired=Math.atan2(tx-t.x,t.y-ty)
 // Sweep through the shoulders of a dense group. A single target holds
 // the barrel still. Never let the sweep leave a user-defined sector.
 if(t.type==='flame'&&pop[cellAt(a.x,a.y)]>3){
 desired+=.175*Math.sin(clock*4.3+t.x)
 if(t.focus){
 let relative=Math.atan2(Math.sin(desired-t.facing),Math.cos(desired-t.facing))
 desired=t.facing+Math.max(-halfArc,Math.min(halfArc,relative))
 }
 }
 let turn=desired-t.angle
 turn=Math.atan2(Math.sin(turn),Math.cos(turn))
 let slew=dt*(bow?10:bomb?6:t.type==="flame"?2.65:18)
 t.angle+=Math.max(-slew,Math.min(slew,turn))
 let d=(1+.15*skill[0])*(1+.48*(l-1))*(t.focus?1.3:1)
 if(t.type==='flame'){
 if(Math.abs(turn)<.49||t.jet?.[0])t.ignite=d
 return
 }
 if(t.timer>0||Math.abs(turn)>slew+.05)return
 t.fired=clock
 t.timer=Math.max(-dt*.99,t.timer)+(bow?.041:bomb?1.11:.45)/(1+.14*(l-1))
 play(bomb?3:1)
 if(!bow&&!bomb){chain(t,a,d);return}
 const u=Math.sin(t.angle),v=-Math.cos(t.angle)
 let side=bow?(t.side=t.side===1.9?-1.9:1.9):0
 let reach=bow?17:14
 let x=t.x+u*reach-side*v,y=t.y+v*reach+side*u
 effects.push({x,y,tx:x+u*7,ty:y+v*7,life:.068,max:.068,color:'#ffc750',width:bomb?5:2.5})
 if(bomb){
 shots.push({x,y,tx,ty,age:0,flight:lead,r:26+3*l,d:2.05*d})
 }else{
 // Sweep from the mount to include hostiles pressed against the barrel.
 let aim=t.angle+(t.side>0?1:-1)*.024*Math.sin(clock*23+t.y)
 shots.push({x:t.x+u*10-side*v,y:t.y+v*10+side*u,u:Math.sin(aim),v:-Math.cos(aim),range:r-10,d:1.92*d,pierce:2+l,seen:[]})
 }
}
// A swept segment avoids tunneling through a thin rank at 30 Hz. Resolve
// intersections front to back and never damage a survivor twice per shot.
const contacts=[]
function advanceShots(dt){
 let keep=0
 for(let p of shots){
 if(p.flight){
 p.age+=dt
 if(p.age>=p.flight){blast(p.tx,p.ty,p.r,p.d);play(3);continue}
 }else{
 let travel=Math.min(p.range,575*dt)
 contacts.length=0
 nearby(p.x+p.u*travel*.5,p.y+p.v*travel*.5,travel*.5+6,a=>{
 let x=a.x-p.x,y=a.y-p.y,along=x*p.u+y*p.v
 let closest=Math.max(0,Math.min(travel,along))
 if((x-closest*p.u)**2+(y-closest*p.v)**2>(a.r+2.2)**2||p.seen.includes(a.id))return
 a.along=closest;contacts.push(a)
 })
 contacts.sort((a,b)=>a.along-b.along)
 for(let a of contacts){
 hit(a,p.d,"round",p.u,p.v);shove(a,p.u,p.v,36);p.seen.push(a.id)
 if(p.seen.length===1){
 effects.push({x:a.x,y:a.y,tx:a.x+p.u*4,ty:a.y+p.v*4,life:.12,max:.12,color:'#ff9635',width:1.8})
 }
 if(!--p.pierce){travel=a.along;break}
 }
 let x=p.x+p.u*travel,y=p.y+p.v*travel
 effects.push({x:p.x,y:p.y,tx:x,ty:y,life:.093,max:.093,color:'#fff1a9',width:1.25})
 p.x=x;p.y=y;p.range-=travel
 if(!p.pierce||p.range<=0)continue
 }
 shots[keep++]=p
 }
 shots.length=keep
}
function step(dt){
 clock+=dt;freeze=Math.max(0,freeze-dt)
 for(let k of ['fire','ice'])cd[k]=Math.max(0,cd[k]-dt)
 reinforce(dt)
 crowd(dt)
 for(let a of units){
 let vx=a.x-a.x0,vy=a.y-a.y0,u=Math.abs(vx),v=Math.abs(vy)
 if(u+v<.07)continue
 a.stride+=Math.sqrt(vx*vx+vy*vy)*.29
 // Eight headings, with no per-body rotation of the canvas.
 let heading=u<v*.414?0:u>v*2.414?2:1
 if(vy<0)heading=4-heading
 a.face=vx>0?(-heading&7):heading
 }
 indexTargets()
 advanceShots(dt)
 if(strike){
 let p=strike
 p.time+=dt
 if(p.index<7&&p.time>.3+p.index*.1){
 let offset=(3-p.index)*25
 p.hits+=blast(p.x+Math.sin(p.index*5)*9,p.y+offset,49,50,true)
 play(3);p.index++
 if(p.index===7)notify('Airstrike • '+p.hits+' hits')
 }
 if(p.time>1.92)strike=null
 }
 for(let t of towers)if(t){
 attack(t,dt)
 if(t.type==='flame')advanceJet(t,dt)
 }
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

// Ground residue is stamped once per casualty. Redrawing the battlefield
// costs one blit even after thousands of hits. Resolve it below live units.
const residue=canvas(840,1080),dust=residue.getContext('2d')
dust.scale(2,2)
// Use the same world coordinates as navigation. Smoke can roll across a
// ledge, but the blast crater stays on the valley floor.
dust.beginPath()
for(let outline of [perimeter,...mesas]){
 dust.moveTo(outline[0],outline[1])
 for(let i=2;i<outline.length;i+=2)dust.lineTo(outline[i],outline[i+1])
 dust.closePath()
}
dust.save()
let lastFade=0
function clearDamage(){
 // Clear outside the clip as well, including antialiased cliff edges.
 dust.restore()
 dust.clearRect(0,0,420,540)
 dust.save()
 dust.clip('evenodd')
 lastFade=0;debris.length=0
}
function gradient(r,colors){
 let g=c.createRadialGradient(0,0,0,0,0,r)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
 oval(0,0,r,r,g)
}
const wrecks=Array.from({length:16},(_,i)=>imageOf(16,16,2,()=>{
 let charred=i>=8
 gradient(7,charred?['#321b19d8','#451d1864','#321f1600']:['#681a1bd9','#63212272','#66302500'])
 for(let j=0;j<13;j++){
 let a=rand()*tau,r=rand()**1.3*7
 oval(Math.cos(a)*r,Math.sin(a)*r,.34+rand()*.86,.28+rand()*.8,charred?'#2c211ad5':'#96191ada')
 }
 local(0,0,.68,()=>{
 oval(0,0,3.3,2.4,charred?'#181a17':'#39372a')
 oval(3,1,1.4,1.3,charred?'#483629':'#635438')
 line([-3,2,-1,1,1,3],'#29251b',1.3)
 line([1,-1,3,-3],charred?'#cb6025':'#9a6642',.8)
 },rand()*tau)
}))
const crater=imageOf(144,144,1,()=>{
 gradient(70,['#1c1311ed','#251c18c7','#36261e59','#52332000'])
 for(let j=0;j<210;j++){
 let a=rand()*tau,r=rand()**.65*55,u=r*Math.cos(a),v=r*Math.sin(a)
 oval(u,v,.7+rand()*2.4,.5+rand()*1.6,'#21181561')
 if(j%5===0)line([u*.5,v*.5,u,v],'#20171351',rand()*1.6)
 }
 for(let j=0;j<100;j++){
 let a=rand()*tau,r=18+rand()*9,x=r*Math.cos(a),y=r*Math.sin(a)
 oval(x,y,rand()*3,rand()*2,Math.sin(a)<0?'#130e0dc2':'#e79d4444')
 }
})
function stamp(a,x,y,s){dust.drawImage(a,x-s/2,y-s/2,s,s)}
function drawGroundDamage(){
 if(!waveKills&&clock===0)return
 if(clock-lastFade>.5){
 dust.globalCompositeOperation='destination-out'
 dust.fillStyle='rgba(0,0,0,'+(1-Math.exp(-.09*(clock-lastFade)))+')'
 dust.fillRect(0,0,420,540)
 dust.globalCompositeOperation='source-over'
 lastFade=clock
 }
 c.globalAlpha=.88;c.drawImage(residue,0,0,420,540);c.globalAlpha=1
}
const hot=imageOf(64,64,1,()=>gradient(32,['#ffffed','#ffe688cd','#ff9b366b','#ff610000']))
const ion=imageOf(48,48,1,()=>gradient(24,['#ffffff','#9ef9ffea','#44a8ff77','#2c99ff00']))
const plume=Array.from({length:6},(_,i)=>imageOf(48,48,1,()=>{
 let pale=i<3
 for(let j=0;j<19;j++){
 let a=rand()*tau,r=rand()*12
 local(Math.cos(a)*r,Math.sin(a)*r,1,()=>{
 gradient(6+rand()*6,pale?['#cdc4b4c2','#a0989159','#94918f00']:['#433a35e3','#50464783','#42393200'])
 })
 }
}))
function sprite(pic,x,y,size){c.drawImage(pic,x-size*.5,y-size*.5,size,size)}
// A finite number of moving fragments. Landing marks are still drawn if
// an airstrike hits more bodies at once than the fragment budget allows.
function casualty(a,kind,u,v){
 const h=Math.imul(a.id+1,0x45d9f3b)>>>0
 const pic=wrecks[(h>>8&7)+(kind==='fire'?8:0)]
 const thrown=kind==='blast',size=a.t===3?26:a.t===2?15:12
 let scatter=((h>>16&255)/255-.5)*1.2,dist=thrown?5+(h%19):kind==='fire'?1:2+h%7
 let dx=(u-scatter*v)*dist,dy=(v+scatter*u)*dist
 if(!roadAt(a.x+dx,a.y+dy)){dx*=.28;dy*=.28}
 let flying=debris.length<192&&(a.t===3||h%(thrown?4:3)===1)
 if(!flying){stamp(pic,a.x+dx*.35,a.y+dy*.35,size);return}
 debris.push({x:a.x,y:a.y,dx,dy,pic,size,kind,life:thrown?.37:kind==='fire'?.31:.18,born:clock,spin:h&7})
}
function drawFragments(){
 let keep=0
 for(let p of debris){
 let t=(clock-p.born)/p.life
 if(t>=1){
 stamp(p.pic,p.x+p.dx,p.y+p.dy,p.size)
 continue
 }
 debris[keep++]=p
 let x=p.x+p.dx*t,y=p.y+p.dy*t
 if(p.kind==='fire'){
 c.globalAlpha=1-t
 sprite(hot,x,y-8*t,8)
 sprite(plume[3+p.spin%3],x+4*t,y-11*t,4+12*t)
 }else{
 let z=(p.kind==='blast'?36:12)*t*(1-t)
 c.globalAlpha=.54*(1-t)
 oval(x,y,p.size*.19,p.size*.1,'#1e1813')
 c.globalAlpha=1-t*.62
 c.drawImage(army,((p.spin+Math.floor(t*6))&7)*tile,2*tile,tile,tile,x-3,y-z-3,6,6)
 if(t<.44){
 sprite(p.kind==='arc'?ion:hot,x,y-z,11*(1-t))
 c.drawImage(army,p.spin*tile,14*tile,tile,tile,x-3,y-z-3,6,6)
 }
 }
 }
 debris.length=keep;c.globalAlpha=1
}
// Bake the blast into animation frames. First a hot core, then a broken
// outward roll of smoke and a slower, drifting center.
const shellFrames=Array.from({length:26},(_,j)=>imageOf(144,144,1,()=>{
 let t=j/25,q=1-(1-t)**3,r=q*45
 if(t<.31){
 c.globalAlpha=1-t/.31
 sprite(hot,0,0,90+q*25)
 for(let i=0;i<11;i++){
 let a=i*2.4,x=Math.cos(a)*r*.65,y=Math.sin(a)*r*.65
 oval(x,y,11+q*6,10+q*6,i%2?'#ffb734':'#ffe490')
 }
 oval(0,0,11+r*.43,11+r*.43,'#fffce3')
 }
 for(let i=0;i<23;i++){
 let a=i*2.4,s=r*(.8+.2*Math.sin(13*i))
 c.globalAlpha=Math.min(1,t*9)*(1-t)**1.4
 sprite(plume[i%3],Math.sin(a)*s+7*t,Math.cos(a)*s-7*t,10+24*q+(i%3)*3)
 }
 for(let i=0;i<6;i++){
 c.globalAlpha=Math.min(1,t*4.5)*(1-t)*.58
 sprite(plume[3+i%3],Math.sin(i*2.4)*r*.4+7*t,Math.cos(i*2.4)*r*.36-13*t,17+q*40)
 }
 for(let i=0;i<21&&t<.62;i++){
 let a=i*2.4,d=(i%5+6)*6*(1-(1-t/.62)**2)
 let x=d*Math.cos(a),y=d*Math.sin(a)-t*(.62-t)*78
 c.globalAlpha=1-t/.62
 line([x*.86,y*.86,x,y],i%3?'#fff4ac':'#422219',1.1+i%2)
 }
 c.globalAlpha=1
}))
function detonate(x,y,r,air=false){
 stamp(crater,x,y,r*2.75)
 let duration=air?.66:1.04
 effects.push({blast:true,x,y,r,air,life:duration,max:duration})
}
let sx,sy,ratio,width,height
function resize(){
 width=field.clientWidth;height=field.clientHeight;ratio=Math.min(2,Math.max(1.5,devicePixelRatio))
 if(!width||!height)return
 field.width=width*ratio;field.height=height*ratio
 sy=height/600;sx=Math.min(width/420,sy*1.12)
 render(performance.now(),0)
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
 
 drawGroundDamage()
 const blend=mode==='battle'?Math.min(1,acc/tick):1
 const marching=mode==='battle'
 for(let a of units){
 if(a.y< -10)continue
 let x=a.x0+(a.x-a.x0)*blend,y=a.y0+(a.y-a.y0)*blend
 let s=unitSize[a.t]*(1+((a.id%7)-3)*.032)
 let row=a.t?a.t+3:(a.id*17%13)&3
 let frame=a.face+((a.stride|0)&1)*8
 if(a.flash>0&&!a.heat)row+=14
 else if(freeze||a.chill>0)row+=7
 if(!marching){
 x+=Math.sin(a.id*1.73)*.47
 y+=Math.sin(now*.003+a.id*4)*.26+Math.cos(a.id*.51)*.6
 }
 c.drawImage(army,frame*tile,row*tile,tile,tile,x-s/2,y-s/2,s,s)
 if(a.flash>0&&a.heat)sprite(hot,x,y,4.6)
 if(a.t===3){box(x-15,y-12,30,3,1,ink);box(x-15,y-12,30*Math.max(0,a.hp/a.max),3,1,'#ff4848')}
 }
 drawFragments()
 mounts()
 if(strike){
 let {x,y,time}=strike
 local(x,y,1,()=>{
 if(time<1.2){c.setLineDash([6,4]);box(-42,-106,84,212,3,'#ff852319','#ffdb96',1);c.setLineDash([])}
 // Travel with the actual impact sequence, from the back of the
 // marked strip to the front. Thin exhaust trails mark the flight path.
 for(let j=1;j<13;j++){
 if(time<j*.035)continue
 let y=132-(time-j*.035)*295
 c.globalAlpha=(1-j/13)*.46
 sprite(plume[j%3],Math.sin(j*7)*1.3,y,5+j*1.25)
 }
 c.globalAlpha=1
 c.translate(0,132-time*295)
 c.scale(.74,.74)
 path([0,-25,4,-16,5,-5,27,8,27,13,4,8,4,18,10,23,10,26,0,23,-10,26,-10,23,-4,18,-4,8,-27,13,-27,8,-5,-5,-4,-16],'#3a4548','#1c2224',1.4)
 line([-2,-16,-2,14],'#afb6a8',1.7)
 for(let d of [-1,1])line([d*12,4,d*12,15],'#212526',4)
 })
 }
 for(let p of shots)if(p.flight){
 let f=p.age/p.flight,x=p.x+(p.tx-p.x)*f,y=p.y+(p.ty-p.y)*f
 let h=112*f*(1-f)
 oval(x,y,2.8,1.5,'#261d1966')
 line([x-(p.tx-p.x)*.09,y-h-(p.ty-p.y)*.09+10*(1-2*f),x,y-h],'#ffb343',2)
 oval(x,y-h,2.6,2.6,'#fffacc','#a94219',1)
 }
 for(let p of effects){
 let f=p.life/p.max;c.globalAlpha=Math.max(0,f)
 if(p.blast){
 let size=p.r*3.1
 c.globalAlpha=p.air?Math.min(1,f*1.25):1
 sprite(shellFrames[Math.min(25,Math.floor((1-f)*26))],p.x,p.y,size)
 if(p.air&&f>.61){
 // A short cluster of hot cores, followed by a fast clearing dust cloud.
 let q=(1-f)/.39
 c.globalAlpha=1-q*q
 for(let i=-1;i<=1;i++){
 let x=p.x+i*p.r*.46,y=p.y+Math.sin(p.y+i*4)*7
 sprite(hot,x,y,p.r*1.7)
 oval(x,y,p.r*(.23+q*.15),p.r*(.24+q*.13),'#fff8d8')
 }
 }
 }else if(p.width){
 if(p.color==='#98faff'){
 let x=(p.x+p.tx)*.5,y=(p.y+p.ty)*.5
 let pts=[p.x,p.y,x+(p.y-p.ty)*.095,y+(p.tx-p.x)*.095,p.tx,p.ty]
 line(pts,'#48d9ff70',4.5);line(pts,'#e3ffff',1.1)
 sprite(ion,p.tx,p.ty,12+f*5)
 }else{
 let shot=p.color==='#fff1a9',spark=p.color==='#ff9635'
 if(shot){
 // A short hot streak moves with the leading edge of the round.
 let x=p.tx+(p.x-p.tx)*.48,y=p.ty+(p.y-p.ty)*.48
 line([x,y,p.tx,p.ty],'#ffad3f70',2.6)
 line([x,y,p.tx,p.ty],'#fffad0',.86)
 }else{
 sprite(hot,p.tx,p.ty,10)
 line([p.x,p.y,p.tx,p.ty],'#fffbd7',spark?1.25:1.45)
 if(spark)for(let i=0;i<3;i++){
 let a=i*2.4+p.x,r=4+12*(1-f),u=Math.cos(a)*r,v=Math.sin(a)*r
 line([p.tx+.52*u,p.ty+.52*v,p.tx+u,p.ty+v],'#fff4ad',.9)
 }
 }
 }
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
 if((draft&&!dirty)||(!draft&&mode==="ready"&&now-last<50)||document.hidden){requestAnimationFrame(frame);return}
 let dt=Math.min(.075,(now-last)/1000);last=now
 if(!modal){
 let delta=dt*(aim?.23:rate)
 if(draft)delta=0
 if(mode==='battle'){
 acc+=delta
 while(acc>=tick&&mode==='battle'){step(tick);acc-=tick}
 if(!draft&&now-lastUI>150){ui();lastUI=now}
 }else acc=0
 dirty=false;render(now,delta)
 }
 requestAnimationFrame(frame)
}
init();icons();resize();requestAnimationFrame(frame)

