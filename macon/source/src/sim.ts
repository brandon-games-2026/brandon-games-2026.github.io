import { crossingKey } from './crossings'
import { intersections, key, length, water, type Curves } from './tracks'
import { crosses, stops } from './geo'
import { maconCrosses, maconStops } from './macon'
import { firstLeg, nextLegs } from './routing'

export const DURATION = 480
export const SPEED = 78
export const COLORS: Record<string, string> = {
  A: '#5DE1D4',
  B: '#FAC567',
  C: '#B6A8FF',
  D: '#FF918B',
}

export type Stop = (typeof stops)[number] & {
  open: boolean
  capacity: number
  waiting: string[]
  overloadSeconds: number
  safeSeconds: number
  queueTicks: number
  openedAt: number
}
export type Service = {
  id: string
  code: string
  color: string
  pattern: string
  stopIds: string[]
  curves?: Curves
  tramIds: string[]
  revision: number
  retiring?: boolean
  capacity: number
}
export type Tram = {
  id: string
  serviceId: string
  currentStopId: string
  targetStopId: string | null
  direction: 1 | -1
  progress: number
  capacity: number
  riderIds: string[]
  dwellRemaining: number
  rejoin: string[]
  // A train finishing a previous alignment must not jump to a redrawn line.
  curves?: Curves
  rejoinCurves?: Curves
}
export type Rider = {
  id: string
  originId: string
  destinationId: string
  location: { kind: 'stop' | 'tram'; id: string }
  createdAt: number
  boardedAt?: number
  firstLegServiceId?: string
  lastServiceId?: string
  nextTransferStopId?: string
  itineraryRevision: number
  queuedAt: number
  waited: number
}
export type Feedback = {
  kind: 'delivery' | 'board' | 'transfer' | 'open' | 'contract' | 'arrival'
  stopId: string
  count: number
  t: number
}
export type Run = {
  schemaVersion: number
  seed: string
  rngState: number
  t: number
  tick: number
  status: 'tutorial' | 'running' | 'paused' | 'ended'
  practice: boolean
  endless: boolean
  macon: boolean
  noCrossings: boolean
  overpasses: string[]
  cycle: number
  contractCount: number
  stops: Stop[]
  services: Service[]
  trams: Tram[]
  riders: Rider[]
  credits: number
  freeTramIds: string[]
  unlockedSlots: number
  purchasedBridgePairs: string[]
  reliability: number
  delivered: number
  deliveryCreditRemainder: number
  networkRevision: number
  contractState: { label: string; target: number; progress: number; reward: number; complete: boolean }
  transfers: number
  spawned: number
  totalWait: number
  events: Feedback[]
  rush: boolean
  rushIn: number
  openings: string[]
  nextOpening: number
  nextDemand: number
  scoreHistory: number[]
  tutorialStep?: string
}

const harborPoints = new Map(stops.map((s) => [s.id, s]))
const maconPoints = new Map(maconStops.map((s) => [s.id, s]))
function stations(macon: boolean) {
  return macon ? maconPoints : harborPoints
}
function bridgeRequired(macon: boolean, a: string, b: string) {
  return macon ? maconCrosses(a, b) : crosses(a, b)
}

// Committing an edit copies the points, so old alignments held by trams
// and new ones have distinct identities even when they share a station pair.
const durations = new WeakMap<Curves[string], number>()
export function travelTime(a: string, b: string, macon = false, curves?: Curves) {
  const track = curves?.[key(a, b)]
  if (track) {
    let seconds = durations.get(track)
    if (seconds === undefined) {
      seconds = length(track) / SPEED
      durations.set(track, seconds)
    }
    return seconds
  }
  const points = stations(macon)
  const p = points.get(a)!,
    q = points.get(b)!
  return Math.hypot(p.x - q.x, p.y - q.y) / SPEED
}

// Isolated LCG, entirely represented in the save. Draw only on simulation events.
function random(r: Run) {
  r.rngState = (Math.imul(1664525, r.rngState) + 1013904223) >>> 0
  return r.rngState / 4294967296
}

// Each cycle brings another destination into focus, both in the contract
// and in the trip generator. All fourteen stops are open by cycle two.
const destinations = 'EFHGLCABMINDJK'
function destination(cycle: number) {
  return destinations[(cycle - 1) % destinations.length]
}
function contract(cycle: number, macon: boolean): Run['contractState'] {
  const target = 30 + 15 * (cycle - 1)
  const name = stations(macon).get(destination(cycle))!.name
  return {
    label: 'Deliver ' + target + ' riders to ' + name,
    target,
    progress: 0,
    reward: 12,
    complete: false,
  }
}

