import { expect, it } from 'vitest'
import { activeCrossings, crossingKey, crossingPoint } from '../src/crossings'
import { maconStops } from '../src/macon'
import { stops } from '../src/geo'
import { assign, commit, create, migrateRun, quote, retire, tick, validSave, type Run } from '../src/sim'

function fixture() {
  const r = create('PILOT', false, false, true)
  for (let i = 0; i < 450; i++) tick(r)
  return r
}

it('detects only proper crossings, independently checked on all 4,095 pairs of links', () => {
  const links = stops.flatMap((a) => stops.filter((b) => a.id < b.id).map((b) => [a, b]))
  type Point = { x: number; y: number }
  const area = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  let total = 0
  for (let i = 0; i < links.length; i++) {
    const [a, b] = links[i]
    for (let j = 0; j < i; j++) {
      const [c, d] = links[j]
      const intersects = area(a, b, c) * area(a, b, d) < 0 && area(c, d, a) * area(c, d, b) < 0
      const key = crossingKey(a.id, b.id, c.id, d.id)
      expect(Boolean(key)).toBe(intersects)
      if (!intersects) continue
      total++
      expect(crossingKey(d.id, c.id, b.id, a.id)).toBe(key)
      const p = crossingPoint(key)
      expect(area(a, b, p)).toBeCloseTo(0, 8)
      expect(area(c, d, p)).toBeCloseTo(0, 8)
    }
  }
  expect(total).toBe(752)
  expect(
    activeCrossings([
      ['A', 'E'],
      ['E', 'A'],
      ['D', 'B'],
      ['B', 'D'],
    ]),
  ).toEqual(['AE:BD'])
})

it('charges a single crossing only on approval and preserves both free trams', () => {
  const r = fixture()
  expect(commit(r, 'A', ['A', 'E'])).toBe('')
  expect(assign(r, 'A')).toBe('')
  const before = structuredClone(r)
  expect(quote(r, 'B', ['B', 'D'])).toEqual({ cost: 16, overpasses: ['AE:BD'], error: '' })
  expect(commit(r, 'B', ['B', 'D'])).toMatch(/overpass/i)
  expect(r).toEqual(before)
  expect(commit(r, 'B', ['B', 'D'], true)).toBe('')
  expect(assign(r, 'B')).toBe('')
  expect(r.credits).toBe(8)
  expect(r.overpasses).toEqual(['AE:BD'])
  expect(r.freeTramIds).toEqual([])
  expect(validSave(r)).toBe(true)
})

it('replaces the former route, ignores shared stops and reuses permits after edits or deletion', () => {
  const r = fixture()
  expect(commit(r, 'A', ['A', 'E'])).toBe('')
  expect(quote(r, 'A', ['B', 'D']).cost).toBe(0)
  expect(quote(r, 'B', ['E', 'A', 'B']).cost).toBe(12)
  expect(commit(r, 'A', [...'AEBD'])).toBeTruthy()
  expect(commit(r, 'A', [...'AEBD'], true)).toBe('')
  expect(commit(r, 'A', [...'DBEA'])).toBe('')
  expect(commit(r, 'A', [...'DEA'])).toBe('')
  expect(retire(r, 'A')).toBe('')
  expect(validSave(r)).toBe(true)
  expect(commit(r, 'C', [...'AEBD'])).toBe('')
  expect(r.credits).toBe(20)
  expect(r.overpasses).toEqual(['AE:BD'])
})

it('quotes a water bridge and three overpasses together with all-or-nothing payment', () => {
  const r = fixture()
  for (let i = 0; i < 900; i++) tick(r)
  r.credits = 17
  const before = structuredClone(r)
  const route = [...'AEBDF']
  const estimate = quote(r, 'A', route)
  expect(estimate.overpasses).toEqual(['AE:BD', 'AE:DF', 'BE:DF'])
  expect(estimate.cost).toBe(18)
  expect(commit(r, 'A', route, true)).toMatch(/credit/i)
  expect(r).toEqual(before)
  r.credits++
  expect(commit(r, 'A', route, true)).toBe('')
  expect(r.credits).toBe(0)
  expect(r.purchasedBridgePairs).toEqual(['DF'])
  expect(validSave(r)).toBe(true)
})

