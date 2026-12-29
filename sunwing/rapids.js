// Continuous stereo ambience. Independent playback rates keep the short noise
// buffer from lining up on successive passes. No event nodes during flight.
export function makeRapids(ctx, out, noise) {
  const now = ctx.currentTime
  const stereo = ctx.createChannelMerger(2)
  stereo.connect(out)

  function loop(rate, offset) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    src.playbackRate.value = rate
    src.start(now, offset)
    return src
  }
  function filter(src, type, frequency, q) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = frequency
    node.Q.value = q
    src.connect(node)
    return node
  }
  function send(src, ear, volume = 0) {
    const amp = ctx.createGain()
    amp.gain.value = volume
    src.connect(amp)
    amp.connect(stereo, 0, ear)
    return amp.gain
  }

  // Broad air under the wings, a bright broken surface and scattered pockets
  // of resonant bubbles. Keep the two banks decorrelated, even in headphones.
  const banks = [0, 1].map(ear => {
    const air = loop(.79 + ear * .127, ear * .84)
    const river = loop(.976 - ear * .115, .35 + ear * .9)
    const wind = filter(air, 'lowpass', 240, -3)
    const ripples = filter(river, 'bandpass', 1340, .84)
    const bubbles = filter(river, 'bandpass', 550, 16)
    return {
      wind: wind.frequency, air: send(wind, ear), flow: river.playbackRate,
      stream: send(ripples, ear), pitch: bubbles.frequency,
      splash: send(bubbles, ear), next: now, phase: ear * 2.1
    }
  })

  // The near ear gets the direct roar. The far ear hears the same front
  // slightly later and with less high end, plus diffuse spray from its bank.
  const plunge = loop(.943, .207)
  const fall = filter(plunge, 'lowpass', 1260, -3)
  const delay = ctx.createDelay(.002)
  delay.delayTime.value = .00048
  fall.connect(delay)
  const left = send(fall, 0)
  const right = send(filter(delay, 'lowpass', 900, -3), 1)
  const normalize = Math.sqrt(ctx.sampleRate / 48000)

  return function update(t, falls, speed, dive) {
    const near = falls * falls
    const motion = .14 + .86 * speed
    const roar = near * Math.min(1, speed * 1.65)
    const rush = (.65 * falls + .35 * near) * motion
    const gust = .052 * Math.sin(t * 2.8) + .033 * Math.cos(t * 5.3)
    plunge.playbackRate.setTargetAtTime(.916 + .34 * gust, t, .25)
    left.setTargetAtTime(.185 * roar * normalize * (1 + gust), t, .17)
    right.setTargetAtTime(.151 * roar * normalize * (1 + gust), t, .19)
    for (const bank of banks) {
      const swell = Math.sin(t * 2.71 + bank.phase) * .11 + Math.sin(t * 5.07) * .065
      const breeze = speed * (1.18 - .24 * speed + .21 * dive + swell)
      bank.wind.setTargetAtTime(155 + 165 * breeze + 230 * roar, t, .23)
      bank.air.setTargetAtTime(normalize * (.012 + .103 * breeze), t, .15)
      bank.stream.setTargetAtTime(normalize * ((.045 + .03 * swell) * motion + .041 * rush), t, .11)
      if (t >= bank.next) {
        bank.next = t + .07 + Math.random() * .21
        bank.flow.setTargetAtTime(.837 + .14 * Math.random(), t, .18)
        bank.pitch.setTargetAtTime(360 + Math.random() ** 2 * 1480, t, .024)
        bank.splash.setTargetAtTime(normalize * motion * (.025 + Math.random() ** 3 * .18), t, .036)
      }
    }
  }
}
