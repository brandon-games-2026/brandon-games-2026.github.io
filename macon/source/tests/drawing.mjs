// Exercise real touchscreen inputs on the deployed JS. Only speed up the
// first opening using the player's 2× button. No injected simulation state.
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
  const tap = (id) => el(id).tap()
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
  async function drag(ids, preview) {
    await wait(380)
    const path = await Promise.all([...ids].map(center))
    await send('touchStart', path[0])
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      for (let j = 1; j <= 12; j++)
        await send('touchMove', { x: a.x + ((b.x - a.x) * j) / 12, y: a.y + ((b.y - a.y) * j) / 12 })
    }
    if (preview) await snap(preview)
    await send('touchEnd')
    await wait(270)
  }
  await p.goto(process.env.URL || 'http://127.0.0.1:3000/macon/')
  await snap('macon-home')
  await tap('start')
  await tap('skip')
  await wait(750)
  assert.equal((await save()).run.macon, true)
  assert.equal((await save()).run.noCrossings, true)
  const pos = await center('A')
  await send('touchStart', { x: 22, y: 160 })
  await send('touchMove', { x: 98, y: 380 })
  await send('touchEnd')
  await send('touchStart', pos)
  await send('touchMove', await center('B'))
  await send('touchStart', await center('B'), { x: 120, y: 220 })
  await send('touchMove', { x: 342, y: 420 }, { x: 45, y: 137 })
  await send('touchEnd')
  await p.mouse.move(100, 350)
  await p.mouse.wheel(0, -550)
  await wait(300)
  assert.deepEqual(await center('A'), pos)
  assert.equal(await el('confirm').count(), 0)
  assert.deepEqual(await p.evaluate(() => [scrollX, scrollY, visualViewport.scale]), [0, 0, 1])
  await drag('ABD', 'drag-active')
  assert.deepEqual((await save()).draft, ['A', 'B', 'D'])
  await tap('undo')
  assert.deepEqual((await save()).draft, [])
  await tap('cancel')
  await drag('AB')
  await tap('confirm')
  await wait(500)
  assert.equal((await save()).run.tick, 0)
  await tap('assign')
  await tap('speed2')
  console.log('PASS drawing, touches, pinch cancellation and clock hold')
  await el('stop-E').waitFor({ timeout: 40000 })
  await tap('pause')
  await tap('edit')
  await tap('at-1')
  await tap('remove-1')
  await drag('AE')
  await tap('confirm')
  assert.deepEqual((await save()).run.services[0].stopIds, ['A', 'E'])
  await drag('BD')
  const before = await save()
  assert.deepEqual(before.draft, ['B', 'D'])
  await snap('crossing-preview')
  await tap('confirm')
  await snap('crossing-quote')
  assert.equal((await save()).run.credits, before.run.credits)
  await tap('close')
  await p.setViewportSize({ width: 844, height: 390 })
  await snap('crossing-wide')
  await tap('confirm')
  await tap('purchase')
  const after = await save()
  assert.equal(after.run.credits, before.run.credits - 16)
  assert.deepEqual(after.run.overpasses, ['AE:BD'])
  await snap('overpass')
  await p.reload()
  await tap('resume')
  assert.deepEqual((await save()).run, after.run)
  await tap('edit')
  await tap('confirm')
  assert.equal((await save()).run.credits, after.run.credits)
  await tap('slow')
  await wait(1200)
  await tap('pause')
  const advanced = (await save()).run.t - after.run.t
  assert(advanced > 0 && advanced < 1.2)
  assert.deepEqual(errors, [])
  console.log('PASS overpass quote, cancel, purchase, reuse, rotation, reload, half speed')
} finally {
  await browser.close()
}
