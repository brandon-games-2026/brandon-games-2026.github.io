// A close, soft pressure pulse followed by feather tips brushing the air.
// Each flap reuses the caller's white noise. All sources stop on their own.
export function makeWings(ctx, out, noise) {
  let side = 1
  const between = (a,b) => a+(b-a)*Math.random()
  return function wingbeat(t, intensity=1) {
    const power = Math.min(1,Math.max(0,intensity))
    const level = .35+.65*power
    const pitch = between(.93,1.07)*(1.09-.09*power)
    const stretch = between(.95,1.05)*(.85+.15*power)
    side = -side

    // Round attack with a short upper partial to carry on phone speakers.
    function pulse(offset, from, knee, end, volume, length) {
      const src = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = t+offset
      const stop = start+length*stretch
      src.frequency.setValueAtTime(from*pitch,start)
      src.frequency.exponentialRampToValueAtTime(knee*pitch,start+.018)
      src.frequency.exponentialRampToValueAtTime(end*pitch,stop)
      const amp = gain.gain
      amp.setValueAtTime(0,start)
      amp.linearRampToValueAtTime(1.16*volume*level,start+.004)
      amp.linearRampToValueAtTime(.92*volume*level,start+.011)
      amp.linearRampToValueAtTime(.66*volume*level,start+length*.32)
      amp.exponentialRampToValueAtTime(.0001,stop)
      src.connect(gain).connect(out)
      src.start(start)
      src.stop(stop)
    }
    pulse(0,594,170,72,.145,.128)
    pulse(.002,841,352,152,.074,.054)

    function brush(offset, pan, high, low, volume, envelope) {
      const src = ctx.createBufferSource()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      const start = t+offset
      const stop = start+envelope[envelope.length-2]*stretch
      src.buffer = noise
      filter.type = 'bandpass'
      filter.Q.value = .8
      filter.frequency.setValueAtTime(high*pitch,start)
      filter.frequency.exponentialRampToValueAtTime(low*pitch,stop)
      gain.gain.setValueAtTime(0,start)
      for (let i=0; i<envelope.length; i+=2) {
        gain.gain.linearRampToValueAtTime(volume*level*envelope[i+1],start+envelope[i]*stretch)
      }
      src.connect(filter).connect(gain)
      if (pan && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner()
        panner.pan.value = pan
        gain.connect(panner).connect(out)
      } else gain.connect(out)
      src.start(start,between(0,noise.duration-.4))
      src.stop(stop)
    }
    // Central rush, then two overlapping, independently textured flutters.
    brush(0,0,1320,180,.35,[.011,.56,.038,1,.066,.7,.12,.11,.18,0])
    const feathers = [.004,.78,.016,.22,.029,1,.043,.32,.056,.62,.094,.06,
      .116,.29,.138,.13,.157,.18,.213,0]
    brush(.003,side*.68,5180,1240,.108,feathers)
    brush(between(.009,.017),-side*.68,4490,970,.108,feathers)
  }
}
