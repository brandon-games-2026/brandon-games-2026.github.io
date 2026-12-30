// URL=http://127.0.0.1:3000/macon/ QA_DIR=/tmp/macon-checks node tests/hud.mjs [chromium|webkit|firefox]
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, webkit, firefox } from 'playwright'

const engine = process.argv[2] || 'chromium'
const url = process.env.URL || 'http://127.0.0.1:3000/macon/'
const dir = process.env.QA_DIR || '/tmp/macon-checks'
mkdirSync(dir, { recursive: true })
const browser = await { chromium, webkit, firefox }[engine].launch({
  executablePath:
    engine === 'chromium'
      ? process.env.CHROMIUM_PATH || '/usr/bin/chromium'
      : engine === 'webkit'
        ? process.env.WEBKIT_PATH
        : undefined,
})
const failures = []

// Inspect actual glyph runs as well as containers. A button can fit on screen
// while its label overlaps the next button, or while an ancestor clips it.
function inspect(required) {
  const problems = new Set()
  const items = []
  const controls = []
  const scope = 'header, #panel, #tools'
  const visible = (el) => el.getClientRects().length && getComputedStyle(el).visibility === 'visible'
  const name = (el) => el.dataset.act || el.id || el.className || el.localName
  const overlap = (a, b, tolerance = 1) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > tolerance &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > tolerance
  const outside = (r, box, x = true, y = true, tolerance = 1) =>
    (x && (r.left < box.left - tolerance || r.right > box.right + tolerance)) ||
    (y && (r.top < box.top - tolerance || r.bottom > box.bottom + tolerance))
  const viewport = { top: 0, left: 0, bottom: innerHeight, right: innerWidth }
  const roots = ['header', '#panel', 'canvas'].map((selector) =>
    document.querySelector(selector).getBoundingClientRect(),
  )
  for (const [i, box] of roots.entries()) {
    if (!box.width || !box.height || outside(box, viewport))
      problems.add('missing or clipped ' + ['header', '#panel', 'map'][i])
    if (roots.slice(i + 1).some((other) => overlap(box, other)))
      problems.add('header, panel or map overlap')
  }
  if (
    document.documentElement.scrollWidth > innerWidth ||
    document.documentElement.scrollHeight > innerHeight
  )
    problems.add('page overflow')
  for (const selector of ['header .time', '#panel .notice']) {
    const node = document.querySelector(selector)
    if (!node || !visible(node) || !node.innerText.trim()) problems.add(selector + ' missing')
  }
  const values = [...document.querySelectorAll('header .metric strong')].filter(
    (el) => visible(el) && /\d/.test(el.innerText),
  )
  if (values.length !== 3) problems.add('missing or hidden live metric')
  if (document.querySelector('.live-hud')) required.push('legend')
  for (const id of required) {
    const el = document.querySelector('[data-act="' + id + '"]')
    if (!el || !visible(el)) problems.add(id + ' missing')
  }

  function check(el, r, label, control = false) {
    if (outside(r, viewport)) problems.add(label + ' outside viewport')
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      const style = getComputedStyle(box)
      if (style.opacity === '0') problems.add(label + ' invisible')
      const contain = box.matches(scope + ',button,a')
      if (
        outside(
          r,
          box.getBoundingClientRect(),
          contain || style.overflowX !== 'visible',
          contain || style.overflowY !== 'visible',
          control ? 0.5 : 1.5,
        )
      ) {
        problems.add(label + ' clipped by ' + name(box))
      }
    }
    const group = control ? controls : items
    group.push({ el, r, label })
  }

  for (const root of document.querySelectorAll(scope)) {
    for (const el of root.querySelectorAll('button,a,[role="button"],svg,img,progress')) {
      if (!visible(el)) continue
      const r = el.getBoundingClientRect()
      const control = el.matches('button,a,[role="button"]')
      if (control) {
        if (r.width < 43.99 || r.height < 43.99)
          problems.add(name(el) + ' below 44px (' + r.width + ' × ' + r.height + ')')
        if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          problems.add(name(el) + ' obscured')
      }
      check(el, r, control ? name(el) : name(el.parentElement) + ' ' + el.localName, control)
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node; (node = walker.nextNode()); ) {
      const el = node.parentElement
      if (!node.textContent.trim() || !visible(el) || el.closest('svg')) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) {
        if (r.width && r.height) check(el, r, JSON.stringify(node.textContent.trim()))
      }
    }
  }
  for (const [i, a] of controls.entries()) {
    for (const b of controls.slice(i + 1)) {
      if (overlap(a.r, b.r, 0.5)) problems.add(a.label + ' overlaps ' + b.label)
    }
    for (const b of items) {
      if (!a.el.contains(b.el) && overlap(a.r, b.r)) problems.add(a.label + ' covers ' + b.label)
    }
  }
  for (const [i, a] of items.entries()) {
    for (const b of items.slice(i + 1)) {
      if (overlap(a.r, b.r, 2)) problems.add(a.label + ' collides with ' + b.label)
    }
  }
  return { problems: [...problems], controls: controls.length }
}

