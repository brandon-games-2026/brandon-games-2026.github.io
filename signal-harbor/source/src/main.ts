import './style.css'
import {
  validSave,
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
import { stops, crosses } from './geo'
import { volume, cue } from './audio'
import { btn as b, icon as i, clock, link, logo } from './ui'

const $ = (q: string) => document.querySelector<HTMLElement>(q)!
const modal = document.querySelector('dialog')!
const home = $('#home'),
  panel = $('#panel'),
  header = $('header'),
  targets = $('#targets')
function paint(el: HTMLElement, html: string) {
  if (el.dataset.markup === html) return
  const active = el.contains(document.activeElement)
    ? (document.activeElement as HTMLElement)?.dataset.act
    : ''
  el.innerHTML = html
  el.dataset.markup = html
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
      ![1, 2].includes(data.speed) ||
      !['', 'A', 'B', 'C', 'D'].includes(data.service) ||
      !(data.chosen === '' || open(data.chosen)) ||
      (data.draft !== undefined &&
        (!data.service || !Array.isArray(data.draft) || !data.draft.every(open) ||
         new Set(data.draft).size !== data.draft.length))
    ) throw Error()
    // Only restore authored labels.
    for (const s of r.stops)
      Object.assign(
        s,
        stops.find((x) => x.id === s.id),
      )
    return data
  } catch {
    corrupt = true
  }
}
let saved = read()
let endless = true
const modeName = () => endless ? 'Endless' : '8-minute shift'
const objective = () => endless
  ? 'Keep reliability above zero as long as you can. Every eight minutes demand grows and a new contract opens.'
  : 'Keep reliability above zero for eight minutes.'
