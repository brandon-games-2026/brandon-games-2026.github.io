import { it, expect } from 'vitest'
import {
  assign,
  commit,
  create,
  DURATION,
  openStop,
  quote,
  recap,
  retire,
  score,
  spawn,
  tick,
  travelTime,
  upgrade,
  validSave,
  type Run,
} from '../src/sim'
import { firstLeg } from '../src/routing'
import { stops } from '../src/geo'

function fixture(ids = 'ABDEF') {
  const r = create('fixture', true)
  for (const id of ids) if (id !== 'A' && id !== 'B') expect(openStop(r, id)).toBe('')
  return r
}

function advance(r: Run, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 10); i++) tick(r)
}

function line(r: Run, id: string, route: string) {
  expect(commit(r, id, [...route])).toBe('')
  expect(assign(r, id)).toBe('')
}

function integrity(r: Run) {
  const ids = new Set<string>()
  const riders = new Map(r.riders.map((p) => [p.id, p]))
  const check = (kind: 'stop' | 'tram', id: string, people: string[]) => {
    for (const person of people) {
      if (ids.has(person)) throw Error('duplicate rider ' + person)
      const p = riders.get(person)
      if (!p || p.location.id !== id || p.location.kind !== kind) throw Error('orphaned rider ' + person)
      ids.add(person)
    }
  }
  for (const s of r.stops) check('stop', s.id, s.waiting)
  for (const t of r.trams) {
    check('tram', t.id, t.riderIds)
    if (t.riderIds.length > t.capacity) throw Error('overloaded tram')
    if (!r.services.find((s) => s.id === t.serviceId)?.tramIds.includes(t.id))
      throw Error('service mismatch')
    if (!r.stops.some((s) => s.id === t.currentStopId)) throw Error('unknown stop')
    if (t.targetStopId === t.currentStopId || t.targetStopId === undefined) throw Error('invalid target')
  }
  if (ids.size !== r.riders.length || r.spawned !== ids.size + r.delivered)
    throw Error('rider accounting')
  if (r.credits < 0) throw Error('negative balance')
}

it('S01 shuttles at constant speed, dwells, reverses and emits one arrival per leg', () => {
  const r = fixture()
  line(r, 'A', 'AB')
  const t = r.trams[0]
  advance(r, 1.2)
  expect(t.targetStopId).toBe('B')
  tick(r)
  expect(t.progress).toBeCloseTo(0.1 / travelTime('A', 'B'))
  const arrivals: string[] = []
  for (let i = 0; i < 160; i++) {
    tick(r)
    for (const e of r.events)
      if (e.t === r.t && e.kind === 'arrival') {
        arrivals.push(e.stopId)
        expect(t.targetStopId).toBeNull()
        expect(t.dwellRemaining).toBeGreaterThan(1)
      }
  }
  expect(arrivals).toEqual(['B', 'A', 'B', 'A'])
})

it('S02 boards FIFO only in the right direction, respects capacity and counts every rider once', () => {
  const r = fixture()
  line(r, 'A', 'ABD')
  for (let i = 0; i < 10; i++) spawn(r, 'A', 'B')
  spawn(r, 'B', 'A')
  spawn(r, 'B', 'D')
  tick(r)
  expect(r.trams[0].riderIds).toEqual(Array.from({ length: 8 }, (_, i) => 'R' + (i + 1)))
  advance(r, 5)
  expect(r.trams[0].riderIds).toEqual(['R12'])
  expect(r.stops[1].waiting).toEqual(['R11'])
  for (let i = 0; i < 600; i++) {
    tick(r)
    integrity(r)
  }
  expect(r.delivered).toBe(12)
  expect(r.credits).toBe(27)
  expect(recap(r).avgWait).toBeGreaterThan(0)
})

