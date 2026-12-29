// Short synthesized effects and filtered river noise. Audio starts on a gesture.
let ctx, master, noise, river
export function unlock(enabled){
  if(!window.AudioContext) return
  if(!ctx){
    ctx=new AudioContext()
    master=ctx.createGain()
    master.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    river=hiss(720,0,.055)
  }
  if(ctx.state==='suspended'||ctx.state==='interrupted') ctx.resume()
  master.gain.value=enabled?1:0
}
function hiss(freq, duration, volume){
  const src=ctx.createBufferSource(), eq=ctx.createBiquadFilter(), g=ctx.createGain()
  src.buffer=noise
  eq.type='bandpass'
  eq.frequency.value=freq
  src.connect(eq).connect(g).connect(master)
  src.loop=!duration
  const t=ctx.currentTime
  if(duration){
    g.gain.setValueAtTime(.001,t)
    g.gain.exponentialRampToValueAtTime(volume,t+.03)
    g.gain.exponentialRampToValueAtTime(.001,t+duration)
    eq.frequency.exponentialRampToValueAtTime(freq*.25,t+duration)
  }else g.gain.value=volume
  src.start()
  if(duration)src.stop(t+duration)
  return g
}
function tone(from,to,len,volume){
  const s=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime
  s.connect(g).connect(master)
  s.frequency.value=from
  s.frequency.exponentialRampToValueAtTime(to,t+len*.8)
  g.gain.setValueAtTime(.001,t)
  g.gain.linearRampToValueAtTime(volume,t+.012)
  g.gain.exponentialRampToValueAtTime(.001,t+len)
  s.start()
  s.stop(t+len)
}
export function flap(){ if(ctx) hiss(1750,.23,.25) }
export function pass(){ if(ctx) tone(950,2130,.21,.095) }
export function hit(wet){
  if(!ctx) return
  if(wet) hiss(2700,.68,.46)
  else {tone(188,43,.36,.38); hiss(640,.16,.32)}
}
export function ambience(level){if(ctx) river.gain.setTargetAtTime(level,ctx.currentTime,.2)}
export function sleep(){if(ctx)ctx.suspend()}
