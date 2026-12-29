import { stops } from './geo'
import { maconStops } from './macon'

function edge(a: string, b: string) {
  return a < b ? a + b : b + a
}

// A permit belongs to a pair of physical links. Reversing a service, moving
// its stops to another service or sharing track never changes this key.
function pair(a: string, b: string) {
  return a < b ? a + ':' + b : b + ':' + a
}

// Fixed stop positions let the editor, renderer and simulation share one
// lookup. Only strictly interior intersections count. Check the signed
// numerators before division to exclude collinear links and shared ends.
function build(stations: readonly { id: string; x: number; y: number }[]) {
  const intersections = new Map<string, { x: number; y: number }>()
  const links = stations.flatMap((a) => stations.filter((b) => a.id < b.id).map((b) => ({ a, b })))
  for (let i = 0; i < links.length; i++) {
    const { a, b } = links[i]
    const ux = b.x - a.x,
      uy = b.y - a.y
    for (let j = 0; j < i; j++) {
      const { a: c, b: d } = links[j]
      if (a === c || a === d || b === c || b === d) continue
      const vx = d.x - c.x,
        vy = d.y - c.y
      const dx = c.x - a.x,
        dy = c.y - a.y
      const det = ux * vy - uy * vx
      const t = dx * vy - dy * vx,
        s = dx * uy - dy * ux
      if (!(det > 0 ? 0 < t && t < det && 0 < s && s < det : det < t && t < 0 && det < s && s < 0))
        continue
      intersections.set(pair(a.id + b.id, c.id + d.id), {
        x: a.x + (ux * t) / det,
        y: a.y + (uy * t) / det,
      })
    }
  }
  return intersections
}

const harborIntersections = build(stops)
const maconIntersections = build(maconStops)
function geometry(macon: boolean) {
  return macon ? maconIntersections : harborIntersections
}

export function crossingKey(a: string, b: string, c: string, d: string, macon = false) {
  const key = pair(edge(a, b), edge(c, d))
  return geometry(macon).has(key) ? key : ''
}

export function crossingPoint(key: string, macon = false) {
  return geometry(macon).get(key)!
}

export function activeCrossings(paths: string[][], macon = false): string[] {
  const intersections = geometry(macon)
  const edges = new Set<string>()
  for (const ids of paths) {
    for (let i = 1; i < ids.length; i++) edges.add(edge(ids[i - 1], ids[i]))
  }
  const result: string[] = []
  for (const a of edges) {
    for (const b of edges) {
      if (a >= b) continue
      const key = pair(a, b)
      if (intersections.has(key)) result.push(key)
    }
  }
  return result.sort()
}
