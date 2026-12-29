import { expect, it } from 'vitest'
import { maconStops, maconCrosses } from '../src/macon'
import { activeCrossings, crossingKey, crossingPoint } from '../src/crossings'
import {
  assign,
  commit,
  create,
  openStop,
  quote,
  SPEED,
  tick,
  upgrade,
  travelTime,
  validSave,
  type Run,
} from '../src/sim'

it('restores existing Havenport games and saves Macon with the correct contract and stations', () => {
  const { macon, ...old } = create('LEGACY', false, true, true)
  expect(validSave(old as Run)).toBe(true)
  expect(old).toMatchObject({ macon })
  const r = create('RAIL', false, true, true, true)
  expect(r.contractState.label).toBe('Deliver 30 riders to ' + maconStops.find((s) => s.id === 'E')!.name)
  expect(r.contractState.label).not.toEqual(old.contractState.label)
  for (const s of r.stops) expect(s).toMatchObject(maconStops.find((m) => m.id === s.id)!)
  expect(validSave(JSON.parse(JSON.stringify(r)))).toBe(true)
  expect(validSave({ ...r, macon: false })).toBe(false)
  expect(validSave({ ...r, macon: null } as unknown as Run)).toBe(false)
})

it('Macon tram position and all 91 link costs use the local station coordinates and shoreline', () => {
  const r = create('RAIL', false, false, false, true)
  for (const id of r.openings.splice(0)) openStop(r, id)
  for (const a of maconStops) {
    for (const b of maconStops) {
      if (a.id >= b.id) continue
      const seconds = Math.hypot(a.x - b.x, a.y - b.y) / SPEED
      expect(travelTime(a.id, b.id, true)).toBeCloseTo(seconds)
      expect(quote(r, 'A', [a.id, b.id]).cost).toBe(maconCrosses(a.id, b.id) ? 6 : 0)
    }
  }
  const practice = create('RAIL', true, false, false, true)
  expect(commit(practice, 'A', ['A', 'B'])).toBe('')
  expect(assign(practice, 'A')).toBe('')
  for (let i = 0; i < 13; i++) tick(practice)
  expect(practice.trams[0].progress).toBeCloseTo(0.1 / travelTime('A', 'B', true))
  expect(r.stops).toHaveLength(14)
})

it('Macon overpasses use the map shown, including positions and exact shared ends', () => {
  const links = maconStops.flatMap((a) => maconStops.filter((b) => a.id < b.id).map((b) => [a, b]))
  type Point = { x: number; y: number }
  const area = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const expected: string[] = []
  for (let i = 0; i < links.length; i++) {
    const [a, b] = links[i]
    for (let j = 0; j < i; j++) {
      const [c, d] = links[j]
      const proper = area(a, b, c) * area(a, b, d) < 0 && area(c, d, a) * area(c, d, b) < 0
      const key = crossingKey(a.id, b.id, c.id, d.id, true)
      expect(Boolean(key)).toBe(proper)
      if (!proper) continue
      expected.push(key)
      const point = crossingPoint(key, true)
      expect(area(a, b, point)).toBeCloseTo(0, 8)
      expect(area(c, d, point)).toBeCloseTo(0, 8)
    }
  }
  const paths = links.map(([a, b]) => [a.id, b.id])
  expect(activeCrossings(paths, true)).toEqual(expected.sort())
  expect(activeCrossings(paths)).not.toEqual(expected)
})

it('endless Macon can finish its first contract without any overpasses', () => {
  const r = create('MACON', false, true, true, true)
  const path = [...'IFJNKLABDHMECG']
  expect(commit(r, 'A', [...'ABD'])).toBe('')
  expect(assign(r, 'A')).toBe('')
  expect(assign(r, 'A')).toBe('')
  while (r.status === 'running' && r.cycle === 1) {
    if (r.stops.length > r.services[0].stopIds.length) {
      const route = path.filter((id) => r.stops.some((s) => s.id === id))
      expect(commit(r, 'A', route), route.join('')).toBe('')
    }
    if (r.tick % 100 === 0 && r.credits >= 16) {
      if (r.services[0].capacity < 16) upgrade(r, 'A')
      else if (r.trams.length < 8) assign(r, 'A')
    }
    tick(r)
  }
  expect(r.cycle).toBe(2)
  expect(r.contractCount).toBe(1)
  expect(r.contractState.label).toContain(maconStops.find((s) => s.id === 'F')!.name)
  expect(r.stops).toHaveLength(14)
  expect(r.overpasses).toEqual([])
  expect(validSave(r)).toBe(true)
})
