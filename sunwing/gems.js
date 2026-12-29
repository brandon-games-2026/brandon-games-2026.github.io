// Short, touch-like reward sounds. Every voice has a scheduled stop, so no
// oscillators or panners stay active between rewards.
export function makeGems(ctx, out, noise) {
  function strike(t, frequency, level, length, pan, ratio, slide, attack) {
    const src = ctx.createOscillator()
    src.frequency.setValueAtTime(frequency * ratio, t)
    src.frequency.exponentialRampToValueAtTime(frequency, t + slide)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + attack)
    env.gain.exponentialRampToValueAtTime(.00012, t + length)
    const spatial = ctx.createStereoPanner()
    spatial.pan.value = pan
    src.connect(env).connect(spatial).connect(out)
    src.start(t)
    src.stop(t + length)
  }

  function fleck(t, pitch) {
    const grit = ctx.createBufferSource()
    grit.buffer = noise
    const eq = ctx.createBiquadFilter()
    eq.type = 'bandpass'
    eq.frequency.value = pitch * 2.4
    eq.Q.value = 1.6
    const env = ctx.createGain()
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(.16,t+.002)
    env.gain.exponentialRampToValueAtTime(.0001,t+.048)
    grit.connect(eq).connect(env).connect(out)
    grit.start(t,.32,.05)
  }

  return function reward(t, score, perfect, moving) {
    const step = (score - 1) % 5
    const milestone = step === 4
    const tenth = score % 10 === 0
    const side = score % 2 ? 1 : -1
    const lift = milestone ? 1.31 : 1
    const pitch = 548 * Math.pow(1.122,step) * (moving ? 1.044 : 1)

    // A rounded, quick droplet underneath a sharply rising glass ping.
    fleck(t, pitch)
    strike(t, 175 + 8*step, .226*lift, .09, 0, 2.45, .043, .006)
    strike(t, pitch, .255*lift, .62, .046*side, .68, .021, .007)
    strike(t, pitch*2.73, .083, .162, -.17*side, .85, .012, .003)

    // The delayed octave and a slightly detuned glint give a soft, clear tail.
    strike(t+.031, pitch*2, .118*lift, .431, -.13*side, .926, .014, .006)
    strike(t+.048, pitch*2.006, .05, .488, .21*side, 1, .01, .013)
    if (perfect || moving)
      strike(t+.086, pitch*3.01, perfect ? .071 : .042, .374, .31*side, .97, .012, .005)

    // A spread pair of glass resonances outlast the impact. Larger
    // milestones open out into a longer, lower pulse and a trail of glints.
    if (perfect || moving || milestone) {
      const length=milestone ? .84 : .52
      const glow=milestone ? .081 : .043
      strike(t+.064,pitch*.997,glow,length,-.72,1.006,.054,.029)
      strike(t+.066,pitch*1.004,glow,length,.72,.997,.065,.031)
    }
    if (milestone) {
      strike(t,105,.26,.34,0,2.2,.055,.012)
      for(let i=0;i<(tenth?6:3);i++){
        const ring=pitch*[2.015,3.03,2.51][i%3]
        strike(t+.17+i*.046,ring,.065-i*.006,.31,Math.cos(i*2.9)*.68,1.02,.03,.006)
      }
      strike(t+.061, pitch*.5, .15, .544, 0, .81, .025, .007)
      strike(t+.123, pitch*1.5, .148, .57, -.28, .955, .017, .008)
      if (tenth) {
        strike(t+.19, pitch*2, .123, .538, .28, .954, .019, .007)
        strike(t+.235, pitch*3.004, .061, .488, -.16, .987, .009, .006)
      }
    }
  }
}
