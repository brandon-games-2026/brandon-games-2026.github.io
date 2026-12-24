let bg
const kinds={
 frost:['Frost pulse',90,'Slow a pack. Other weapons hit it 35% harder.',125],
 saw:['Saw launcher',110,'Slice through a lane and back. Aim down a straight.',155],
 pod:['Missile rack',155,'Split a guided salvo across dense groups.',163],
 bow:['Autocannon',70,'Four-round bursts. Aim down a long lane.',136],
 scatter:['Canister gun',80,'A fan of pellets. Cover a close bend.',96],
 rail:['Railgun',130,'Pierces a long file in one shot.',187],
 laser:['Laser',140,'A cutting beam sweeps across the column.',129],
 flame:['Flamethrower',90,'Sweeping fire • burns packed ranks',103],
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
let meta={skills:[0,0,0,0,0,0],gems:0,best:0,mute:false,quickDrop:true}
try{Object.assign(meta,JSON.parse(localStorage.getItem('breachline1')))}catch{}
function save(){try{localStorage.setItem('breachline1',JSON.stringify(meta))}catch{}}
const noSkills=[0,0,0,0,0,0]
let skill=noSkills
const sounds=[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>new Audio(i+'.mp3')),lastSound=sounds.map(()=>-1200)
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
// Stream the loop separately so a long track never needs a decoded Web
// Audio buffer alongside the battlefield. The mix level is baked in for iOS.
meta.music??=!meta.mute
const music=new Audio()
music.preload='none'
music.loop=true
music.src='watchpost.mp3'
function syncMusic(){
 if(!meta.music||document.hidden){
  music.pause()
 }else if(music.paused){
  // Safari may require a real touch before audible playback can begin.
  music.play().catch(()=>{})
 }
}
function audioSwitches(){
 const toggle=(id,label,on)=>'<button class="dropSetting" role="switch" aria-checked="'+on+'" data-action="'+id+'">'+label+'<i></i></button>'
 return '<div class="choices audioSettings">'+toggle('music','Music',meta.music)+toggle('mute','Effects',!meta.mute)+'</div>'
}
function unlockSound(){
 syncMusic()
 enableAudio()
}
document.addEventListener('pointerdown',unlockSound,true)
document.addEventListener('touchend',unlockSound,{capture:true,passive:true})
document.addEventListener('click',unlockSound,true)
document.addEventListener('visibilitychange',syncMusic)
window.addEventListener('pagehide',()=>music.pause())
window.addEventListener('pageshow',syncMusic)
syncMusic()
function play(i){
 if(meta.mute||performance.now()-lastSound[i]<[100,85,400,210,190,220,870,540,170,55,145,160][i])return
 lastSound[i]=performance.now()
 const volume=[.66,.34,.54,.48,.22,.18,.26,.082,.19,.22,.19,.26][i]
 if(clips[i]&&mixer.state==='running'){
 let source=mixer.createBufferSource(),gain=mixer.createGain()
 source.buffer=clips[i];source.playbackRate.value=1+.045*Math.sin(clock*41+i);gain.gain.value=volume;source.connect(gain);gain.connect(mixer.destination);source.start()
 }else{
 let a=sounds[i];a.volume=volume;a.currentTime=0;a.play().catch(()=>{})
 }
}
let strike=null,shots=[],debris=[],crosshair=null
let units=[],towers=[],effects=[],wave,hp,gold,kills,total,waiting,clock,freeze,cd,mode,aim,selected=-1,rate=1,modal='',spawnTime,earned,serial=0,waveKills
const waves=[2650,3100,3800,4550,5500,6600,7900,9400,11200,13500]
const panel=document.querySelector('article')
// A draft never spends credits or changes the live layout. Moving,
// aiming and changing the weapon all share the same paused preview.
const main=document.querySelector('main')
const names={bow:'Cannon',scatter:'Canister',flame:'Flame',bomb:'Mortar',arc:'Tesla',rail:'Railgun',laser:'Laser',frost:'Frost',saw:'Saw',pod:'Rockets'}
let draft=null,gesture=null,dirty=true
$('rack').innerHTML=Object.entries(names).map(([k,n])=>'<button data-gun="'+k+'" aria-label="'+kinds[k][0]+' '+kinds[k][1]+' credits"><i data-art="'+k+'"></i>'+n+'<small>'+kinds[k][1]+'</small></button>').join('')
function canPlace(type){return campaign?inventory(type)>0:gold>=kinds[type][1]}
function directional(k){return ['bow','flame','rail','laser','saw'].includes(k)}
function weapon(type,x,y,paid=0){
 let facing=Math.atan2((210-x)*.65,Math.max(32,y*.53))
 return loadRig({type,x,y,paid,angle:facing,facing,arc:campaign?({bow:32,rail:18,flame:42,laser:38,saw:24}[type]||54):90,focus:directional(type)&&!(campaign&&type==='bow'),priority:0,volley:0,shatters:0,spreads:0,round:0,score:0,assists:0,burst:0,level:1,timer:0,scan:0},campaign&&type==='bow'?Math.max(0,nextRig()):0)
}
// A gun has two independent settings. The active tool controls touches,
// while focus and arc determine what fires after deployment.
let editTool='move'
const layoutHistory=[]
const fine=$('fine'),loupe=$('loupe'),dropZone=$('dropZone')
fine.innerHTML=workshop.svg('back')+'<span>Fine move</span>'+workshop.svg('next')
let fineDrag=null
// Only a drag started outside the editor can commit on release. Purchases,
// changes to an open preview and barrier angles always need confirmation.
function quickPlacement(){
 return !!(meta.quickDrop&&campaign&&!trial&&mode==='ready'&&gesture?.active&&
  !gesture.before&&draft&&draft.type!=='barrier')
}
function dropStatus(outside=false){
 const active=quickPlacement()
 if(!active){if(!dropZone.hidden)dropZone.hidden=true;return}
 if(dropZone.hidden)dropZone.hidden=false
 const invalid=$('deploy').disabled
 const label=outside?'Release to cancel':invalid?'Move to an open spot':draft.original?'Release to move':'Release to deploy'
 const title=dropZone.querySelector('strong')
 if(title.textContent!==label){
  title.textContent=label
  dropZone.querySelector('i').style.backgroundImage=$('editing').querySelector('i').style.backgroundImage
  dropZone.querySelector('span').textContent=outside?'Slide back onto the map to keep moving':'Drag back here to cancel'
 }
 dropZone.classList.toggle('invalid',outside||invalid)
}
function showLens(e,r){
 // Keep the magnifier near the finger, above or below it. Don't flip sides
 // at the center of the battlefield. Coordinates are local to the section.
 const x=e.clientX-r.left,y=e.clientY-r.top
 const size=Math.min(108,Math.max(76,height*.24))
 if(loupe.hidden)loupe.classList.toggle('below',y<size+46)
 else if(y<size+38)loupe.classList.add('below')
 else if(y>size+65)loupe.classList.remove('below')
 const top=loupe.classList.contains('below')?y+44:y-size-44
 loupe.hidden=false
 loupe.style.width=loupe.style.height=size+'px'
 loupe.style.transform='translate3d('+Math.round(Math.max(5,Math.min(width-size-5,x-size/2)))+'px,'+
  Math.round(Math.max(5,Math.min(height-size-5,top)))+'px,0)'
}
$('undo').innerHTML=workshop.svg('undo')+'Undo'
$('moveUnit').innerHTML=workshop.svg('moveUnit')+'Move'
$('aimUnit').innerHTML=workshop.svg('reach')+'Aim'
function storeLayout(layout,rails=barriers){
 const previous={units:towers,rails:barriers}
 if(!installLayout(layout,rails))return false
 if(campaign&&!trial&&mode==='ready'){
  layoutHistory.push(previous)
  if(layoutHistory.length>12)layoutHistory.shift()
 }
 return true
}
$('undo').onclick=()=>{
 if(modal||draft||!campaign||trial||mode!=='ready'||!layoutHistory.length)return
 const {units,rails}=layoutHistory.at(-1)
 if(!installLayout(units,rails))return notify('Cannot restore this layout')
 for(const t of towers)if(t.build)loadRig(t,t.rig)
 layoutHistory.pop()
 remember();ui();notify('Layout restored')
}
function placeUI(){
 dirty=true
 let edit=draft?.original,deploy=$('deploy')
 main.classList.toggle('planning',!!draft)
 main.classList.toggle('moving',!!edit)
 main.classList.toggle('barricading',draft?.type==='barrier')
 $('placement').hidden=!draft
 if(!dropZone.hidden)dropZone.hidden=true
 if(draft)dropZone.querySelector('strong').textContent=''
 $('undo').hidden=!campaign||trial||mode!=='ready'||!!draft||!layoutHistory.length
 main.classList.toggle('placingGun',!!draft&&draft.type!=='barrier')
 $('tips').className=''
 for(let b of $('rack').children){
 let k=b.dataset.gun
 b.disabled=!campaign&&!canPlace(k)
 b.classList.toggle('unavailable',campaign&&!trial&&!canPlace(k))
 b.classList.toggle('testing',trial&&towers[0]?.type===k)
 b.classList.toggle('selected',draft?.type===k)
 }
 if(!draft)return
 if(draft.type==='barrier')return barrierUI()
 const d=draft,strip=$('editing')
 $('tips').hidden=false
 let key=d.build?(trial?'test':'unit')+d.rig+d.build.path+d.build.mk:d.type
 if(strip.dataset.type!==key){
  strip.dataset.type=key
  strip.querySelector('i').style.backgroundImage=d.build?'url('+rigImage(d.build)+')':$('rack').querySelector('[data-gun="'+d.type+'"] i').style.backgroundImage
  strip.querySelector('span').textContent=d.build?(trial?routes[d.build.path].name:rigName(d.rig)):kinds[d.type][0]
 }
 $('inspectUnit').hidden=!edit||trial||!campaign
 $('recall').hidden=!edit||!campaign||trial
 deploy.innerHTML=edit?'Apply':campaign?'Deploy':'Deploy<small>'+kinds[d.type][1]+' credits</small>'
 updateArc()
}
function updatePosition(){
 const d=draft
 let note=''
 if(d.placed){
  if(towers.some(t=>t!==d.original&&Math.hypot(t.x-d.x,t.y-d.y)<31))note='Too close to another gun'
  else if(barriers.some(b=>railDist(b,d.x,d.y)<24))note='Move farther from the barrier'
 }
 const invalid=!d.placed||!!note||(!d.original&&!canPlace(d.type))
 if($('deploy').disabled!==invalid)$('deploy').disabled=invalid
 fine.disabled=!d.placed
 loupe.classList.toggle('invalid',invalid)
 dropStatus()
 const tip=$('tips')
 tip.classList.toggle('error',!!note)
 const text=note||(!d.placed?'Tap the map to position your gun':quickPlacement()?'Release on the map':editTool==='aim'?'Drag gold edges · Tap to aim':'Tap a spot or slide Fine move')
 if(tip.textContent!==text)tip.textContent=text
 dirty=true
}
function updateArc(){
 const d=draft
 const aiming=editTool==='aim'
 $('moveUnit').setAttribute('aria-pressed',String(!aiming))
 $('aimUnit').disabled=!d.placed
 $('aimUnit').setAttribute('aria-pressed',String(aiming))
 $('focus').setAttribute('aria-pressed',String(!d.focus))
 $('focus').textContent='Auto 360°'
 $('focus').disabled=!d.focus
 $('angle').disabled=!d.focus
 $('arcWidth').hidden=!aiming
 fine.hidden=aiming
 syncArcReadout()
 updatePosition()
}
function syncArcReadout(){
 const d=draft
 arcControl.value=d.arc
 fillTrack(arcControl)
 $('arcWidth').firstChild.textContent=d.arc+'°'
 $('editing').querySelector('small').textContent=Math.round(range(d))+' range · '+(d.focus?d.arc+'° · +30%':'Auto')
}
function useTool(tool){
 if(!draft||draft.type==='barrier')return
 if(tool==='aim'&&!draft.placed)return
 editTool=tool==='aim'?'aim':'move'
 if(tool==='aim'){
  if(!draft.focus&&!draft.custom)draft.facing=draft.angle=laneBearing(draft)
  draft.focus=draft.custom=true
 }else if(tool==='auto')draft.focus=false
 updateArc()
}
$('moveUnit').onclick=()=>useTool('move')
$('aimUnit').onclick=()=>useTool('aim')
$('focus').onclick=()=>useTool('auto')
$('inspectUnit').onclick=()=>towerMenu(towers.indexOf(draft.original))
function returnGun(a){
 if(!a||!storeLayout(towers.filter(t=>t!==a)))return
 gold+=Math.floor(a.paid*.75)
 remember();discard();closePanel();play(0)
 notify(campaign?'Returned to rack':'Gun sold')
}
$('recall').onclick=()=>returnGun(draft.original)
// Keep barrier edits separate from the live field until Apply. The touch
// target extends beyond the short rail, yielding to a closer gun.
function pickBarrier(p){
 let best=null,range=Math.max(10,20/(zoom*Math.min(sx,sy)))
 const gun=towers[pickTower(p)]
 if(gun)range=Math.min(range,Math.hypot(gun.x-p.x,gun.y-p.y))
 for(const b of barriers){
  const d=railDist(b,p.x,p.y)
  if(d<range){best=b;range=d}
 }
 return best
}
function planBarrier(original=null){
 if(!campaign||trial||mode!=='ready'||draft||(!original&&barriers.length>=railLimit))return
 draft={type:'barrier',x:0,y:0,angle:0,...original,original,placed:!!original}
 ui()
}
function proposedRails(d,remove=false){
 const {x,y,angle}=d,b={x,y,angle}
 if(remove)return barriers.filter(a=>a!==d.original)
 return d.original?barriers.map(a=>a===d.original?b:a):[...barriers,b]
}
let flowDelay
function barrierUI(){
 const d=draft,edit=d.original
 const degrees=Math.round(d.angle*180/Math.PI)
 $('railAngle').value=degrees
 fillTrack($('railAngle'))
 if($('rotateRail').dataset.degrees!==String(degrees)){
  $('rotateRail').dataset.degrees=degrees
  $('rotateRail').innerHTML='Rotate ↻<small>'+degrees+'°</small>'
 }
 const title='Barrier '+(edit?barriers.indexOf(edit)+1:barriers.length+1)+' / '+railLimit
 if($('railInfo').firstChild.textContent!==title)$('railInfo').firstChild.textContent=title
 const label=edit?'Apply':'Place'
 if($('deploy').textContent!==label)$('deploy').textContent=label
 const tips=$('tips')
 tips.hidden=false
 const error=d.placed&&railError(d,barriers.filter(a=>a!==edit),towers)
 $('deploy').disabled=!d.placed||!!error
 tips.className=error?'error':''
 const text=error||(!d.placed?'Tap a road to steer the horde':'Drag to move · Rotate to steer')
 if(tips.textContent!==text)tips.textContent=text
 clearTimeout(flowDelay)
 d.preview=false;dirty=true
 if(!d.placed||error)return
 // Coalesce moves. A second field keeps previewing and canceling side
 // effect free, even if the proposed layout would close the pass.
 flowDelay=setTimeout(()=>{
  if(draft!==d)return
  d.preview=navigation(towers,proposedRails(d),previewField)
  if(!d.preview){
   tips.textContent='Leave a wider route to the gate'
   tips.className='error';$('deploy').disabled=true
  }
  dirty=true
 },80)
}
function commitBarrier(remove=false){
 const d=draft
 if(!storeLayout(towers,proposedRails(d,remove)))return notify('Leave a wider route to the gate')
 remember();discard();play(0)
}
$('rotateRail').onclick=()=>{
 draft.angle=(Math.round(draft.angle*180/Math.PI)+30)%180*Math.PI/180
 barrierUI()
}
$('railAngle').oninput=()=>{
 if(draft?.type!=='barrier')return
 draft.angle=+$('railAngle').value*Math.PI/180
 barrierUI()
}
$('removeRail').onclick=()=>commitBarrier(true)
function plan(type,at,original=null,rig){
 editTool='move'
 aim=''
 if(original)draft={...original,original,placed:true}
 else if(draft){
 draft.type=type
 if(!draft.custom)draft.focus=directional(type)
 }
 else draft={...weapon(type,210,270),placed:false}
 if(rig!=null)loadRig(draft,rig)
 if(at)setPosition(at)
 ui()
}
// Start a new preview looking along the longest nearby approach.
// Prefer enemies approaching the muzzle. Never change a manual bearing.
function laneBearing(t){
 let best=-Infinity,angle=0,r=range(t)
 for(let n=0;n<48;n++){
  let a=n*tau/48,u=Math.sin(a),v=-Math.cos(a),score=0
  for(let d=20;d<=r;d+=9){
   let x=t.x+u*d,y=t.y+v*d
   if(y<0||y>=530||!roadAt(x,y))continue
   let i=index(x,y)
   score+=1.1-.85*(dx[i]*u+dy[i]*v)
   if(traffic[cellAt(x,y)])score+=.8
  }
  if(score>best){best=score;angle=a}
 }
 return angle
}
function setPosition({x,y}){
 let d=draft
 if(d.type==='barrier'){
  d.x=Math.round(x);d.y=Math.round(y);d.placed=true
  return barrierUI()
 }
 d.x=Math.max(18,Math.min(402,x));d.y=Math.max(19,Math.min(514,y))
 if(!d.custom&&!d.original)d.facing=campaign&&d.focus?laneBearing(d):Math.atan2((210-d.x)*.65,Math.max(32,d.y*.53))
 d.angle=d.facing;d.placed=true
 if($('aimUnit').disabled)$('aimUnit').disabled=false
 updatePosition()
}
// This relative pad stays within thumb reach even for a turret at the top
// of the map. Short taps on the edges move exactly one world unit.
fine.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||!draft?.placed||gesture||pinch||arcDrag||fineDrag)return
 const r=fine.getBoundingClientRect()
 fineDrag={id:e.pointerId,px:e.clientX,py:e.clientY,x:draft.x,y:draft.y,
  cx:r.left+r.width/2,cy:r.top+r.height/2,w:r.width,h:r.height}
 fine.setPointerCapture(e.pointerId)
}
function fineMove(e){
 const a=fineDrag
 if(!a||a.id!==e.pointerId||!draft)return
 const dx=e.clientX-a.px,dy=e.clientY-a.py
 if(Math.hypot(dx,dy)>3)a.moved=true
 if(!a.moved&&e.type!=='pointerup')return
 let x=dx*.34/(sx*zoom),y=dy*.34/(sy*zoom)
 if(!a.moved){
  const u=(a.px-a.cx)/a.w,v=(a.py-a.cy)/a.h
  if(Math.max(Math.abs(u),Math.abs(v))<.12)return
  x=Math.abs(u)>=Math.abs(v)?Math.sign(u):0
  y=x?0:Math.sign(v)
 }
 setPosition({x:a.x+x,y:a.y+y})
}
function endFine(e){
 if(!fineDrag||fineDrag.id!==e.pointerId)return
 if(e.type==='pointerup')fineMove(e)
 else if(draft)setPosition(fineDrag)
 fineDrag=null
}
fine.onpointermove=fineMove
fine.onpointerup=fine.onpointercancel=fine.onlostpointercapture=endFine
fine.onkeydown=e=>{
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(!delta||!draft?.placed)return
 e.preventDefault()
 setPosition({x:draft.x+delta[0],y:draft.y+delta[1]})
}
function discard(){
 fineDrag=null
 draft=gesture=null;$('loupe').hidden=true
 ui()
}
// Use the same captured gesture for the whole slider drag, including
// when a finger strays above or below the track. Keep native keyboard input.
function fillTrack(input){
 input.style.setProperty('--fill',100*(input.value-input.min)/(input.max-input.min)+'%')
}
const arcControl=$('angle')
let arcDrag=null
function cancelSlider(){
 if(!arcDrag||!draft)return
 arcDrag.slider.value=arcDrag.value
 arcDrag.slider.oninput()
 draft.custom=arcDrag.custom
}
arcControl.oninput=()=>{
 if(!draft)return
 draft.arc=+arcControl.value;draft.custom=true;updateArc()
}
for(const slider of [arcControl,$('railAngle')]){
 const slide=e=>{
  if(arcDrag?.id!==e.pointerId||!draft)return
  const fraction=Math.max(0,Math.min(1,(e.clientX-arcDrag.x)/arcDrag.width))
  slider.value=Math.round(+slider.min+fraction*(slider.max-slider.min))
  slider.oninput()
 }
 slider.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||slider.disabled||!draft||gesture||pinch||arcDrag)return
  e.preventDefault()
  const r=slider.getBoundingClientRect()
  arcDrag={id:e.pointerId,x:r.left+12,width:r.width-24,slider,value:slider.value,custom:draft.custom}
  slider.setPointerCapture(e.pointerId)
  slide(e)
 }
 slider.onpointermove=slide
 slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=e=>{
  if(e.type==='pointerup')slide(e)
  if(arcDrag?.id===e.pointerId){
   if(e.type!=='pointerup')cancelSlider()
   arcDrag=null
  }
 }
}
$('range').onclick=()=>testGun(towers[0]?.type||'bow',false,towers[0]?.rig??0)
$('exitTrial').onclick=()=>leaveRange()
$('cancel').onclick=discard
$('deploy').onclick=commitGun
function commitGun(){
 if(!draft||$('deploy').disabled||modal)return
 if(draft.type==='barrier')return commitBarrier()
 const {x,y,type,focus,facing,arc,original}=draft
 let cost=original||campaign?0:kinds[type][1]
 let updated={...(original||weapon(type,x,y,cost)),x,y,focus,facing,arc,angle:facing,sweep:0,jet:null,beam:null,ignite:0}
 if(draft.build){updated.rig=draft.rig;updated.build=draft.build}
 updated.priority=draft.priority
 let layout=original?towers.map(t=>t===original?updated:t):[...towers,updated]
 if(!storeLayout(layout))return notify('Leave a route through the pass')
 gold-=cost;remember();discard();play(0)
 if(campaign&&!trial){
  const name=updated.build?rigName(updated.rig):names[type]
  placementFeedback(name+(!original?' deployed':original.x!==x||original.y!==y?' moved':' updated'),updated)
 }else burst(x,y,21,'#ffcf69')
}
let feedbackTimer
function placementFeedback(label,gun){
 const tip=$('tips')
 clearTimeout(feedbackTimer)
 tip.classList.add('success')
 tip.textContent='✓ '+label
 feedbackTimer=setTimeout(()=>{
  if(!tip.classList.contains('success'))return
  tip.classList.remove('success')
  if(!draft&&!modal&&mode==='ready'&&campaign&&!trial)briefing()
 },1150)
 if(reduceMotion.matches)return
 const pulse=document.createElement('div')
 pulse.className='dropPulse'
 pulse.style.left=(width/2+panX+(gun.x-210)*sx*zoom)+'px'
 pulse.style.top=(height/2+panY+(gun.y-300)*sy*zoom)+'px'
 field.parentNode.append(pulse)
 setTimeout(()=>pulse.remove(),360)
}
let zoom=1,panX=0,panY=0,pinch=null,ignoreTap=0
const pointers=new Map()
function resetView(){
 zoom=1;panX=panY=0;dirty=true;$('fit').hidden=true
}
$('fit').onclick=resetView
function mapPoint(e,r=field.getBoundingClientRect()){
 return {x:(e.clientX-r.left-r.width/2-panX)/(sx*zoom)+210,y:(e.clientY-r.top-height/2-panY)/(sy*zoom)+300}
}
function selectWeapon(type){
 if(!draft?.original&&canPlace(type))plan(type)
}
function pickTower(p){
 let near=Infinity,pick=-1
 towers.forEach((t,j)=>{
 let dist=Math.hypot((p.x-t.x)*sx,(p.y-t.y)*sy)*zoom
 if(dist<near&&dist<Math.max(25,19*zoom*Math.min(sx,sy))){pick=j;near=dist}
 })
 return pick
}
function spread(){
 let [a,b]=pointers.values(),r=field.getBoundingClientRect()
 return {x:(a.clientX+b.clientX-r.left*2-width)/2,y:(a.clientY+b.clientY-r.top*2-height)/2,d:Math.max(5,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
}
// Keep a drag owned by its starting surface, even across the HUD. Do not
// intercept menu scrolling or the Workshop's independent gesture handlers.
function holdGameTouch(e){
 if(e.cancelable)e.preventDefault()
}
for(const surface of main.querySelectorAll(':scope > header,:scope > section,:scope > footer')){
 surface.addEventListener('touchmove',holdGameTouch,{passive:false})
 surface.addEventListener('gesturestart',holdGameTouch,{passive:false})
}
// The rack is taller than the distance needed to recognize a drag.
// Show the pickup immediately, before the pointer reaches playable ground.
const carry=$('carry')
function grabCard(e,card,rig){
 const source=e.currentTarget
 gesture={card,rig,id:e.pointerId,px:e.clientX,py:e.clientY,source}
 source.setPointerCapture(e.pointerId)
}
function liftCard(g,e){
 if(!g.lifted){
  if(Math.hypot(e.clientX-g.px,e.clientY-g.py)<9)return
  g.lifted=true
  carry.replaceChildren(g.source.querySelector('i,svg').cloneNode(true))
  carry.hidden=false
 }
 const x=Math.max(4,Math.min(innerWidth-60,e.clientX-28))
 carry.style.transform='translate3d('+x+'px,'+Math.max(5,e.clientY-81)+'px,0)'
}
for(let b of $('rack').children){
 b.onpointerdown=e=>{
 if(pointers.size||!e.isPrimary||b.disabled||trial||!canPlace(b.dataset.gun))return
 grabCard(e,b.dataset.gun)
 }
 b.onclick=()=>{
 let k=b.dataset.gun
 if(trial)return testGun(k)
 if(campaign&&!canPlace(k))return gunCard(k)
 selectWeapon(k)
 }
}
field.onpointerdown=e=>{
 if(modal||e.button!==0)return
 // A second finger takes the map back from a tentative drag.
 if(fineDrag||arcDrag||gesture?.card||pinch||pointers.size>=2)return
 ignoreTap=0
 field.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,e)
 if(pointers.size>1){
 const pending=gesture
 gesture=null;crosshair=null;loupe.hidden=true
 rollbackDrag(pending)
 pinch={...spread(),zoom,panX,panY};return
 }
 const p=mapPoint(e)
 if(campaign&&!trial&&mode==='battle'&&cd.fire<=0)crosshair=p
 const wall=!draft&&campaign&&!trial&&mode==='ready'?pickBarrier(p):null
 const pick=!draft&&!aim&&(!campaign||mode==='ready')?pickTower(p):-1
 const base=draft?.placed?draft:wall||towers[pick]
 const grabbed=base&&(!draft||Math.hypot((p.x-base.x)*sx,(p.y-base.y)*sy)*zoom<25)
 const grip=draft?.placed&&draft.type!=='barrier'&&editTool==='aim'?grabArc(draft,p):null
 if(grip)dirty=true
 gesture={id:e.pointerId,start:p,wall,pick,grip,before:draft&&{...draft},
  offset:grabbed?{x:base.x-p.x,y:base.y-p.y}:null}
}
// Restore the preview from pointer-down on interruption or out-of-bounds drop.
function rollbackDrag(g){
 if(!g?.active||!draft)return
 draft=g.before||null
 g.active=false
 ui()
}
function insideBoard(p){
 return p.x>=0&&p.x<=420&&p.y>=0&&p.y<=540
}
// Zoom can put valid map coordinates under the toolbar. Only accept drops
// on the visible field, including when the camera is panned.
function canDrop(p,e,r){
 if(!insideBoard(p))return false
 return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
}
function movePreview(g,p,e,r){
 if(!canDrop(p,e,r)){
  $('loupe').hidden=true
  if(e.type==='pointerup')rollbackDrag(g)
  else{dropStatus(true);$('tips').textContent='Release outside to cancel'}
  return
 }
 if(g.offset&&g.active)p={x:p.x+g.offset.x,y:p.y+g.offset.y}
 if(g.active&&e.pointerType==='touch'&&e.type!=='pointerup')showLens(e,r)
 setPosition(p)
 if(draft.type==='barrier')loupe.classList.toggle('invalid',$('deploy').disabled)
 if(e.type==='pointerup'&&quickPlacement()){
  g.dropped=true;g.active=false
  dropZone.hidden=true
  if(!$('deploy').disabled)commitGun()
  // Invalid drops stay editable and the original layout stays intact.
  if(draft)updatePosition()
 }
}
function drag(e){
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,e)
 else if(gesture?.id!==e.pointerId)return
 if(pinch&&pointers.size>=2){
 let s=spread()
 zoom=Math.max(1,Math.min(3.5,pinch.zoom*s.d/pinch.d))
 let limitX=Math.max(0,(420*sx*zoom-width)/2),limitY=height*(zoom-1)/2
 panX=Math.max(-limitX,Math.min(limitX,s.x-(pinch.x-pinch.panX)*zoom/pinch.zoom))
 panY=Math.max(-limitY,Math.min(limitY,s.y-(pinch.y-pinch.panY)*zoom/pinch.zoom))
 dirty=true;$('fit').hidden=zoom<=1.01
 return
 }
 let g=gesture
 if(!g||g.id!==e.pointerId||modal)return
 const r=field.getBoundingClientRect(),p=mapPoint(e,r)
 if(crosshair){crosshair=p;return}
 if(g.card){
  if(!g.active&&!canDrop(p,e,r)){
   if(e.type!=='pointerup')liftCard(g,e)
   return
  }
  if(!g.active){
   carry.hidden=true
   if(g.card==='barrier')planBarrier()
   else if(g.rig!=null)plan('bow',null,towers[onField(g.rig)],g.rig)
   else selectWeapon(g.card)
   g.active=true
  }
  if(draft)movePreview(g,p,e,r)
  return
 }
 if(trial&&mode==='battle'||aim)return
 const moved=Math.hypot((p.x-g.start.x)*sx,(p.y-g.start.y)*sy)*zoom
 if(g.grip&&draft&&editTool==='aim'){
  if(g.active||moved>=3){
   g.active=true
   return adjustArc(g,p)
  }
  if(e.type!=='pointerup'||g.grip.onTab)return
 }
 const threshold=e.pointerType==='touch'&&!draft?12:7
 if(!g.active&&moved<threshold&&e.type!=='pointerup')return
 if(moved>=threshold)g.active=true
 if(!draft&&g.active){
  if(g.wall)planBarrier(g.wall)
  else if(trial){
   if(mode==='end')testGun(towers[0].type,true)
   plan(towers[0].type,null,towers[0])
  }else if(g.pick>=0){
   const t=towers[g.pick];plan(t.type,null,t)
  }else return
 }
 if(!draft)return
 if(draft.type==='barrier'||editTool!=='aim'){
  if(!g.active&&g.offset&&Math.hypot(g.offset.x*sx,g.offset.y*sy)*zoom<8)return
  return movePreview(g,p,e,r)
 }
 const u=p.x-draft.x,v=draft.y-p.y
 if(Math.hypot(u*sx,v*sy)*zoom<10)return
 draft.facing=draft.angle=Math.atan2(u,v)
 draft.focus=draft.custom=true
 dirty=true
}
field.onclick=e=>{
 if(draft||modal||performance.now()<ignoreTap)return
 let p=mapPoint(e)
 if(trial){
 if(mode==='battle')return
 if(mode==='end')testGun(towers[0].type,true)
 let t=towers[0];plan(t.type,pickTower(p)===0?null:p,t);return
 }
 if(campaign&&mode==='battle'){
 if(cd.fire>0||p.x<0||p.x>420||p.y>540)return
 launchMissile(p);return
 }
 if(aim){
 if(p.x<0||p.x>420)return notify('Target the pass')
 strike={...p,time:0,index:0,hits:0};cd.fire=14/(1+.15*skill[3]);aim='';play(2);ui();return
 }
 const wall=campaign&&mode==='ready'?pickBarrier(p):null
 if(wall)return planBarrier(wall)
 let pick=pickTower(p)
 if(pick>=0){
  if(!campaign)return towerMenu(pick)
  const t=towers[pick]
  return plan(t.type,null,t)
 }
 if(campaign){
  if(!insideBoard(p))return
  if(nextRig()>=0)return plan('bow',p)
  return notify('Select a turret or open Specialists')
 }
 if(gold<70)return notify('Need 70 credits to build')
 plan('bow',p)
}
document.addEventListener('pointermove',drag)
// Quick fire uses the same flight time, damage and cooldown as manual fire.
// Only scan when pressed, and lead a dense group by its current movement.
function missileFlight(){return .32-.04*rank('fire_mod0')}
function reloadTime(){return 3.2/(1+.15*rank('reload'))}
$('missile').onclick=()=>{
 if(!campaign||trial||mode!=='battle'||modal||crosshair||cd.fire>0)return
 let target,highest=-1
 for(let a of units){
  if(a.hp<=0||a.y<0)continue
  let k=cellAt(a.x,a.y)
  let density=2*pop[k]+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols]
  if(density>highest){target=a;highest=density}
 }
 if(!target)return notify('Waiting for enemies')
 let time=missileFlight()
 launchMissile({x:Math.max(0,Math.min(420,target.x+target.vx*time)),y:Math.max(0,Math.min(529,target.y+target.vy*time))})
}
function launchMissile(p){
 if(p.x<0||p.x>420||p.y<0||p.y>540||cd.fire>0||modal||mode!=='battle'||trial)return
 rockets.push({...p,age:0,flight:missileFlight()})
 cd.fire=reloadTime();play(2);ui()
}
// A captured touch can generate a compatibility click on the rebuilt rack.
// Ignore only that click, never the next deliberate press.
let skipClick=false
document.addEventListener('pointerdown',()=>{skipClick=false},true)
document.addEventListener('click',e=>{
 if(skipClick&&e.isTrusted&&e.detail&&performance.now()<ignoreTap){
  skipClick=false;e.preventDefault();e.stopImmediatePropagation()
 }
},true)
function release(e){
 if(pinch)ignoreTap=performance.now()+350
 if(gesture?.id===e.pointerId){
 const g=gesture,wasDragging=g.active
 if(g.grip)dirty=true
 if(e.type==='pointerup'){
 drag(e)
 if(wasDragging||g.active||g.dropped||g.lifted){ignoreTap=performance.now()+240;skipClick=true}
 if(crosshair){launchMissile(crosshair);ignoreTap=performance.now()+200}
 }else rollbackDrag(g)
 loupe.hidden=carry.hidden=true
 crosshair=null;gesture=null
 }
 pointers.delete(e.pointerId)
 if(!pointers.size)pinch=null
}
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
field.addEventListener('lostpointercapture',release)
function clearGameTouches(){
 if(gesture||pinch){ignoreTap=performance.now()+350;skipClick=true}
 rollbackDrag(gesture);loupe.hidden=carry.hidden=true
 if(fineDrag)endFine({pointerId:fineDrag.id,type:'cancel'})
 cancelSlider()
 pointers.clear();arcDrag=pinch=gesture=crosshair=null
}
window.addEventListener('blur',clearGameTouches)
window.addEventListener('resize',()=>{
 if(gesture||pinch||arcDrag||fineDrag)clearGameTouches()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGameTouches()})