async function checkDevice(width, height) {
  const mobile = width < 1000
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile && engine !== 'firefox',
    deviceScaleFactor: mobile ? 2 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const tag = engine + '-hud-' + width + 'x' + height
  const act = (id) => page.locator('[data-act="' + id + '"]:visible').last()
  const press = (id) => (mobile ? act(id).tap() : act(id).click())
  const shot = async (state) => {
    if (await page.locator('dialog[open]').count()) await page.waitForTimeout(240)
    await page.screenshot({ path: dir + '/' + tag + '-' + state + '.png', scale: 'css' })
  }
  const report = (msg) => failures.push(tag + ' ' + msg)
  page.on('pageerror', (err) => report(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) report(res.status() + ' ' + res.url())
  })
  const capture = async (state, ...actions) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(320)
    const { controls, problems } = await page.evaluate(inspect, [
      'options',
      'pause',
      'slow',
      'speed1',
      'speed2',
      ...(['active', 'paused'].includes(state) ? ['contract'] : []),
      'navigate',
      ...actions,
    ])
    await shot(state)
    if (problems.length) report(state + ' ' + problems.join(', '))
    console.log(tag, state, controls + ' actions', problems.length ? problems : 'PASS')
  }
  const stop = async (id) => {
    await act('stop-' + id).waitFor()
    const { x, y, width, height } = await act('stop-' + id).boundingBox()
    const pointer = mobile
      ? page.touchscreen.tap.bind(page.touchscreen)
      : page.mouse.click.bind(page.mouse)
    await pointer(x + width / 2, y + height / 2)
    await act('at-' + 'ABD'.indexOf(id)).waitFor()
    await page.waitForTimeout(180)
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('signal-harbor:v1:live')))
  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    await press('start')
    await press('skip')
    await act('stop-A').waitFor()
    await capture('beginner', 'new')
    for (const id of 'ABD') await stop(id)
    await capture('drawing', 'cancel', 'undo', 'confirm')
    assert.deepEqual((await read()).draft, ['A', 'B', 'D'])
    await press('confirm')
    await act('assign').waitFor()
    await capture('waiting', 'select-A', 'assign')
    assert.equal((await read()).run.trams.length, 0)
    await press('assign')
    await capture('active', 'select-A', 'edit', 'assign', 'capacity', 'detail')
    const { run } = await read()
    assert.equal(run.trams.length, 1)
    assert.deepEqual(run.services[0].stopIds, ['A', 'B', 'D'])
    await press('pause')
    await capture('paused')
    const pausedTick = (await read()).run.tick
    await press('legend')
    await page.locator('dialog .readings').waitFor()
    await shot('legend')
    assert.match(await page.locator('dialog').innerText(), /People waiting/)
    await press('close')
    await press('contract')
    await page.locator('dialog .goal-meter').waitFor()
    await shot('goal')
    await press('close')
    await press('options')
    await shot('menu')
    await press('rules')
    await page.locator('dialog [data-act="options"]').waitFor()
    await press('close')
    assert.equal((await read()).run.tick, pausedTick)
  } catch (err) {
    report(err.message)
    await shot('error')
  } finally {
    await context.close()
  }
}
try {
  console.log(browser.version(), url, dir)
  for (const [w, h] of [
    [375, 667],
    [390, 844],
    [844, 390],
    [1280, 740],
  ])
    await checkDevice(w, h)
} finally {
  await browser.close()
}
assert.deepEqual(failures, [])
