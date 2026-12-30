import { describe, expect, it } from 'vitest'
import { activeCrossings } from '../src/crossings'
import { stops } from '../src/geo'
import { intersections, key, length, path, water, type Track } from '../src/tracks'

function stroke(id: string, ...samples: [number, number][]): Track {
  return { ids: [...id], curves: { [id]: samples.map(([x, y]) => ({ x, y })) } }
}

describe('physical tracks', () => {
  it('measures every bend and reverses without changing saved coordinates', () => {
    const { curves } = stroke('AB', [1, 2], [4, 6], [4, 12])
    const backward = path('B', 'A', true, curves)
    expect(key('B', 'A')).toBe('AB')
    expect(backward[0]).toEqual({ x: 4, y: 12 })
    expect(length(backward)).toBe(11)
    expect(path('A', 'B', true, curves)[0]).toEqual({ x: 1, y: 2 })
    expect(path('A', 'B', true)[0]).toEqual({ x: 456, y: 442 })
    expect(path('A', 'B', false)[0]).toEqual({ x: 145, y: 211 })
  })

  it('charges only for wet paths, including links detoured around or through Macon Lake', () => {
    expect(water('E', 'F', true)).toBe(true)
    const dry = stroke('EF', [793, 335], [524, 428], [290, 434], [294, 184])
    expect(water('F', 'E', true, dry.curves)).toBe(false)
    expect(water('A', 'B', true)).toBe(false)
    const wet = stroke('AB', [456, 442], [385, 335], [618, 487])
    expect(water('B', 'A', true, wet.curves)).toBe(true)
    const inlet = stroke('AB', [145, 211], [140, 90], [352, 288])
    expect(water('A', 'B', false, inlet.curves)).toBe(true)
  })

  it('retains every straight permit key for both cities', () => {
    const routes = stops.flatMap((a) => stops.filter((b) => b.id > a.id).map((b) => [a.id, b.id]))
    for (const macon of [true, false]) {
      expect(
        intersections(
          routes.map((ids) => ({ ids })),
          macon,
        ).map((m) => m.key),
      ).toEqual(activeCrossings(routes, macon))
    }
  })

  it('counts several crossings on one link and orients each deck along its top service', () => {
    const lower = stroke('AB', [0, 0], [30, 0])
    const upper = stroke('CD', [5, -5], [5, 5], [15, 5], [15, -5], [25, -5], [25, 5])
    const opposite = { ids: ['D', 'C'], curves: upper.curves }
    const hits = intersections([upper, lower, opposite], true)
    expect(hits.map((m) => m.key)).toEqual(['AB:CD@15,0', 'AB:CD@25,0', 'AB:CD@5,0'])
    expect(hits.every((m) => m.lanes === 2)).toBe(true)
    expect(hits[0].angle).toBeCloseTo(Math.PI / 2)
    expect(hits[2].angle).toBeCloseTo(-Math.PI / 2)
    expect(intersections([upper, lower], true).map((m) => m.key)).toEqual(hits.map((m) => m.key))
  })

  it('counts self-crossings within a link and away from a shared station', () => {
    const loop = stroke('AB', [-10, -10], [5, 5], [-10, 5], [5, -10])
    const hits = intersections([loop], true)
    expect(hits).toHaveLength(1)
    expect(hits[0].key).toBe('AB:AB@-2,-2')
    expect(hits[0].point).toEqual({ x: -2.5, y: -2.5 })
    const a = stroke('AB', [0, 0], [20, 0])
    const b = stroke('AC', [0, 0], [10, 10], [10, -10])
    expect(intersections([a, b], true).map((m) => m.key)).toEqual(['AB:AC@10,0'])
  })

  it('distinguishes a pass through a bend from a tangent or a coincident stretch', () => {
    const corner = stroke('AB', [0, 0], [10, 10], [20, 0])
    const through = stroke('CD', [10, 0], [10, 10], [14, 20])
    const tangent = stroke('CD', [0, 10], [20, 10])
    const overlap = stroke('AD', [0, 0], [10, 10], [10, 20])
    expect(intersections([corner, through], true).map((m) => m.key)).toEqual(['AB:CD@10,10'])
    expect(intersections([corner, tangent], true)).toEqual([])
    expect(intersections([corner, overlap], true)).toEqual([])
    expect(intersections([corner, corner], true)).toEqual([])
  })
})
