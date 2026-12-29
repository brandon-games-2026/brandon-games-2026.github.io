import * as THREE from 'three'
import {makeFlock} from './flock.js'
import {windRiver,makeAtmosphere} from './valley.js'
import {makeCanyon} from './canyon.js'
import {makeRiver} from './river.js'
import {makeBird} from './bird.js'
import {makeGates} from './gates.js'
import * as sound from './sound.js'

const $=s=>document.querySelector(s)
const canvas=$('#game')
const clamp=THREE.MathUtils.clamp
const get=k=>{try{return localStorage.getItem('sunwing.'+k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem('sunwing.'+k,v)}catch{}}
let enabled=get('sound')!=='off', best=Number(get('best'))||0
let mode='ready',time=0, distance=0, y=5, speed=0, age=Infinity, score=0
let lastHit=-Infinity, tilt=0, follow=5, intro=1, loaded=false
const renderer=initRenderer()
function initRenderer(){
  try{return new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}
  catch(error){
    $('#loading').textContent='Sunwing needs WebGL 2. Please enable hardware acceleration or try another browser.'
    throw error
  }
}
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(54,1,.09,220)
scene.fog=new THREE.Fog(0xd5ecf4,18,124)
const sky=new THREE.TextureLoader().load('./assets/sky.jpg')
sky.colorSpace=THREE.SRGBColorSpace
const sunlight=new THREE.DirectionalLight(0xfff4d9,2.3)
sunlight.position.set(-4,6,2)
scene.add(new THREE.HemisphereLight(0xfffcf1,0x92b7c6,2),sunlight)
const canyon=makeCanyon(scene),river=makeRiver(scene),bird=makeBird(),gates=makeGates(scene)
const flock=makeFlock(scene)
windRiver(scene)
const atmosphere=makeAtmosphere(scene,sky)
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
let maxRatio,ratio
function resize(){
  const w=innerWidth, h=innerHeight
  cam.aspect=w/h
  cam.fov=clamp(52+33*(1.24-cam.aspect),50,81)
  cam.updateProjectionMatrix()
  maxRatio=Math.min(devicePixelRatio,2,Math.sqrt(1950000/(w*h)))
  ratio=maxRatio
  renderer.setPixelRatio(ratio)
  renderer.setSize(w,h,false)
}
resize()
window.addEventListener('resize',resize)
const icon=(button,name,label)=>{
  $(button+' use').setAttribute('href','#'+name)
  $(button).setAttribute('aria-label',label)
}
function volume(){
  icon('#sound',enabled?'audioOn':'muted',enabled?'Mute':'Enable sound')
}
volume()
$('#best').textContent=best
$('#sound').onclick=()=>{
  enabled=!enabled
  save('sound',enabled?'on':'off')
  volume()
  sound.unlock(enabled)
  sound.pass()
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{
  if(document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange',()=>icon('#full','expand',document.fullscreenElement?'Exit full screen':'Full screen'))
function show(next){
  mode=document.body.dataset.mode=next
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
  show('paused')
  sound.sleep()
}
$('#pause').onclick=pause
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();sound.sleep()}
})
function tap(){
  if(!loaded || performance.now()-lastHit<480)return
  sound.unlock(enabled)
  if(mode==='paused'){show('playing');return}
  if(mode==='over'){
    y=follow=5
    tilt=age=distance=score=0
    $('#score').textContent='0'
    gates.reset()
  }
  if(mode!=='playing')show('playing')
  speed=7.5
  age=0
  sound.flap()
}
$('#go').onclick=tap
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary && e.button===0)tap()})
window.addEventListener('keydown',e=>{
  if(e.repeat)return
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
  sound.hit(y<.42)
  sound.ambience(.026)
  navigator.vibrate?.(50)
  show('over')
}
function step(dt){
  age+=dt
  speed=Math.max(-13,speed-dt*22.5)
  y+=speed*dt
  distance+=dt*Math.min(18.5,15+score*.066)
  const gate=gates.gate(score)
  const dz=distance-gate.at
  // Stall at the top of the valley. Only visible obstacles end a flight.
  if(y>10.8){y=10.8;speed=Math.min(speed,0)}
  if(y<.4||(Math.abs(dz)<1.29 && Math.abs(y-gate.center)>gate.half-.35)){
    crash()
    return
  }
  if(dz>=1.29){
    score++
    if(score>best){best=score;save('best',best)}
    sound.pass()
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
    sound.ambience(.043+.14*Math.max(0,1-Math.abs((distance+24.5)%105-52.5)/17))
  }
  const shake=Math.max(0,1-(performance.now()-lastHit)/320)
  const aspect=cam.aspect
  if(mode!=='paused'){
    follow+=(y-follow)*(1-Math.exp(-dt*8))
    tilt+=(speed*.023-tilt)*(1-Math.exp(-dt*10))
  }
  const idle=intro*intro*(3-2*intro)
  const camZ=clamp(5.2+1.52*(1-aspect),5.15,7.4)-.12*idle
  const pitch=.145+.06*Math.max(0,1-aspect)
  const base=camZ*Math.tan(pitch+Math.atan((.215-.039*idle)*Math.tan(cam.fov*Math.PI/360)))
  cam.position.set(.08*shake*Math.sin(time*83),5+base+(follow-5)*.56+Math.sign(follow-5)*Math.max(0,Math.abs(follow-5)-2.5)*.33+.08*shake*Math.cos(time*71),camZ-distance)
  cam.rotation.x=-pitch
  bird.group.position.set(.028*Math.sin(time*2),y,-distance)
  bird.group.rotation.set(tilt,.035*Math.sin(time*1.1),.048*Math.sin(time*2.54)-shake*.31)
  bird.update(time,age,speed)
  flock(distance,time)
  impact()
  atmosphere(time)
  canyon(distance,time)
  river(distance,time)
  gates.draw(distance)
  renderer.render(scene,cam)
}
let prev,frames=0,elapsed=0
function frame(now){
  const dt=(now-prev)/1000||0
  prev=now
  if(mode!=='paused'||frame.redraw)draw(Math.min(.075,dt))
  frame.redraw=false
  if(mode==='playing'){
    elapsed+=dt
    if(++frames>=40){
      if(elapsed>1.16 && ratio>maxRatio*.58){
        ratio=Math.max(maxRatio*.58,ratio*.81)
        renderer.setPixelRatio(ratio)
      }
      frames=elapsed=0
    }
  }
  requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>frame.redraw=true)
THREE.DefaultLoadingManager.onLoad=async()=>{
  await document.fonts.ready
  draw(0)
  loaded=true
  $('#loading').style.opacity=0
  setTimeout(()=>$('#loading').remove(),300)
  requestAnimationFrame(frame)
}