export function create(
  seed: string,
  practice = false,
  endless = false,
  noCrossings = false,
  macon = false,
): Run {
  let rngState = 5381
  for (const c of seed) rngState = (Math.imul(rngState, 33) ^ c.charCodeAt(0)) >>> 0
  const r: Run = {
    schemaVersion: 1,
    seed,
    rngState,
    t: 0,
    tick: 0,
    practice,
    macon,
    endless: endless && !practice,
    noCrossings: noCrossings && !practice,
    overpasses: [],
    cycle: 1,
    contractCount: 0,
    status: practice ? 'tutorial' : 'running',
    stops: [],
    services: [],
    trams: [],
    riders: [],
    credits: 24,
    freeTramIds: noCrossings && !practice ? ['T1', 'T2'] : ['T1'],
    unlockedSlots: 1,
    purchasedBridgePairs: [],
    reliability: 100,
    delivered: 0,
    deliveryCreditRemainder: 0,
    contractState: contract(1, macon),
    transfers: 0,
    spawned: 0,
    totalWait: 0,
    events: [],
    rush: false,
    rushIn: practice ? 999 : 140,
    networkRevision: 0,
    openings: [],
    nextOpening: 450,
    nextDemand: 25,
    scoreHistory: [],
  }
  for (const id of practice ? 'AB' : 'ABD') openStop(r, id)
  r.events = []
  if (!practice) {
    // Open the contract destination and two outlying stops before the first peak.
    r.openings.push('E', ...(random(r) < 0.5 ? 'FH' : 'HF'))
    for (const pool of ['CGIJ', 'KLMN']) {
      const ids = [...pool]
      while (ids.length) r.openings.push(...ids.splice(Math.floor(random(r) * ids.length), 1))
    }
    spawn(r, 'A', 'B')
    spawn(r, 'D', 'A')
  }
  return r
}

function signal(r: Run, kind: Feedback['kind'], stopId: string, count = 1) {
  if (count) r.events.push({ kind, stopId, count, t: r.t })
}
export function openStop(r: Run, id: string) {
  const point = stations(r.macon).get(id)
  if (!point || r.status === 'ended') return 'Stop unavailable'
  if (r.stops.some((s) => s.id === id)) return 'Stop already open'
  r.stops.push({
    ...point,
    open: true,
    openedAt: r.tick,
    capacity: 12,
    waiting: [],
    overloadSeconds: 0,
    safeSeconds: 0,
    queueTicks: 0,
  })
  signal(r, 'open', id)
  return ''
}
// Keep the rider index outside the serialized state. It is built lazily
// after a reload or tutorial snapshot, then maintained on spawn and delivery.
const riderIndexes = new WeakMap<Run, Map<string, Rider>>()
export function spawn(r: Run, from: string, to: string) {
  const stop = r.stops.find((s) => s.id === from)
  if (!stop || from === to || !r.stops.some((s) => s.id === to) || r.status === 'ended')
    return 'Invalid trip'
  const id = 'R' + ++r.spawned
  const rider: Rider = {
    id,
    originId: from,
    destinationId: to,
    location: { kind: 'stop', id: from },
    createdAt: r.t,
    queuedAt: r.t,
    waited: 0,
    itineraryRevision: -1,
  }
  r.riders.push(rider)
  riderIndexes.get(r)?.set(id, rider)
  stop.waiting.push(id)
  return ''
}

export function validCurves(ids: string[], macon: boolean, curves?: Curves): boolean {
  if (curves === undefined) return true
  if (!curves || typeof curves !== 'object' || Array.isArray(curves)) return false
  const allowed = new Set(ids.slice(1).map((b, i) => key(ids[i], b)))
  const stops = stations(macon)
  for (const [edge, points] of Object.entries(curves)) {
    if (!allowed.has(edge) || !Array.isArray(points) || points.length < 2 || points.length > 128)
      return false
    const a = stops.get(edge[0]),
      b = stops.get(edge[1])
    if (!a || !b || a === b) return false
    for (const p of points) {
      if (
        !p ||
        !Number.isFinite(p.x) ||
        !Number.isFinite(p.y) ||
        Math.abs(p.x) > 10000 ||
        Math.abs(p.y) > 10000
      )
        return false
    }
    const first = points[0],
      last = points[points.length - 1]
    if (first.x !== a.x || first.y !== a.y || last.x !== b.x || last.y !== b.y) return false
  }
  return true
}