it('S03 transfers via shared stops only and waits without an operating connection', () => {
  const r = fixture()
  line(r, 'A', 'ABD')
  commit(r, 'B', [...'BEF'])
  spawn(r, 'A', 'F')
  advance(r, 18)
  expect(r.stops[0].waiting).toEqual(['R1'])
  assign(r, 'B')
  expect(firstLeg(r, 'A', 'F')).toEqual({ service: 'A', direction: 1, exit: 'B' })
  advance(r, 70)
  expect([r.delivered, r.transfers]).toEqual([1, 1])
  integrity(r)
})

it('S03 reroutes a rider already en route when their connection is retired', () => {
  const r = fixture()
  line(r, 'A', 'ABD')
  line(r, 'B', 'BEF')
  spawn(r, 'A', 'F')
  advance(r, 2)
  retire(r, 'B')
  advance(r, 20)
  expect(r.stops[1].waiting).toEqual(['R1'])
  line(r, 'C', 'BF')
  advance(r, 8)
  expect([r.delivered, r.transfers]).toEqual([1, 1])
  integrity(r)
})

it('S04 validates draft changes atomically, preserves moving trams and rejoins from removed stops', () => {
  const r = fixture()
  line(r, 'A', 'AB')
  spawn(r, 'A', 'D')
  expect(commit(r, 'A', [...'ABD'])).toBe('')
  advance(r, 2)
  const t = r.trams[0]
  expect(t.targetStopId).toBe('B')
  const before = structuredClone(r)
  expect(quote(r, 'A', [...'ABED']).error).toBe('')
  for (const ids of ['A', 'ABBA', 'AZ', 'EF']) expect(commit(r, 'A', [...ids])).toBeTruthy()
  expect(r).toEqual(before)
  expect(commit(r, 'A', [...'ABED'])).toBe('')
  expect(commit(r, 'A', [...'AED'])).toBe('')
  expect(t.targetStopId).toBe('B')
  expect(t.progress).toBe(before.trams[0].progress)
  expect(t.rejoin).toEqual(['A'])
  advance(r, 3)
  expect(r.stops[1].waiting).toEqual(['R1'])
  expect(commit(r, 'A', [...'BDA'])).toBe('')
  for (let i = 0; i < 500; i++) {
    tick(r)
    integrity(r)
  }
  expect(r.delivered).toBe(1)
  retire(r, 'A')
  advance(r, 10)
  expect(r.trams).toHaveLength(0)
  expect(r.freeTramIds).toEqual(['T1'])
})

it('S05 charges only new bridge rights and new service slots, no partial spend', () => {
  const r = create('east')
  openStop(r, 'E')
  openStop(r, 'F')
  expect(quote(r, 'A', [...'ABDE']).cost).toBe(0)
  expect(quote(r, 'A', [...'ABDEF']).cost).toBe(6)
  line(r, 'A', 'ABDEF')
  expect(quote(r, 'B', [...'FE']).cost).toBe(12)
  expect(commit(r, 'B', [...'FE'])).toBe('')
  expect(r.credits).toBe(6)
  expect(r.purchasedBridgePairs).toEqual(['EF'])
  const before = structuredClone(r)
  expect(commit(r, 'C', [...'AF'])).toBeTruthy()
  expect(assign(r, 'B')).toBeTruthy()
  expect(upgrade(r, 'A')).toBeTruthy()
  expect(r).toEqual(before)
})

it('S06 warns before overload, recovers after 5 safe seconds, ends only once at zero', () => {
  const r = create('crowd')
  r.nextDemand = 1e6
  for (let i = 0; i < 9; i++) spawn(r, 'A', 'B')
  advance(r, 5)
  expect(r.reliability).toBe(100)
  for (let i = 0; i < 4; i++) spawn(r, 'A', 'B')
  advance(r, 10)
  expect(r.reliability).toBe(92)
  line(r, 'A', 'AB')
  advance(r, 4.9)
  expect(r.reliability).toBe(92)
  advance(r, 2)
  expect(r.reliability).toBeGreaterThan(92)
  for (let i = 0; i < 16; i++) spawn(r, 'D', 'B')
  advance(r, 150)
  expect([r.status, r.reliability]).toEqual(['ended', 0])
  expect(r.scoreHistory).toEqual([score(r)])
  const end = structuredClone(r)
  advance(r, 5)
  expect(r).toEqual(end)
  integrity(r)
})