it('migrates previous games, keeps regular play unrestricted and validates every permit', () => {
  const regular = create('PILOT', false, true)
  for (let i = 0; i < 450; i++) tick(regular)
  expect(commit(regular, 'A', [...'AEBD'])).toBe('')
  expect(regular.credits).toBe(24)
  expect(regular.freeTramIds).toEqual(['T1'])
  const { noCrossings, overpasses, ...older } = regular
  expect(validSave(older as Run)).toBe(true)
  expect(older).toMatchObject({ noCrossings, overpasses })
  expect(create('PILOT', true, false, true).noCrossings).toBe(false)
  const r = fixture()
  expect(commit(r, 'A', [...'AEBD'], true)).toBe('')
  expect(validSave(JSON.parse(JSON.stringify(r)))).toBe(true)
  for (const keys of [[], ['AE:BD', 'AE:BD'], ['AE:BD', 'AE:AB'], ['BD:AE'], ['AE:BD', 'AE:DF']]) {
    expect(validSave({ ...r, overpasses: keys })).toBe(false)
  }
  expect(validSave({ ...r, noCrossings: false })).toBe(false)
})

it('finishes a full No Crossings shift without buying a single overpass', () => {
  const r = create('TIDE', false, false, true)
  const path = [...'IHBAJDKLEFNGCM']
  expect(commit(r, 'A', [...'BAD'])).toBe('')
  expect(assign(r, 'A')).toBe('')
  expect(assign(r, 'A')).toBe('')
  while (r.status === 'running') {
    if (r.stops.length > r.services[0].stopIds.length) {
      const route = path.filter((id) => r.stops.some((s) => s.id === id))
      expect(commit(r, 'A', route)).toBe('')
    }
    if (r.tick % 100 === 0 && r.credits >= 16 && r.trams.length < 8) assign(r, 'A')
    tick(r)
  }
  expect(r.reliability).toBeGreaterThan(0)
  expect(r.stops).toHaveLength(14)
  expect(r.contractState.complete).toBe(true)
  expect(r.overpasses).toEqual([])
})

it('upgrades timed and endless saves without charging for existing tracks or resetting progress', () => {
  for (const endless of [false, true]) {
    const r = create('PILOT', false, endless)
    for (let i = 0; i < 450; i++) tick(r)
    expect(commit(r, 'A', [...'AEBD'])).toBe('')
    expect(assign(r, 'A')).toBe('')
    for (let i = 0; i < 36; i++) tick(r)
    expect(validSave(r)).toBe(true)
    const before = structuredClone(r)
    migrateRun(r)
    expect(r).toEqual({
      ...before,
      macon: true,
      stops: before.stops.map((s) => ({ ...s, ...maconStops.find((m) => m.id === s.id) })),
      contractState: { ...before.contractState, label: 'Deliver 30 riders to East Briggs' },
      noCrossings: true,
      endless: true,
      overpasses: ['AE:BD'],
      freeTramIds: ['T2'],
    })
    expect(validSave(r)).toBe(true)
    const after = structuredClone(r)
    migrateRun(r)
    expect(r).toEqual(after)
    expect(retire(r, 'A')).toBe('')
    expect(validSave(r)).toBe(true)
    for (let i = 0; i < 70; i++) tick(r)
    expect(r.trams).toHaveLength(0)
    expect(validSave(r)).toBe(true)
    expect(commit(r, 'A', [...'DBEA'])).toBe('')
    expect(r.credits).toBe(after.credits)
  }
})

it('migrates a partially retired fleet without granting a duplicate tram', () => {
  const r = create('FERRY')
  expect(commit(r, 'A', ['A', 'B'])).toBe('')
  expect(assign(r, 'A')).toBe('')
  expect(assign(r, 'A')).toBe('')
  for (let i = 0; i < 12; i++) tick(r)
  expect(retire(r, 'A')).toBe('')
  tick(r)
  expect(r.trams).toHaveLength(1)
  expect(r.freeTramIds).toEqual(['T1'])
  expect(validSave(r)).toBe(true)
  migrateRun(r)
  expect(r.freeTramIds).toEqual(['T1'])
  expect(validSave(r)).toBe(true)
})
