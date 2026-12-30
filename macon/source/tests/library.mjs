import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
})
try {
  const p = await browser.newPage({ viewport: { width: 1180, height: 780 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const base = process.env.LIBRARY || 'http://127.0.0.1:3000/'
  await p.goto(base)
  await p.click('[data-filter="strategy"]')
  await p.waitForLoadState('networkidle')
  if (process.env.QA_DIR) await p.screenshot({ path: process.env.QA_DIR + '/library.png' })
  await p.click('[href="macon/"]')
  assert.equal(await p.title(), 'Macon')
  await p.waitForSelector('[data-act="start"]')
  await p.waitForTimeout(850)
  if (process.env.QA_DIR) await p.screenshot({ path: process.env.QA_DIR + '/title.png' })
  await p.click('[data-act="start"]')
  await p.click('[data-act="practice"]')
  assert.equal(await p.locator('.lesson').getAttribute('data-pair'), 'AB')
  assert.equal(await p.locator('[data-act="new"]').count(), 0)
  for (const id of ['A', 'B']) {
    const r = await p.locator('[data-act="stop-' + id + '"]').boundingBox()
    await p.mouse.click(r.x + 22, r.y + 22)
  }
  await p.click('[data-act="confirm"]')
  assert.equal(await p.locator('[data-act="select-A"]').count(), 0)
  await p.click('[data-act="assign"]')
  await p.locator('small').filter({ hasText: '4/6' }).waitFor()
  await p.click('[data-act="options"]')
  await p.click('[data-act="home"]')
  await p.click('nav a')
  assert.equal(p.url(), base)
  assert.deepEqual(errors, [])
  console.log('PASS library round trip and first three riders', base)
} finally {
  await browser.close()
}