// Missing geometry means an edit of the existing service. Retain shape only
// where two stops are still adjacent. An explicit empty object straightens it.
function retained(ids: string[], existing?: Curves): Curves | undefined {
  if (!existing) return
  const result: Curves = {}
  for (let i = 1; i < ids.length; i++) {
    const edge = key(ids[i - 1], ids[i])
    if (existing[edge]) result[edge] = existing[edge]
  }
  return Object.keys(result).length ? result : undefined
}

function bridges(ids: string[], macon: boolean, curves?: Curves) {
  const pairs: string[] = []
  for (let i = 1; i < ids.length; i++) {
    const a = ids[i - 1],
      b = ids[i]
    if (water(a, b, macon, curves)) pairs.push(key(a, b))
  }
  return pairs
}

function purchaseError(r: Run, cost: number) {
  if (r.status === 'ended') return 'Shift ended'
  return cost > r.credits ? 'Need ' + (cost - r.credits) + ' more credits' : ''
}

function missingOverpasses(r: Run, replacing?: string, ids: string[] = [], curves?: Curves) {
  if (!r.noCrossings) return []
  const tracks = r.services
    .filter((s) => !s.retiring && s.id !== replacing)
    .map((s) => ({ ids: s.stopIds, curves: s.curves }))
  if (ids.length) tracks.push({ ids, curves })
  const purchased = new Set(r.overpasses)
  const required = intersections(tracks, r.macon).map((hit) => hit.key)
  return [...new Set(required)].filter((id) => !purchased.has(id)).sort()
}

export function quote(r: Run, id: string, ids: string[], curves?: Curves) {
  const s = r.services.find((s) => s.id === id)
  if (curves === undefined) curves = retained(ids, s?.curves)
  const error = !Object.hasOwn(COLORS, id)
    ? 'Choose a service'
    : s?.retiring
      ? 'Trams are retiring'
      : ids.length < 2
        ? 'Choose at least two stops'
        : new Set(ids).size !== ids.length
          ? 'Use each stop only once'
          : ids.some((a) => !r.stops.some((b) => b.id === a))
            ? 'Stop not open'
            : s?.tramIds.length && !s.stopIds.some((a) => ids.includes(a))
              ? 'Keep one stop for active trams'
              : ''
  if (error) return { error, cost: 0, overpasses: [] as string[] }
  if (!validCurves(ids, r.macon, curves))
    return { error: 'Redraw the track between stops', cost: 0, overpasses: [] as string[] }
  const overpasses = missingOverpasses(r, id, ids, curves)
  const rights = bridges(ids, r.macon, curves).filter((b) => !r.purchasedBridgePairs.includes(b))
  const slot = !s && r.services.length >= r.unlockedSlots
  const cost = r.practice ? 0 : rights.length * 6 + (slot ? 12 : 0) + overpasses.length * 4
  return { error: purchaseError(r, cost), cost, overpasses }
}

// If an edit removes a tram's next stop, finish that leg, unload there,
// then run empty on the previous track to the closest surviving stop.
function planRejoin(t: Tram, old: string[], ids: string[], oldCurves?: Curves) {
  let at = t.targetStopId ?? t.currentStopId
  const path: string[] = []
  for (const next of t.rejoin) {
    if (ids.includes(at)) break
    path.push(next)
    at = next
  }
  const i = old.indexOf(at)
  if (!ids.includes(at)) {
    const nearest = old
      .map((_, j) => j)
      .filter((j) => ids.includes(old[j]))
      .sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0]
    const step = Math.sign(nearest - i)
    for (let j = i; j !== nearest; j += step) path.push(old[j + step])
  } else {
    const prev = ids.indexOf(t.currentStopId),
      next = ids.indexOf(at)
    if (t.targetStopId && prev >= 0 && prev !== next) t.direction = next > prev ? 1 : -1
  }
  t.rejoin = path
  t.rejoinCurves = retained([t.targetStopId ?? t.currentStopId, ...path], {
    ...oldCurves,
    ...t.rejoinCurves,
  })
}

