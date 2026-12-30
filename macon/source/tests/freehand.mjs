// Exercise freehand paths with touchscreen input and a new production save.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const out = process.env.QA_DIR || '/tmp/macon-checks'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
})
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  const cd = await p.context().newCDPSession(p)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.setDefaultTimeout(12000)
  const el = (id) => p.locator('[data-act="' + id + '"]:visible').last()
  const tap = async (id) => {
    await el(id).tap()
    await p.waitForTimeout(250)
  }
  const wait = (ms) => p.waitForTimeout(ms)
  const snap = async (name) => {
    await wait(300)
    await p.screenshot({ path: out + '/' + name + '.png', scale: 'css' })
  }
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('signal-harbor:v1:live')))
  const center = async (id) => {
    const r = await el('stop-' + id).boundingBox()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  const send = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  // Use real fingers via Chromium's touch protocol. All inter-station samples
  // are relative to the displayed map so the test works across zoom levels.
  const gesture = async (a, b, samples, shot) => {
    await wait(550)
    const start = await center(a),
      end = await center(b)
    const ratio = ((await center('B')).x - (await center('A')).x) / 258
    assert(ratio > 0.55 && ratio < 0.78, 'Wider starting view')
    await send('touchStart', start)
    for (const [x, y] of samples)
      await send('touchMove', { x: start.x + x * ratio, y: start.y + y * ratio })
    if (shot) await snap(shot)
    await send('touchMove', end)
    await send('touchEnd')
    await wait(420)
  }
  const bow = Array.from({ length: 31 }, (_, i) => [8 * i, 2.2 * i - 97 * Math.sin((Math.PI * i) / 32)])
  if (process.env.TRACE) {
    p.on('console', (msg) => console.log(msg.text()))
    await p.addInitScript(() => {
      for (const type of ['click', 'pointerdown', 'pointerup', 'pointercancel', 'touchend'])
        document.addEventListener(
          type,
          (e) =>
            console.log(
              type,
              e.target.closest('[data-act]')?.dataset.act ?? e.target.nodeName,
              e.clientX,
              e.clientY,
            ),
          true,
        )
    })
  }
  await p.goto(process.env.URL || 'http://127.0.0.1:3000/macon/')
  await tap('start')
  await tap('skip')
  await gesture('A', 'B', bow, 'pencil')
  const draft = await save()
  assert.deepEqual(draft.draft, ['A', 'B'])
  assert(draft.curves.AB.length > 5)
  assert(Math.min(...draft.curves.AB.map((q) => q.y)) < 412)
  await snap('draft')
  await p.setViewportSize({ width: 844, height: 390 })
  await wait(400)
  assert.deepEqual((await save()).curves, draft.curves)
  await p.reload()
  await tap('resume')
  assert.deepEqual((await save()).curves, draft.curves)
  await snap('rotated')
  await p.setViewportSize({ width: 390, height: 844 })
  await gesture('B', 'A', [
    [-85, 0],
    [-143, 10],
    [-185, -5],
  ])
  assert.notDeepEqual((await save()).curves, draft.curves)
  await tap('undo')
  await snap('undo')
  assert.deepEqual((await save()).curves, draft.curves)
  await tap('confirm')
  await tap('assign')
  await tap('speed1')
  await wait(2100)
  await tap('pause')
  const run = (await save()).run
  assert.deepEqual(run.services[0].curves, draft.curves)
  console.log('Travel', run.t, run.trams[0].progress)
  assert.deepEqual(run.trams[0].curves, draft.curves)
  await snap('running')
  console.log('PASS freehand draft, reverse redraw, undo, rotate, reload and dispatch')
  await tap('new')
  await gesture('A', 'D', [
    [40, 18],
    [90, 34],
    [151, 26],
    [164, -18],
    [162, -88],
    [147, -150],
  ])
  await snap('curve-crossing')
  await tap('confirm')
  await el('purchase').waitFor()
  await snap('permit')
  assert(!(await p.locator('dialog').innerText()).includes('@'))
  assert.equal((await save()).run.credits, run.credits)
  await tap('close')
  await tap('undo')
  await gesture('A', 'D', [
    [25, -95],
    [70, -180],
  ])
  assert(!(await el('confirm').innerText()).includes('Review'))
  await snap('avoided')
  await tap('undo')
  await gesture('A', 'D', [
    [40, 18],
    [90, 34],
    [151, 26],
    [164, -18],
    [162, -88],
    [147, -150],
  ])
  await tap('confirm')
  await tap('purchase')
  const after = (await save()).run
  assert.equal(after.credits, run.credits - 16)
  assert.match(after.overpasses[0], /^AB:AD@/)
  await snap('paid')
  await p.reload()
  await tap('resume')
  assert.deepEqual((await save()).run, after)
  assert.deepEqual(await p.evaluate(() => [scrollX, scrollY, visualViewport.scale]), [0, 0, 1])
  assert.deepEqual(errors, [])
  console.log('PASS curve crossing, reroute, overpass, storage and page stability')
} finally {
  await browser.close()
}
