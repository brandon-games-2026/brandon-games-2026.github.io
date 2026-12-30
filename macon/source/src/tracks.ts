import { crosses, stops, water as harbor } from './geo'
import { maconCrosses, maconStops } from './macon'
import { lakes } from './macon-data'

export type Point = { x: number; y: number }
export type Curves = Record<string, Point[]>
export type Track = { ids: string[]; curves?: Curves }
type Crossing = { key: string; point: Point; angle: number; lanes: number }

const stations = [stops, maconStops].map((list) => new Map(list.map(({ id, x, y }) => [id, { x, y }])))

export function key(a: string, b: string) {
  return a < b ? a + b : b + a
}

// Curves always live in alphabetical order in a save, independent of travel direction.
export function path(a: string, b: string, macon: boolean, curves?: Curves): Point[] {
  const line = curves?.[key(a, b)]
  if (line && line.length >= 2) return a < b ? line.slice() : line.slice().reverse()
  const map = stations[Number(macon)]
  const start = map.get(a),
    end = map.get(b)
  return start && end ? [{ ...start }, { ...end }] : []
}

export function length(points: Point[]) {
  let sum = 0
  for (let i = 1; i < points.length; i++) {
    sum += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return sum
}

function segment(a: Point, b: Point) {
  return {
    a,
    b,
    dx: b.x - a.x,
    dy: b.y - a.y,
    left: Math.min(a.x, b.x),
    right: Math.max(a.x, b.x),
    top: Math.min(a.y, b.y),
    bottom: Math.max(a.y, b.y),
  }
}
type Segment = ReturnType<typeof segment>

function overlaps(a: Segment, b: Segment) {
  return a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom
}

function shoreline(ring: [number, number][]) {
  const points = ring.map(([x, y]) => ({ x, y }))
  const sides = points.map((p, i) => segment(p, points[(i + 1) % points.length]))
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y)
  const bounds = segment(
    { x: Math.min(...xs), y: Math.min(...ys) },
    { x: Math.max(...xs), y: Math.max(...ys) },
  )
  return { bounds, sides }
}
const coasts = [[shoreline(harbor)], lakes.map(shoreline)]

function submerged(x: number, y: number, sides: Segment[]) {
  let inside = false
  for (const { a, b, dx, dy, left, right, top, bottom } of sides) {
    if (y < top || y > bottom || x > right) continue
    if (x >= left && Math.abs((x - a.x) * dy - (y - a.y) * dx) < 1e-8) return false
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) * dx) / dy) inside = !inside
  }
  return inside
}

export function water(a: string, b: string, macon: boolean, curves?: Curves) {
  const points = curves?.[key(a, b)]
  if (!points || points.length <= 2) return (macon ? maconCrosses : crosses)(a, b)
  for (let i = 1; i < points.length; i++) {
    const line = segment(points[i - 1], points[i])
    if (!line.dx && !line.dy) continue
    for (const { sides, bounds } of coasts[Number(macon)]) {
      if (!overlaps(line, bounds)) continue
      let cuts: number[] | undefined
      for (const bank of sides) {
        if (!overlaps(line, bank)) continue
        const det = line.dx * bank.dy - line.dy * bank.dx
        if (!det) continue
        const dx = bank.a.x - line.a.x,
          dy = bank.a.y - line.a.y
        const t = (dx * bank.dy - dy * bank.dx) / det
        const u = (dx * line.dy - dy * line.dx) / det
        if (t < 0 || t > 1 || u < 0 || u > 1) continue
        if (t > 0 && t < 1 && u > 0 && u < 1) return true
        // A vertex can touch a shore and turn back. Test intervals between
        // such touches to distinguish a tangent from a real crossing.
        cuts ??= [0, 1]
        cuts.push(t)
      }
      if (cuts) {
        cuts.sort((x, y) => x - y)
        for (let j = 1; j < cuts.length; j++) {
          if (cuts[j] === cuts[j - 1]) continue
          const t = (cuts[j] + cuts[j - 1]) / 2
          if (submerged(line.a.x + t * line.dx, line.a.y + t * line.dy, sides)) return true
        }
      }
    }
  }
  return false
}