export function commit(r: Run, id: string, ids: string[], buyOverpasses = false, curves?: Curves) {
  let service = r.services.find((s) => s.id === id)
  if (curves === undefined) curves = retained(ids, service?.curves)
  const { error, cost, overpasses } = quote(r, id, ids, curves)
  if (error) return error
  if (overpasses.length && buyOverpasses !== true) return 'Build overpasses or reroute the line'
  r.credits -= cost
  r.overpasses.push(...overpasses)
  for (const pair of bridges(ids, r.macon, curves)) {
    if (!r.purchasedBridgePairs.includes(pair)) r.purchasedBridgePairs.push(pair)
  }
  if (!service) {
    service = {
      id,
      code: id,
      color: COLORS[id],
      pattern: ['solid', 'dash', 'dot', 'stripe']['ABCD'.indexOf(id)],
      capacity: 8,
      stopIds: [],
      tramIds: [],
      revision: 0,
    }
    r.services.push(service)
    r.unlockedSlots = Math.max(r.unlockedSlots, r.services.length)
  }
  for (const tram of r.trams)
    if (tram.serviceId === id) planRejoin(tram, service.stopIds, ids, service.curves)
  // Keep mutable editor samples separate from the live network.
  service.curves =
    curves &&
    Object.fromEntries(
      Object.entries(curves).map(([edge, pts]) => [edge, pts.map(({ x, y }) => ({ x, y }))]),
    )
  service.stopIds = [...ids]
  service.revision++
  r.networkRevision++
  return ''
}

// Maximize separation along the round trip, including direction at interior stops.
function launchPoint(r: Run, s: Service) {
  const ids = s.stopIds
  const offset = [0]
  for (let i = 1; i < ids.length; i++)
    offset.push(offset[i - 1] + travelTime(ids[i - 1], ids[i], r.macon, s.curves) + 1.2)
  const cycle = 2 * offset.at(-1)!
  const positions = r.trams
    .filter((t) => t.serviceId === s.id)
    .map((t) => {
      const phase = offset[ids.indexOf(t.currentStopId)] ?? 0
      const passed = t.targetStopId
        ? 1.2 + t.progress * travelTime(t.currentStopId, t.targetStopId, r.macon, t.curves)
        : 1.2 - t.dwellRemaining
      return ((t.direction === 1 ? phase : cycle - phase) + passed + cycle) % cycle
    })
  let currentStopId = ids[0],
    direction: 1 | -1 = 1,
    best = -1,
    dwellRemaining = 1.2
  // On very short lines all departure platforms can be occupied. Offset the
  // new departure instead of stacking vehicles in lockstep for the whole run.
  for (const delay of [0, 1.5, 3, 4.5]) {
    if (best >= 2) break
    for (const dir of [1, -1] as const)
      for (let i = 0; i < ids.length; i++) {
        if (!ids[i + dir]) continue
        const at = ((dir === 1 ? offset[i] : cycle - offset[i]) - delay + cycle) % cycle
        let distance = cycle
        for (const phase of positions) {
          const d = Math.abs(at - phase)
          distance = Math.min(distance, d, cycle - d)
        }
        if (distance > best) {
          best = distance
          currentStopId = ids[i]
          direction = dir
          dwellRemaining = 1.2 + delay
        }
      }
  }
  return { currentStopId, direction, dwellRemaining }
}

export function assign(r: Run, id: string) {
  const s = r.services.find((s) => s.id === id)
  if (!s || s.retiring) return 'Choose an active service'
  if (r.trams.length >= 8) return 'Fleet limit reached'
  const cost = r.practice || r.freeTramIds.length ? 0 : 10
  const error = purchaseError(r, cost)
  if (error) return error
  r.credits -= cost
  const tramId = r.freeTramIds.shift() ?? 'T' + (r.trams.length + 1)
  r.trams.push({
    id: tramId,
    serviceId: id,
    ...launchPoint(r, s),
    targetStopId: null,
    progress: 0,
    capacity: s.capacity,
    riderIds: [],
    rejoin: [],
  })
  s.tramIds.push(tramId)
  r.networkRevision++
  return ''
}

export function upgrade(r: Run, id: string) {
  const s = r.services.find((s) => s.id === id)
  if (!s || s.retiring) return 'Choose an active service'
  if (s.capacity >= 16) return 'Maximum capacity'
  const cost = r.practice ? 0 : 8
  const error = purchaseError(r, cost)
  if (error) return error
  r.credits -= cost
  s.capacity += 4
  for (const t of r.trams) if (t.serviceId === id) t.capacity = s.capacity
  return ''
}

export function retire(r: Run, id: string) {
  const s = r.services.find((s) => s.id === id)
  if (!s || s.retiring || r.status === 'ended') return 'Choose an active service'
  if (!s.tramIds.length) r.services.splice(r.services.indexOf(s), 1)
  else s.retiring = true
  r.networkRevision++
  return ''
}

