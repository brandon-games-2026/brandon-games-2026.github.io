import {setupBoard,reportBest} from './leaderboard.js'
import * as stats from './stats.js'
import {flightSpeed} from './course.js'
import * as THREE from 'three'
import {makeFlock} from './flock.js'
import {windRiver,makeAtmosphere,makeSunlight} from './valley.js'
import {makeCanyon} from './canyon.js'
import {makeRiver} from './river.js'
import {makeBird} from './bird.js'
import {makeGates} from './gates.js'
import * as sound from './sound.js?v=3'

const $=s=>document.querySelector(s)
const flightsReady=stats.loadFlights()
const canvas=$('#game')
const modalOpen=()=>$('#stats').open || $('#leaderboard').open
const clamp=THREE.MathUtils.clamp
const get=k=>{try{return localStorage.getItem('sunwing.'+k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem('sunwing.'+k,v)}catch{}}
let enabled=get('sound')!=='off', best=Number(get('best'))||0
let mode='ready',time=0, distance=0, y=5, speed=0, age=Infinity, score=0
let announced=-1,perfect=false,recordTarget=best
let lastHit=-Infinity, tilt=0, follow=5, intro=1, loaded=false
const mobile=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0
THREE.Cache.enabled=true
const renderer=initRenderer()
function initRenderer(){
  try{return new THREE.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'})}
  catch(error){
    $('#loading').textContent='Sunwing needs WebGL 2. Please enable hardware acceleration or try another browser.'
    throw error
  }
}
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(54,1,.09,220)
scene.fog=new THREE.Fog(0xd5ecf4,15,96)
const sky=new THREE.TextureLoader().load('./assets/sky.jpg')
sky.colorSpace=THREE.SRGBColorSpace
const sunlight=new THREE.DirectionalLight(0xfff4d9,2.3)
sunlight.position.set(-4,6,2)
scene.add(new THREE.HemisphereLight(0xfffcf1,0x92b7c6,2),sunlight)
const canyon=makeCanyon(scene),river=makeRiver(scene),bird=makeBird(),gates=makeGates(scene)
const flock=makeFlock(scene)
windRiver(scene)
const atmosphere=makeAtmosphere(scene,sky),rays=makeSunlight(scene)
scene.add(bird.group)
// Ballistic droplets or down feathers scatter from an impact.
let impactTime=-Infinity
const particles=new Float32Array(42*3), velocities=new Float32Array(particles.length)
for(let i=0;i<particles.length;i+=3){
  const a=i*2.4, r=1+Math.random()*4
  velocities.set([Math.cos(a)*r,1+Math.random()*5,Math.sin(a)*r],i)
}
const splash=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',
  new THREE.BufferAttribute(particles,3)),new THREE.PointsMaterial({size:.09,transparent:true}))
