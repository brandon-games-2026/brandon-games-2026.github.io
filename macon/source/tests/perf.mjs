// Run from the project directory with node tests/perf.mjs after npm ci.
// Optional screenshots: PERF_DIR=/tmp node tests/perf.mjs
// Headless Chromium 156.0.8078.79, 14 stops, 4 curved lines, 200 active riders and 8 trams,
// 2 s warmup then 15 s of animation samples per canvas on the Cloud host.
// Set CHROMIUM_PATH if using a nonstandard system browser path.
// Isolated simulation and renderer test. The phone canvas is emulated.
// Measurements exclude the DOM panels, audio and device thermal constraints.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const app = await createServer({
  server: { host: '127.0.0.1', port: 5177 },
  plugins: [
    {
      name: 'chart-bench',
      configureServer(server) {
        server.middlewares.use('/chart-bench', (_, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end(
            '<!doctype html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>',
          )
        })
      },
    },
  ],
})
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
try {
  await app.listen()
  console.log('Headless Chromium', browser.version())
  for (const [width, height, deviceScaleFactor] of [
    [390, 420, 2],
    [1280, 600, 1],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor })
    await page.goto(app.resolvedUrls.local[0] + 'chart-bench')
    const result = await page.evaluate(async () => {
      const { create, openStop, commit, assign, tick, spawn } = await import('/src/sim.ts')
      const { Chart } = await import('/src/render.ts')
      const { ink } = await import('/src/ink.ts')
      const { path: link, intersections } = await import('/src/tracks.ts')
      const chart = new Chart(document.querySelector('canvas'), () => {})
      const run = create('RENDERBENCH', true, false, true, true)
      run.credits = 500
      run.noCrossings = true
      const ids = 'ABCDEFGHIJKLMN'
      for (const id of ids.slice(2)) openStop(run, id)
      for (const [id, path] of Object.entries({ A: 'IABDL', B: 'HBEF', C: 'MCFGN', D: 'JAKLD' })) {
        const curves = {}
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i]
          const [u, v] = link(a, b, true)
          const samples = Array.from({ length: 31 }, (_, j) => {
            const t = (j + 1) / 32,
              k = Math.sin(t * Math.PI * 2) * 0.12
            const dx = v.x - u.x,
              dy = v.y - u.y
            return { x: u.x + dx * t - dy * k, y: u.y + dy * t + dx * k }
          })
          Object.assign(curves, ink(a, b, samples, 1))
        }
        const error = commit(run, id, [...path], true, curves)
        if (error) throw Error(error)
        assign(run, id)
        assign(run, id)
      }
      let counter = 0
      function refill() {
        while (run.riders.length < 200) {
          const i = counter++ % ids.length
          const error = spawn(run, ids[i], ids[(i + 5) % ids.length])
          if (error) throw new Error(error)
        }
      }
      const crossings = intersections(
        run.services.map((s) => ({ ids: s.stopIds, curves: s.curves })),
        true,
      ).length
      const vertices = run.services.reduce((sum, s) => sum + Object.values(s.curves).flat().length, 0)
      const frames = [],
        spent = []
      refill()
      const start = performance.now()
      let prev = start
      for (;;) {
        await new Promise(requestAnimationFrame)
        const t = performance.now(),
          elapsed = t - start
        while (run.tick < Math.floor(elapsed / 100)) {
          tick(run)
          refill()
        }
        chart.draw(run, {
          menu: false,
          service: '',
          selected: '',
          highlight: '',
          reduced: false,
          alpha: (elapsed % 100) / 100,
        })
        if (elapsed > 2000) {
          frames.push(t - prev)
          spent.push(performance.now() - t)
        }
        prev = t
        if (elapsed >= 17000) break
      }
      const mean = (times) => times.reduce((x, y) => x + y) / times.length
      const p95 = (times) => times.toSorted((x, y) => x - y)[Math.floor(0.95 * times.length)]
      return {
        stops: run.stops.length,
        vertices,
        crossings,
        trams: run.trams.length,
        riders: run.riders.length,
        delivered: run.delivered,
        frames: frames.length,
        fps: 1000 / mean(frames),
        p95IntervalMs: p95(frames),
        meanScriptMs: mean(spent),
        p95ScriptMs: p95(spent),
        slowFramePct: (100 * frames.filter((v) => v > 33.5).length) / frames.length,
      }
    })
    console.log({ width, height, deviceScaleFactor, ...result })
    if (process.env.PERF_DIR)
      await page.screenshot({ path: process.env.PERF_DIR + '/bench' + width + '.png' })
    await page.close()
    assert.deepEqual([result.stops, result.trams, result.riders], [14, 8, 200])
    assert(result.crossings > 0 && result.vertices > 200)
    if (result.fps < 30) process.exitCode = 1
  }
} finally {
  await browser.close()
  await app.close()
}