function city(r: Run) {
  if (r.tick >= r.nextOpening && r.openings.length) {
    openStop(r, r.openings.shift()!)
    r.nextOpening += 380 + Math.floor(50 * random(r))
  }
  const time = r.endless ? r.t % DURATION : r.t
  if (time === 0) r.contractState = contract(++r.cycle, r.macon)
  r.rush = (time >= 140 && time < 180) || (time >= 360 && time < 410)
  r.rushIn = r.rush
    ? 0
    : time < 140
      ? 140 - time
      : time < 360
        ? 360 - time
        : r.endless
          ? DURATION + 140 - time
          : 999
  if (r.tick < r.nextDemand) return

  const pick = (to: boolean, except = '') => {
    // The current contract attracts trips. The central interchange and
    // the district around F send extra commuters at the two rush hours.
    const commuterZone = stations(r.macon).get('F')!.zone
    const pool = r.stops.filter((s) => s.id !== except)
    for (const s of r.stops)
      if (s.id !== except) {
        if (to && s.id === destination(r.cycle)) pool.push(s, s)
        if (!to && r.rush && (s.id === 'B' || s.zone === commuterZone)) pool.push(s)
      }
    return pool[Math.floor(random(r) * pool.length)].id
  }
  const from = pick(false)
  spawn(r, from, pick(true, from))
  // Once development reaches the edge of the map, ridership grows
  // continuously by another 55% of the city's baseline every eight minutes.
  const growth = 1 + 0.55 * Math.max(0, r.t / DURATION - 1)
  const rate = (0.34 + 0.058 * (r.stops.length - 3)) * (r.rush ? 1.65 : 1) * growth
  r.nextDemand += Math.max(1, Math.round((10 * (0.55 + random(r) * 0.9)) / rate))
}

function deliver(r: Run, p: Rider) {
  r.delivered++
  r.totalWait += p.waited
  if (++r.deliveryCreditRemainder === 4) {
    r.deliveryCreditRemainder = 0
    r.credits++
  }
  const c = r.contractState
  if (
    p.destinationId === destination(r.cycle) &&
    !c.complete &&
    !r.practice &&
    ++c.progress === c.target
  ) {
    c.complete = true
    r.credits += c.reward
    r.contractCount++
    signal(r, 'contract', p.destinationId)
  }
}

function unload(r: Run, t: Tram, s: Service, at: Stop, riders: Map<string, Rider>) {
  const kept: string[] = []
  let delivered = 0
  for (const id of t.riderIds) {
    const p = riders.get(id)!
    if (p.destinationId === at.id) {
      deliver(r, p)
      riders.delete(id)
      delivered++
      continue
    }
    if (!s.retiring && !t.rejoin.length) {
      if (p.itineraryRevision !== r.networkRevision) {
        const leg = firstLeg(r, at.id, p.destinationId)
        p.nextTransferStopId = leg?.service === s.id && leg.direction === t.direction ? leg.exit : at.id
        p.itineraryRevision = r.networkRevision
      }
      if (p.nextTransferStopId !== at.id) {
        kept.push(id)
        continue
      }
    }
    p.queuedAt = r.t
    p.location = { kind: 'stop', id: at.id }
    at.waiting.push(id)
  }
  signal(r, 'delivery', at.id, delivered)
  t.dwellRemaining += (t.riderIds.length - kept.length) * 0.1
  t.riderIds = kept
}

function board(r: Run, t: Tram, at: Stop, riders: Map<string, Rider>) {
  let count = 0,
    transfers = 0
  if (!at.waiting.length || t.riderIds.length >= t.capacity) return
  const routes = nextLegs(r, at.id)
  at.waiting = at.waiting.filter((id) => {
    if (t.riderIds.length >= t.capacity) return true
    const p = riders.get(id)!
    const leg = routes.get(p.destinationId)
    if (!leg || leg.service !== t.serviceId || leg.direction !== t.direction) return true
    if (p.lastServiceId && p.lastServiceId !== leg.service) transfers++
    p.lastServiceId = leg.service
    p.firstLegServiceId ??= leg.service
    p.boardedAt ??= r.t
    p.waited += r.t - p.queuedAt
    p.location = { kind: 'tram', id: t.id }
    p.itineraryRevision = r.networkRevision
    p.nextTransferStopId = leg.exit
    t.riderIds.push(id)
    count++
    return false
  })
  t.dwellRemaining += count * 0.1
  r.transfers += transfers
  signal(r, 'transfer', at.id, transfers)
  signal(r, 'board', at.id, count)
}

