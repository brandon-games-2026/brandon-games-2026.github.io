// Procedural sound design. Band-limited surf, signal bells and short motor sweeps.
let ctx: AudioContext, master: GainNode
export function volume(level: number) {
  if (!ctx && level) {
    if (!window.AudioContext) return
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const noise = ctx.createBufferSource(),
      b = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const samples = b.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noise.buffer = b
    noise.loop = true
    const filter = ctx.createBiquadFilter(),
      surf = ctx.createGain()
    filter.frequency.value = 460
    surf.gain.value = 0.22
    noise.connect(filter).connect(surf).connect(master)
    const tide = ctx.createOscillator(),
      depth = ctx.createGain()
    tide.frequency.value = 0.105
    depth.gain.value = 235
    tide.connect(depth).connect(filter.frequency)
    tide.start()
    noise.start()
  }
  if (!ctx) return
  if (level) void ctx.resume()
  master.gain.setTargetAtTime(level / 100, ctx.currentTime, 0.025)
}
export function cue(type: 'tap' | 'dispatch' | 'delivery' | 'alert' | 'win' | 'board' = 'tap') {
  if (!ctx || document.hidden) return
  const [f, to, d, a] = {
    tap: [630, 490, 0.065, 0.09],
    board: [290, 180, 0.09, 0.06],
    delivery: [990, 990, 0.54, 0.082],
    dispatch: [175, 490, 0.53, 0.115],
    alert: [345, 245, 0.64, 0.16],
    win: [790, 790, 1.7, 0.17],
  }[type]
  for (const ratio of [1, 2.005, 3.11]) {
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.frequency.setValueAtTime(f * ratio, t)
    osc.frequency.exponentialRampToValueAtTime(to * ratio, t + d)
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(a / (ratio * ratio), t + 0.014)
    amp.gain.exponentialRampToValueAtTime(0.00001, t + d)
    osc.connect(amp).connect(master)
    osc.start()
    osc.stop(t + d)
  }
}