splash.frustumCulled=false
scene.add(splash)
function impact(){
  const t=time-impactTime
  splash.visible=mode==='over'&&t<.72
  if(!splash.visible)return
  for(let i=0;i<particles.length;i++)
    particles[i]=velocities[i]*t-(i%3===1?8*t*t:0)
  splash.geometry.attributes.position.needsUpdate=true
  splash.material.opacity=Math.min(1,1.44-2*t)
}
// Keep the HTML controls at device resolution. The 3D layer has a separate
// pixel budget so Retina screens do not triple fragment work on both axes.
let maxRatio,scale=1,samples=0,sampleTime=0,stableWindows=0,dirty=2
function resize(){
  const w=innerWidth, h=innerHeight
  if(!w||!h)return
  cam.aspect=w/h
  cam.fov=clamp(52+33*(1.24-cam.aspect),50,81)
  cam.updateProjectionMatrix()
  maxRatio=Math.min(devicePixelRatio,mobile?1.8:2,Math.sqrt((mobile?920000:1950000)/(w*h)))
  renderer.setDrawingBufferSize(w,h,maxRatio*scale)
  dirty=2
}
function tune(dt){
  if(dt<=0||dt>.25)return
  sampleTime+=dt
  if(++samples<24)return
  const mean=sampleTime/samples
  samples=sampleTime=0
  stableWindows=mean<.0178 ? stableWindows+1 : 0
  // Several consecutive fast windows before increasing quality prevent
  // rapid changes when the device is close to its thermal limit.
  let next=scale
  if(mean>.021)next=Math.max(.62,scale-(mean>.029 ? .19:.11))
  else if(stableWindows>=9){next=Math.min(1,scale+.08);stableWindows=0}
  if(scale!==next){scale=next;resize()}
}
resize()
window.addEventListener('resize',resize)
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();pause()})
canvas.addEventListener('webglcontextrestored',resize)
const icon=(button,name,label)=>{
  $(button+' use').setAttribute('href','#'+name)
  $(button).setAttribute('aria-label',label)
}
function volume(){
  icon('#sound',enabled?'audioOn':'muted',enabled?'Mute':'Enable sound')
}
volume()
$('#best').textContent=best
$('#openStats').onclick=()=>stats.openStats(best)
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',()=>{prev=undefined;dirty=2})
$('#sound').onclick=()=>{
  enabled=!enabled
  save('sound',enabled?'on':'off')
  volume()
  sound.unlock(enabled)
  if(mode!=='paused')sound.confirm()
  else sound.sleep()
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{
  if(document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange',()=>icon('#full','expand',document.fullscreenElement?'Exit full screen':'Full screen'))
function show(next){
  mode=document.body.dataset.mode=next
  dirty=2
  samples=sampleTime=stableWindows=0
  $('#runNumber').textContent=stats.runCount()
  $('#final').textContent=score
  $('#high').textContent=$('#best').textContent=best
  $('#headline').textContent=next==='paused'?'Paused':'Flight over'
  if(next!=='ready'){
    $('#go svg').setAttribute('hidden','')
    $('#go span').textContent=next==='paused'?'Resume':'Fly again'
  }
}
function pause(){
  if(mode!=='playing')return
  stats.checkpoint()
  reportBest(best)
  show('paused')
  sound.sleep()
}
$('#pause').onclick=pause
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();sound.sleep()}
})
function tap(){
  if(!loaded || modalOpen() || performance.now()-lastHit<480)return
  sound.unlock(enabled)
  if(mode==='paused'){show('playing');prev=undefined;return}
  if(mode==='over'){
    recordTarget=best
    announced=-1
    perfect=false
    y=follow=5
    tilt=age=distance=score=0
    $('#score').textContent='0'
    gates.reset()
  }
  if(mode!=='playing'){
    stats.startFlight()
    show('playing')
    prev=undefined
  }
  stats.flap()
  speed=7.5
  age=0
  sound.flap(distance===0)
}
$('#go').onclick=tap
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary && e.button===0)tap()})
window.addEventListener('keydown',e=>{
  if(e.repeat || modalOpen())return
  if(e.code==='Space' && e.target.closest('button'))return
  if(['Space','ArrowUp','KeyW'].includes(e.code)){
    e.preventDefault()
    tap()
  }
  if(e.code==='KeyP'||e.code==='Escape'){
    if(mode==='paused')tap()
    else pause()
  }
})
function crash(){
  lastHit=performance.now()
  impactTime=time
  splash.position.set(0,y,-distance+.2)
  splash.material.color.set(y<.42?0xd5f9ff:0xffdb45)
  stats.finish(y<.42)
  sound.hit(y<.42)
  navigator.vibrate?.(50)
  show('over')
  reportBest(best)
}
function step(dt){
  age+=dt
  const previous=speed
  speed=Math.max(-13,speed-dt*22.5)
  y+=(previous+speed)*.5*dt
  const forward=flightSpeed(score)
  distance+=dt*forward
  stats.advance(dt,distance,forward)
  const gate=gates.gate(score,distance)
  const dz=distance-gate.at
  if(announced!==score && dz>=-3.7){
    announced=score
    sound.approach(-dz/flightSpeed(score),score,!!gate.amplitude)
  }
  if(dz>=0 && dz<flightSpeed(score)*dt)perfect=Math.abs(y-gate.center)<.4
  // Stall at the top of the valley. Only visible obstacles end a flight.
  if(y>10.8){y=10.8;speed=Math.min(speed,0)}
  if(y<.4||(Math.abs(dz)<1.29 && Math.abs(y-gate.center)>gate.half-.35)){
    crash()
    return
  }
  if(dz>=1.29){
    stats.clearGate(perfect,!!gate.amplitude)
    score++
    if(score>best){best=score;save('best',best)}
    sound.pass(score,perfect,!!gate.amplitude,recordTarget>0 && score===recordTarget+1)
    perfect=false
    $('#score').textContent=score
    $('#score').animate([{scale:1.36},{scale:1}],{duration:210})
  }
}
function draw(dt){
  if(mode!=='paused')time+=dt
  if(mode==='ready') y=5+.085*Math.sin(time*2.4)
  if(mode==='playing'){
    intro=Math.max(0,intro-dt*1.7)
    for(let left=dt;left>0 && mode==='playing';left-=1/120) step(Math.min(left,1/120))
    if(mode==='playing')sound.ambience(distance,flightSpeed(score),speed)
  }
  const shake=Math.max(0,1-(performance.now()-lastHit)/320)
  const aspect=cam.aspect
  if(mode!=='paused'){
    follow+=(y-follow)*(1-Math.exp(-dt*8))
    tilt+=(speed*.023-tilt)*(1-Math.exp(-dt*10))
  }
  const idle=intro*intro*(3-2*intro)
  const camZ=clamp(5.37+1.64*(1-aspect),5.32,7.4)-.12*idle
  const pitch=.135+.046*Math.max(0,1-aspect)
  const base=camZ*Math.tan(pitch+Math.atan((.215-.039*idle)*Math.tan(cam.fov*Math.PI/360)))
  cam.position.set(.08*shake*Math.sin(time*83),5+base+(follow-5)*.56+Math.sign(follow-5)*Math.max(0,Math.abs(follow-5)-2.5)*.33+.08*shake*Math.cos(time*71),camZ-distance)
  cam.rotation.x=-pitch
  cam.rotation.z=.012*Math.sin(distance*.056)
  bird.group.position.set(.028*Math.sin(time*2),y,-distance)
  bird.group.rotation.set(tilt,.035*Math.sin(time*1.1),.048*Math.sin(time*2.54)-shake*.31)
  bird.update(time,age,speed,distance)
  flock(distance,time)
  impact()
  atmosphere(time)
  rays(distance)
  canyon(distance,time)
  river(distance,time)
  gates.draw(distance)
  renderer.render(scene,cam)
}
let prev
function frame(now){
  requestAnimationFrame(frame)
  if(document.hidden || (modalOpen() && !dirty))return
  const dt=(now-prev)/1000||0
  // Save battery on the title and retry screens. Playing always gets
  // every available display refresh, even after a slower idle frame.
  if(dirty===0 && (mode==='paused'||(mode!=='playing'&&dt<.032)))return
  prev=now
  if(mode==='playing')tune(dt)
  draw(Math.min(.075,dt))
  if(dirty)dirty--
}
THREE.DefaultLoadingManager.onLoad=async()=>{
  best=Math.max(best,await flightsReady)
  recordTarget=best
  $('#best').textContent=best
  await document.fonts.ready
  // SVG text paths have slightly different bounds in WebKit and Chromium.
  const title=$('.title')
  const box=$('.title g').getBoundingClientRect()
  const offset=(innerWidth-box.left-box.right)/2
  if(title.clientWidth && Math.abs(offset)>5)title.style.transform='translateX('+100*offset/title.clientWidth+'%)'
  draw(0)
  // Let WebKit present a fully textured frame before dropping the loader.
  await new Promise(resolve=>requestAnimationFrame(resolve))
  draw(0)
  await new Promise(resolve=>requestAnimationFrame(resolve))
  loaded=true
  setupBoard(best)
  $('#loading').style.opacity=0
  setTimeout(()=>$('#loading').remove(),300)
  requestAnimationFrame(frame)
}