function move(r: Run) {
  // Unload all arrivals before boarding, including simultaneous interchanges.
  const dwelling: Tram[] = []
  for (const t of r.trams) {
    if (t.targetStopId) {
      t.progress += 0.1 / travelTime(t.currentStopId, t.targetStopId, r.macon, t.curves)
      if (t.progress < 1) continue
      t.currentStopId = t.targetStopId
      t.targetStopId = null
      t.curves = undefined
      t.progress = 0
      // The boarding pass below subtracts one tick, including on arrival.
      t.dwellRemaining = 1.3
      signal(r, 'arrival', t.currentStopId)
    }
    dwelling.push(t)
  }
  if (!dwelling.length) return
  let riders = riderIndexes.get(r)
  if (!riders) {
    riders = new Map(r.riders.map((p) => [p.id, p]))
    riderIndexes.set(r, riders)
  }
  for (const t of dwelling) {
    const s = r.services.find((x) => x.id === t.serviceId)!
    const at = r.stops.find((x) => x.id === t.currentStopId)!
    if (at.id === s.stopIds[0]) t.direction = 1
    if (at.id === s.stopIds.at(-1)) t.direction = -1
    unload(r, t, s, at, riders)
    if (s.retiring) {
      s.tramIds.splice(s.tramIds.indexOf(t.id), 1)
      r.freeTramIds.push(t.id)
      r.trams.splice(r.trams.indexOf(t), 1)
      if (!s.tramIds.length) r.services.splice(r.services.indexOf(s), 1)
    }
  }
  if (riders.size !== r.riders.length) r.riders = [...riders.values()]
  for (const t of dwelling) {
    const s = r.services.find((x) => x.id === t.serviceId)
    if (!s || s.retiring) continue
    const at = r.stops.find((x) => x.id === t.currentStopId)!
    if (!t.rejoin.length) board(r, t, at, riders)
    t.dwellRemaining = Math.max(0, Math.round(t.dwellRemaining * 10 - 1) / 10)
    if (t.dwellRemaining === 0) {
      const returning = t.rejoin.length > 0
      t.targetStopId = t.rejoin.shift() ?? s.stopIds[s.stopIds.indexOf(at.id) + t.direction]
      t.curves = retained([at.id, t.targetStopId], returning ? t.rejoinCurves : s.curves)
      if (returning) t.rejoinCurves = retained([t.targetStopId, ...t.rejoin], t.rejoinCurves)
    }
  }
}

function pressure(r: Run) {
  let over = 0
  for (const s of r.stops) {
    s.queueTicks += s.waiting.length
    if (s.waiting.length > s.capacity) {
      over++
      s.overloadSeconds += 0.1
    } else s.overloadSeconds = 0
    s.safeSeconds = s.waiting.length < 9 ? Math.min(5, s.safeSeconds + 0.1) : 0
  }
  const delta = over ? -8 * over : r.stops.every((s) => s.safeSeconds >= 4.999) ? 4 : 0
  if (!r.practice)
    r.reliability = Math.min(100, Math.max(0, (Math.round(r.reliability * 100) + delta) / 100))
}

export function score(r: Run) {
  return r.delivered * 10 + r.contractCount * 150 + Math.round(r.reliability * 5)
}

export function recap(r: Run) {
  const average = (s: Stop) => s.queueTicks / Math.max(1, r.tick - s.openedAt)
  const busiest = r.stops.reduce((a, b) => (average(a) >= average(b) ? a : b))
  return {
    avgWait: r.totalWait / Math.max(1, r.delivered),
    busiest: busiest.name,
    stranded: r.spawned - r.delivered,
  }
}

export function tick(r: Run) {
  if (r.status === 'ended' || r.status === 'paused') return
  r.t = ++r.tick / 10
  r.events = r.events.filter((e) => r.t - e.t <= 1.2)
  if (!r.practice) city(r)
  move(r)
  pressure(r)
  if (!r.practice && ((!r.endless && r.t >= DURATION) || r.reliability <= 0)) {
    r.status = 'ended'
    r.scoreHistory.push(score(r))
  }
}

// Upgrade a validated live save by matching lettered stops, preserving in-progress trips.
// Existing lines have already been paid for. Grandfather their intersections
// and bring older single-tram fleets up to the new starting allowance.
export function migrateRun(r: Run) {
  if (!r.macon) {
    r.macon = true
    r.contractState.label = contract(r.cycle, true).label
    for (const s of r.stops) Object.assign(s, maconPoints.get(s.id))
    r.overpasses = []
    // Havenport strokes have different geographical endpoints.
    for (const s of r.services) delete s.curves
    for (const t of r.trams) {
      delete t.curves
      delete t.rejoinCurves
    }
    r.purchasedBridgePairs = [
      ...new Set([
        ...r.purchasedBridgePairs.filter(([a, b]) => maconCrosses(a, b)),
        ...r.services.flatMap((s) => bridges(s.stopIds, true)),
      ]),
    ]
  }
  r.endless = true
  r.noCrossings = true
  r.overpasses.push(...missingOverpasses(r))
  if (r.trams.length + r.freeTramIds.length < 2) r.freeTramIds.push('T2')
  return r
}