it('S07 pays the delivery contract once at exactly 30 arrivals, carries remainder and computes score', () => {
  const r = create('central')
  r.nextDemand = 1e6
  openStop(r, 'E')
  line(r, 'A', 'AE')
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < (i < 4 ? 7 : 2); j++) spawn(r, 'A', 'E')
    advance(r, 18)
    if (i < 4) expect(r.contractState.complete).toBe(false)
  }
  expect(r.contractState.complete).toBe(true)
  expect(r.credits).toBe(24 + 7 + 12)
  expect(r.deliveryCreditRemainder).toBe(2)
  spawn(r, 'A', 'E')
  spawn(r, 'A', 'E')
  advance(r, 18)
  expect(r.credits).toBe(24 + 8 + 12)
  expect(score(r)).toBe(320 + 150 + 500)
})

it('S08 fixed ticks are deterministic across serialization, pause and grouped frames', () => {
  const a = create('mist'),
    b = create('mist')
  for (const r of [a, b]) line(r, 'A', 'ABD')
  advance(a, 160)
  advance(b, 90)
  b.status = 'paused'
  advance(b, 30)
  const resumed = JSON.parse(JSON.stringify(b))
  resumed.status = 'running'
  for (let i = 0; i < 100; i++) advance(resumed, 0.7)
  expect(resumed).toEqual(a)
  expect(a.rush).toBe(true)
  expect(create('sun').openings).not.toEqual(create('mist').openings)
})

it('P02 stress: 14 stops, 200 active riders, 8 vehicles, live edits and repeated retirement', () => {
  const r = fixture(stops.map((s) => s.id).join(''))
  const lines = ['AJKDBHI', 'LEBF', 'MCFGN', 'IJLKDHE']
  for (const [i, ids] of lines.entries()) {
    line(r, 'ABCD'[i], ids)
    assign(r, 'ABCD'[i])
  }
  for (let i = 0; i < 1800; i++) {
    if (i % 90 === 0) commit(r, 'A', [...(i % 180 ? 'JDALBC' : 'AJKDBHI')])
    if (i % 300 === 0) retire(r, 'D')
    if (!r.services.some((s) => s.id === 'D')) {
      line(r, 'D', lines[3])
      assign(r, 'D')
    }
    while (r.riders.length < 200) {
      const n = r.spawned % 14
      spawn(r, r.stops[n].id, r.stops[(n + 6) % 14].id)
    }
    tick(r)
    integrity(r)
  }
  expect(r.trams.length).toBe(8)
  expect(r.transfers).toBeGreaterThan(20)
  expect(r.delivered).toBeGreaterThan(100)
  expect(r.reliability).toBe(100)
})

it('P01 save validation rejects malformed rider, route, counter and vehicle references', () => {
  const r = create('FOG')
  line(r, 'A', 'ABD')
  advance(r, 2)
  expect(validSave(r)).toBe(true)
  for (const corrupt of [
    { ...r, schemaVersion: 2 },
    { ...r, rngState: null },
    { ...r, riders: [] },
    { ...r, services: [] },
    { ...r, events: null },
    { ...r, stops: [] },
    { ...r, contractState: {} },
    { ...r, credits: -1 },
    { ...r, trams: [{ ...r.trams[0], rejoin: ['Z'] }] },
  ])
    expect(validSave(corrupt as Run)).toBe(false)
})

