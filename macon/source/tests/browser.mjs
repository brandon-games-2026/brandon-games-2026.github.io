import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const mode = process.argv[2] || 'tutorial'
const engine = process.argv[3] || 'chromium'
const browser = await { chromium, webkit, firefox }[engine].launch({
  executablePath:
    engine === 'chromium'
      ? process.env.CHROMIUM_PATH || '/usr/bin/chromium'
      : engine === 'webkit'
        ? process.env.WEBKIT_PATH
        : undefined,
})
const dir = process.env.QA_DIR || '/tmp/macon-checks'
mkdirSync(dir, { recursive: true })
const video = mode === 'video',
  mobile = mode !== 'shift' && engine !== 'firefox'
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 740 }
const context = await browser.newContext({
  viewport,
  hasTouch: mobile,
  isMobile: mobile,
  deviceScaleFactor: mobile ? 2 : 1,
  recordVideo: video ? { dir, size: viewport } : undefined,
})
const p = await context.newPage(),
  errors = []
p.setDefaultTimeout(22000)
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log('Error', e)
})
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
const url = process.env.URL || 'http://127.0.0.1:3000/macon/'
const act = (id) => p.locator('[data-act="' + id + '"]:visible').last()
const text = () => p.locator('body').innerText()
const wait = (ms) => p.waitForTimeout(ms)
const click = async (id) => {
  if (video) await wait(2250)
  const el = act(id)
  if (mobile) await el.tap()
  else await el.click()
}
const shot = async (name) => {
  await wait(260)
  await p.screenshot({ path: dir + '/' + engine + '-' + name + '.png', scale: 'css' })
}
const size = async (width, height) => {
  await p.setViewportSize({ width, height })
  await wait(300)
  await layout()
}
const layout = async () => {
  const bad = await p.evaluate(() =>
    [...document.querySelectorAll('button,a')]
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return (
          r.width &&
          r.height &&
          (r.width < 43.99 ||
            r.height < 43.99 ||
            r.x < -0.1 ||
            r.right > innerWidth + 0.1 ||
            r.bottom > innerHeight + 0.1) &&
          !el.closest('dialog,.order,#targets')
        )
      })
      .map((el) => el.outerHTML.slice(0, 90)),
  )
  assert.deepEqual(bad, [])
}
const station = async (id) => {
  if (video) await wait(2250)
  await wait(250)
  const r = await act('stop-' + id).boundingBox()
  if (mobile) await p.touchscreen.tap(r.x + 22, r.y + 22)
  else await p.mouse.click(r.x + 22, r.y + 22)
}
const drag = async (ids) => {
  await wait(1500)
  let start
  for (const [i, id] of [...ids].entries()) {
    const r = await act('stop-' + id).boundingBox()
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    if (!i) {
      await p.mouse.move(x, y)
      await p.mouse.down()
    } else {
      const dx = x - start.x,
        dy = y - start.y
      for (let j = 1; j <= 27; j++) {
        const t = j / 27,
          bend = (id === 'B' ? -0.23 : 0.17) * Math.sin(Math.PI * t)
        await p.mouse.move(start.x + dx * t - dy * bend, start.y + dy * t + dx * bend)
      }
    }
    start = { x, y }
    await wait(480)
  }
  await p.mouse.up()
}
const lesson = async (n) => {
  await p
    .locator('.lesson small')
    .filter({ hasText: n + '/6' })
    .waitFor({ timeout: 45000 })
  console.log('Lesson', n)
  await layout()
}
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('signal-harbor:v1:live')))
const started = Date.now()
try {
  console.log(mode, engine, browser.version(), url)
  if (mode === 'shift') {
    // Control only the animation timestamps. Use real UI commands and production game logic.
    await p.addInitScript(() => {
      let time = 1000,
        callback
      window.requestAnimationFrame = (f) => {
        callback = f
        return 1
      }
      window.framesForTest = (n) => {
        while (n-- > 0 && callback) callback((time += 250))
      }
    })
  }
  await p.goto(url)
  await p.waitForLoadState('networkidle')
  if (mode === 'shift') {
    const frames = (n) => p.evaluate((n) => window.framesForTest(n), n)
    const hit = async (id) => {
      await p.evaluate((id) => {
        const el = [...document.querySelectorAll('[data-act="' + id + '"]')].find((e) => e.offsetWidth)
        if (!el) throw Error(id + ' missing')
        el.click()
      }, id)
    }
    await frames(2)
    for (const id of [
      'start',
      'skip',
      'new',
      'stop-A',
      'stop-B',
      'stop-D',
      'confirm',
      'assign',
      'assign',
      'speed2',
    ])
      await hit(id)
    const route = [...'IFJNKLABDHMECG']
    for (let j = 0; j < 97; j++) {
      await frames(10)
      if (await p.locator('dialog[open]').count()) break
      await hit('speed2')
      const { run: r } = await read()
      const line = r.services[0],
        next = r.stops.find((s) => !line.stopIds.includes(s.id))
      if (next) {
        await hit('edit')
        const idx = route.filter((id) => r.stops.some((s) => s.id === id)).indexOf(next.id)
        if (idx < line.stopIds.length) {
          await hit('at-' + idx)
          await hit('before-' + idx)
        }
        await hit('stop-' + next.id)
        await hit('confirm')
        if ((await read()).draft) {
          await hit('cancel')
          await hit('select-A')
        }
      }
      const game = (await read()).run
      if (game.credits >= 16 && game.trams.length < 8)
        await hit(line.capacity < 16 ? 'capacity' : 'assign')
      if (j === 76) {
        await frames(1)
        await shot('late-shift')
      }
    }
    await frames(1)
    await shot('cycle-two')
    const { run: cycle } = await read()
    assert.equal(cycle.cycle, 2)
    assert.equal(cycle.contractCount, 1)
    assert.equal(cycle.overpasses.length, 0)
    assert.equal(cycle.stops.length, 14)
    console.log('Endless', cycle.seed, cycle.t, cycle.delivered, cycle.contractState.label)
    for (let j = 0; j < 220 && !(await p.locator('dialog[open]').count()); j++) await frames(20)
    await frames(1)
    await shot('failure')
    assert.match(await text(), /Service suspended/)
    console.log(await p.locator('dialog').innerText())
    await hit('retry')
    assert.equal((await read()).run.seed, cycle.seed)
    await frames(3)
    assert((await read()).run.t < 5)
  } else {
    await shot('home')
    await click('sound')
    await click('start')
    await click('practice')
    await lesson(1)
    const pair = async (expected) => {
      assert.equal(await p.locator('.lesson').getAttribute('data-pair'), expected)
      assert.equal(await act('new').count(), 0)
      assert.equal(await act('select-A').count(), 0)
    }
    await pair('AB')
    await shot('guide')
    if (!video) {
      await station('B')
      await pair('AB')
      assert.equal(await act('confirm').count(), 0)
      await station('A')
      await click('undo')
      await pair('AB')
      await click('hint')
      await p.locator('.lesson em').waitFor()
      await click('repeat')
      await click('pause')
      assert.match(await text(), /Resume/)
      await click('pause')
      await station('A')
      if (mobile) {
        await size(844, 390)
        await shot('draft-landscape')
        await size(375, 667)
      }
      await station('B')
      await p.keyboard.press('Escape')
      await pair('AB')
      assert.equal(await act('confirm').count(), 0)
      await station('A')
      await station('B')
    } else await drag('AB')
    await pair('')
    await shot('draft')
    await click('confirm')
    await lesson(2)
    await pair('')
    await click('assign')
    await lesson(3)
    await shot('boarding')
    await lesson(4)
    await pair('BD')
    if (video) await drag('BD')
    else await station('D')
    await click('confirm')
    await lesson(5)
    await pair('BE')
    if (video || !mobile) await drag('BE')
    else {
      await station('B')
      await station('E')
    }
    await pair('EF')
    assert.equal(await act('confirm').count(), 0)
    if (video || !mobile) await drag('EF')
    else await station('F')
    await pair('')
    await click('confirm')
    assert.equal(await act('select-B').count(), 0)
    await click('assign')
    await wait(1800)
    await shot('transfer')
    await lesson(6)
    await shot('surge')
    assert.equal(await act('select-B').count(), 0)
    assert.equal(await act('assign').count(), 0)
    await click('capacity')
    await act('next').waitFor({ timeout: 30000 })
    await shot('graduation')
    await click('next')
    console.log('Tutorial complete', Math.round((Date.now() - started) / 1000), 's')
    if (video) await drag('ABD')
    else {
      for (const id of 'ABD') await station(id)
    }
    await click('confirm')
    await click('assign')
    await wait(2000)
    if (mobile) {
      await size(844, 390)
      await shot('landscape')
      await size(412, 915)
      await size(390, 844)
    }
    await shot('live')
    await click('pause')
    if (video) {
      assert.deepEqual(errors, [])
      console.log('Video PASS')
      await context.close()
      await browser.close()
      process.exit(0)
    }
    const saved = await read()
    await p.reload()
    await click('resume')
    assert.deepEqual((await read()).run, saved.run)
    await click('edit')
    await click('at-1')
    await click('left-1')
    await click('confirm')
    assert.equal((await read()).run.services[0].stopIds.join(''), 'BAD')
    await click('edit')
    await click('at-1')
    await click('remove-1')
    await click('at-0')
    await click('after-0')
    await station('A')
    await click('confirm')
    await click('speed2')
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await wait(500)
    await p.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    assert.match(await text(), /Paused/)
    await click('options')
    await click('home')
    await click('settings')
    await click('motion')
    await click('how')
    await click('practice')
    await click('skip')
    await click('resume')
    assert.equal((await read()).run.seed, saved.run.seed)
    if (engine === 'firefox') {
      await p.keyboard.press('Escape')
      await p.keyboard.press('Escape')
    }
    await click('options')
    await click('home')
    for (const val of ['{', '{"run":{"schemaVersion":3}}']) {
      await p.evaluate((val) => localStorage.setItem('signal-harbor:v1:live', val), val)
      await p.reload()
      await act('start').waitFor()
      assert.equal(await act('resume').count(), 0)
      assert.equal(await p.evaluate(() => localStorage.getItem('signal-harbor:v1:live')), val)
    }
    await p.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error('blocked')
        },
      }),
    )
    await p.reload()
    await click('start')
    await click('skip')
    await act('new').waitFor()
  }
  assert.deepEqual(errors, [])
  console.log('PASS', mode, engine)
} catch (e) {
  console.log((await text()).slice(0, 1300))
  await shot(mode + '-error')
  throw e
} finally {
  await context.close()
  await browser.close()
}
