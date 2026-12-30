import { expect, it } from 'vitest'
import { firstLeg } from '../src/routing'
import {
  assign,
  commit,
  create,
  openStop,
  quote,
  retire,
  SPEED,
  tick,
  travelTime,
  validCurves,
  validSave,
} from '../src/sim'
import { length, path, type Curves } from '../src/tracks'

const AB = ['A', 'B']
const [a, b] = path('A', 'B', true)
const bend = { AB: [a, { x: 470, y: 580 }, b] }
const loop = { AB: [a, { x: 610, y: 560 }, { x: 455, y: 563 }, b] }
const live = () => create('LAKE', false, true, true, true)

it('rejects malformed samples and wrong endpoints before mutating the service or credits', () => {
  const r = live()
  const before = structuredClone(r)
  expect(validCurves(AB, true)).toBe(true)
  expect(validCurves(['B', 'A'], true, bend)).toBe(true)
  for (const curves of [
    null,
    [],
    { BA: [b, a] },
    { AB: [b, a] },
    { AB: [a] },
    { AB: [a, { x: NaN, y: 0 }, b] },
    { AB: [a, { x: 15, y: -10001 }, b] },
    { AB: [a, ...Array(127).fill(a), b] },
    { AD: path('A', 'D', true) },
  ]) {
    expect(validCurves(AB, true, curves as Curves)).toBe(false)
    expect(commit(r, 'A', AB, true, curves as Curves)).toBeTruthy()
    expect(r).toEqual(before)
  }
})

it('charges a crossing inside one drawn link, reuses it on reversal and saves permit history', () => {
  const r = live()
  const q = quote(r, 'A', AB, loop)
  expect(q.overpasses).toHaveLength(1)
  expect(q.overpasses[0]).toMatch(/^AB:AB@/)
  expect(q.cost).toBe(4)
  expect(commit(r, 'A', AB, false, loop)).toMatch(/overpass/i)
  expect(r.credits).toBe(24)
  expect(commit(r, 'A', AB, true, loop)).toBe('')
  expect(validSave(r)).toBe(true)
  expect(commit(r, 'A', ['B', 'A'])).toBe('')
  expect(r.services[0].curves).toEqual(loop)
  expect(r.credits).toBe(20)
  expect(commit(r, 'A', AB, false, {})).toBe('')
  expect(validSave(r)).toBe(true)
  expect(quote(r, 'A', AB, loop).cost).toBe(0)
})

it('permits a detour across a lake even when the straight alignment is dry', () => {
  const r = live()
  const curve = { AB: [a, { x: 294, y: 184 }, b] }
  expect(quote(r, 'A', AB).cost).toBe(0)
  expect(quote(r, 'A', AB, curve).cost).toBe(6)
  expect(commit(r, 'A', AB, false, curve)).toBe('')
  expect(r.purchasedBridgePairs).toEqual(['AB'])
  expect(validSave(r)).toBe(true)
  expect(commit(r, 'A', AB, false, {})).toBe('')
  expect(retire(r, 'A')).toBe('')
  expect(validSave(r)).toBe(true)
  expect(quote(r, 'A', AB, curve).cost).toBe(0)
})

it('moves at physical path speed and follows the previous curve until a removed platform rejoins', () => {
  const r = live()
  const draft = structuredClone(bend)
  expect(commit(r, 'A', AB, false, draft)).toBe('')
  draft.AB[1].x += 100
  expect(r.services[0].curves).toEqual(bend)
  expect(assign(r, 'A')).toBe('')
  for (let i = 0; i < 20; i++) tick(r)
  const t = r.trams[0]
  expect(t.progress).toBeCloseTo((0.7 * SPEED) / length(bend.AB))
  expect(travelTime('B', 'A', true, bend)).toBeCloseTo(length(bend.AB) / SPEED)
  expect(commit(r, 'A', ['A', 'D'])).toBe('')
  expect(t.curves).toEqual(bend)
  const resume = JSON.parse(JSON.stringify(r))
  expect(validSave(resume)).toBe(true)
  for (let i = 0; i < 50; i++) {
    tick(r)
    tick(resume)
  }
  expect(t.currentStopId).toBe('B')
  expect(t.targetStopId).toBe('A')
  expect(t.curves).toEqual(bend)
  expect(resume).toEqual(r)
  expect(validSave(r)).toBe(true)
  for (let i = 0; i < 60; i++) tick(r)
  expect(t.curves).toBeUndefined()
  expect(validSave(r)).toBe(true)
})

it('recomputes rider choices when a direct freehand trip takes longer than two short legs', () => {
  const r = create('TEST', true, false, false, true)
  openStop(r, 'D')
  commit(r, 'A', AB)
  commit(r, 'B', ['A', 'D', 'B'])
  assign(r, 'A')
  assign(r, 'B')
  expect(firstLeg(r, 'A', 'B')?.service).toBe('A')
  expect(commit(r, 'A', AB, false, { AB: [a, { x: 998, y: 35 }, b] })).toBe('')
  expect(firstLeg(r, 'A', 'B')?.service).toBe('B')
})
