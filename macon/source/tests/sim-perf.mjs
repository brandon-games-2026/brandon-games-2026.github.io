// Node 24: node tests/sim-perf.mjs /path/to/baseline/source
// Time only simulation and demand replenishment. No browser or renderer.
import { registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('./') && !specifier.endsWith('.ts')) specifier += '.ts'
    return next(specifier, context)
  },
})

const current = await import('../src/sim.ts')
const baseline = await import(pathToFileURL(resolve(process.argv[2], 'src/sim.ts')))
const ticks = 3600
const lines = ['AJKDBHI', 'LEBF', 'MCFGN', 'IJLKDHE']

function fixture(api, curved) {
  const run = api.create('MAP', true, false, false, true)
  for (const id of 'CDEFGHIJKLMN') api.openStop(run, id)
  const stops = new Map(run.stops.map((s) => [s.id, s]))
  for (const [index, line] of lines.entries()) {
    const service = 'ABCD'[index]
    const curves = {}
    for (let i = 1; curved && i < line.length; i++) {
      const key = [line[i - 1], line[i]].sort().join('')
      const a = stops.get(key[0]),
        b = stops.get(key[1])
      curves[key] = Array.from({ length: 64 }, (_, j) => {
        const t = j / 63
        return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) + 28 * Math.sin(Math.PI * t) }
      })
      curves[key][63] = { x: b.x, y: b.y }
    }
    assert.equal(api.commit(run, service, [...line], false, curved ? curves : undefined), '')
    assert.equal(api.assign(run, service), '')
    assert.equal(api.assign(run, service), '')
  }
  return run
}

function measure(api, curved, count) {
  const run = fixture(api, curved)
  const start = performance.now()
  for (let i = 0; i < count; i++) {
    while (run.riders.length < 200) {
      const n = run.spawned % 14
      api.spawn(run, run.stops[n].id, run.stops[(n + 6) % 14].id)
    }
    api.tick(run)
  }
  return { elapsed: performance.now() - start, run }
}

for (const curved of [false, true]) {
  const samples = [[], []]
  const apis = [baseline, current]
  for (const api of apis) measure(api, curved, ticks * 2)
  for (let j = 0; j < 7; j++) {
    const runs = []
    for (const i of [j % 2, 1 - (j % 2)]) {
      const { elapsed, run } = measure(apis[i], curved, ticks)
      samples[i].push(elapsed)
      runs[i] = run
    }
    assert.deepStrictEqual(runs[0], runs[1])
  }
  const [before, after] = samples.map((times) => times.sort((a, b) => a - b)[3])
  console.log({ curved, ticks, beforeMs: before, afterMs: after, speedup: before / after })
}