function init(){
 campaign=false;skill=meta.skills;mission=null;resetView();chooseMap(null)
 main.classList.remove('campaign','fighting')
 $('field').setAttribute('aria-label','Red Basin. Tap to build. Drag to move. Select Aim. Drag a gold edge to resize or the center to rotate.')
 $('forge').disabled=false;$('forge').setAttribute('aria-label','Tech lab')
 for(let b of $('rack').children){
 let [name,cost]=kinds[b.dataset.gun]
 b.lastElementChild.textContent=cost;b.setAttribute('aria-label',name+' '+cost+' credits')
 }
 draft=gesture=null;units=[];barriers=[]
 installLayout([{...weapon('bow',151,143),focus:false}])
 effects=[];wave=1;hp=150+skill[2]*50;gold=190+skill[1]*30
 kills=earned=0;rate=1;prepare();closePanel()
}
function create(x,y,t){
 let hp=[1,1,3.5,145][t]*(1+.185*(wave-1))
 if(campaign&&mission?.tier>=3&&units.length<105&&clock===0&&serial%3===0)t=2
 if(campaign)hp=mission.life*(t===2?1.65:1)*(.75+roll()*.5)
 units.push({x,y,burn:0,face:0,stride:serial%2,heat:false,x0:x,y0:y,kx:0,ky:0,previous:9999,check:serial%36,repath:0,t,vx:0,vy:0,speed:campaign?mission.speed*(t===1?1.4:t===2?.81:1)*(.87+.26*roll()):([27,46,23,19][t]+wave*1.15)*(.92+roll()*.16)*(wave===1?.89:1),id:serial++,r:[1.64,1.59,1.86,3.4][t],inv:[1,1,.55,.14][t],hp,max:hp,flash:0,chill:0})
}
// Feed a continuous stream into free space behind the last ranks.
// The spawn budget cannot accumulate a burst while frozen or at capacity.
let inlet=0
const rear=new Float32Array(73)
function reinforce(dt){
 if(waiting<=0||units.length>=capacity)return
 spawnTime=Math.min(24,spawnTime+dt*(campaign?mission.rate:190+wave*19+wave*wave*1.26)*(1+.13*Math.sin(clock*1.85))*(freeze>0?.15:1))
 if(spawnTime<1)return
 rear.fill(0)
 for(let a of units)if(a.y<0){
 let i=Math.round((a.x-80)/3.6)
 if(i>=0&&i<rear.length)rear[i]=Math.min(rear[i],a.y)
 }
 for(let tries=0;tries<rear.length&&waiting&&spawnTime>=1&&units.length<capacity;tries++){
 inlet=(inlet+29)%rear.length
 let y=rear[inlet]-3.5-roll()*1.4
 if(y< -53)continue
 let r=roll(),armor=campaign&&mission.tier?mission.armor+.016*wave:wave>=3?.025*wave:0
 let t=r<armor?2:campaign&&mission.tier?r<armor+.26?1:0:wave>=2&&r<.32?1:0
 if(!campaign&&wave%5===0&&waiting===Math.floor(total*.36))t=3
 create(80+inlet*3.6+(roll()-.5)*2.2,y,t)
 rear[inlet]=y;waiting--;spawnTime--
 }
}
function prepare(){
 crosshair=null;resetTraffic();clearDamage();shots=[];strike=null;effects=[];mode='ready';clock=freeze=spawnTime=waveKills=0;cd={fire:0,ice:0};aim='';total=waiting=waves[wave-1]
 units=[]
 if(campaign)setMission()
 else for(let j=0;j<35;j++){
 let y=2+j*3.13
 for(let x=79-j*.25;x<348+j*.25;x+=3.27){
 let u=x+roll()*1.6,v=y+roll()*1.8
 if(waiting<=(wave===1?670:240)||mask[index(u,v)]<2||v>102+12*Math.sin(u*.046)+11*Math.sin(u*.09)+roll()*9||roll()<.055)continue
 create(u,v,wave>1&&roll()<.19?1:0);waiting--
 }
 }
 towers.forEach(t=>{if(t){t.shatters=t.spreads=t.volley=0;t.burst=0;t.heat=0;t.side=0;t.fired=-10;t.beam=null;t.score=t.assists=0;t.round=0;t.sweep=0;t.direction=t.x%2<1?1:-1;t.timer=0;t.lock=null;t.scan=0;t.jet=null;t.ignite=0;t.angle=t.facing}})
 ui()
}
// Keep the existing controls (and their listeners) when switching modes.
function syncHUD(){
 const ops=campaign&&!trial
 if(ops!==main.classList.contains('operations')){
  main.classList.toggle('operations',ops)
  if(ops){
   $('gate').append($('meter'))
   $('forge').querySelector('small').textContent='Parts'
   $('rack').after($('support'))
   $('range').insertAdjacentHTML('afterbegin',workshop.svg('reach'))
   $('ice').insertAdjacentHTML('afterbegin',workshop.svg('map'))
  }else{
   $('wave').append($('meter'))
   $('forge').querySelector('small').textContent='Tech'
   $('gold').nextElementSibling.textContent='Kills'
   $('fire').removeAttribute('aria-label')
   field.parentNode.append($('support'))
   $('range').querySelector('svg').remove()
   $('ice').querySelector(':scope > svg').remove()
  }
 }
 $('pause').setAttribute('aria-label',mode==='battle'?'Pause':'Menu')
}
function ui(){
 syncHUD()
 main.classList.toggle('fighting',campaign&&!trial&&mode==='battle')
 $('hp').textContent=hp
 $('speed').textContent=rate+'×'
 $('gate').classList.toggle('danger',campaign&&hp<=(50+25*rank('fort'))*.25)
 $('meter').style.setProperty('--p',100*(campaign?hp/(50+25*rank('fort')):1-(units.length+waiting)/total)+'%')
 $('start').className=mode==='ready'?'':'active'
 if(campaign)briefing()
 else{
 $('gold').textContent=gold;$('gems').textContent=meta.gems
 $('wave').firstElementChild.textContent='Wave '+wave+' / 10'
 $('start').innerHTML=mode==='ready'?'<span>Start wave</span><small>'+(wave%5===0?'BOSS • ':'')+total+' HOSTILES</small>':'<span>'+ (waiting+units.length)+'</span><small>REMAINING</small>'
 $('tips').hidden=!aim&&(wave!==1||mode!=='ready'||towers.length>1)
 $('tips').innerHTML=aim?'Tap a target':'Select a weapon below'
 $('forge').className=talents.some((t,i)=>canLearn(i))?'selected':''
 for(let k of ['fire','ice']){
 let b=$(k);b.className=aim===k?'selected':''
 b.lastChild.nodeValue=cd[k]>0?Math.ceil(cd[k])+'s':k==='fire'?'Airstrike':'Cryo'
 b.disabled=cd[k]>0||mode==='end'
 }
 }
 placeUI()
}
// Reopen the parent with current prices and ranks, retaining the player's
// place in the list. No cached markup or duplicate purchase handlers.
// Only the title can start a swipe. Rows retain native scrolling. Swiping
// back one level keeps a parent menu's current selection and scroll offset.
const phoneSheet=matchMedia('(max-width:560px) and (orientation:portrait)')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function sheetHandle(header){
 // Claim the header swipe so a following button tap won't stop a native fling.
 header.addEventListener('touchmove',holdGameTouch,{passive:false})
 let pull=null
 header.onpointerdown=e=>{
  if(!phoneSheet.matches||!e.isPrimary||e.button!==0||e.target.closest('button'))return
  panel.getAnimations().forEach(a=>a.cancel())
  header.setPointerCapture(e.pointerId)
  pull={id:e.pointerId,y:e.clientY,x:e.clientX}
 }
 header.onpointermove=e=>{
  if(pull?.id!==e.pointerId)return
  const distance=Math.max(0,e.clientY-pull.y)
  panel.style.transform='translateY('+Math.min(180,distance*.8)+'px)'
 }
 header.onpointerup=header.onlostpointercapture=header.onpointercancel=e=>{
  if(pull?.id!==e.pointerId)return
  const dy=e.clientY-pull.y
  const dismiss=e.type==='pointerup'&&dy>60&&dy>Math.abs(e.clientX-pull.x)
  pull=null
  const position=panel.style.transform
  panel.style.transform=''
  if(dismiss)backMenu()
  else if(position&&!reduceMotion.matches)panel.animate([{transform:position},{transform:'none'}],{duration:140,easing:'ease-out'})
 }
}
const parents=[]
let menuReturn=null
function show(type,title,html,restore=null){
 const same=modal===type,top=same?panel.scrollTop:0
 if(modal&&!same&&type!=='end'&&menuReturn){
  const previous=menuReturn,scroll=panel.scrollTop
  parents.push(()=>{previous();panel.scrollTop=scroll})
 }
 if(type==='end')parents.length=0
 menuReturn=restore
 panel.style.transform=''
 panel.className=type;modal=type;$('shade').hidden=false
 for(const el of main.querySelectorAll(':scope > header,:scope > footer,:scope > section'))el.inert=true
 const nested=parents.length>0
 const back=nested?'<button class="navBack" data-action="up" aria-label="Back">'+workshop.svg('back')+'</button>':''
 const close=type==='end'?'':'<button class="navClose" data-action="close" aria-label="Close menu">'+workshop.svg('close')+'</button>'
 const heading=type==='lab'?'<h2 id="menuTitle">'+title+'</h2>':
  '<div class="menuTop">'+back+'<h2 id="menuTitle">'+title+'</h2>'+close+'</div>'
 panel.innerHTML=heading+html
 panel.scrollTop=top
 if(type!=='lab'&&type!=='end')sheetHandle(panel.querySelector('.menuTop'))
 if(!same&&phoneSheet.matches&&type!=='lab'&&!reduceMotion.matches)
  panel.animate([{transform:'translateY(16px)',opacity:.76},{transform:'none',opacity:1}],{duration:135,easing:'ease-out'})
 icons(panel)
}
function backMenu(){
 if(modal==='lab'&&workshop.back())return
 if(parents.length){
  modal='';menuReturn=null
  return parents.pop()()
 }
 exitMenu()
}
function exitMenu(){
 if(mode==='end'&&!trial){
  if(campaign)resultsPanel()
  else results(hp>0)
 }else closePanel()
}
function closePanel(){
 parents.length=0;menuReturn=null
 modal='';$('shade').hidden=true;selected=-1
 for(const el of main.querySelectorAll(':scope > header,:scope > footer,:scope > section'))el.inert=false
 ui()
}
function btn(label,action,cls='',disabled=false){
 return '<button '+(disabled?'disabled ':'')+'class="'+cls+'" data-action="'+action+'">'+label+'</button>'
}
const pic=t=>'<i data-art="'+t+'"></i>'
const option=(img,name,note,price,action,off=false,money='coin')=>btn(pic(img)+'<span class="desc">'+name+'<small>'+note+'</small></span><span class="price">'+(price==='Max'?'':pic(money))+price+'</span>',action,'',off)
const cancel=()=>btn('Back','back')
const orders=['Default','Closest to gate','Densest pack','Strongest']
function towerMenu(i){
 selected=i;aim='';ui()
 let a=draft?.original===towers[i]?draft:towers[i],s=''
 let [name,cost,desc]=kinds[a.type],fee=upgrade(a)
 let hint=['Use the standard firing pattern','Intercept the leading enemy','Aim for crowded stretches of road','Prioritize enemies with the most health']
 let order=btn('<span class="desc">Target · '+orders[a.priority||0]+'<small>'+hint[a.priority||0]+'</small></span>›','priority')
 if(campaign){
  if(a.build)name=rigName(a.rig)+' · '+rigRank(a.build)
  let active=a.priority||0
  if(a.build?.path==='spike')hint[0]='Line up the longest column'
  else if(a.build?.path==='shell')hint[0]='Aim for packs near the front'
  else if(a.focus&&['bow','flame'].includes(a.type))hint[0]='Sweep back and forth across the arc'
  let choices=orders.map((title,n)=>'<button data-action="target-'+n+'" aria-pressed="'+(n===active)+'">'+(n===active?workshop.svg('check'):'')+title+'</button>').join('')
  let summary=weaponSummary(a,Math.round(range(a))+' range · '+(a.focus?a.arc+'° arc · +30% power':'360° tracking'))
  const tech=btn(a.build?'Shared upgrades':'Upgrades','research-'+(a.type==='bow'?'guns':a.type))
  const tools=btn(workshop.svg('moveUnit')+'Move','move')+btn(workshop.svg('reach')+'Aim','aim')
  return show('tower',name,summary+
   (a.build?btn('Upgrade or change role','unit-'+a.rig,'tuneRig'):'')+
   '<div class="eyebrow">Target priority</div><div class="choices">'+choices+'</div><p>'+hint[active]+'</p>'+
   '<div class="choices">'+tools+tech+btn('Firing range','test-'+a.type)+'</div>'+btn('Back to placement','back','credits'),()=>towerMenu(i))
 }
 s='<p>'+desc+'<br>Range '+Math.round(range(a))+' • '+gold+' credits</p>'
 if(a.level<3)s+=option(a.type,'Upgrade to level '+(a.level+1),'More damage, shots and range',fee,'upgrade',gold<fee)
 else s+='<p>Fully upgraded</p>'
 show('tower',name+' • Level '+a.level,s+order+btn('Move or aim','move','credits')+btn('Sell for '+Math.floor(a.paid*.75)+' credits','sell')+cancel())
}
const price=i=>2+skill[i]*3
function canLearn(i){return skill[i]<4&&meta.gems>=price(i)&&(i<3||skill[i-3]>0)}
function forge(){lab()}
function pause(){
 crosshair=null;aim='';ui()
 if(campaign)return operationMenu()
 show('pause','Breachline','<p>Red Basin • Best wave cleared '+meta.best+'/10</p><p>Hold the gate for 10 waves. Pick a weapon and tap the map. Select Aim and tap a target to focus fire for 30% more damage, or switch to 360° tracking. Tap a deployed weapon to move, aim or upgrade it. Airstrike sweeps vertically through your target. Cryo slows the entire horde.</p>'+btn('Resume','back','credits')+audioSwitches()+btn('Restart run','ask')+btn('Operations','operations')+btn('Game library','library'),pause)
}
function results(win){
 if(campaign)return finishOperation(win)
 mode='end';aim='';ui()
 show('end',win?'Pass defended!':'The gate fell','<p>Wave '+wave+' / 10 • '+kills+' defeated<br><em>'+earned+' tech cores earned this run</em></p>'+btn('Research tech','forge')+btn('New run','reset','credits')+btn('Operations','operations'))
}
function reward(n){earned+=n;meta.gems+=n;save()}
function upgrade(t){return Math.floor(kinds[t.type][1]*(t.level===1?1.15:1.9))}
function range(t){return (t.build?.reach||kinds[t.type][3])*(1+.06*skill[5]+.07*rank('reach'))+8*(t.level-1)+6*rank(t.type+'_range')+(t.type==='bow'?20*rank('scope'):0)}
panel.onclick=e=>{
 let b=e.target.closest('button');if(!b||b.disabled)return
 let k=b.dataset.action,a=towers[selected]
 if(k==='back'||k==='up')return backMenu()
 if(k==='close')return exitMenu()
 if(modal==='lab'&&k?.startsWith('unit-')){
  menuReturn=workshop.resume()
  return garage(+k.slice(5))
 }
 if(modal==='lab')return workshop.action(k)
 if(missionAction(k))return
 if(k==='ask')show('confirm','Abandon run?','<p>Keep your tech cores and start again at wave 1.</p>'+btn('Restart','reset','credits')+cancel())
 else if(k==='quickDrop'){meta.quickDrop=!meta.quickDrop;save();operationMenu()}
 else if(k==='music'||k==='mute'){
  if(k==='music'){meta.music=!meta.music;syncMusic()}
  else{meta.mute=!meta.mute;play(0)}
  b.setAttribute('aria-checked',String(k==='music'?meta.music:!meta.mute))
  save()
 }
 else if(k==='library')location.assign('https://brandon-games-2026.github.io/')
 else if(k==='reset')init()
 else if(k==='forge')forge()
 else{
 if(!a)return
 if(k==='priority'||k.startsWith('target-')){
  if(draft?.original===a)a=draft
  a.sweep=0;a.priority=k==='priority'?((a.priority||0)+1)%orders.length:+k.slice(7)
  a.lock=null;a.scan=0;if(!draft)remember()
  let top=panel.scrollTop
  towerMenu(selected);panel.scrollTop=top
  return
 }
 if(k==='move'||k==='aim'){
  closePanel()
  if(!draft)plan(a.type,null,a)
  useTool(k);return
 }
 if(k==='sell'){
 return returnGun(a)
 }else if(k==='upgrade'){let v=upgrade(a);gold-=v;a.paid+=v;a.level++}
 burst(a.x,a.y,24,'#fff08a');play(0);closePanel()
 }
}
$('shade').onclick=e=>{if(e.target===$('shade')&&modal!=='end')backMenu()}
$('pause').onclick=pause
$('forge').onclick=forge
$('speed').onclick=()=>{rate=rate===1?2:1;ui()}
$('start').onclick=()=>{
 if(trial)return trialAction()
 if(mode==='ready'){
 if(campaign&&!towers.length)return plan('bow')
 if(campaign){layoutHistory.length=0;notify('Tap the map to fire · Hold to aim')}
 mode='battle';play(0);ui()}
 else pause()
}
let toastTimer
function notify(s){let el=$('toast');el.textContent=s;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='',1700)}
$('fire').onclick=()=>{
 if(campaign)return lab()
 if(mode!=='battle')return notify('Start a wave to call an airstrike')
 aim=aim?'':'fire';ui()
}
$('ice').onclick=()=>{
 if(campaign)return maps()
 if(mode!=='battle')return notify('Start a wave to freeze')
 freeze=4.5;cd.ice=18/(1+.15*skill[3]);play(2);ui()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal&&mode==='battle')pause()})