const timer = (r:Run) => r.endless ? '∞ ' + clock(r.t) : clock(Math.ceil(DURATION - r.t))
const chart = new Chart(document.querySelector('canvas')!, pick)
let run: Run,
  menu = true,
  paused = false,
  speed = 1,
  service = '',
  chosen = '',
  draft: string[] | undefined,
  history: string[][] = [],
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
  saved = { camera: chart.camera(), run, service, draft, chosen, speed }
  store('live', saved)
}
function toast(text: string) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('show')
  clearTimeout(message)
  message = window.setTimeout(() => el.classList.remove('show'), 3200)
}
function dialog(title: string, body: string, tag = 'Havenport', close = true) {
  modal.innerHTML = `<div class="row"><small>${tag}</small>${close ? b('close', i('close'), 'plain', 'Close') : ''}</div><h2 id="title">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
}
function landing() {
  save()
  modal.close()
  menu = true
  step = 0
  clearEdit()
  run = create('DISPLAY', true)
  for (const id of 'CDEFGH') openStop(run, id)
  for (const [id, path] of Object.entries({ A: 'ABD', B: 'HBEF', C: 'CFG' })) {
    commit(run, id, [...path])
    assign(run, id)
  }
  for (let n = 0; n < 22; n++) tick(run)
  document.body.classList.add('landing')
  paint(targets, '')
  home.hidden = false
  home.innerHTML = `<nav>${link}<div>${b('sound', i(prefs.level ? 'sound' : 'mute'), 'plain', 'Toggle sound')}${b('settings', i('settings'), 'plain', 'Settings')}</div></nav>
 <article><div class="brand">${logo}<small>Havenport<br>Transit Authority</small></div>
 <h1>Signal <br><span>Harbor</span></h1>
 <p>Design tram lines across a growing port city.<br>Keep Havenport moving through rush hour.</p>
 <div class="choices">
 ${saved ? b('resume', 'Continue · ' + timer(saved.run) + i('arrow'), 'primary') : ''}
 ${b('start', (saved ? 'New endless run' : 'Start endless') + i('arrow'), saved ? '' : 'primary')}
 <div class="modeLinks">${b('timed','8-minute shift','plain')}${b('how', i('book') + ' How to play', 'plain')}</div>
 </div></article>
 <footer><small>Havenport &nbsp; / &nbsp; 01</small><small>${prefs.endlessBest ? 'Endless best &nbsp; ' + prefs.endlessBest : '48° 26′ N &nbsp; 123° 21′ W'}</small></footer>`
  if (blocked) toast('Storage unavailable. This session won’t be saved.')
  if (corrupt) toast('Save unavailable. Starting a new shift replaces it.')
}
function clearEdit() {
  draft = undefined
  history = []
  insert = -1
  chosen = ''
  service = ''
}
function begin(r: Run) {
  modal.close()
  home.hidden = true
  menu = false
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
  begin(create(s, false, endless))
}
function welcome() {
  dialog(
    'Keep the city moving',
    `<p>Connect stops, assign trams and get riders to their destinations before queues overflow.</p>
 <p>Learn by running two lines in Havenport. Take your time. Reliability is protected in practice.</p>
 ${b('practice', 'Begin practice ' + i('arrow'), 'primary')}${b('skip', 'Skip to ' + modeName(), 'plain')}`,
    'Guided practice &nbsp; / &nbsp; 6 steps',
  )
}
function settings() {
  dialog(
    'Settings',
    `<label>Harbor ambience &amp; effects <input aria-label="Volume" type="range" value="${prefs.level}" min="0" max="100"></label>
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
    step?'Practice':modeName(),
    `<p>${step?'Practice is protected.':objective()} A stop warns at 9 waiting and loses reliability above 12. Keep all queues below 9 to recover.</p>
 <p>Every four deliveries earn 1 credit. Bridges cost 6 per new crossing. Shared stops allow transfers.</p>
 ${b('close', 'Back to map', 'primary')}${b('settings', 'Settings')}${b('restart', 'Restart ' + (step ? 'practice' : 'this seed'))}${b('home', 'Main menu')}${link}`,
  )
}
function report() {
  const r = run,
    a = recap(r),
    won = r.reliability > 0,
    points = score(r)
  const record = r.endless ? 'endlessBest' : 'best'
  prefs[record] = Math.max(points, prefs[record])
  profile()
  store('live', null)
  saved = undefined
  cue(won ? 'win' : 'alert')
  dialog(
    won ? 'Shift complete' : 'Service suspended',
    `<div class="score">${points.toLocaleString()}<small>Best &nbsp; ${prefs[record].toLocaleString()}</small></div>
 ${Object.entries({
   'Riders delivered': r.delivered,
   Transfers: r.transfers,
   'Still travelling': a.stranded,
   'Average wait': r.delivered ? a.avgWait.toFixed(1) + ' s' : '—',
   Reliability: Math.round(r.reliability) + '%',
   ...(r.endless ? {'Time in service':clock(r.t),'Contracts completed':r.contractCount} : {Contract: r.contractState.progress + ' / ' + r.contractState.target}),
 })
   .map(([k, v]) => `<div class="stat">${k}<strong>${v}</strong></div>`)
   .join('')}
 <p>${won ? '' : 'Reliability reached zero. '}${a.busiest} had the heaviest queues. ${r.services.length ? 'Try a shorter line or an extra tram there.' : 'Build a line and dispatch your free tram early.'}</p>
 ${b('retry', 'Retry same seed', 'primary')}${b('newLive', endless ? 'New endless run' : 'New shift')}${b('home', 'Main menu', 'plain')}${link}`,
    modeName() + ' &nbsp; / &nbsp; ' + r.seed,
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
  snapshot = structuredClone(run)
  if (n === 7) {
    prefs.done = true
    profile()
    cue('win')
    dialog(
      'Ready for service',
      `<p>You linked five stops, delivered a rider across two lines and cleared Market Hall’s surge.</p>
  <p>${objective()} Earn 1 credit per 4 deliveries. Complete the Central contract for 12 more. Spend credits on trams, capacity, new lines or bridges.</p>${b('next', saved?'Resume live service':'Start ' + modeName(), 'primary')}${b('home', 'Main menu', 'plain')}`,
      'Practice complete',
      false,
    )
  } else cue('delivery')
}
const route = () => (step === 1 ? 'AB' : step === 4 ? 'ABD' : 'BEF')
const nextStop = () => (draft && step ? route()[draft.length] || '' : '')
const expected = () => (step === 5 || step === 6 ? 'B' : 'A')
function guide() {
  const dest = nextStop(),
    f = run.services.find((s) => s.id === 'B')
  const title = [
    '',
    'Connect two stops',
    'Dispatch a tram',
    'Watch riders travel',
    'Extend the line',
    'Make a transfer',
    'Clear the surge',
    'Ready',
  ][step]
  const copy = [
    '',
    'Choose New service. Tap A · Quay West, then B · Market Hall. Confirm the route.',
    run.trams.length
      ? 'Your tram is boarding at Quay West.'
      : 'Select Service A, then assign your free tram.',
    `A’s queue shows riders waiting for B. Watch them arrive. Delivered ${run.delivered} / 3. Try 2× speed.`,
    'Old Gate opened. Select Service A → Edit route → D. Confirm, or cancel to try again.',
    !f
      ? 'Create a new service from B · Market Hall through E · Central to F · Ferry Pier.'
      : !f.tramIds.length
        ? 'Select Service B and assign a free tram to open the interchange.'
        : run.transfers
          ? 'The rider changed at B. Follow the amber tram to F.'
          : 'A rider needs F. They’ll leave the teal tram at B to board amber.',
    !acted
      ? 'Market Hall has 14 waiting. Above 12 hurts reliability. Select Service B and add a tram or seats.'
      : 'Keep B below 9 waiting for five seconds. The extra capacity will clear the queue.',
    'Practice complete',
  ][step]
  const advice = draft
    ? dest
      ? 'Tap ' + dest + ' · ' + station(dest).name + '.'
      : 'Choose Confirm to open the line.'
    : [
        '',
        'Use the + button below the map.',
        run.trams.length ? 'Press 1× to run.' : 'Tap A in the dock, then Assign tram.',
        'A tram boards only riders going its way.',
        'Use the A card below, then Edit route.',
        !f
          ? 'Use + New service. The bridge is free in practice.'
          : !f.tramIds.length
            ? 'Use Assign tram on the amber line.'
            : 'A shared stop is a transfer. A crossing alone isn’t.',
        'Tap the amber B card. Choose Assign tram or +4 seats.',
        '',
      ][step]
  return `<div class="lesson"><div class="row"><small>${step}/6 &nbsp; ${title}</small><div>${b('hint', i('info'), 'plain', 'Hint')}${b('repeat', i('reset'), 'plain', 'Replay step')}${b('skip', 'Skip', 'plain')}</div></div><div aria-live="polite">${copy}${hint ? '<em>' + advice + '</em>' : ''}</div></div>`
}
function editor() {
  const path = draft!,
    q = quote(run, service, path)
  const bridge = path.some(
    (a, j) =>
      j &&
      crosses(a, path[j - 1]) &&
      !run.purchasedBridgePairs.includes([a, path[j - 1]].sort().join('')),
  )
  return `<div class="editor" style="--line:${COLORS[service]}">
 <div class="order"><strong>Line ${service}</strong>${path.map((id, j) => b('at-' + j, id, 'chip', 'Edit stop ' + id)).join('')}
 <span>${insert >= 0 ? 'Insert at ' + (insert + 1) : path.length < 2 ? 'Tap stops' : step ? '' : 'Tap letters to edit'}</span></div>
 <div class="actions">${b('cancel', i('close'), '', 'Cancel')}${b('undo', i('undo'), '', 'Undo')}
 ${b('confirm', 'Confirm' + (q.cost ? ' · ' + q.cost + ' cr' : ''), 'primary')}</div></div>
 ${(q.error && path.length >= 2) || bridge ? '<div class="note">' + (q.error || 'New bridge included · ' + (step ? 'free in practice' : '6 cr per crossing')) + '</div>' : ''}`
}
function dock() {
  if (draft) return editor()
  const s = current()
  const allow = (...n: number[]) => !step || n.includes(step)
  const needsTram = step === 2 || step === 5 || step === 6
  const cards = run.services
    .map((l) =>
      b(
        'select-' + l.id,
        `<strong>${l.id}</strong><span>Service ${l.id}<sub>${l.retiring ? 'Retiring' : l.stopIds.length + ' stops · ' + l.tramIds.length + ' tram' + (l.tramIds.length === 1 ? '' : 's')}</sub></span>`,
        'card line' +
          l.id +
          (l === s ? ' active' : '') +
          (step &&
          !s &&
          l.id === expected() &&
          [2, 4, 5, 6].includes(step) &&
          !(step === 5 && l.tramIds.length)
            ? ' glow'
            : ''),
        'Service ' + l.id,
      ),
    )
    .join('')
  const add =
    run.services.length < 4 && allow(1, 5) && (!step || run.services.length < 2)
      ? b(
          'new',
          i('plus') +
            '<span>New service' +
            (run.services.length >= run.unlockedSlots ? '<sub>12 credits</sub>' : '') +
            '</span>',
          'card add' + (step || !run.services.length ? ' glow' : ''),
          'New service',
        )
      : ''
  const actions =
    s && !s.retiring
      ? `<div class="actions">
 ${allow(4) ? b('edit', i('edit') + ' Edit route', step ? 'primary' : '') : ''}
 ${!step || (needsTram && (!s.tramIds.length || step === 6) && !acted) ? b('assign', 'Assign tram · ' + (run.freeTramIds.length || step ? 'Free' : '10'), !s.tramIds.length || step ? 'primary' : '') : ''}
 ${allow(6) && s.capacity < 16 && !acted ? b('capacity', '+4 seats · ' + (step ? 'Free' : '8')) : ''}
 ${!step ? b('detail', i('info'), '', 'Service details') : ''}</div>`
      : ''
  return `<div class="dock"><div class="cards">${cards + add}</div>${actions}</div>`
}
function status() {
  const c = run.contractState,
    urgent = run.stops
      .filter((s) => s.waiting.length >= 9)
      .sort((a, b) => b.waiting.length - a.waiting.length)[0]
  const info = urgent
    ? `${urgent.name} · ${urgent.waiting.length}/12 waiting ${urgent.overloadSeconds ? ' · ' + Math.floor(urgent.overloadSeconds) + 's over' : ''}`
    : run.rush
      ? 'Rush hour · Increased demand'
      : run.rushIn <= 15
        ? 'Rush hour in ' + Math.ceil(run.rushIn) + 's'
        : !run.services.length
          ? 'Link A, B and D to start.'
          : run.services.some((s) => !s.tramIds.length)
            ? 'Select an idle service and assign a tram.'
            : run.stops.some((t) => !run.services.some((s) => s.stopIds.includes(t.id)))
              ? 'Unserved · ' +
                run.stops
                  .filter((t) => !run.services.some((s) => s.stopIds.includes(t.id)))
                  .map((s) => s.id)
                  .join(' · ')
              : run.endless ? 'Cycle ' + run.cycle + ' · ' + score(run).toLocaleString() + ' pts' : 'All stops linked'
  return `<div class="summary"><div class="notice ${urgent ? 'danger' : ''}">${info}</div>
 <button class="contract" data-act="contract">${i('task')}${c.complete ? 'Contract complete · +12 cr' : c.label.replace(' riders','')} <progress max="${c.target}" value="${c.progress}"></progress>${c.progress}/${c.target}</button></div>`
}
function hud() {
  if (menu) return
  const metric = (name: string, value: string, color = '') =>
    `<div class="metric ${color}"><small>${name}</small><strong>${value}</strong></div>`
  paint(
    header,
    `${b('options', i('menu'), 'plain', 'Shift menu')}<div class="city">${logo}<div>Havenport<small>${step ? 'Practice' : run.endless ? 'Endless · Cycle ' + run.cycle : 'Shift · ' + run.seed}</small></div></div>
 <div class="metrics">${metric('Delivered', '' + run.delivered, 'mint')}${metric('Reliability', Math.ceil(run.reliability) + '%', run.reliability < 60 ? 'danger' : '')}${metric('Credits', '' + run.credits, 'gold')}</div>
 <div class="time">${draft ? 'Planning' : paused ? 'Paused' : step ? 'Practice' : timer(run)}</div>
 <div class="controls">${b('pause', i(paused ? 'play' : 'pause'), paused ? 'primary' : '', paused ? 'Resume' : 'Pause')}${[1, 2].map((n) => b('speed' + n, n + '×', !paused && n === speed ? 'on' : '')).join('')}</div>`,
  )
  paint(panel, (step ? guide() : status()) + dock())
  paint(targets, run.stops.map((s) => b('stop-' + s.id, '', 'point', s.id + ' · ' + s.name)).join(''))
  paint($('#tools'), b('fit', i('fit'), '', 'Fit map'))
}
function pick(id: string) {
  if (menu || modal.open) return
  idle = performance.now()
  if (draft) {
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
    history.push([...draft])
    draft.splice(insert < 0 ? draft.length : insert, 0, id)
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
  history.push(draft)
  draft = d
  insert = -1
}
function action(id: string) {
  idle = performance.now()
  cue()
  const [cmd, arg] = id.split('-')
  const s = current()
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
      case 'timed':
      case 'start':
        endless = cmd==='start'
        if (!prefs.done) welcome()
        else if (saved)
          dialog(
            'Replace saved shift?',
            b('newLive', 'Start ' + modeName(), 'primary') + b('close', 'Cancel'),
          )
        else live()
        break
      case 'how':
        if(menu)endless=true
        save()
        welcome()
        break
      case 'practice':
        begin(create('TRAINING', true))
        break
      case 'skip':
        if (saved)
          dialog(
            'Resume live service?',
            b('resume', 'Continue saved shift', 'primary') + b('newLive', 'Start ' + modeName()),
          )
        else {
          prefs.done = true
          profile()
          live()
        }
        break
      case 'next':
        if (saved) { action('resume'); return }
        live()
        break
      case 'newLive':
        live()
        break
      case 'retry':
        live(run.seed)
        break
      case 'resume': {
        const old = saved!
        endless=old.run.endless
        begin(old.run)
        chart.restore(old.camera)
        service = old.service
        chosen = old.chosen
        draft = old.draft
        speed = old.speed
        paused = true
        break
      }
      case 'home':
        landing()
        break
      case 'restart':
        if (step) begin(create('TRAINING', true))
        else
          dialog('Restart this shift?', b('retry', 'Restart same seed', 'primary') + b('close', 'Cancel'))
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
      case 'fit':
        chart.reset()
        break
      case 'hint':
        hint = !hint
        break
      case 'repeat':
        run = structuredClone(snapshot)
        acted = false
        hint = false
        paused = false
        clearEdit()
        chart.reset()
        break
      case 'pause':
        paused = !paused
        break
      case 'speed1':
      case 'speed2':
        speed = Number(cmd.at(-1))
        paused = false
        break
      case 'new':
        clearEdit()
        service = Object.keys(COLORS).find((x) => !run.services.some((l) => l.id === x))!
        draft = []
        break
      case 'edit':
        draft = [...s!.stopIds]
        break
      case 'cancel':
        clearEdit()
        break
      case 'undo':
        if (insert >= 0) insert = -1
        else if (history.length) draft = history.pop()
        else toast('No edits to undo.')
        break
      case 'confirm': {
        if (step && draft!.join('') !== route()) {
          toast('Connect ' + [...route()].join(' → ') + ' first.')
          break
        }
        const err = commit(run, service, draft!)
        if (err) {
          toast(err)
          break
        }
        const line = service
        clearEdit()
        cue('dispatch')
        if (step === 1) stage(2)
        else if (step === 4) stage(5)
        else if (!step) {
          service = line
          toast(s ? 'Route updated.' : 'Service ' + line + ' ready. Assign a tram.')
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
        if (step) service = ''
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
      case 'contract':
        dialog(
          run.contractState.label,
          `<p>Earn ${run.contractState.reward} credits for finishing this optional contract. ${run.t<45?'Central opens at 00:45.':''}</p>
          <p>${run.endless?'Cycle '+run.cycle+' · Next contract in '+clock(Math.ceil(DURATION-run.t%DURATION))+' · '+run.contractCount+' completed.':'Protect reliability until time runs out.'}</p>` +
            b('close', 'Back to map', 'primary'),
          'Service contract',
        )
        break
    }
  save()
  hud()
}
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
    else if (service) {
      clearEdit()
      hud()
    } else options()
  }
  if (e.key === '+' || e.key === '-') chart.zoom(e.key === '+' ? 1.25 : 0.8)
})
function suspend() {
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
  const cycle=run.cycle
  tick(run)
  if(run.cycle!==cycle){
    cue('win')
    toast('Cycle '+run.cycle+' · Demand rising · '+run.contractState.label)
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
function frame(now: number) {
  const dt = last ? (now - last) / 1000 : 0
  last = now
  if (dt > 2 && !menu && !paused && !modal.open) {
    paused = true
    toast('Paused after interruption.')
    hud()
  }
  const moving = !modal.open && (menu || (!paused && !draft && run.status !== 'ended' && !(step === 6 && !acted)))
  if (!document.hidden && moving) {
    acc += Math.min(dt, 0.35) * (menu ? 0.72 : speed)
    let redraw = false
    while (acc >= 0.1 && !modal.open && !(step === 6 && !acted)) {
      acc -= 0.1
      advance()
      redraw = true
    }
    if (redraw && !menu) hud()
  } else acc = 0
  if (step && !hint && !modal.open && now - idle > 12000) {
    hint = true
    hud()
  }
  chart.draw(run, {
    draft,
    service,
    highlight: nextStop() || (step === 6 ? 'B' : ''),
    selected: chosen,
    reduced: prefs.reduced,
    alpha: Math.min(1, acc * 10),
    menu,
  })
  if (!menu)
    for (const el of targets.children) {
      const pt = chart.points[(el as HTMLElement).dataset.act!.slice(-1)]
      if (pt)
        (el as HTMLElement).style.transform =
          'translate(' + Math.round(pt.x - 22) + 'px,' + Math.round(pt.y - 22) + 'px)'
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
