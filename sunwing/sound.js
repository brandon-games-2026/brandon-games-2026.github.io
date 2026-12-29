// Original game SFX. Keep a single audio graph for the lifetime of the page.
// Load the two impact samples together, without delaying first paint or input.
import {makeGems} from './gems.js'
import {makeWings} from './wings.js'
import {makeRapids} from './rapids.js'

const samples=fetch('./assets/impacts.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
let ctx,mix,enabled=false,nextUpdate=0,muteTimer

export function unlock(on){
  const Audio=window.AudioContext || window.webkitAudioContext
  if(!Audio || (!ctx && !on))return
  if(!ctx){
    try{ctx=new Audio({latencyHint:'interactive'})}catch{return}
    mix=makeMix(ctx,ctx.destination)
    samples.then(bytes=>bytes && ctx.decodeAudioData(bytes.slice(0))).then(buffer=>{
      if(buffer)mix.setImpacts(buffer)
    }).catch(()=>{}) // The synthesized contact layer still plays if decoding fails.
  }
  if(on && ctx.state!=='running')ctx.resume().catch(()=>{})
  if(enabled!==on){
    enabled=on
    mix.volume(ctx.currentTime,on)
    clearTimeout(muteTimer)
    if(on)nextUpdate=0
    else muteTimer=setTimeout(sleep,1800)
  }
}

export function makeMix(audio,destination){
  const bus=audio.createGain(), events=audio.createGain(), background=audio.createGain()
  const master=audio.createGain()
  master.gain.value=0
  const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1

  // Transparent at normal levels, with a soft ceiling for simultaneous
  // score, wing and impact transients. No compressor lookahead on a tap.
  const ceiling=audio.createWaveShaper()
  const curve=new Float32Array(2049)
  for(let i=0;i<curve.length;i++){
    const x=(i/1024-1)*1.38
    curve[i]=Math.abs(x)<=.54?x:Math.sign(x)*(.54+.32*Math.tanh((Math.abs(x)-.54)/.32))
  }
  ceiling.curve=curve
  events.connect(bus)
  background.connect(bus)
  bus.connect(ceiling).connect(master).connect(destination)

  // Two quiet reflections off opposite rock walls. The dry path stays
  // centered and instantaneous, including when downmixed to a phone speaker.
  const wall=audio.createBiquadFilter()
  wall.type='lowpass'
  wall.frequency.value=3400
  events.connect(wall)
  for(const [seconds,pan,level] of [[.076,-.74,.105],[.137,.76,.069]]){
    const delay=audio.createDelay(.2), place=audio.createStereoPanner(), send=audio.createGain()
    delay.delayTime.value=seconds
    place.pan.value=pan
    send.gain.value=level
    wall.connect(delay).connect(place).connect(send).connect(bus)
  }
  const rapids=makeRapids(audio,background,noise)
  const wings=makeWings(audio,events,noise)
  const reward=makeGems(audio,events,noise)
  let impacts,lastFlap=-1,lastPass=-1

  function sweep(t,from,to,length,level,pan=0){
    const src=audio.createOscillator(), env=audio.createGain(), place=audio.createStereoPanner()
    place.pan.value=pan
    src.frequency.setValueAtTime(from,t)
    src.frequency.exponentialRampToValueAtTime(to,t+length*.74)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(level,t+.008)
    env.gain.exponentialRampToValueAtTime(.0001,t+length)
    src.connect(env).connect(place).connect(events)
    src.start(t)
    src.stop(t+length)
  }
  function duck(t,strength){
    background.gain.setTargetAtTime(strength,t,.014)
    background.gain.setTargetAtTime(1,t+.12,.095)
  }
  function rush(t,delay,amount,side){
    const air=audio.createBufferSource(),filter=audio.createBiquadFilter()
    const amp=audio.createGain(),pan=audio.createStereoPanner()
    air.buffer=noise
    filter.type='bandpass'
    filter.Q.value=.87
    const peak=t+delay
    filter.frequency.setValueAtTime(320,t)
    filter.frequency.exponentialRampToValueAtTime(1450,peak)
    filter.frequency.exponentialRampToValueAtTime(185,peak+.16)
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(amount,peak)
    amp.gain.exponentialRampToValueAtTime(.0001,peak+.21)
    pan.pan.setValueAtTime(-side*.45,t)
    pan.pan.linearRampToValueAtTime(side*.62,peak+.076)
    air.connect(filter).connect(amp).connect(pan).connect(events)
    air.start(t,Math.random(),delay+.22)
  }
  return {
    setImpacts:buffer=>{impacts=buffer},
    volume(t,on){master.gain.setTargetAtTime(on?1:0,t,.003)},
    ambience:rapids,
    confirm(t){sweep(t,440,890,.21,.14)},
    flap(t,launch=false){
      if(t-lastFlap<.052)return
      const strength=Math.min(.77,.28+(t-lastFlap)*.73)
      wings(t,launch ? 1 : strength*(t-lastPass<.23 ? .6 : 1))
      if(launch){
        rush(t,.165,.124,1)
        sweep(t+.075,510,1550,.29,.085,-.24)
        sweep(t+.167,1380,1930,.17,.047,.35)
      }
      lastFlap=t
    },
    approach(t,eta,score,moving){
      rush(t,eta,moving ? .20 : .126,score%2?1:-1)
    },
    pass(t,score,perfect,moving,record){
      lastPass=t
      duck(t,score%5===0 ? .24 : .54)
      reward(t,score,perfect,moving)
      if(record){
        // A distant answering chirrup on the first new best of a run.
        sweep(t+.26,1250,2380,.155,.056,-.34)
        sweep(t+.356,1890,1440,.19,.048,.3)
      }
    },
    hit(t,wet){
      duck(t,.12)
      rapids(t,0,0,0)
      sweep(t,wet?155:182,wet?59:47,.34,.245)
      if(impacts){
        const src=audio.createBufferSource(),gain=audio.createGain()
        src.buffer=impacts
        src.playbackRate.value=wet?1:.96+Math.random()*.1
        gain.gain.value=wet ? .88 : .6
        src.connect(gain).connect(events)
        src.start(t,wet?1:0,wet?1.75:.997)
      }else{
        rush(t,.014,wet ? .48 : .28,1)
        if(!wet)sweep(t,525,342,.26,.132)
      }
    }
  }
}

export function confirm(){if(enabled)mix.confirm(ctx.currentTime)}
export function flap(launch){if(enabled)mix.flap(ctx.currentTime,launch)}
export function approach(...args){if(enabled)mix.approach(ctx.currentTime,...args)}
export function pass(...args){if(enabled)mix.pass(ctx.currentTime,...args)}
export function hit(wet){if(enabled)mix.hit(ctx.currentTime,wet)}
export function ambience(distance,speed,vertical){
  if(!enabled || ctx.currentTime<nextUpdate)return
  const now=ctx.currentTime
  nextUpdate=now+1/15
  const falls=Math.max(0,1-Math.abs((distance+24.5)%105-52.5)/21)
  mix.ambience(now,falls,speed/21,Math.max(0,-vertical/13))
}
export function sleep(){if(ctx)ctx.suspend().catch(()=>{})}
