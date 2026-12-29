// Generate a representative busy network via public simulation commands and
// load through normal persistence. Check controls and the library in Chromium.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const app = await createServer({ server: { middlewareMode: true, hmr: false } })
const { create, commit, assign, tick, validSave } = await app.ssrLoadModule('/src/sim.ts')
const r = create('TRANSIT', false, true)
for (let n = 0; n < 4650; n++) {
  if (n % 10 === 0) {
    for (const [i, ids] of ['AJKDBHI', 'LEBF', 'MCFGN'].entries()) {
      const l = 'ABC'[i],
        path = [...ids].filter((id) => r.stops.some((s) => s.id === id))
      if (path.length < 2) continue
      let line = r.services.find((s) => s.id === l)
      if (!line || line.stopIds.join('') !== path.join('')) commit(r, l, path)
      line = r.services.find((s) => s.id === l)
      if (line && !line.tramIds.length) assign(r, l)
    }
    if (r.services.length >= 3 && r.credits >= 16) assign(r, ['A', 'B', 'C'][r.trams.length % 3])
  }
  tick(r)
}
console.log(
  r.t,
  r.services.map((s) => s.stopIds),
  r.delivered,
  r.transfers,
  r.reliability,
)
await app.close()
assert(validSave(r))
const dir = process.env.QA_DIR || '/tmp/macon-checks'
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  const p = await b.newPage()
  await p.goto(process.env.URL || 'http://127.0.0.1:3000/macon/')
  await p.evaluate(
    (run) =>
      localStorage.setItem(
        'signal-harbor:v1:live',
        JSON.stringify({ run, service: 'B', speed: 1, chosen: '' }),
      ),
    r,
  )
  await p.reload()
  const press = (id) => p.locator('[data-act="' + id + '"]:visible').press('Enter')
  await press('resume')
  for (const [width, height] of [
    [1366, 768],
    [768, 1024],
    [375, 667],
    [390, 844],
    [412, 915],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(400)
    await p.screenshot({ path: dir + '/network-' + width + '.png' })
    const bad = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((el) => {
          const a = el.getBoundingClientRect()
          return (
            a.width &&
            (a.width < 44 ||
              a.height < 44 ||
              a.x < 0 ||
              a.right > innerWidth ||
              a.y < 0 ||
              a.bottom > innerHeight)
          )
        })
        .map((el) => el.dataset.act),
    )
    console.log(width, height, bad)
    assert.deepEqual(bad, [])
  }
  await press('edit')
  await p.keyboard.press('Escape')
  await press('new')
  await press('stop-A')
  await press('stop-J')
  await press('confirm')
  await p.keyboard.press('Escape')
  await p.locator('button:focus').evaluateAll((els) => els.forEach((el) => el.blur()))
  await p.keyboard.press('Space')
  await p.waitForTimeout(300)
  console.log(await p.locator('header').innerText())
  assert.equal((await p.locator('.time').innerText()) !== 'Paused', true)
  await press('speed2')
  await p.locator('.contract').filter({ hasText: 'Long Branch' }).waitFor({ timeout: 40000 })
  await p.waitForTimeout(1700)
  await p.screenshot({ path: dir + '/cycle2.png' })
  await press('pause')
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('signal-harbor:v1:live')).run)
  const state = await read()
  assert(state.t >= 480 && state.cycle === 2 && state.endless)
  assert.equal(state.trams.length, r.trams.length)
  assert.equal(state.contractCount, 1)
  console.log('Cycle', state.cycle, state.t, state.delivered, state.transfers, state.contractState.label)
  await p.reload()
  await press('resume')
  assert.deepEqual(await read(), state)
  console.log('PASS network')
} finally {
  await b.close()
}
