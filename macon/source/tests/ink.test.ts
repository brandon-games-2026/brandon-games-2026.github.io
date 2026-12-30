import { expect, it } from 'vitest'
import { ink, reshape } from '../src/ink'
import { validCurves } from '../src/sim'
import { length, path } from '../src/tracks'
it('keeps freehand deviations, smooths small tremors and preserves station centers', () => {
  const [a, b] = path('A', 'B', true)
  const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  expect(ink('A', 'B', [{ ...midpoint, y: midpoint.y + 1 }], 1)).toEqual({})
  const arc = ink('B', 'A', [{ ...midpoint, y: midpoint.y + 60 }], 1)
  expect(arc.AB[0]).toEqual(a)
  expect(arc.AB.at(-1)).toEqual(b)
  expect(length(arc.AB)).toBeGreaterThan(length([a, b]) + 20)
  expect(validCurves(['B', 'A'], true, arc)).toBe(true)
  const long = ink(
    'A',
    'B',
    Array.from({ length: 2000 }, (_, i) => ({ x: 450 + i / 10, y: 440 + (i % 7) * 5 })),
    2,
  )
  expect(long.AB.length).toBeLessThanOrEqual(128)
  expect(validCurves(['A', 'B'], true, long)).toBe(true)
})
it('keeps neighboring curves through extension, reversal, straightening and stop removal', () => {
  const ab = ink('A', 'B', [{ x: 532, y: 521 }], 1),
    bd = ink('B', 'D', [{ x: 623, y: 334 }], 1)
  const joined = reshape([...'ABD'], ab, [...'BD'], bd)
  expect(joined).toEqual({ ...ab, ...bd })
  expect(reshape([...'DBA'], joined)).toEqual(joined)
  expect(reshape([...'ABD'], joined, [...'BA'], {})).toEqual(bd)
  expect(reshape([...'AD'], joined)).toEqual({})
})