// A persisted run is untrusted. Reject it as one unit before any tick, even
// when an invalid reference wouldn't be followed until a later tram arrival.
export function validSave(r: Run): boolean {
  const int = (v: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
  const strings = (value: string[]) => Array.isArray(value) && value.every((x) => typeof x === 'string')
  const distinct = (values: string[]) => new Set(values).size === values.length
  const serviceId = (id: string) => typeof id === 'string' && Object.hasOwn(COLORS, id)
  const time = (v: number) => Number.isFinite(v) && v >= 0 && v <= r.t
  try {
    if (r.schemaVersion === 1 && r.macon === undefined) r.macon = false
    // Both older game modes allowed unrestricted crossings.
    if (r.schemaVersion === 1 && r.noCrossings === undefined && r.overpasses === undefined) {
      r.noCrossings = false
      r.overpasses = []
    }
    // Preserve in-progress timed games written before endless mode existed.
    if (
      r.schemaVersion === 1 &&
      r.endless === undefined &&
      r.cycle === undefined &&
      r.contractCount === undefined
    ) {
      r.endless = false
      r.cycle = 1
      r.contractCount = r.contractState.complete ? 1 : 0
    }
    if (
      r.schemaVersion !== 1 ||
      r.status !== 'running' ||
      r.practice !== false ||
      typeof r.seed !== 'string' ||
      !/^[A-Z0-9]{1,32}$/.test(r.seed) ||
      typeof r.endless !== 'boolean' ||
      typeof r.noCrossings !== 'boolean' ||
      typeof r.macon !== 'boolean' ||
      !int(r.tick, r.endless ? Number.MAX_SAFE_INTEGER : DURATION * 10 - 1) ||
      r.cycle !== 1 + Math.floor(r.tick / (DURATION * 10)) ||
      r.t !== r.tick / 10 ||
      !int(r.rngState, 0xffffffff) ||
      !int(r.credits) ||
      !(r.reliability > 0 && r.reliability <= 100) ||
      !Number.isFinite(r.reliability) ||
      !int(r.delivered) ||
      !int(r.transfers) ||
      !int(r.spawned) ||
      !int(r.networkRevision) ||
      r.deliveryCreditRemainder !== r.delivered % 4 ||
      !Number.isFinite(r.totalWait) ||
      r.totalWait < 0 ||
      !int(r.nextOpening) ||
      !int(r.nextDemand) ||
      typeof r.rush !== 'boolean' ||
      !Number.isFinite(r.rushIn) ||
      !Array.isArray(r.scoreHistory) ||
      r.scoreHistory.length !== 0 ||
      !int(r.unlockedSlots, 4) ||
      r.unlockedSlots < Math.max(1, r.services.length)
    )
      return false
    const c = r.contractState
    const expected = contract(r.cycle, r.macon)
    if (
      !int(r.contractCount, r.cycle) ||
      !int(r.contractCount - Number(c.complete), r.cycle - 1) ||
      c.label !== expected.label ||
      c.reward !== expected.reward ||
      c.target !== expected.target ||
      !int(c.progress, c.target) ||
      c.complete !== (c.progress === c.target)
    )
      return false
    const points = stations(r.macon)
    const ids = r.stops.map((s) => s.id)
    const all = [...ids, ...r.openings]
    if (
      !strings(r.openings) ||
      all.length !== points.size ||
      !distinct(all) ||
      !all.every((id) => points.has(id)) ||
      ids.slice(0, 3).join('') !== 'ABD'
    )
      return false
    if (
      !strings(r.purchasedBridgePairs) ||
      !distinct(r.purchasedBridgePairs) ||
      !r.purchasedBridgePairs.every(
        (p) => p.length === 2 && p[0] < p[1] && ids.includes(p[0]) && ids.includes(p[1]),
      )
    )
      return false
    if (
      !r.events.every(
        (e) =>
          time(e.t) &&
          int(e.count) &&
          ids.includes(e.stopId) &&
          ['delivery', 'board', 'transfer', 'arrival', 'open', 'contract'].includes(e.kind),
      )
    )
      return false
    const lines = r.services.map((s) => s.id)
    if (!distinct(lines) || !lines.every(serviceId)) return false
    for (const s of r.services) {
      if (
        !strings(s.stopIds) ||
        !distinct(s.stopIds) ||
        s.stopIds.length < 2 ||
        !s.stopIds.every((id) => ids.includes(id)) ||
        !validCurves(s.stopIds, r.macon, s.curves) ||
        !bridges(s.stopIds, r.macon, s.curves).every((pair) => r.purchasedBridgePairs.includes(pair)) ||
        s.code !== s.id ||
        s.color !== COLORS[s.id] ||
        !int(s.revision) ||
        ![8, 12, 16].includes(s.capacity) ||
        !strings(s.tramIds) ||
        !distinct(s.tramIds) ||
        s.tramIds.some((id) => !r.trams.some((t) => t.id === id && t.serviceId === s.id))
      )
        return false
    }
    // Historic curve permits survive deletion. A link that is dry when
    // drawn straight may still hold bridge rights from an earlier detour.
    function validPermit(permit: string) {
      if (!/^[A-N]{2}:[A-N]{2}(@-?\d{1,5},-?\d{1,5})?$/.test(permit)) return false
      const [links, coordinates] = permit.split('@')
      const [first, second] = links.split(':')
      if (
        first > second ||
        ![first, second].every(([a, b]) => a < b && ids.includes(a) && ids.includes(b))
      )
        return false
      if (coordinates) return coordinates.split(',').every((v) => Math.abs(Number(v)) <= 10000)
      return (
        permit === crossingKey(first[0], first[1], second[0], second[1], r.macon) &&
        [first, second].every(
          ([a, b]) => !bridgeRequired(r.macon, a, b) || r.purchasedBridgePairs.includes(a + b),
        )
      )
    }
    if (
      !strings(r.overpasses) ||
      !distinct(r.overpasses) ||
      (!r.noCrossings && r.overpasses.length > 0) ||
      !r.overpasses.every(validPermit) ||
      missingOverpasses(r).length > 0
    )
      return false
    const fleet = [...r.freeTramIds, ...r.trams.map((t) => t.id)]
    if (
      !strings(r.freeTramIds) ||
      !distinct(fleet) ||
      fleet.length > 8 ||
      fleet.length < (r.noCrossings ? 2 : 1) ||
      fleet.some((_, i) => !fleet.includes('T' + (i + 1)))
    )
      return false
    const people = new Map(r.riders.map((p) => [p.id, p]))
    if (r.riders.length + r.delivered !== r.spawned || people.size !== r.riders.length) return false
    for (const p of r.riders) {
      if (
        typeof p.id !== 'string' ||
        !/^R[1-9]\d*$/.test(p.id) ||
        Number(p.id.slice(1)) > r.spawned ||
        !ids.includes(p.originId) ||
        !ids.includes(p.destinationId) ||
        p.originId === p.destinationId ||
        !time(p.queuedAt) ||
        !time(p.createdAt) ||
        !time(p.waited) ||
        (p.nextTransferStopId !== undefined && !ids.includes(p.nextTransferStopId))
      )
        return false
    }
    function check(list: string[], kind: string, id: string) {
      return (
        strings(list) &&
        list.every((pid) => {
          const location = people.get(pid)?.location
          return location?.kind === kind && location.id === id && people.delete(pid)
        })
      )
    }
    for (const s of r.stops) {
      if (
        !check(s.waiting, 'stop', s.id) ||
        s.capacity !== 12 ||
        s.open !== true ||
        !int(s.queueTicks) ||
        !int(s.openedAt, r.tick) ||
        !Number.isFinite(s.overloadSeconds) ||
        !Number.isFinite(s.safeSeconds)
      )
        return false
    }
    for (const t of r.trams) {
      const s = r.services.find((x) => x.id === t.serviceId)
      if (
        !s ||
        !s.tramIds.includes(t.id) ||
        t.capacity !== s.capacity ||
        !check(t.riderIds, 'tram', t.id) ||
        t.riderIds.length > t.capacity ||
        !ids.includes(t.currentStopId) ||
        !(t.targetStopId === null || ids.includes(t.targetStopId)) ||
        t.currentStopId === t.targetStopId ||
        ![-1, 1].includes(t.direction) ||
        !Number.isFinite(t.progress) ||
        t.progress < 0 ||
        t.progress >= 1 ||
        !Number.isFinite(t.dwellRemaining) ||
        t.dwellRemaining < 0 ||
        !strings(t.rejoin) ||
        !t.rejoin.every((id) => ids.includes(id)) ||
        !validCurves(t.targetStopId ? [t.currentStopId, t.targetStopId] : [], r.macon, t.curves) ||
        !validCurves([t.targetStopId ?? t.currentStopId, ...t.rejoin], r.macon, t.rejoinCurves) ||
        !s.stopIds.includes(t.rejoin.at(-1) ?? t.targetStopId ?? t.currentStopId)
      )
        return false
    }
    return !people.size
  } catch {
    return false
  }
}
