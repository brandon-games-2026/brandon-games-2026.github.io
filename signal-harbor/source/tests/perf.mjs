// Run from the project directory with node tests/perf.mjs after npm ci.
// Optional screenshots: PERF_DIR=/tmp node tests/perf.mjs
// Headless Chromium 156.0.8078.79, 14 stops, 200 active riders and 8 trams,
// 2 s warmup then 15 s of animation samples per canvas on the Cloud host.
// 390x420 DPR2 averaged 51.18 fps, p95 frame interval 36.1 ms.
// 1280x600 DPR1 averaged 51.01 fps, p95 frame interval 33.2 ms.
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
      const chart = new Chart(document.querySelector('canvas'), () => {})
      const run = create('RENDERBENCH', true)
      const ids = 'ABCDEFGHIJKLMN'
      for (const id of ids.slice(2)) openStop(run, id)
      for (const [id, path] of Object.entries({ A: 'IABDL', B: 'HBEF', C: 'MCFGN', D: 'JAKLD' })) {
        commit(run, id, [...path])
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
        trams: run.trams.length,
        riders: run.riders.length,
        delivered: run.delivered,
        frames: frames.length,
        fps: 1000 / mean(frames),
        p95IntervalMs: p95(frames),
        meanScriptMs: mean(spent),
      }
    })
    console.log({ width, height, deviceScaleFactor, ...result })
    if (process.env.PERF_DIR)
      await page.screenshot({ path: process.env.PERF_DIR + '/bench' + width + '.png' })
    await page.close()
    assert.deepEqual([result.stops, result.trams, result.riders], [14, 8, 200])
    if (result.fps < 30) process.exitCode = 1
  }
} finally {
  await browser.close()
  await app.close()
}