it('Havenport balance: complete five seeded shifts by extending a shuttle, expanding the fleet and upgrading seats', () => {
  for (let seed = 0; seed < 5; seed++) {
    const r = create(String(seed))
    line(r, 'A', 'ABD')
    while (r.status !== 'ended') {
      if (
        r.stops.length > r.services[0].stopIds.length &&
        !quote(
          r,
          'A',
          r.stops.map((s) => s.id),
        ).error
      )
        expect(
          commit(
            r,
            'A',
            r.stops.map((s) => s.id),
          ),
        ).toBe('')
      if (r.tick % 100 === 0) {
        if (r.credits >= 16 && r.trams.length < 8) {
          if (r.services[0].capacity === 8 && r.trams.length > 1) upgrade(r, 'A')
          else assign(r, 'A')
        }
        expect(validSave(JSON.parse(JSON.stringify(r)))).toBe(true)
      }
      tick(r)
      integrity(r)
    }
    expect(r.t).toBe(DURATION)
    expect(r.reliability).toBeGreaterThan(0)
    expect(r.stops).toHaveLength(14)
    expect(r.delivered).toBeGreaterThan(200)
    expect(r.contractState.complete).toBe(true)
    expect(r.scoreHistory).toEqual([score(r)])
  }
})

it('S01 simultaneous dispatches on a short line stagger their departures', () => {
  const r = fixture()
  line(r, 'A', 'AB')
  assign(r, 'A')
  assign(r, 'A')
  advance(r, 1.2)
  expect(r.trams[0].targetStopId).toBe('B')
  expect(r.trams[1].targetStopId).toBe('A')
  expect(r.trams[2].targetStopId).toBeNull()
  advance(r, 2)
  expect(r.trams[2].targetStopId).toBeTruthy()
  integrity(r)
})

it('Endless mode preserves the fleet, rotates contracts, repeats peaks and ends only on overload', () => {
  const r = create('TIDE', false, true)
  const path = [...'IHBADJKLEFNCGM']
  line(r, 'A', 'BAD')
  while (r.t < DURATION && r.status === 'running') {
    if (r.stops.length > r.services[0].stopIds.length) {
      const route = path.filter((id) => r.stops.some((s) => s.id === id))
      expect(commit(r, 'A', route)).toBe('')
    }
    if (r.tick % 100 === 0 && r.credits >= 16) {
      if (r.trams.length >= 2 && r.services[0].capacity < 16) upgrade(r, 'A')
      else if (r.trams.length < 8) assign(r, 'A')
    }
    tick(r)
  }
  expect(r.t).toBe(DURATION)
  expect(r.status).toBe('running')
  expect(r.cycle).toBe(2)
  expect(r.contractCount).toBe(1)
  expect(r.contractState.label).toBe('Deliver 45 riders to Ferry Pier')
  expect(r.contractState.progress).toBe(0)
  expect(r.scoreHistory).toEqual([])
  expect(r.stops).toHaveLength(14)
  expect(r.trams).toHaveLength(8)
  expect(validSave(r)).toBe(true)
  expect(validSave({ ...r, cycle: 1 })).toBe(false)
  expect(validSave({ ...r, contractCount: 2 })).toBe(false)
  const resumed: Run = JSON.parse(JSON.stringify(r))
  advance(r, 140)
  expect(r.rush).toBe(true)
  advance(r, 40)
  expect(r.rush).toBe(false)
  expect(validSave(r)).toBe(true)
  advance(resumed, 180)
  expect(resumed).toEqual(r)
  while (r.status === 'running' && r.t < DURATION * 10) {
    if (r.tick % 300 === 0) expect(validSave(r)).toBe(true)
    tick(r)
    integrity(r)
  }
  expect(r.t).toBeGreaterThan(DURATION * 2)
  expect(r.status).toBe('ended')
  expect(r.reliability).toBe(0)
  expect(r.contractCount).toBeGreaterThan(1)
  expect(r.scoreHistory).toEqual([r.delivered * 10 + r.contractCount * 150])
})

it('Original shift saves resume with their contract and time limit intact', () => {
  const { endless, contractCount, cycle, ...legacy } = create('TIDE')
  expect(validSave(legacy as Run)).toBe(true)
  expect(legacy).toMatchObject({ endless, contractCount, cycle })
  expect(create('TIDE', true, true).endless).toBe(false)
})
