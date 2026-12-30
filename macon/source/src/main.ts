import './style.css'
import './header.css'
import './panel.css'
import './dialogs.css'
import {
  validSave,
  validCurves,
  migrateRun,
  create,
  quote,
  commit,
  assign,
  upgrade,
  retire,
  tick,
  spawn,
  openStop,
  score,
  recap,
  COLORS,
  DURATION,
  type Run,
} from './sim'
import { Chart } from './render'

import { maconStops } from './macon'
import { water, type Curves } from './tracks'
import { reshape, ink } from './ink'
import { volume, cue } from './audio'
import { btn as b, icon as i, clock, link, logo } from './ui'

const $ = (q: string) => document.querySelector<HTMLElement>(q)!
const modal = document.querySelector('dialog')!
const home = $('#home'),
  panel = $('#panel'),
  header = $('header'),
  targets = $('#targets')
const lastMarkup = new WeakMap<HTMLElement, string>()
function paint(el: HTMLElement, html: string) {
  if (lastMarkup.get(el) === html) return
  const active = el.contains(document.activeElement)
    ? (document.activeElement as HTMLElement)?.dataset.act
    : ''
  el.innerHTML = html
  lastMarkup.set(el, html)
  if (active) el.querySelector<HTMLElement>(`[data-act="${active}"]`)?.focus({ preventScroll: true })
}
const key = 'signal-harbor:v1:'
let blocked = false,
  corrupt = false
function load(k: string) {
  try {
    const str = localStorage.getItem(key + k)
    if (str) return JSON.parse(str)
  } catch (e) {
    if (e instanceof SyntaxError) corrupt = true
    else blocked = true
  }
}
function store(k: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key + k)
    else localStorage.setItem(key + k, JSON.stringify(value))
  } catch {
    blocked = true
  }
}
const p = load('profile')
const prefs = {
  crossingsBest: Number.isSafeInteger(p?.crossingsBest) ? p.crossingsBest : 0,
  endlessBest: Number.isSafeInteger(p?.endlessBest) ? p.endlessBest : 0,
  done: p?.done === true,
  best: Number.isSafeInteger(p?.best) ? p.best : 0,
  level: Number.isFinite(p?.level) ? Math.max(0, Math.min(100, p.level)) : 0,
  reduced:
    typeof p?.reduced === 'boolean' ? p.reduced : matchMedia('(prefers-reduced-motion:reduce)').matches,
}
function profile() {
  store('profile', prefs)
  document.body.classList.toggle('still', prefs.reduced)
  volume(document.hidden ? 0 : prefs.level)
}
type Save = {
  camera?: ReturnType<Chart['camera']>
  run: Run
  service: string
  draft?: string[]
  curves?: Curves
  chosen: string
  speed: number
}
function read(): Save | undefined {
  const data = load('live')
  if (!data) return
  try {
    const r: Run = data.run
    if (!validSave(r)) throw Error()
    const open = (id: string) => r.stops.some((s) => s.id === id)
    if (
      ![0.5, 1, 2].includes(data.speed) ||
      !['', 'A', 'B', 'C', 'D'].includes(data.service) ||
      !(data.chosen === '' || open(data.chosen)) ||
      !validCurves(data.draft ?? [], r.macon, data.curves) ||
      (data.draft !== undefined &&
        (!data.service ||
          !Array.isArray(data.draft) ||
          !data.draft.every(open) ||
          new Set(data.draft).size !== data.draft.length))
    )
      throw Error()
    if (!r.macon) delete data.camera
    migrateRun(r)
    // Only restore authored labels.
    for (const s of r.stops)
      Object.assign(
        s,
        maconStops.find((x) => x.id === s.id),
      )
    return data
  } catch {
    corrupt = true
  }
}
let saved = read()

const stopName = (id: string) => maconStops.find((s) => s.id === id)!.name
let navigate = false
const crossingRules =
  'Lines can meet at a station for free. Crossing tracks elsewhere requires a 4-credit overpass. Once built, that crossing is yours to reuse.'
const starting = () => run.endless && run.tick === 0 && !run.trams.length
const timer = (r: Run) => '∞ ' + clock(r.t)
const chart = new Chart(document.querySelector('canvas')!, pick, drawRoute)
let run: Run,
  menu = true,
  paused = false,
  speed = 1,
  service = '',
  chosen = '',
  draft: string[] | undefined,
  curves: Curves = {},
  history: { ids: string[]; curves: Curves }[] = [],
  insert = -1,
  step = 0,
  snapshot: Run,
  acted = false,
  hint = false,
  idle = 0,
  acc = 0,
  last = 0,
  message = 0