// Eliminate repeated samples and redundant points along straight stretches
// so identical physical links can share a permit even at different sample rates.
function simplify(points: Point[]) {
  const result: Point[] = []
  for (const p of points) {
    const b = result.at(-1),
      a = result.at(-2)
    if (b && b.x === p.x && b.y === p.y) continue
    if (a && b) {
      const ux = b.x - a.x,
        uy = b.y - a.y
      const vx = p.x - b.x,
        vy = p.y - b.y
      if (Math.abs(ux * vy - uy * vx) < 1e-8 && ux * vx + uy * vy > 0) result.pop()
    }
    result.push(p)
  }
  return result
}

function links(tracks: Track[], macon: boolean) {
  const unique = new Map<string, { id: string; lanes: number; pieces: Segment[] }>()
  for (const { ids, curves } of tracks) {
    for (let i = 1; i < ids.length; i++) {
      const a = ids[i - 1],
        b = ids[i]
      if (a === b) continue
      const id = key(a, b)
      const points = simplify(path(id[0], id[1], macon, curves))
      if (points.length < 2) continue
      const shape = id + points.map((p) => p.x + ',' + p.y).join(';')
      const lanes = (unique.get(shape)?.lanes || 0) + 1
      if (a > b) points.reverse()
      const pieces = points.slice(1).map((p, j) => segment(points[j], p))
      // Reinsert so the last painted track is the one on the raised deck.
      unique.delete(shape)
      unique.set(shape, { id, lanes, pieces })
    }
  }
  return Array.from(unique.values())
}

const epsilon = 1e-9
// At an interior bend, crossing arms must alternate around the junction.
// Touching corners or branching off a coincident stretch need no overpass.
function crossesAtBend(a: Segment, beforeA: Segment, b: Segment, beforeB: Segment) {
  const rays = [a, beforeA, b, beforeB]
    .map(({ dx, dy }, i) => ({
      track: i < 2 ? 0 : 1,
      angle: i % 2 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx),
    }))
    .sort((p, q) => p.angle - q.angle)
  return rays.every((p, i) => {
    const q = rays[(i + 1) % 4]
    const gap = (q.angle - p.angle + Math.PI * 2) % (Math.PI * 2)
    return q.track !== p.track && gap > epsilon
  })
}

function hit(first: Segment[], i: number, second: Segment[], j: number) {
  const a = first[i],
    b = second[j]
  if (!overlaps(a, b)) return
  const det = a.dx * b.dy - a.dy * b.dx
  if (Math.abs(det) < epsilon) return
  const dx = b.a.x - a.a.x,
    dy = b.a.y - a.a.y
  const t = (dx * b.dy - dy * b.dx) / det
  const u = (dx * a.dy - dy * a.dx) / det
  // Each piece owns its starting bend only. Exclude both station endpoints.
  if (t < -epsilon || u < -epsilon || t >= 1 - epsilon || u >= 1 - epsilon) return
  if (t <= epsilon || u <= epsilon) {
    if ((t <= epsilon && !i) || (u <= epsilon && !j)) return
    if (!crossesAtBend(a, t <= epsilon ? first[i - 1] : a, b, u <= epsilon ? second[j - 1] : b)) return
  }
  return { x: a.a.x + a.dx * t, y: a.a.y + a.dy * t }
}

export function intersections(tracks: Track[], macon: boolean): Crossing[] {
  const all = links(tracks, macon)
  const result = new Map<string, Crossing>()
  for (let top = 0; top < all.length; top++) {
    const b = all[top]
    for (let lower = 0; lower <= top; lower++) {
      const a = all[lower]
      const pair = a.id < b.id ? a.id + ':' + b.id : b.id + ':' + a.id
      const straight = a.pieces.length === 1 && b.pieces.length === 1
      for (let j = 0; j < b.pieces.length; j++) {
        const limit = lower === top ? j - 1 : a.pieces.length
        for (let i = 0; i < limit; i++) {
          const point = hit(a.pieces, i, b.pieces, j)
          if (!point) continue
          // Quantize only permit identity. The deck stays at the true crossing.
          const key = straight
            ? pair
            : pair + '@' + Math.round(point.x + epsilon) + ',' + Math.round(point.y + epsilon)
          const { dx, dy } = b.pieces[j]
          result.set(key, { key, point, angle: Math.atan2(dy, dx), lanes: b.lanes })
        }
      }
    }
  }
  return Array.from(result.values()).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}