window.onkeydown=e=>{
 if(e.key!=='Escape')return
 if(modal)return backMenu()
 if(mode!=='end'||trial)draft?discard():pause()
}
function burst(x,y,r,color){
 effects.push({x,y,r,color,life:.39,max:.39})
}
function hit(a,d,kind="round",u=0,v=0,owner=null){
 if(a.hp<=0)return
 if(campaign&&owner){
  const k=owner.type
  if(a.t===2){
   if(k==='bow')d*=1+.15*rank('bow_breaker')
   if(k==='rail')d*=1+.15*rank('rail_punch')
   if(k==='saw')d*=1+.16*rank('saw_break')
  }
  if(k==='laser'&&a.hp<a.max*.5)d*=1+.15*rank('laser_finish')
 }
 let exposed=a.fragile>clock&&kind!=='frost'
 if(exposed)d*=1.35+.1*rank('brittle')
 a.hp-=d;a.heat=kind==='fire';a.flash=a.heat?.045:.08
 if(a.hp<=0){
 kills++;waveKills++;if(owner)owner.score++
 if(exposed&&a.chiller!==owner)a.chiller.assists++
 casualty(a,kind,u,v)
 if(campaign){
 if(rank('volatile')&&a.id%50===17)secondary.push({x:a.x,y:a.y})
 if(exposed&&rank('frost_shatter')&&++a.chiller.shatters%6===0){
  secondary.push({x:a.x,y:a.y,r:14,d:2.3*damageFactor('frost'),owner:a.chiller,ice:true})
 }
 if(a.burn>0&&a.burner?.type==='flame'&&rank('flame_spread')&&++a.burner.spreads%5===0){
  secondary.push({x:a.x,y:a.y,r:16,d:a.flux,owner:a.burner,ignite:true})
 }
 return
 }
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
function blast(x,y,r,d,air=false,owner=null){
 r*=1+.10*skill[4]
 let n=0,k=owner?.type,reach=16+(air&&campaign?4*rank('fire_mod1'):0),outer=r+reach
 const center=k==='bomb'?.2*rank('bomb_core'):k==='pod'?.15*rank('pod_shaped'):air?.25*rank('fire_core'):0
 const stun=k==='bomb'?.35*rank('bomb_shellshock'):air?.35*rank('fire_chill'):0
 nearby(x,y,outer,(a,u,v,s)=>{
 let radius=Math.sqrt(s)
 if(radius<=r){
  hit(a,d*(radius<=r*.5?1+center:1),'blast',u/(radius||1),v/(radius||1),owner);n++
  if(stun)a.chill=Math.max(a.chill,stun)
  if(k==='pod'&&rank('pod_fire'))ignite(a,owner,1.6,d*.26)
 }
 if(a.hp>0){
 let impulse=(air?155:110)*Math.min(1,(outer-radius)/reach)/(radius||1)
 shove(a,u,v,impulse)
 }
 })
 detonate(x,y,r,air)
 return n
}
let pulse=0
function chain(t,a,d,fork=false){
 if(!fork&&rank('arc_fork')){
  let other
  nearby(a.x,a.y,30,b=>{if(!other&&b!==a)other=b})
  if(other)chain(t,other,d*.55,true)
 }
 let id=++pulse
 let x=t.x+Math.sin(t.angle)*12,y=t.y-Math.cos(t.angle)*12
 for(let j=0;a&&j<(campaign?10+4*rank('jump'):21+6*t.level);j++){
 effects.push({x,y,tx:a.x,ty:a.y,life:.15,max:.15,color:'#98faff',width:1.15})
 let scale=(j>=5?1+.13*rank('arc_amp'):1)*(a.chill>0?1+.15*rank('arc_conduct'):1)
 a.pulse=id;hit(a,(campaign?2.85:1.65)*d*scale,"arc",0,0,t)
 a.chill=Math.max(a.chill,1.4+rank('surge'));x=a.x;y=a.y
 if(rank('arc_storm')&&(j+1)%10===0)secondary.push({x,y,r:12,d:d*1.6,owner:t})
 let best=Infinity
 a=null
 const find=(b,u,v,s)=>{if(b.pulse===id)return;let cost=s*(b.hp<b.max?.55:1);if(cost<best){best=cost;a=b}}
 nearby(x,y,10,find)
 if(!a)nearby(x,y,campaign?25+5*rank('arc_mod0'):43,find)
 }
}
// One angular test for both the range overlay and target acquisition.
function halfArc(t){return t.arc*Math.PI/360}
// Lay out and hit-test in CSS pixels. The map scales independently on
// each axis, while the touch targets should stay the same size on screen.
function aimControls(t){
 const x=width/2+panX+(t.x-210)*sx*zoom,y=height/2+panY+(t.y-300)*sy*zoom
 const reach=range(t)
 const grips=[-1,1,0].map(side=>{
  const a=t.facing+side*halfArc(t)
  const u=Math.sin(a)*sx*zoom*reach,v=-Math.cos(a)*sy*zoom*reach
  const len=Math.hypot(u,v),dx=u/len,dy=v/len
  // Slide the grip down its rail when the arc runs off the screen.
  const limit=Math.min(dx<0?(x-16)/-dx:dx?(width-16-x)/dx:Infinity,
   dy<0?(y-16)/-dy:dy?(height-49-y)/dy:Infinity)
  const dist=Math.max(0,Math.min(limit,side?Math.max(64,len):Math.max(30,len*.6)))
  return {side,dx,dy,len,dist,x:dx*dist,y:dy*dist}
 })
 // Fan out the two tabs on narrow arcs, leaving the true range visible.
 const [left,right,center]=grips
 const spread=Math.hypot(right.dx-left.dx,right.dy-left.dy)
 const gap=Math.max(0,22-spread*Math.min(left.dist,right.dist)/2)
 const fits=(u,v)=>x+u>=15&&x+u<=width-15&&y+v>=15&&y+v<=height-46&&
  (zoom<=1.01||x+u<width-70||y+v>72)
 for(const h of [left,right]){
  h.x+=h.side*gap*(right.dx-left.dx)/spread
  h.y+=h.side*gap*(right.dy-left.dy)/spread
  // At a map corner, put an otherwise unreachable tab in the closest
  // free space beside the turret and lead back to the real boundary.
  const free=(u,v)=>fits(u,v)&&(h===left||Math.hypot(left.x-u,left.y-v)>=36)
  if(Math.hypot(h.x,h.y)>=35&&free(h.x,h.y))continue
  let best=Infinity,tx=h.x,ty=h.y
  const angle=Math.atan2(h.dy,h.dx)
  for(let i=0;i<24;i++){
   const a=angle+h.side*i*tau/24,u=44*Math.cos(a),v=44*Math.sin(a)
   const score=Math.hypot(u-h.x,v-h.y)
   if(score<best&&free(u,v)){best=score;tx=u;ty=v}
  }
  h.x=tx;h.y=ty
 }
 center.hidden=center.dist<26||!fits(center.x,center.y)||[left,right].some(h=>Math.hypot(h.x-center.x,h.y-center.y)<25)
 return {x,y,grips}
}
function grabArc(t,p){
 const u=(p.x-t.x)*sx*zoom,v=(p.y-t.y)*sy*zoom
 if(Math.hypot(u,v)<17)return null
 let best=Infinity,hit=null
 for(const h of aimControls(t).grips){
  const along=u*h.dx+v*h.dy
  const across=Math.abs(u*h.dy-v*h.dx)
  const distance=h.hidden?Infinity:Math.hypot(h.x-u,h.y-v)
  // Prefer a direct hit on a tab. Between tabs, pick the nearest ray.
  const rail=along>=24&&along<=h.len+7&&across<14
  const score=Math.min(distance<=24?distance:Infinity,rail?across+10:Infinity)
  if(score<best){
   best=score
   hit={side:h.side,onTab:distance<14||(rail&&across<5),previous:Math.atan2(p.x-t.x,t.y-p.y),width:t.arc}
  }
 }
 return hit
}
function adjustArc(g,p){
 const grip=g.grip,u=p.x-draft.x,v=draft.y-p.y
 if(Math.hypot(u*sx,v*sy)*zoom<14){grip.previous=null;return}
 const angle=Math.atan2(u,v),delta=angle-(grip.previous??angle)
 grip.previous=angle
 // Incremental angles keep the initial finger offset, cross south cleanly
 // and let the player pull back immediately after reaching either stop.
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
 if(grip.side){
  grip.width=Math.max(+arcControl.min,Math.min(+arcControl.max,grip.width+turn*grip.side*180/Math.PI))
  const arc=Math.round(grip.width)
  if(arc===draft.arc)return
  draft.arc=arc
  draft.facing=g.before.facing+grip.side*(halfArc(draft)-halfArc(g.before))
  syncArcReadout()
 }else draft.facing+=turn
 draft.angle=draft.facing
 dirty=true
}
function drawAimControls(t){
 const {x,y,grips}=aimControls(t),selected=gesture?.grip?.side
 c.save()
 c.setTransform(ratio,0,0,ratio,x*ratio,y*ratio)
 for(const h of grips){
  if(h.hidden)continue
  const active=selected===h.side
  const color=h.side?'#ffcb65':'#76ffe3',dark='#081c2b'
  if(h.side){
   const d=Math.min(h.dist,h.len)
   const rail=[h.dx*Math.min(18,d),h.dy*Math.min(18,d),h.dx*d,h.dy*d,h.x,h.y]
   line(rail,dark,active?5:3.5)
   line(rail,active?'#fff4bd':color,active?3:1.7)
  }
  local(h.x,h.y,active?1.16:1,()=>{
   if(active)oval(0,0,17,17,color+'55',color,1.4)
   if(h.side){
    oval(0,0,11.5,11.5,active?'#fff4bd':color,dark,2.4)
    for(const i of [-2,2])line([i,-4,i,4],dark,2)
   }else{
    oval(0,0,10,10,dark,color,2)
    oval(0,0,3,3,color)
    for(const s of [-1,1]){
     line([0,s*8,0,s*13],color,2)
     line([s*8,0,s*13,0],color,2)
    }
   }
  },Math.atan2(h.dx,-h.dy))
 }
 c.restore()
}
function insideSector(t,u,v){
 return !t.focus||u*Math.sin(t.facing)-v*Math.cos(t.facing)>=Math.cos(halfArc(t))*Math.sqrt(u*u+v*v)
}
function coverage(t,active){
 let r=range(t),dir=t.facing-Math.PI/2
 let edge=active&&$('deploy').disabled?'#ff6c52':active?'#83ffdf':t.build?.color||trim[t.type]
 c.save()
 c.translate(t.x,t.y)
 c.beginPath()
 if(t.focus){
 c.moveTo(0,0);c.arc(0,0,r,dir-halfArc(t),dir+halfArc(t));c.closePath()
 }else c.arc(0,0,r,0,tau)
 c.globalAlpha=active?.13:.04;c.fillStyle=edge;c.fill()
 c.globalAlpha=.48;c.lineWidth=active?3.6:2.1;c.strokeStyle='#121815';c.stroke()
 c.globalAlpha=active?1:.85;c.lineWidth=active?1.7:1.1;c.strokeStyle=edge;c.stroke()
 if(active){
 c.rotate(t.facing)
 if(t.focus){
 if(t.type==='rail'||t.type==='laser'||t.type==='saw'){
 line([0,-20,0,-r],trim[t.type]+'bb',t.type==='rail'?7:5)
 }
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
 if(!f||u*f.x+v*f.y<0||Math.abs(u*f.y-v*f.x)>len*.205*(1+.09*rank('flame_mod1'))+1.4||!insideSector(t,u,v))return
 let direct=f.power
 if(campaign){
  if(a.burn>0)direct*=1+.09*rank('flame_heat')
  if(len>r*.5)direct*=1+.13*rank('flame_tip')
  ignite(a,t,.46+.6*rank('burn'),1.19*f.power*(1+.12*rank('flame_mod0')))
 }
 hit(a,dt*direct*((campaign?3.65:3.15)+.4*t.level)*(1.12-.32*len/r),'fire',f.x,f.y,t)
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
 let w=Math.max(1.35,(d-10)*.218*(1+.09*rank('flame_mod1')))+.45*Math.sin(4.7*a.frame+j)
 ribbonX[j]=d*x;ribbonY[j]=d*y
 halfX[j]=-w*y;halfY[j]=w*x
 }
 flameStrip(start,k,1.27,'#fb40105a')
 flameStrip(start,k,1,'#ff6a12aa')
 flameStrip(start,k,.86,'#ffc855cc')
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
 c.strokeStyle=end?'#ffbb53ee':'#fff3c8cc';c.stroke()
 }
 }
 c.restore()
}
const recoilStrength={saw:4,pod:3,frost:1,rail:5,bomb:4,scatter:4,bow:2}
function previewAngle(t,now){
 if(!sweeps(t))return t.facing
 let limit=halfArc(t),travel=(now*.001*(t.type==='bow'?1.85:.94))%(4*limit)
 return t.facing+limit-Math.abs(travel-2*limit)
}
function drawCycle(t){
 const {path,color}=t.build
 if(path==='rapid'||path==='spike'||path==='basic'){
  const n=path==='spike'?3:5
  const value=path==='rapid'?Math.floor(t.heat*n):(t.volley%n)
  if(value<=0)return
  const w=22/n
  box(t.x-12,t.y+12,24,5,2,'#09121dec')
  for(let i=0;i<n;i++)box(t.x-10.5+i*w,t.y+13,w-1,3,.45,i<value?color:'#38444d')
  if(path==='spike'&&value===2){
   const u=Math.sin(t.angle),v=-Math.cos(t.angle)
   sprite(ion,t.x+21*u,t.y+21*v,15)
  }
 }
}
function mounts(now){
 if(campaign&&mode==='ready'&&!draft){
 // Mark the inlet and the last line of defense during setup.
 for(let x of [156,210,264]){
 line([x-8,49,x,54,x+8,49],'#381f12bb',4)
 line([x-8,48,x,53,x+8,48],'#ffc660',2)
 }
 c.setLineDash([4,3])
 line([140,530,276,530],'#ff5741',2.4)
 c.setLineDash([])
 }
 if(mode==='ready'||draft||trial&&mode==='end'){
 if(!draft||draft.type==='barrier')for(let t of towers)if(t!==draft?.original)coverage(t,false)
 }
 for(let t of towers){
 if(t===draft?.original)continue
 if(t.jet)drawJet(t)
 let kick=t.build?.path==='shell'?5:t.build?.path==='spike'?4:recoilStrength[t.type]||0
 let recoil=Math.max(0,kick-(clock-(t.fired??-10))*24)
 local(t.x,t.y,.88,()=>tower(t.type,t.level,mode==='ready'?previewAngle(t,now):t.angle,recoil,t.build,t))
 if(t.build&&mode==='battle')drawCycle(t)
 if(t.build&&mode==='ready'&&!draft){
  box(t.x-9,t.y+12,18,11,3,'#0a1826',t.build.color,.85)
  c.fillStyle=t.build.color;c.font='10px barlow';c.textAlign='center';c.fillText(serialName(t.rig),t.x,t.y+21)
 }
 if(mode==='battle'&&t.timer>0&&t.cycle>.4&&(!t.build||t.build.path==='shell')){
 let charge=1-t.timer/t.cycle
 c.beginPath();c.arc(t.x,t.y,14,.65,2.49)
 c.lineWidth=2.5;c.strokeStyle='#171f24';c.stroke()
 c.beginPath();c.arc(t.x,t.y,14,.65,.65+charge*1.84)
 c.lineWidth=1.6;c.strokeStyle=t.build?.color||trim[t.type];c.stroke()
 if(t.type==='rail'&&charge>.65)sprite(ion,t.x+19*Math.sin(t.angle),t.y-19*Math.cos(t.angle),32*(charge-.65))
 }
 }
 for(const b of barriers)if(b!==draft?.original)drawBarrier(b,mode==='ready'?barriers.indexOf(b)+1:0)
 if(!draft)return
 c.fillStyle='#06100d35';c.fillRect(0,0,420,600)
 c.setLineDash([6,5]);box(3,3,414,527,4,null,'#f6ffe894',1);c.setLineDash([])
 for(let t of towers)if(t!==draft.original)oval(t.x,t.y,30,30,'#ff634016','#ffb27d91',1)
 const from=draft.original
 if(from&&Math.hypot(from.x-draft.x,from.y-draft.y)>8){
  c.save()
  c.setLineDash([4,4])
  line([from.x,from.y,draft.x,draft.y],'#e2fbffbb',1.6)
  oval(from.x,from.y,17,17,'#071d38a6','#f5feff',1.7)
  c.setLineDash([])
  c.globalAlpha=.6
  if(from.type)local(from.x,from.y,.88,()=>tower(from.type,from.level,from.facing,0,from.build))
  else drawBarrier(from)
  c.restore()
 }
 if(draft.type==='barrier'){
  if(draft.placed){
   if(draft.preview)drawFlow(draft)
   drawBarrier(draft,0,$('deploy').disabled?'#ff6852':'#7effd9')
  }
  return
 }
 if(draft.placed){
 coverage(draft,true)
 local(draft.x,draft.y,.88,()=>tower(draft.type,draft.level,draft.facing,0,draft.build))
 }
}
// Compare aligned files in narrow angle bins. Choose an actual target
// in the best file so a rail shot never aims at an empty midpoint.
const files=new Float32Array(100),leaders=Array(100)
function railTarget(t,r){
 files.fill(0);leaders.fill(null)
 nearby(t.x,t.y,r,(a,u,v,s)=>{
 if(!insideSector(t,u,v))return
 let bin=Math.floor((Math.atan2(u,-v)+Math.PI)*100/tau)%100
 files[bin]+=a.t===3?9:a.t===2?1.7:1
 if(!leaders[bin]||a.t>leaders[bin].t)leaders[bin]=a
 })
 let best=0,target=null
 for(let i=0;i<100;i++)if(leaders[i]){
 let n=files[i]+.32*(files[(i+99)%100]+files[(i+1)%100])
 if(n>best){best=n;target=leaders[i]}
 }
 return target
}
function acquire(t,r){
 if((t.type==='rail'||t.build?.path==='spike')&&!t.priority)return railTarget(t,r)
 let target=null,best=Infinity,bomb=t.build?.path==='shell'||['bomb','pod','frost'].includes(t.type),u0=Math.sin(t.angle),v0=-Math.cos(t.angle)
 nearby(t.x,t.y,r,(a,u,v,s,k)=>{
 if(!insideSector(t,u,v))return
 // Prefer the advancing edge but avoid whipping the barrel across the
 // pass for two equally threatening targets. Mortars prefer packed ranks.
 let score=dist[index(a.x,a.y)]
 if(t.priority===1)score+=s*.000001 // Break ties by distance to the mount.
 else if(t.priority===2)score-=12*(pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols])
 else if(t.priority===3)score-=10000*a.hp
 else if(t.type==='flame')score-=.82*(pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols])
 else if(bomb||t.type==='arc')score-=(bomb?3.8:1.5)*(pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols])
 else score-=11*(u*u0+v*v0)/(Math.sqrt(s)||1)+(a.t===3?58:0)
 if(score<best){best=score;target=a}
 })
 return target
}
// A focused barrel traverses its sector even in gaps. Slow down while
// crossing a file of enemies, then return quickly across empty ground.
function traverse(t,dt){
 let limit=halfArc(t),speed=t.type==='flame'?.94:1.85
 if(t.type==='bow'&&t.lock&&t.lock.hp>0){
 let u=t.lock.x-t.x,v=t.lock.y-t.y
 if(Math.abs(u*Math.cos(t.angle)+v*Math.sin(t.angle))<10)speed*=.61
 }
 t.sweep=(t.sweep||0)+(t.direction||1)*dt*speed
 if(Math.abs(t.sweep)>limit){
 t.direction=-Math.sign(t.sweep);t.sweep=Math.sign(t.sweep)*2*limit-t.sweep
 }
 t.angle=t.facing+t.sweep
}
function confined(t,angle){
 if(!t.focus)return angle
 let delta=angle-t.facing
 return t.facing+Math.max(-halfArc(t),Math.min(halfArc(t),Math.atan2(Math.sin(delta),Math.cos(delta))))
}
// A volley reserves separate clusters. Lock on at launch, then follow the
// target until impact or coast to its last position if another gun kills it.
function salvo(t,a,r,d){
 let used=[]
 for(let j=0;j<3+rank('payload');j++){
  if(j){
   let best=-Infinity
   nearby(t.x,t.y,r,(b,u,v,s,k)=>{
    if(!insideSector(t,u,v))return
    let score=pop[k]*2+pop[k-1]+pop[k+1]+pop[k-cols]+pop[k+cols]
    for(let other of used)if((other.x-b.x)**2+(other.y-b.y)**2<25**2)score-=100
    if(score>best){a=b;best=score}
   })
  }
  used.push(a)
  let u=Math.sin(t.angle),v=-Math.cos(t.angle),side=j%2?1:-1
  let x=t.x+u*9-v*side*7,y=t.y+v*9+u*side*7
  shots.push({owner:t,kind:'rocket',x,y,tx:a.x,ty:a.y,a,side,age:-j*(.11-.02*rank('pod_mod1')),flight:(.26+Math.hypot(a.x-x,a.y-y)/540)/(1+.15*rank('pod_motor')),r:13+1.5*rank('pod_mod0'),d:3.15*d})
 }
}
function frostPulse(t,a,d,echo=false){
 let x=a.x,y=a.y,r=28+3*rank('drift')
 nearby(x,y,r,b=>{
  let duration=1.8+.25*rank('frost_mod0')
  b.chill=Math.max(b.chill,duration)
  b.fragile=clock+duration;b.chiller=t
  hit(b,d*1.02*(b.burn>0?1+.25*rank('frost_shock'):1),'frost',0,0,t)
 })
 if(!echo&&rank('frost_echo'))later(.65,()=>frostPulse(t,{x,y},d*.6,true))
 effects.push({x:t.x,y:t.y,tx:x,ty:y,r,life:.48,max:.48,frost:true})
 play(4)
}
// Swept blade contact. Each body can take one hit in each direction.
function spin(p,dt){
 let distance=Math.min(p.left,dt*bladeSpeed()),x=p.x+p.u*distance,y=p.y+p.v*distance
 nearby((x+p.x)/2,(y+p.y)/2,distance/2+14,(a)=>{
  if(p.seen.size>=p.limit||p.seen.has(a.id))return
  let u=a.x-p.x,v=a.y-p.y,k=Math.max(0,Math.min(distance,u*p.u+v*p.v))
  if((u-p.u*k)**2+(v-p.v*k)**2>(a.r+6+rank('saw_mod0'))**2)return
  p.seen.add(a.id)
  hit(a,p.d*(p.back?1+rank('return')*.3:1),'round',p.u,p.v,p.owner)
  if(p.seen.size%3===1)effects.push({x:a.x,y:a.y,tx:a.x+3,ty:a.y-2,life:.1,max:.1,color:'#ff9635',width:1})
 })
 p.x=x;p.y=y;p.left-=distance
 if(p.left>0)return true
 if(p.back)return false
 if(rank('saw_burst'))blast(p.x,p.y,19,p.d*.7,false,p.owner)
 p.back=true;p.left=p.length;p.seen.clear();p.u*=-1;p.v*=-1
 return true
}
function drawBlade(p){
 let trail=[p.x,p.y,p.x-16*p.u,p.y-16*p.v]
 line(trail,'#ff710959',10);line(trail,'#ffcf73',2)
 local(p.x,p.y,1+rank('saw_mod0')/6,()=>{
  oval(1,2,8,8,'#24170d77')
  let points=[]
  for(let j=0;j<20;j++){let a=tau*j/20,r=j%2?8:5;points.push(r*Math.cos(a),r*Math.sin(a))}
  path(points,'#ffecb2','#6d330b',1)
  oval(0,0,4,4,'#3b4351','#ff9c18',1.5)
  line([-2,0,2,0],'white',1)
 },clock*23)
}
function drawRocket(p){
 if(p.age<0)return
 let f=p.age/p.flight
 let u=p.tx-p.x,v=p.ty-p.y
 let len=Math.hypot(u,v)||1
 function at(t){
  let h=Math.sin(t*Math.PI)
  return [p.x+u*t-p.side*h*23*v/len,p.y+v*t+h*(p.side*23*u/len-16)]
 }
 let [x,y]=at(f),[a,b]=at(f-.1)
 line([...at(Math.max(0,f-.28)),a,b,x,y],'#37241968',3.8)
 line([a,b,x,y],'#ffe1b7',2)
 sprite(hot,a,b,14)
 local(x,y,1,()=>{
  path([0,-6,2,-2,2,3,-2,3,-2,-2],'#f8e6c5','#452b21',.9)
  line([-1,-2,1,-2],'#ee5532',2)
 },Math.atan2(x-a,b-y))
}
function bladeSpeed(){return 254+30*rank('saw_mod1')}
function sweeps(t){
 return t.focus&&!t.priority&&(t.type==='flame'||t.type==='bow'&&t.build?.path!=='spike'&&t.build?.path!=='shell')
}
function attack(t,dt){
 t.timer-=dt;t.ignite=0
 const k=t.type,bow=k==='bow',mortar=k==='bomb',rail=k==='rail',laser=k==='laser',flame=k==='flame'
 const sweep=sweeps(t),r=range(t),l=t.level
 const config=t.build,role=config?.path,rapid=role==='rapid'
 const charged=role==='spike'&&t.volley%3===2
 if(rapid&&clock-t.fired>.38)t.heat=Math.max(0,t.heat-dt*1.75)
 const power=campaign?1+.2*rank('power'):(1+.15*skill[0])*(1+.48*(l-1))
 const d=power*(t.focus?1.3:1)*(campaign?damageFactor(k):1)*(rapid?1+.22*t.heat:1)
 const cadence=1+.14*(l-1)
 if(sweep)traverse(t,dt)
 if(laser&&t.beam){
  cut(t,dt,r,d)
  return
 }
 if(!sweep&&t.timer>.22)return
 let a=t.lock
 if(!a&&clock<t.scan)return
 if(!a||a.hp<=0||a.y>=530||clock>=t.scan||
    !insideSector(t,a.x-t.x,a.y-t.y)||(a.x-t.x)**2+(a.y-t.y)**2>r*r){
  a=t.lock=acquire(t,r);t.scan=clock+(sweep?.13:.17)
  if(!a){t.timer=Math.max(t.timer,0);t.burst=0;return}
 }
 let travel=charged?0:k==='saw'?Math.hypot(a.x-t.x,a.y-t.y)/bladeSpeed():mortar?.44-.05*rank('bomb_mod0'):rail?.035:bow||k==='scatter'?Math.sqrt((a.x-t.x)**2+(a.y-t.y)**2)/580:0
 let tx=a.x+a.vx*travel,ty=a.y+a.vy*travel
 let error=0
 if(!sweep){
  let desired=confined(t,Math.atan2(tx-t.x,t.y-ty))
  let turn=Math.atan2(Math.sin(desired-t.angle),Math.cos(desired-t.angle))
  let speed=dt*(mortar?6:flame?3.5:rail?7*(1+.15*rank('rail_mod1')):13)
  t.angle+=Math.max(-speed,Math.min(speed,turn))
  error=Math.abs(turn)-speed
 }
 if(flame){
  if(error<.44||t.jet?.[0]){t.ignite=d;play(6)}
  return
 }
 if(t.timer>0||error>.06)return
 const u=Math.sin(t.angle),v=-Math.cos(t.angle)
 const spacing=rapid?3.6:2.4
 const side=bow&&(!config||rapid)?(t.side=t.side>0?-spacing:spacing):0
 const length=rail?23:mortar?14:role==='spike'?24:rapid?20:bow?17:16
 let x=t.x+u*length-side*v,y=t.y+v*length+side*u
 t.fired=clock;t.volley++
 let interval
 if(k==='frost'){
  frostPulse(t,a,d);interval=1.45/(1+.09*rank('frost_mod1'))
 }else if(k==='saw'){
  let length=r-12
  for(let j=0;j<=rank('saw_twin');j++){
   let angle=confined(t,t.angle+(j?(t.volley%2?.16:-.16):0))
   shots.push({owner:t,kind:'saw',x:t.x+12*u,y:t.y+12*v,u:Math.sin(angle),v:-Math.cos(angle),left:length,length,limit:12+rank('teeth')*3,d:d*3.12*(j?.6:1),seen:new Set()})
  }
  interval=1.26/(1+.1*rank('saw_feed'));play(5)
 }else if(k==='pod'){
  salvo(t,a,r,d);interval=2.32/(1+.12*rank('guidance'));play(2)
 }else if(bow){
  t.burst=rapid?(t.burst+1)%(4+rank('bow_mod1')):t.volley%4
  interval=.041
  if(config){
   if(rapid)t.heat=Math.min(1,t.heat+.125)
   const cycle=1/(config.rate*(rapid?1+t.heat*(config.mk>=3?.4:.31):1))
   const burst=rapid?(t.burst?.73:1.81):1/(1+.05*rank('bow_mod1'))
   interval=cycle*burst/(1+.18*rank('rpm'))
  }
  play(rapid?9:role==='spike'?10:role==='shell'?11:1)
 }else if(mortar){
  let len=Math.min(r,Math.hypot(tx-t.x,ty-t.y))
  tx=t.x+u*len;ty=t.y+v*len
  let radius=campaign?22+3*rank('shell'):26+3*l
  shots.push({owner:t,x,y,tx,ty,age:0,flight:travel,r:radius,d:(campaign?3.7:2.05)*d})
  interval=campaign?1.43/(1+.09*rank('bomb_mod1')):1.11;play(3)
 }else if(k==='arc'){
  chain(t,a,d);interval=campaign?.55/(1+.09*rank('arc_mod1')):.45;play(4)
 }else if(rail){
  interval=1.02/(1+.12*rank('magnet'));play(5)
  const angle=t.angle,width=3.8+.6*rank('rail_mod0'),cap=18+rank('bore')*6
  lance(t,angle,r,6.8*d,width,cap,'rail')
  if(rank('rail_echo'))later(.2,()=>lance(t,angle,r,6.8*d*.55,width,cap,'rail'))
 }else if(laser){
  t.beam={age:0,duration:.64+.12*rank('lens'),base:t.angle,sign:t.direction||1}
  t.direction=-t.beam.sign
  cut(t,dt,r,d);interval=t.beam.duration+.78-.09*rank('laser_mod1');play(7)
 }else{
  interval=.51/(1+.09*rank('scatter_mod1'));play(8)
 }
 t.cycle=interval/cadence
 t.timer=Math.max(-dt*.99,t.timer)+t.cycle
 if(k==='arc'||k==='pod'||k==='frost'||k==='saw'||laser)return
 effects.push({x,y,tx:x+u*8,ty:y+v*8,life:.082,max:.082,color:'#ffc750',role,width:charged?6:role==='shell'?5:bow?2.8:5,angle:t.angle})
 if(mortar||rail)return
 if(config&&!reduceMotion.matches&&(role!=='rapid'||t.volley%2)){
  const eject=rapid?-1:1
  effects.push({case:true,x:t.x-7*v*eject,y:t.y+7*u*eject,dx:-v*eject*16-u*7,dy:u*eject*16-v*7,
   life:.27,max:.27,size:role==='shell'?2.6:1.55})
 }
 // Every third Lancer volley discharges instantly through the file.
 // Keep the existing ammo upgrades on the charged shot, too.
 const finisher=rapid&&config.mk>=3&&!t.burst&&t.heat>=1
 const count=bow?1+(!t.burst?rank('bow_twin'):0)+(finisher?(config.mk===5?2:1):0):11+rank('pellets')*2
 if(!bow&&rank('scatter_slug'))shots.push({owner:t,pellet:true,x,y,u,v,range:r-16,d:5*d,pierce:8,seen:[]})
 const extraFan=!bow&&rank('scatter_fan')&&t.volley%3===0
 let incendiary=bow&&rank('tracer')&&++t.round%5===0
 for(let i=0;i<count*(extraFan?2:1);i++){
  let spread=bow?0:((i%count)/(count-1)-.5)*(i>=count?.52:1)*(t.focus?Math.min(t.arc*Math.PI/180,.92):.92)
  const offset=finisher&&i?(i%2?1:-1)*(.10+.03*(i-1))*(t.side>0?1:-1):i?.038:0
  let angle=bow?confined(t,t.angle+offset):confined(t,t.angle+spread)
  if(charged){
   const width=config.mk===5?4.6:config.mk>=3?3.5:2.6
   lance(t,angle,r,config.damage*d*1.2,width,config.pierce+rank('pierce')+2,'spike',incendiary)
   continue
  }
  shots.push({owner:t,incendiary,pellet:!bow,x:t.x+u*10-side*v,y:t.y+v*10+side*u,
   u:Math.sin(angle),v:-Math.cos(angle),range:r-10,d:bow?(config?.damage||1.92)*d:2.65*d,
   path:role,flak:config?.blast,bankShot:role==='basic'&&t.volley%5===0,
   pierce:bow?(campaign?config.pierce+rank('pierce'):2+l):2+rank('scatter_mod0'),seen:[],explosive:bow&&rank('bow_blast')&&t.volley%8===0})
 }
}
// Evaluate a beam as a line of finite width. Sample a corridor of cells
// along the ray instead of checking the entire horde at every frame.
const beamHits=[]
let beamSerial=0
function lance(t,angle,r,d,width,limit,kind,incendiary=false){
 let u=Math.sin(angle),v=-Math.cos(angle),len=r,id=++beamSerial
 beamHits.length=0
 function collect(a){
  if(a.beamId===id)return
  a.beamId=id
  let dx=a.x-t.x,dy=a.y-t.y,z=dx*u+dy*v
  if(z<10||z>r||Math.abs(dx*v-dy*u)>a.r+width)return
  a.along=z;beamHits.push(a)
 }
 for(let s=12;s<=r+10;s+=20)nearby(t.x+s*u,t.y+s*v,16,collect)
 if(kind==='spike'||beamHits.length>limit)beamHits.sort((a,b)=>a.along-b.along)
 let n=Math.min(limit,beamHits.length)
 const impact=d
 for(let i=0;i<n;i++){
  let a=beamHits[i]
  if(incendiary)ignite(a,t,1.5,d*.65)
  hit(a,d,kind,u,v,t)
  if(kind==='spike'){
   shove(a,u,v,74+8*rank('bow_shock'))
   d*=.87+.04*rank('bow_mod0')
  }
  if(kind==='rail')shove(a,u,v,90+12*rank('rail_kick'))
  if(kind==='laser'&&rank('laser_scorch'))ignite(a,t,1,d*3)
  if(i<3)effects.push({x:a.x,y:a.y,tx:a.x+u*3,ty:a.y+v*3,life:.074,max:.074,color:'#ff9635',width:1.8})
 }
 if(n===limit)len=beamHits[n-1].along
 if(n&&kind==='rail'&&rank('rail_detonate')){
  let last=beamHits[0]
  for(let i=1;i<n;i++)if(beamHits[i].along>last.along)last=beamHits[i]
  blast(last.x,last.y,22,d*.55,false,t)
 }
 if(n&&kind==='spike'&&rank('bow_blast')&&t.volley%8===0){
  const a=beamHits[0]
  blast(a.x,a.y,14,impact*.75,false,t)
 }
 let life=kind==='rail'?.22:kind==='spike'?.18:.056
 effects.push({beam:kind,x:t.x+u*15,y:t.y+v*15,tx:t.x+u*len,ty:t.y+v*len,life,max:life})
}
function cut(t,dt,r,d){
 let b=t.beam
 b.age+=dt
 let span=t.focus?Math.min(halfArc(t),.35):.2
 t.angle=confined(t,b.base+b.sign*span*Math.sin(b.age/b.duration*tau))
 let energy=d*dt*19*(b.age>b.duration/2?1+.12*rank('laser_focus'):1)
 let width=2.5+rank('prism')*.65,limit=32+6*rank('laser_mod0')
 lance(t,t.angle,r,energy,width,limit,'laser')
 if(rank('laser_split'))lance(t,confined(t,2*b.base-t.angle),r,energy*.5,width,limit,'laser')
 if(b.age>=b.duration)t.beam=null
}
// A swept segment avoids tunneling through a thin rank at 30 Hz. Resolve
// intersections front to back and never damage a survivor twice per shot.
const contacts=[]
// Secondary rounds go through the same swept collision test as normal
// shots. They cannot split again, and never inherit the parent's blast.
function splinter(p,a){
 const t=p.owner,flak=p.path==='shell',mk=t.build.mk
 if(flak){
  const count=mk===5?9:mk>=3?7:5
  const angle=Math.atan2(p.u,-p.v)
  for(let i=0;i<count;i++){
   const dir=angle+(i/(count-1)-.5)*2.65
   shots.push({owner:t,shard:true,x:a.x,y:a.y,u:Math.sin(dir),v:-Math.cos(dir),
    range:p.flak+(mk>=3?19:14),d:p.d*(mk===5?.74:.56),pierce:1,seen:[a.id]})
  }
 }else{
  // A Scout banks its fifth shot into one nearby enemy.
  let next,best=Infinity
  nearby(a.x,a.y,42,(b,u,v,s)=>{
   if(b!==a&&s<best&&!p.seen.includes(b.id)&&insideSector(t,b.x-t.x,b.y-t.y)){best=s;next=b}
  })
  if(!next||best<.01)return
  const len=Math.sqrt(best)
  effects.push({x:a.x,y:a.y,r:8,life:.15,max:.15,bankRing:true})
  shots.push({owner:t,path:'basic',bank:true,x:a.x,y:a.y,u:(next.x-a.x)/len,v:(next.y-a.y)/len,
   range:Math.min(42,len+6),d:p.d,pierce:1,seen:[a.id]})
 }
}
function advanceShots(dt){
 let keep=0
 for(let p of shots){
 if(p.kind==='saw'){
  if(spin(p,dt))shots[keep++]=p
  continue
 }
 if(p.kind==='rocket'){
  if(rank('pod_hunt')&&!p.hunted&&(p.a.hp<=0||p.a.y>=530)){
   let best=Infinity
   nearby(p.tx,p.ty,48,(a,u,v,s)=>{if(s<best){best=s;p.a=a}})
   p.hunted=true
  }
  if(p.a.hp>0&&p.a.y<530){p.tx=p.a.x;p.ty=p.a.y}
 }
 if(p.flight){
 p.age+=dt
 if(p.age>=p.flight){
  blast(p.tx,p.ty,p.r,p.d,false,p.owner)
  if(p.owner.type==='bomb')mortarExtras(p)
  play(3);continue
 }
 }else{
 let travel=Math.min(p.range,(p.shard?285:575)*dt)
 contacts.length=0
 nearby(p.x+p.u*travel*.5,p.y+p.v*travel*.5,travel*.5+6,a=>{
 let x=a.x-p.x,y=a.y-p.y,along=x*p.u+y*p.v
 let closest=Math.max(0,Math.min(travel,along))
 if((x-closest*p.u)**2+(y-closest*p.v)**2>(a.r+2.2)**2||p.seen.includes(a.id))return
 a.along=closest;contacts.push(a)
 })
 contacts.sort((a,b)=>a.along-b.along)
 for(let a of contacts){
 if(p.incendiary)ignite(a,p.owner,1.5,p.d*.65)
 let pointBlank=p.pellet&&(a.x-p.owner.x)**2+(a.y-p.owner.y)**2<=45*45
 hit(a,p.d*(pointBlank?1+.12*rank('scatter_close'):1),p.incendiary?'fire':'round',p.u,p.v,p.owner)
 shove(a,p.u,p.v,p.pellet?64+10*rank('scatter_impact'):36+8*rank('bow_shock'));p.seen.push(a.id)
 if(p.seen.length===1){
  if(p.flak)blast(a.x,a.y,p.flak,p.d*.84,false,p.owner)
  if(p.flak||p.bankShot)splinter(p,a)
 }
 if(p.explosive&&p.seen.length===1)blast(a.x,a.y,14,p.d*.75,false,p.owner)
 if(p.seen.length===1&&(!p.pellet||a.id%3===0)){
 effects.push({x:a.x,y:a.y,tx:a.x+p.u*4,ty:a.y+p.v*4,life:.12,max:.12,color:'#ff9635',width:1.8})
 }
 if(campaign&&!p.pellet)p.d*=(p.path==='spike'?.87:.79)+.04*rank('bow_mod0')
 if(!--p.pierce){travel=a.along;break}
 }
 let x=p.x+p.u*travel,y=p.y+p.v*travel
 effects.push({x:p.x,y:p.y,tx:x,ty:y,life:.093,max:.093,shard:p.shard,bank:p.bank,pellet:p.pellet,color:'#fff1a9',path:p.path,incendiary:p.incendiary,width:1.25})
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
 if(campaign)advanceSupport(dt)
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
 breaches++;hp=Math.max(0,hp-(a.t===3?100:a.t+1))
 if(hp===0){if(trial){stopTrial();return}units=campaign?units.filter(a=>a.hp>0&&a.y<530):[];results(false);return}
 }else units[alive++]=a
 }
 units.length=alive
 if(trial&&(clock>=12-1e-8||(!alive&&!waiting))){stopTrial();return}
 if(!alive&&!waiting){
 if(campaign){results(true);return}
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
function clipGround(){
dust.beginPath()
for(let outline of [perimeter,...mesas]){
 dust.moveTo(outline[0],outline[1])
 for(let i=2;i<outline.length;i+=2)dust.lineTo(outline[i],outline[i+1])
 dust.closePath()
}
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
 dust.fillStyle='rgba(0,0,0,'+(1-Math.exp(-.054*(clock-lastFade)))+')'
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
 panX=Math.sign(panX)*Math.min(Math.abs(panX),Math.max(0,(420*sx*zoom-width)/2))
 panY=Math.sign(panY)*Math.min(Math.abs(panY),height*(zoom-1)/2)
 render(performance.now(),0)
}
new ResizeObserver(resize).observe(field)
function render(now,dt){
 c.setTransform(ratio*sx*zoom,0,0,ratio*sy*zoom,(width/2+panX-210*sx*zoom)*ratio,(height*(1-zoom)/2+panY)*ratio)
 c.drawImage(bg,-240,-50,900,700)
 // Extend the canyon into the wings on wide screens.
 let edge=width/sx/2-210
 for(let k=240;k<edge;k+=150){
 c.drawImage(bg,0,100,300,1200,-k-150,0,150,600)
 c.drawImage(bg,1500,100,300,1200,420+k,0,150,600)
 }
 
 weather(now)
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
 if(a.flash>0&&a.heat||a.burn>0){
 sprite(hot,x,y-1,6)
 if(a.burn>0)oval(x,y-1.8-Math.sin(clock*13+a.id),.8,1.6,'#ffbc55')
 }
 if(a.t===3){box(x-15,y-12,30,3,1,ink);box(x-15,y-12,30*Math.max(0,a.hp/a.max),3,1,'#ff4848')}
 }
 drawFragments()
 mounts(now)
 if(campaign)drawSupport()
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
 for(let p of shots){
 if(p.kind==='saw'){drawBlade(p);continue}
 if(p.kind==='rocket'){drawRocket(p);continue}
 if(!p.flight)continue
 let f=p.age/p.flight,x=p.x+(p.tx-p.x)*f,y=p.y+(p.ty-p.y)*f
 let h=145*f*(1-f)
 c.globalAlpha=.36+.35*f
 oval(p.tx,p.ty,p.r,p.r,'#fa70131a','#ffdf8b',1.2)
 oval(p.tx,p.ty,p.r*(1-f),p.r*(1-f),null,'#fff9bd',1.3)
 c.globalAlpha=1
 oval(x,y,2.8,1.5,'#261d1966')
 line([x-(p.tx-p.x)*.09,y-h-(p.ty-p.y)*.09+10*(1-2*f),x,y-h],'#ffb343',2)
 oval(x,y-h,2.6,2.6,'#fffacc','#a94219',1)
 }
 for(let p of effects){
 let f=p.life/p.max;c.globalAlpha=Math.max(0,f)
 if(p.case){
 const q=1-f,x=p.x+p.dx*q,y=p.y+p.dy*q
 c.globalAlpha=.48*f
 oval(x,y,2,1,'#312016')
 c.globalAlpha=Math.min(1,2*f)
 local(x,y-33*q*f,p.size,()=>box(-1,-.5,2,1,.2,'#ffdd83','#653619',.42),q*11)
 }else if(p.bankRing){
 oval(p.x,p.y,p.r*(1-f),p.r*(1-f),null,'#82ffff',1.8)
 }else if(p.frost){
 let r=p.r*(1-f*f*f)
 if(f>.6)line([p.x,p.y,p.tx,p.ty],'#adffff',2.4)
 oval(p.tx,p.ty,r,r,'#62edff45','#d9ffff',1.7)
 for(let j=0;j<9;j++){
  let u=Math.cos(j*tau/9),v=Math.sin(j*tau/9)
  line([p.tx+u*r*.76,p.ty+v*r*.76,p.tx+u*r,p.ty+v*r],'#f0ffff',1.9)
 }
 }else if(p.beam==='spike'){
 const shaft=[p.x,p.y,p.tx,p.ty]
 line(shaft,'#023b7388',9*f)
 line(shaft,'#28eaff',5*f)
 line(shaft,'#f0ffff',2*f)
 const u=p.tx-p.x,v=p.ty-p.y
 for(let j=0;j<3;j++){
  const d=(j+.95-f*.74)/3
  local(p.x+u*d,p.y+v*d,1,()=>oval(0,0,6*f,2*f,null,'#9cffff',1.3),Math.atan2(-u,v))
 }
 sprite(ion,p.tx,p.ty,27*f)
 }else if(p.beam){
 let rail=p.beam==='rail'
 let ray=[p.x,p.y,p.tx,p.ty]
 c.globalAlpha=Math.min(1,f*1.3)
 line(ray,rail?'#3da7ff44':'#fc197a44',rail?9*f:9)
 line(ray,rail?'#59e5ff':'#ff355d',rail?4*f:4)
 line(ray,'#fff8ef',rail?1.9*f:1.4)
 sprite(rail?ion:hot,p.x,p.y,22*f)
 sprite(rail?ion:hot,p.tx,p.ty,13*f)
 }else if(p.blast){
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
 let span=Math.min(7,Math.hypot(p.tx-p.x,p.ty-p.y)*.16)
 let j=span*Math.sin(p.x*71+p.y+Math.floor(clock*23))
 let pts=[p.x,p.y,(p.x+x)/2-j,(p.y+y)/2+j,x+j,y-j,(p.tx+x)/2-j,(p.ty+y)/2+j,p.tx,p.ty]
 line(pts,'#48d9ff70',4.5);line(pts,'#e3ffff',1.1)
 sprite(ion,p.tx,p.ty,12+f*5)
 }else{
 let shot=p.color==='#fff1a9',spark=p.color==='#ff9635'
 if(shot){
 // A short hot streak moves with the leading edge of the round.
 let tail=(p.shard||p.path) ? .88 : .48
 let x=p.tx+(p.x-p.tx)*tail,y=p.ty+(p.y-p.ty)*tail
 let streak=p.shard?'#ff5717':p.bank?'#88f7ff':p.incendiary?'#ff5522':
  p.path==='rapid'?'#ff9a14':p.path==='spike'?'#55e6ff':p.path==='shell'?'#ff682f':'#ffad3f70'
 line([x,y,p.tx,p.ty],streak,p.path==='shell'?5:p.path==='spike'?3.6:p.incendiary?3.8:p.pellet?1.6:3.2)
 line([x,y,p.tx,p.ty],'#fffad0',p.pellet?.8:1.25)
 }else{
 if(!spark){
 local(p.x,p.y,1,()=>{
 sprite(p.role==='spike'?ion:hot,0,-4,17+2*p.width)
 path([-2,0,-5,-6,-1,-4,0,-14,2,-4,5,-8,2,0],p.role==='spike'?'#c2fcff':'#ffefb3')
 },p.angle)
 }else sprite(hot,p.tx,p.ty,10)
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
 if(draft?.placed&&draft.type!=='barrier'&&editTool==='aim')drawAimControls(draft)
}
let last=0,acc=0,lastUI=0
function frame(now){
 if(document.hidden||(!dirty&&((mode==='ready'&&now-last<50)||(draft&&mode!=='ready')))){requestAnimationFrame(frame);return}
 let dt=Math.min(.075,(now-last)/1000);last=now
 if(!modal){
 let delta=dt*(aim?.23:crosshair?.42:rate)
 if(draft)delta=0
 if(mode==='battle'){
 acc+=delta
 while(acc>=tick&&mode==='battle'){step(tick);acc-=tick}
 if(!draft&&now-lastUI>150){ui();lastUI=now}
 }else acc=0
 dirty=false;render(now,delta)
 if(draft&&!$('loupe').hidden){
  const lens=$('loupe').getContext('2d')
  const x=width/2+panX+(draft.x-210)*sx*zoom,y=height/2+panY+(draft.y-300)*sy*zoom
  const span=Math.min(82,Math.max(50,55*sx*zoom))
  lens.clearRect(0,0,196,196)
  lens.drawImage(field,(x-span/2)*ratio,(y-span/2)*ratio,span*ratio,span*ratio,0,0,196,196)
 }

 }
 requestAnimationFrame(frame)
}
operation();icons();resize();requestAnimationFrame(frame)