const current = () => run.services.find((s) => s.id === service)
const station = (id: string) => run.stops.find((s) => s.id === id)!
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase()
function save() {
  if (menu || run.practice || run.status === 'ended') return
  saved = {
    camera: chart.camera(),
    run,
    service,
    draft,
    curves: draft ? curves : undefined,
    chosen,
    speed,
  }
  store('live', saved)
}
function toast(text: string) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('show')
  clearTimeout(message)
  message = window.setTimeout(() => el.classList.remove('show'), 3200)
}
function dialog(title: string, body: string, tag = 'Macon', close = true) {
  chart.cancelGesture()
  modal.scrollTop = 0
  modal.innerHTML = `<div class="row"><small>${tag}</small>${close ? b('close', i('close'), 'plain', 'Close') : ''}</div><h2 id="title">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
}
function landing() {
  save()
  modal.close()
  menu = true
  navigate = false
  step = 0
  clearEdit()

  run = create('DISPLAY', true, false, false, true)
  for (const id of 'CDEFGHI') openStop(run, id)
  const displayCurves = {
    ...ink(
      'I',
      'F',
      [
        { x: 124, y: 94 },
        { x: 174, y: 152 },
        { x: 206, y: 166 },
      ],
      0.95,
    ),
    ...ink(
      'F',
      'D',
      [
        { x: 375, y: 203 },
        { x: 432, y: 205 },
        { x: 477, y: 223 },
        { x: 507, y: 259 },
      ],
      0.95,
    ),
    ...ink(
      'D',
      'A',
      [
        { x: 531, y: 342 },
        { x: 498, y: 370 },
        { x: 466, y: 412 },
      ],
      0.95,
    ),
    ...ink(
      'A',
      'B',
      [
        { x: 542, y: 450 },
        { x: 582, y: 467 },
      ],
      0.95,
    ),
    ...ink(
      'H',
      'D',
      [
        { x: 644, y: 214 },
        { x: 630, y: 239 },
      ],
      0.95,
    ),
    ...ink(
      'D',
      'E',
      [
        { x: 612, y: 318 },
        { x: 671, y: 340 },
      ],
      0.95,
    ),
    ...ink(
      'C',
      'B',
      [
        { x: 724, y: 512 },
        { x: 675, y: 509 },
      ],
      0.95,
    ),
    ...ink(
      'B',
      'G',
      [
        { x: 674, y: 529 },
        { x: 698, y: 579 },
      ],
      0.95,
    ),
  }
  for (const [id, path] of Object.entries({ A: 'IFDAB', B: 'HDE', C: 'ECBG' })) {
    commit(run, id, [...path], false, reshape([...path], displayCurves))
    assign(run, id)
  }
  for (let n = 0; n < 26; n++) tick(run)
  document.body.classList.add('landing')
  paint(targets, '')
  home.hidden = false
  home.innerHTML = `<nav>${link}<div>${b('sound', i(prefs.level ? 'sound' : 'mute'), 'plain', 'Toggle sound')}${b('settings', i('settings'), 'plain', 'Settings')}</div></nav>
 <article><div class="brand">${logo}<small>Missouri<br>Transit Authority</small></div>
 <h1>Macon</h1>
 <p>Draw freehand tram lines across Macon.<br>Share stops or buy overpasses to cross.</p>
 <div class="choices">
 ${saved ? b('resume', 'Continue · ' + timer(saved.run) + i('arrow'), 'primary') : ''}
 ${b('start', (saved ? 'New run' : 'Start game') + i('arrow'), saved ? '' : 'primary')}
 ${b('how', i('book') + ' How to play', 'plain')}
 </div></article>
 <footer><small>Macon, MO &nbsp; / &nbsp; No Crossings</small><small>${prefs.crossingsBest ? 'Best &nbsp; ' + prefs.crossingsBest : 'Endless'}</small></footer>`
  if (blocked) toast('Storage unavailable. This session won’t be saved.')
  if (corrupt) toast('Save unavailable. Starting a new run replaces it.')
}
function clearEdit() {
  draft = undefined
  curves = {}
  history = []
  insert = -1
  chosen = ''
  service = ''
}
function begin(r: Run) {
  modal.close()
  home.hidden = true
  menu = false
  navigate = false
  paused = false
  speed = 1
  step = 0
  acc = 0
  clearEdit()
  document.body.classList.remove('landing')
  run = r
  chart.reset()
  if (r.practice) stage(1)
  save()
  hud()
}
function live(s = seed()) {
  if (run.practice && !menu) {
    prefs.done = true
    profile()
  }
  corrupt = false
  begin(create(s, false, true, true, true))
}
function welcome() {
  dialog(
    'Keep Macon moving',
    `<p>People need a ride. Draw a line between two stops, then send a tram to pick them up.</p><p>Practice at your own pace. You can’t lose here.</p>
 ${b('practice', 'Begin practice ' + i('arrow'), 'primary')}${b('skip', 'Skip practice', 'plain')}`,
    'Guided practice · 6 steps',
  )
}
function settings() {
  dialog(
    'Settings',
    `<label>City ambience &amp; effects <input aria-label="Volume" type="range" value="${prefs.level}" min="0" max="100"></label>
 ${b('sound', i(prefs.level ? 'sound' : 'mute') + (prefs.level ? 'Mute sound' : 'Enable sound'))}
 ${b('motion', 'Reduce motion · ' + (prefs.reduced ? 'On' : 'Off'))}
 ${b('how', 'Replay tutorial')}${b('close', 'Done', 'primary')}`,
  )
  modal.querySelector('input')!.oninput = (e) => {
    prefs.level = Number((e.target as HTMLInputElement).value)
    profile()
    syncSound()
  }
  modal.querySelector('input')!.onchange = () => settings()
}
function syncSound() {
  home.querySelector('[data-act="sound"]')!.innerHTML = i(prefs.level ? 'sound' : 'mute')
}
function options() {
  dialog(
    step ? 'Practice' : 'Macon',
    `<div class="route-menu">
    ${b('close', i('back') + ' Back to map', 'primary')}
    ${b('legend', i('info') + ' What the numbers mean')}
    ${b('rules', i('book') + ' How to play')}
    ${b('settings', i('settings') + ' Settings')}
    ${b('restart', i('reset') + (step ? ' Restart practice' : ' Restart this map'))}
    ${b('home', 'Main menu ' + i('arrow'), 'plain')}${link}</div>`,
    step
      ? 'Step ' + step + ' of 6'
      : 'Cycle ' + run.cycle + ' · ' + clock(run.t) + ' · ' + score(run).toLocaleString() + ' pts',
  )
}
function numbers() {
  const c = run.contractState
  const item = (symbol: string, name: string, note: string, style = '') =>
    `<div class="reading"><strong class="${style}">${symbol}</strong><div><b>${name}</b>${note}</div></div>`
  const stop = run.stops.reduce((a, b) => (b.waiting.length > a.waiting.length ? b : a))
  const waiting = stop.waiting.length
  dialog(
    'What the numbers mean',
    `<div class="readings">
      ${item('<span class="stop-sample">' + stop.id + '<sup>' + waiting + '</sup></span>', 'People waiting', waiting ? waiting + (waiting === 1 ? ' person needs' : ' people need') + ' a ride at ' + stop.name + '. Add seats or a tram if the stop turns red.' : 'Nobody is waiting. Numbers appear next to stops as people arrive.', waiting > 12 ? 'danger' : waiting >= 9 ? 'gold' : '')}
      ${item(gaugeIcon('delivered') + run.delivered, 'Delivered', 'People who reached their destination.', 'mint')}
      ${item(gaugeIcon('reliability') + Math.ceil(run.reliability) + '%', 'Reliability', 'More than 12 waiting makes this drop. At zero the game ends. Keep every stop below 9 for five seconds to recover.', run.reliability < 60 ? 'danger' : '')}
      ${item(gaugeIcon('credits') + run.credits, 'Credits', 'Every 4 arrivals earn 1 credit. Spend them on trams, seats and track.', 'gold')}
      ${item(c.progress + ' / ' + c.target, 'Optional goal', c.label + ' for ' + c.reward + ' extra credits.')}
      ${item(clock(run.t), 'Time played', '½× slows the trams down. 1× is normal. 2× is twice as fast.')}
    </div>${b('close', 'Back to map', 'primary')}`,
    'Macon · Map key',
  )
}
function report() {
  const r = run,
    a = recap(r),
    points = score(r)
  const record = 'crossingsBest'
  prefs[record] = Math.max(points, prefs[record])
  profile()
  store('live', null)
  saved = undefined
  cue('alert')
  dialog(
    'Service suspended',
    `<div class="score">${points.toLocaleString()}<small>Best &nbsp; ${prefs[record].toLocaleString()}</small></div>
 ${Object.entries({
   'Riders delivered': r.delivered,
   Transfers: r.transfers,
   'Still travelling': a.stranded,
   'Average wait': r.delivered ? a.avgWait.toFixed(1) + ' s' : '—',
   Reliability: Math.round(r.reliability) + '%',
   'Time in service': clock(r.t),
   'Contracts completed': r.contractCount,
   'Overpasses built': r.overpasses.length,
 })
   .map(([k, v]) => `<div class="stat">${k}<strong>${v}</strong></div>`)
   .join('')}
 <p>Reliability reached zero. ${a.busiest} had the heaviest queues. ${r.services.length ? 'Try a shorter line or an extra tram there.' : 'Build a line and dispatch your free tram early.'}</p>
 ${b('retry', 'Retry same seed', 'primary')}${b('newLive', 'New run')}${b('home', 'Main menu', 'plain')}${link}`,
    'Macon' + ' &nbsp; / &nbsp; ' + r.seed,
    false,
  )
}
function stage(n: number) {
  step = n
  acted = false
  hint = false
  idle = performance.now()
  clearEdit()
  if (n === 1) for (let j = 0; j < 3; j++) spawn(run, 'A', 'B')
  if (n === 4) openStop(run, 'D')
  if (n === 5) {
    openStop(run, 'E')
    openStop(run, 'F')
    run.freeTramIds.push('T2')
    run.unlockedSlots++
  }
  if (n === 6) {
    for (let j = 0; j < 14; j++) spawn(run, 'B', 'E')
    run.freeTramIds.push('T3')
    run.credits += 10
  }
  prepareStep()
  snapshot = structuredClone(run)
  if (n === 7) {
    prefs.done = true
    profile()
    cue('win')
    dialog(
      'You’re ready!',
      `<p>Connect <strong>A → B → D</strong>, then send a tram. Tap a line to change it.</p>
 <p>A red stop needs more seats or another tram. Earn 1 credit for every 4 riders and 12 for each goal.</p>
 <p>Lines can share a stop for free. Crossing elsewhere costs 4 credits.</p>
 ${b('next', saved ? 'Resume live service' : 'Start game', 'primary')}${b('home', 'Main menu', 'plain')}`,
      'Practice complete',
      false,
    )
  } else cue('delivery')
}
const route = () => (step === 1 ? 'AB' : step === 4 ? 'ABD' : 'BEF')
const nextStop = () => (draft && step ? route()[draft.length] || '' : '')
const expected = () => (step === 5 || step === 6 ? 'B' : 'A')
function clearTip() {
  hint = false
  clearTimeout(message)
  $('#toast').classList.remove('show')
}
function prepareStep() {
  clearTip()
  clearEdit()
  acted = hint = paused = false
  idle = performance.now()
  speed = step === 5 || step === 6 ? 3 : 1
  service = expected()
  if (step === 1 || step === 5) draft = []
  if (step === 4) {
    draft = [...current()!.stopIds]
    curves = current()!.curves ?? {}
  }
}
function guidePair() {
  if (!step || !draft || !nextStop()) return
  if (step === 1) return 'AB'
  if (step === 4) return 'BD'
  if (step === 5) return draft.length < 2 ? 'BE' : 'EF'
}
function guide() {
  const pair = guidePair()
  const title = [
    '',
    'First line',
    'First tram',
    'On the way',
    'New stop',
    'Change trams',
    'More seats',
    'Done',
  ][step]
  let copy = '',
    advice = '',
    primary = ''
  if (paused) {
    copy = 'Tap Resume when you’re ready.'
    advice = 'The clock is stopped. Take your time.'
  } else if (draft) {
    if (!pair) {
      copy = step === 4 ? 'Confirm to add D to your line.' : 'Tap Confirm to build this line.'
      primary = b('confirm', i('check') + ' Confirm', 'primary')
      advice = 'Use Undo if you want to draw it again.'
    } else {
      const [a, z] = pair
      const tapped = draft.at(-1) === a
      copy =
        tapped && step === 1
          ? 'Now tap B.'
          : tapped && step === 5 && a === 'B'
            ? 'Now tap E.'
            : 'Draw from ' + a + ' to ' + z + '.'
      advice = tapped
        ? 'Tap ' + z + ' · ' + stopName(z) + ' to connect it.'
        : 'Start on ' + a + ' · ' + stopName(a) + ' and lift on ' + z + ' · ' + stopName(z) + '.'
      if (copy.startsWith('Draw'))
        copy += tapped ? ' Or just tap ' + z + '.' : ' Or tap ' + a + ', then ' + z + '.'
    }
  } else if ((step === 2 || step === 5) && !current()?.tramIds.length) {
    copy =
      step === 2 ? '3 people are waiting at A. Send them a tram.' : 'Send a tram on the yellow line.'
    primary = b('assign', i('train') + ' Assign tram', 'primary')
    advice = 'Tap Assign tram. Practice trams are free.'
  } else if (step === 2 || step === 3) {
    copy = step === 2 ? 'All three riders are getting on.' : 'Watch the tram bring them to B.'
    advice = 'Numbers by the letters count people waiting for a tram.'
  } else if (step === 5) {
    copy = run.transfers
      ? 'At B, the rider switches to the yellow tram for F.'
      : 'Watch one rider go from A to B.'
    advice = 'The two trams share stop B. That’s where riders can switch.'
  } else if (step === 6) {
    copy = !acted
      ? 'B is red. Too many people are waiting. Add seats.'
      : station('B').waiting.length < 9
        ? 'B is safe again. Your extra seats worked!'
        : 'Watch the number at B go down.'
    if (!acted) primary = b('capacity', '+4 seats', 'primary')
    advice = 'A red stop has more than 12 waiting. Extra seats help clear the crowd.'
  }
  const undo = history.length ? b('undo', i('undo') + ' Undo', '', 'Undo') : ''
  return `<div class="lesson" data-pair="${pair || ''}">
    <div class="row"><small>${step}/6 &nbsp; ${title}</small>
      <div>${b('hint', i('info'), 'plain', 'Hint')}${b('repeat', i('reset'), 'plain', 'Replay step')}</div>
    </div>
    <div class="task" aria-live="polite">${copy}${hint ? '<em>' + advice + '</em>' : ''}</div>
    ${undo || primary ? '<div class="editor"><div class="actions">' + undo + primary + '</div></div>' : ''}
  </div>`
}
function practiceHud() {
  paint(
    header,
    `${b('options', i('menu'), 'plain', 'Shift menu')}<strong>Practice</strong>
    ${b('pause', i(paused ? 'play' : 'pause') + (paused ? ' Resume' : ' Pause'), paused ? 'primary' : 'plain')}
    ${b('skip', 'Skip', 'plain')}`,
  )
  paint(panel, guide())
  paint(targets, run.stops.map((s) => b('stop-' + s.id, '', 'point', s.id + ' · ' + s.name)).join(''))
  paint($('#tools'), '')
}
function editor() {
  const path = draft!
  const q = quote(run, service, path, curves)
  const bridges = path.filter(
    (a, j) =>
      j &&
      water(a, path[j - 1], run.macon, curves) &&
      !run.purchasedBridgePairs.includes([a, path[j - 1]].sort().join('')),
  ).length
  const count = q.overpasses.length
  const details = [
    !current() && run.services.length >= run.unlockedSlots ? 'New line · 12 cr' : '',
    bridges ? bridges + ' bridge' + (bridges > 1 ? 's' : '') + ' · ' + bridges * 6 + ' cr' : '',
    count ? count + ' overpass' + (count > 1 ? 'es' : '') + ' · ' + count * 4 + ' cr' : '',
  ]
    .filter(Boolean)
    .join('  /  ')
  const title = count ? 'Review crossing' : current() ? 'Confirm edits' : 'Confirm line'
  const stops = path
    .map((id, j) => b('at-' + j, id, 'chip', 'Edit stop ' + id + ' · ' + stopName(id)))
    .join('')
  return `<div class="editor live-editor" style="--line:${COLORS[service]}">
    <div class="order"><strong>Line ${service}</strong>${stops}
      <span>${insert >= 0 ? 'Insert at ' + (insert + 1) : !path.length ? 'Pick the first stop' : path.length === 1 ? 'Add a second stop' : 'Tap a letter to edit'}</span>
    </div>
    <div class="actions">${b('cancel', i('close'), '', 'Cancel')}${b('undo', i('undo'), '', 'Undo')}
    ${b('confirm', (count ? '' : i('check')) + title + (q.cost ? ' · ' + q.cost + ' cr' : ''), count ? 'permit' : 'primary')}</div></div>
    ${details ? '<div class="note gold">' + details + '</div>' : ''}
    ${q.error && path.length >= 2 ? '<div class="note danger">' + q.error + '</div>' : ''}`
}

function dock() {
  if (draft) return editor()
  const s = current()
  const cards = run.services
    .map((l) => {
      const n = l.tramIds.length
      const stats = l.retiring
        ? 'Retiring'
        : n
          ? l.stopIds.length + ' stops · ' + n + ' tram' + (n === 1 ? '' : 's')
          : 'Needs a tram'
      return b(
        'select-' + l.id,
        `<strong>${l.id}</strong><span>Line ${l.id}<sub>${stats}</sub></span>
       <div class="fleet">${i('train')}${l.retiring ? '–' : n}</div>`,
        'card line' + l.id + (l === s ? ' active' : '') + (!n ? ' idle' : ''),
        'Service ' + l.id + ' · ' + stats,
      )
    })
    .join('')
  const cost = run.services.length >= run.unlockedSlots ? '12 cr' : 'Free'
  const add =
    run.services.length < 4
      ? b(
          'new',
          i('plus') +
            '<span>New line<sub>' +
            cost +
            '</sub></span><div class="fleet">' +
            cost +
            '</div>',
          'card add' + (!run.services.length ? ' glow' : ''),
          'New service · ' + cost,
        )
      : ''
  const price = run.trams.length >= 8 ? 'Fleet full' : run.freeTramIds.length ? 'Free' : '10 cr'
  const actions =
    s && !s.retiring
      ? `<div class="actions">
    ${b('edit', i('edit') + ' Edit route')}
    ${b('assign', i('train') + '<span>' + (s.tramIds.length ? 'Add tram' : 'Assign tram') + '<sub>' + price + '</sub></span>', !s.tramIds.length ? 'primary' : '')}
    ${s.capacity < 16 ? b('capacity', '<span>+4 seats<sub>8 cr</sub></span>', '', 'Add 4 seats per tram for 8 credits') : ''}
    ${b('detail', i('info'), '', 'Service details')}</div>`
      : ''
  return `<div class="dock live-dock"><div class="cards">${cards + add}</div>${actions}</div>`
}

function status() {
  const c = run.contractState
  const urgent = run.stops.reduce((a, b) => (b.waiting.length > a.waiting.length ? b : a))
  const crowded = urgent.waiting.length >= 9
  const idle = run.services.find((s) => !s.tramIds.length && !s.retiring)
  let info = ''
  if (draft) {
    info =
      draft.length < 2
        ? 'Draw between stops or tap them in order.'
        : 'Add another stop, redraw a link or confirm.'
  } else if (crowded) {
    info = `${urgent.name} · ${urgent.waiting.length}/12 waiting${urgent.overloadSeconds ? ' · ' + Math.floor(urgent.overloadSeconds) + 's over' : ''}`
  } else if (!run.services.length) {
    info = 'Draw from A to B to D, or tap them in order.'
  } else if (idle) {
    info =
      idle === current()
        ? 'Assign a tram to start line ' + idle.id + '.'
        : 'Select line ' + idle.id + ' to assign a tram.'
  } else if (run.rush) info = 'Rush hour · More riders are arriving'
  else if (run.rushIn <= 15) info = 'Rush hour in ' + Math.ceil(run.rushIn) + 's'
  else {
    const unserved = run.stops.filter(
      (t) => !run.services.some((s) => !s.retiring && s.stopIds.includes(t.id)),
    )
    if (unserved.length) info = 'Connect ' + unserved.map((t) => t.id).join(', ') + ' to your network.'
    else if (run.t < 45) info = stopName('E') + ' opens at 00:45.'
    else info = 'Cycle ' + run.cycle + ' · ' + score(run).toLocaleString() + ' pts'
  }
  if (starting()) {
    const icon = !draft && idle ? 'train' : 'edit'
    return `<div class="summary live-goal"><div class="notice first-task">${i(icon)}<span>${info}</span></div></div>`
  }
  return `<div class="summary live-goal">
    <div class="notice ${!draft && crowded ? 'danger' : ''}">${info}</div>
    <button class="contract" data-act="contract" aria-label="Contract · ${c.label} · ${c.progress} of ${c.target} · ${c.reward} credits">
      ${i(c.complete ? 'check' : 'task')}<span>${c.complete ? 'Contract complete' : c.label.replace(' riders', '')}</span>
      <strong>${c.progress}/${c.target}</strong>
      <progress max="${c.target}" value="${c.progress}"></progress>
      <span class="reward">+${c.reward} cr</span>
    </button></div>`
}
const gaugePaths = {
  delivered: 'M14 6.8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2.5 20v-1a7.5 6 0 0 1 10-5.7M13 18l3 3 6-7',
  reliability: 'M2 12h5l2.5-6 4.7 12 2.6-6H22M4 7a9.5 9.5 0 0 1 16 0M4 17a9.5 9.5 0 0 0 16 0',
  credits:
    'M20.5 6.5a8.5 3.5 0 1 1-17 0 8.5 3.5 0 1 1 17 0Zm0 0v11a8.5 3.5 0 0 1-17 0v-11M3.5 12a8.5 3.5 0 0 0 17 0',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.5V12l4 2.5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9.2c0-4 6-4 6 0 0 2.2-3 2.3-3 4.5M12 17v.2',
}
function gaugeIcon(icon: keyof typeof gaugePaths) {
  return `<svg class="gauge-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${gaugePaths[icon]}"/></svg>`
}
function liveHeader() {
  const reliability = Math.ceil(run.reliability) + '%'
  const metric = (
    icon: 'delivered' | 'reliability' | 'credits',
    label: string,
    value: string,
    color: string,
  ) =>
    `<span class="metric ${color}">${gaugeIcon(icon)}<span><small>${label}</small><strong>${value}</strong></span></span>`
  const pace = (id: string, rate: number, label: string) =>
    `<button data-act="${id}" aria-label="${label}" title="${label}" aria-pressed="${!paused && speed === rate}">${rate === 0.5 ? '½' : rate}×</button>`
  const state = paused ? 'Paused' : draft ? 'Planning' : starting() ? 'Ready' : ''
  const help = `Delivered ${run.delivered}, reliability ${reliability}, credits ${run.credits}. Show what the numbers mean.`
  return `<div class="live-hud">
    ${b('options', i('menu'), 'plain', 'Shift menu')}
    <div class="live-brand">${logo}<span>Macon<small>No Crossings · Cycle ${run.cycle}</small></span></div>
    <button class="metrics" data-act="legend" aria-label="${help}" title="What the numbers mean">
      ${metric('delivered', 'Delivered', String(run.delivered), 'mint')}
      ${metric('reliability', 'Reliability', reliability, run.reliability < 60 ? 'danger' : 'safe')}
      ${metric('credits', 'Credits', String(run.credits), 'gold')}
      ${gaugeIcon('help')}
    </button>
    <div class="time${paused ? ' gold' : ''}" title="${state || 'Time in service'}">
      ${state || gaugeIcon('clock') + clock(run.t)}
    </div>
    <div class="controls" role="group" aria-label="Simulation speed">
      ${b('pause', i(paused ? 'play' : 'pause'), paused ? 'primary' : '', paused ? 'Resume' : 'Pause')}
      ${pace('slow', 0.5, 'Half speed')}${pace('speed1', 1, 'Normal speed')}${pace('speed2', 2, 'Double speed')}
    </div>
  </div>`
}
function hud() {
  if (menu) return
  if (step) return practiceHud()
  paint(header, liveHeader())
  paint(panel, status() + dock())
  paint(targets, run.stops.map((s) => b('stop-' + s.id, '', 'point', s.id + ' · ' + s.name)).join(''))
  paint(
    $('#tools'),
    navigate
      ? b('fit', i('fit'), '', 'Fit map') +
          b('navigate', i('edit') + ' Draw', 'primary', 'Return to drawing')
      : b('navigate', i('move'), '', 'Unlock pan and zoom'),
  )
}
function remember(ids: string[], before: Curves) {
  history.push({ ids: [...ids], curves: before })
  if (history.length > 64) history.shift()
}
// A gesture changes only the draft. No construction or purchase happens on release.
function drawRoute(ids: string[], drawn: Curves) {
  if (menu || modal.open || navigate || run.status === 'ended' || (step && paused)) return
  const pair = guidePair()
  if (pair && ids.length < 2) {
    hint = true
    hud()
    return toast(
      'Try tapping ' + (draft?.at(-1) === pair[0] ? pair[1] : pair[0] + ' and then ' + pair[1]) + '.',
    )
  }
  if (!ids.length) return toast('Start your line on a station.')
  if (ids.length === 1) return toast('Finish your stroke on a different station.')
  idle = performance.now()
  if (step && !draft) return
  const anchor = ids[0]
  const selected = step === 4 ? run.services[0] : current()
  const previous = draft ?? (selected && !selected.retiring ? selected.stopIds : [])
  const redraw =
    ids.length === 2 &&
    previous.includes(anchor) &&
    previous.includes(ids[1]) &&
    Math.abs(previous.indexOf(anchor) - previous.indexOf(ids[1])) === 1
  const extend =
    !draft &&
    selected &&
    !selected.retiring &&
    (redraw || previous[0] === anchor || previous.at(-1) === anchor)
  const line = draft
    ? service
    : extend
      ? selected!.id
      : Object.keys(COLORS).find((id) => !run.services.some((s) => s.id === id))
  if (!line) return toast('All lines are in use. Select one to edit it.')
  const path = draft ?? (extend ? previous : [])
  const before = draft ? curves : extend ? (selected!.curves ?? {}) : {}
  const next = [...path]
  if (!redraw) {
    if (path.length && insert < 0 && path[0] !== anchor && path.at(-1) !== anchor)
      return toast('Start at either end, or redraw between neighboring stops.')
    if (ids.slice(1).some((id) => path.includes(id)))
      return toast('Redraw one link at a time or tap a letter to edit.')
    const added = ids.filter((id) => !path.includes(id))
    if (insert >= 0) next.splice(insert, 0, ...added)
    else if (path.length > 1 && path[0] === anchor) next.unshift(...added.reverse())
    else next.push(...added)
  }
  if (step && (![1, 4, 5].includes(step) || line !== expected() || !route().startsWith(next.join('')))) {
    hint = true
    hud()
    return toast(
      [1, 4, 5].includes(step)
        ? 'Draw ' + [...route()].join(' → ') + '.'
        : 'Follow the highlighted step first.',
    )
  }
  if (!draft) clearEdit()
  if (step) clearTip()
  remember(path, before)
  curves = reshape(next, before, ids, drawn)
  draft = next
  insert = -1
  service = line
  cue()
  hud()
  save()
}
function pick(id: string) {
  if (menu || modal.open || (step && paused)) return
  idle = performance.now()
  if (draft) {
    if (step && id === draft.at(-1) && nextStop()) {
      hint = true
      hud()
      return
    }
    if (step && nextStop() !== id) {
      toast(
        nextStop()
          ? 'Tap ' + nextStop() + ' · ' + station(nextStop()).name + ' next.'
          : 'Choose Confirm below.',
      )
      return
    }
    if (draft.includes(id)) {
      toast('Already on this line. Tap its letter below to edit.')
      return
    }
    if (step) clearTip()
    remember(draft, curves)
    draft.splice(insert < 0 ? draft.length : insert, 0, id)
    curves = reshape(draft, curves)
    insert = -1
    cue()
    hud()
    save()
    return
  }
  if (step) {
    hint = true
    hud()
    return
  }
  if (starting() && !run.services.length) {
    draft = [id]
    service = 'A'
    remember([], {})
    hud()
    save()
    return
  }
  chosen = id
  const st = station(id),
    dest: Record<string, number> = {}
  for (const rider of run.riders)
    if (rider.location.kind === 'stop' && rider.location.id === id)
      dest[rider.destinationId] = (dest[rider.destinationId] || 0) + 1
  const lines = run.services.filter((s) => s.stopIds.includes(id))
  dialog(
    st.name,
    `<p>${st.waiting.length} / 12 waiting · ${lines.length > 1 ? 'Interchange' : lines.length ? 'Connected' : 'Unserved'}</p>
 ${Object.entries(dest)
   .map(([k, n]) => '<div class="stat">' + station(k).name + '<strong>' + n + '</strong></div>')
   .join('')}
 ${lines.map((s) => b('select-' + s.id, 'Service ' + s.id + ' · ' + s.stopIds.join(' – '))).join('')}
 ${b('close', 'Back to map', 'primary')}`,
    id + ' &nbsp; / &nbsp; ' + st.zone,
  )
}
function rearrange(j: number, move: string) {
  if (!draft) return
  const d = [...draft],
    id = d[j]
  if (move === 'at') {
    dialog(
      station(id).name,
      b('before-' + j, 'Insert before') +
        b('after-' + j, 'Insert after') +
        (j ? b('left-' + j, 'Move earlier') : '') +
        (j < d.length - 1 ? b('right-' + j, 'Move later') : '') +
        b('remove-' + j, 'Remove stop', 'danger'),
      'Edit route',
    )
    return
  }
  modal.close()
  if (move === 'before' || move === 'after') {
    insert = j + Number(move === 'after')
    toast('Tap a new stop on the map.')
    return
  }
  d.splice(j, 1)
  if (move !== 'remove') d.splice(j + (move === 'left' ? -1 : 1), 0, id)
  remember(draft, curves)
  curves = reshape(d, curves)
  draft = d
  insert = -1
}
function action(id: string) {
  idle = performance.now()
  cue()
  const [cmd, arg] = id.split('-')
  const s = current()
  if (cmd !== 'navigate' && cmd !== 'fit') navigate = false
  if (cmd === 'stop') return pick(arg)
  if (cmd === 'select') {
    if (step && arg !== expected()) {
      toast('Select Service ' + expected() + ' for this step.')
      return
    }
    modal.close()
    service = service === arg ? '' : arg
  } else if (arg) {
    if (step) {
      toast('Use Undo or Cancel during practice.')
      return
    }
    rearrange(Number(arg), cmd)
  } else
    switch (cmd) {
      case 'legend':
        numbers()
        break
      case 'rules':
        dialog(
          'Keep Macon moving',
          `<p>Get people to their stops. The city gets busier every eight minutes. If reliability hits zero, the run ends.</p>
          <p><strong>Draw a line</strong> between stops, confirm it and send a tram. Select a line and trace between two of its stops to change the path.</p>
          <p><strong>Share a stop</strong> so people can switch trams. ${crossingRules} A bridge over water costs 6 credits.</p>
          <p><strong>Watch the queues.</strong> At 9 people a stop turns yellow. Above 12 it turns red. Add seats or send a second tram.</p>
          <p>Use the four arrows to move or zoom the map. The small 36 and 63 signs mark highways.</p>${b('options', 'Back', 'primary')}`,
        )
        break
      case 'start':
        if (!prefs.done) welcome()
        else if (saved)
          dialog(
            'Replace your saved run?',
            b('newLive', 'Start new run', 'primary') + b('close', 'Cancel'),
          )
        else live()
        break
      case 'how':
        save()
        welcome()
        break
      case 'practice':
        begin(create('TRAINING', true, false, false, true))
        break
      case 'skip':
        if (saved)
          dialog(
            'Resume live service?',
            b('resume', 'Continue saved run', 'primary') + b('newLive', 'Start new run'),
          )
        else {
          prefs.done = true
          profile()
          live()
        }
        break
      case 'next':
        if (saved) {
          action('resume')
          return
        }
        live()
        break
      case 'newLive':
        if (!prefs.done) {
          prefs.done = true
          profile()
        }
        live()
        break
      case 'retry':
        live(run.seed)
        break
      case 'resume': {
        const old = saved!

        begin(old.run)
        chart.restore(old.camera)
        service = old.service
        chosen = old.chosen
        draft = old.draft
        curves = old.curves ?? {}
        speed = old.speed
        paused = true
        break
      }
      case 'home':
        landing()
        break
      case 'restart':
        if (step) begin(create('TRAINING', true, false, false, true))
        else
          dialog('Restart this run?', b('retry', 'Restart same seed', 'primary') + b('close', 'Cancel'))
        break
      case 'close':
        modal.close()
        chosen = ''
        break
      case 'settings':
        settings()
        break
      case 'options':
        options()
        break
      case 'sound':
        prefs.level = prefs.level ? 0 : 50
        profile()
        cue('delivery')
        syncSound()
        if (modal.open) settings()
        break
      case 'motion':
        prefs.reduced = !prefs.reduced
        profile()
        settings()
        break
      case 'navigate':
        chart.cancelGesture()
        navigate = !navigate
        if (navigate) toast('Drag or pinch the map. Choose Draw when ready.')
        break
      case 'fit':
        chart.reset()
        break
      case 'hint':
        hint = !hint
        break
      case 'repeat':
        run = structuredClone(snapshot)
        prepareStep()
        chart.reset()
        break
      case 'pause':
        paused = !paused
        break
      case 'slow':
      case 'speed1':
      case 'speed2':
        speed = cmd === 'slow' ? 0.5 : Number(cmd.at(-1))
        paused = false
        break
      case 'new':
        clearEdit()
        service = Object.keys(COLORS).find((x) => !run.services.some((l) => l.id === x))!
        draft = []
        break
      case 'edit':
        draft = [...s!.stopIds]
        curves = s!.curves ?? {}
        break
      case 'cancel':
        if (step) prepareStep()
        else clearEdit()
        break
      case 'undo':
        if (step) clearTip()
        if (insert >= 0) insert = -1
        else if (history.length) {
          const undo = history.pop()!
          draft = undo.ids
          curves = undo.curves
        } else toast('No edits to undo.')
        break
      case 'purchase':
      case 'confirm': {
        if (step && draft!.join('') !== route()) {
          toast('Connect ' + [...route()].join(' → ') + ' first.')
          break
        }
        const q = quote(run, service, draft!, curves)
        if (q.overpasses.length && cmd !== 'purchase' && !q.error) {
          const count = q.overpasses.length
          const locations = q.overpasses
            .map((k) =>
              k
                .split('@')[0]
                .split(':')
                .map((pair) => [...pair].join('–'))
                .join(' × '),
            )
            .join(', ')
          dialog(
            count === 1 ? 'Build an overpass?' : 'Build ' + count + ' overpasses?',
            `<p>${locations}</p><p>Each crossing costs 4 credits. Riders stay on their own line. To transfer, use a shared stop instead.</p>
            <div class="stat">Overpasses<strong>${4 * count} cr</strong></div>
            ${q.cost > 4 * count ? '<div class="stat">Other construction<strong>' + (q.cost - 4 * count) + ' cr</strong></div>' : ''}
            <div class="stat">Remaining balance<strong>${run.credits - q.cost} cr</strong></div>
            ${b('purchase', 'Buy & confirm · ' + q.cost + ' cr', 'permit')}${b('close', 'Keep editing')}`,
            'No Crossings',
          )
          return
        }
        if (cmd === 'purchase') modal.close()
        const err = commit(run, service, draft!, cmd === 'purchase', curves)
        if (err) {
          toast(err)
          break
        }
        const line = service
        clearEdit()
        cue('dispatch')
        if (step === 1) stage(2)
        else if (step === 4) stage(5)
        else if (step === 5) {
          service = 'B'
          hint = false
        } else if (!step) {
          service = line
          if (!starting()) toast(s ? 'Route updated.' : 'Line ' + line + ' ready. Assign a tram.')
        }
        break
      }
      case 'assign':
      case 'capacity': {
        const err = cmd === 'assign' ? assign(run, service) : upgrade(run, service)
        if (err) {
          toast(err)
          break
        }
        cue('dispatch')
        if (step === 5) spawn(run, 'A', 'F')
        if (step === 6) acted = true
        if (step) clearTip()
        else
          toast(
            cmd === 'assign'
              ? 'Tram dispatched · ' + s!.tramIds.length + ' in service'
              : s!.capacity + ' seats per tram',
          )
        break
      }
      case 'detail':
        dialog(
          'Service ' + service,
          `<p>${s!.stopIds.map((id) => station(id).name).join(' → ')}</p>
   ${run.trams
     .filter((t) => t.serviceId === service)
     .map(
       (t) =>
         '<div class="stat">Tram ' +
         t.id +
         '<strong>' +
         t.riderIds.length +
         ' / ' +
         t.capacity +
         ' riders</strong></div>',
     )
     .join('')}
   <p>Retiring returns trams to the depot after their next stop. Riders wait there for another service.</p>${b('delete', 'Retire service', 'danger')}${b('close', 'Back to map')}`,
        )
        break
      case 'delete': {
        const error = retire(run, service)
        if (error) toast(error)
        modal.close()
        clearEdit()
        break
      }
      case 'contract': {
        const c = run.contractState
        dialog(
          c.label,
          `<div class="goal-meter">
            <div class="row"><strong>${c.progress} / ${c.target} riders</strong><strong class="gold">+${c.reward} credits</strong></div>
            <progress max="${c.target}" value="${c.progress}" aria-label="Riders delivered"></progress>
          </div>
          <p>${c.complete ? 'Goal reached! Your reward is in your balance.' : run.t < 45 && run.cycle === 1 ? stopName('E') + ' opens at 00:45. Connect it to your line when it appears.' : 'Riders count when they arrive at this stop, even if they change trams.'}</p>
          <div class="stat">Next goal in<strong>${clock(Math.ceil(DURATION - (run.t % DURATION)))}</strong></div>
          <div class="stat">Goals reached<strong>${run.contractCount}</strong></div>` +
            b('close', 'Back to map', 'primary'),
          'Cycle ' + run.cycle + ' · Optional goal',
        )
        break
      }
    }
  save()
  hud()
}
// Mobile browsers can suppress the first synthetic click after a fast
// drawing stroke. Handle a stationary editor tap at touchend and cancel
// that click. Mouse and keyboard still use the normal button action.
let editorTouch: Touch | undefined
panel.addEventListener(
  'touchstart',
  (e) => {
    editorTouch =
      e.touches.length === 1 && (e.target as Element).closest('.editor .actions button')
        ? e.touches[0]
        : undefined
  },
  { passive: true },
)
panel.addEventListener('touchcancel', () => {
  editorTouch = undefined
})
panel.addEventListener(
  'touchend',
  (e) => {
    const down = editorTouch,
      up = e.changedTouches[0]
    editorTouch = undefined
    if (!down || !e.cancelable || up.identifier !== down.identifier || e.touches.length) return
    e.preventDefault()
    if (Math.hypot(up.clientX - down.clientX, up.clientY - down.clientY) > 12) return
    const button = (e.target as Element).closest<HTMLButtonElement>('.editor .actions button')
    if (button && button.contains(document.elementFromPoint(up.clientX, up.clientY))) button.click()
  },
  { passive: false },
)
document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-act]')
  if (el) {
    if (prefs.level) volume(prefs.level)
    action(el.dataset.act!)
  }
})
targets.addEventListener('focusin', (e) => {
  if ((e.target as Element).matches(':focus-visible'))
    chart.focus((e.target as HTMLElement).dataset.act!.slice(-1))
})
document.addEventListener('keydown', (e) => {
  if (menu || modal.open || e.repeat) return
  if (
    e.code === 'Space' &&
    (!(e.target instanceof HTMLButtonElement) || !e.target.matches(':focus-visible'))
  ) {
    e.preventDefault()
    action('pause')
  }
  if (e.key === 'Escape') {
    if (draft) action('cancel')
    else if (service && !step) {
      clearEdit()
      hud()
    } else options()
  }
  if (navigate && (e.key === '+' || e.key === '-')) chart.zoom(e.key === '+' ? 1.25 : 0.8)
})
window.addEventListener('resize', () => chart.cancelGesture())
function suspend() {
  chart.cancelGesture()
  if (!menu) {
    paused = true
    save()
    hud()
  }
  volume(0)
  last = 0
}
document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : volume(prefs.level)))
window.addEventListener('pagehide', suspend)
function advance() {
  if (menu) {
    tick(run)
    return
  }
  const over = run.stops.some((s) => s.waiting.length >= 9)
  const cycle = run.cycle
  // In practice, hold the connecting tram at B until the first rider
  // arrives. Boarding, changing trams and delivery all use normal ticks.
  if (step === 5 && !run.transfers) {
    const connection = run.trams.find((t) => t.serviceId === 'B')
    if (connection) connection.dwellRemaining = Math.max(0.9, connection.dwellRemaining)
  }
  tick(run)
  if (run.cycle !== cycle) {
    cue('win')
    toast('Cycle ' + run.cycle + ' · Demand rising · ' + run.contractState.label)
    save()
  }
  if (!over && run.stops.some((s) => s.waiting.length >= 9)) cue('alert')
  for (const e of run.events)
    if (e.t === run.t) {
      if (e.kind === 'delivery' || e.kind === 'board') cue(e.kind)
      if (e.kind === 'open')
        toast(station(e.stopId).name + ' opened · Edit a line to connect ' + e.stopId)
      if (e.kind === 'contract') {
        cue('win')
        toast('Contract complete · +12 credits')
      }
    }
  if (step === 2 && run.trams[0]?.targetStopId) stage(3)
  else if (step === 3 && run.delivered === 3) stage(4)
  else if (step === 5 && run.delivered === 4 && run.transfers >= 1) stage(6)
  else if (step === 6 && acted && station('B').safeSeconds >= 4.999) stage(7)
  if (run.status === 'ended') report()
  else if (run.tick % 100 === 0) save()
}
let positioned: typeof chart.points | undefined
let covered = false
let paintedAt = 0
window.addEventListener('resize', () => {
  covered = false
  paintedAt = 0
})
function frame(now: number) {
  const dt = last ? (now - last) / 1000 : 0
  last = now
  if (dt > 2 && !menu && !paused && !modal.open) {
    paused = true
    toast('Paused after interruption.')
    hud()
  }
  const moving =
    !modal.open &&
    (menu ||
      (!paused &&
        !draft &&
        !starting() &&
        !chart.drawing &&
        !(step === 5 && !current()?.tramIds.length) &&
        run.status !== 'ended' &&
        !(step === 6 && !acted)))
  if (!document.hidden && moving) {
    acc += Math.min(dt, 0.35) * (menu ? 0.72 : speed)
    let redraw = false
    while (acc >= 0.1 && !draft && !modal.open && !(step === 6 && !acted)) {
      acc -= 0.1
      advance()
      redraw = true
    }
    if (redraw && !menu) hud()
  } else acc = 0
  if (step && !chart.drawing && !hint && !modal.open && now - idle > 12000) {
    hint = true
    hud()
  }
  // Keep the last frame behind dialogs. A resize or a newly opened dialog
  // still gets a fresh frame. Never throttle a gesture or a moving tram.
  if (
    document.hidden ||
    (covered && modal.open) ||
    (!moving && !chart.drawing && !navigate && !modal.open && now - paintedAt < 31)
  ) {
    requestAnimationFrame(frame)
    return
  }
  covered = modal.open
  paintedAt = now
  chart.draw(run, {
    guidePair: paused ? undefined : guidePair(),
    allowed: step ? route() : undefined,
    navigate,
    insert,
    draft,
    curves,
    service: step === 4 && !draft ? 'A' : service,
    highlight: step
      ? nextStop() || (step === 6 && !acted ? 'B' : '')
      : starting() && !draft && !run.services.length
        ? 'A'
        : '',
    selected: chosen,
    reduced: prefs.reduced,
    alpha: Math.min(1, acc * 10),
    menu,
  })
  if (!menu && (positioned !== chart.points || !targets.firstElementChild?.hasAttribute('style'))) {
    positioned = chart.points
    for (const el of targets.children) {
      const pt = chart.points[(el as HTMLElement).dataset.act!.slice(-1)]
      if (pt)
        (el as HTMLElement).style.transform =
          'translate(' + Math.round(pt.x - 22) + 'px,' + Math.round(pt.y - 22) + 'px)'
    }
  }
  requestAnimationFrame(frame)
}
document.body.classList.toggle('still', prefs.reduced)
landing()
requestAnimationFrame(frame)
modal.addEventListener('cancel', (e) => {
  if (!menu && (step === 7 || run.status === 'ended')) e.preventDefault()
  else chosen = ''
})
