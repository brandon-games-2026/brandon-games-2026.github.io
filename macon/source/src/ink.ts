import { maconStops } from './macon'
import { key, type Curves, type Point } from './tracks'

const stops = new Map(maconStops.map(({ id, x, y }) => [id, { x, y }]))
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const mix = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

// Keep the most visible bends first, so a slow finger and a quick mouse
// produce comparable geometry and a long stroke has a bounded save size.
function simplify(samples: Point[], tolerance: number) {
  const bends = new Set([0, samples.length - 1])
  const pending: { start: number; end: number; index: number; error: number }[] = []
  function measure(start: number, end: number) {
    const a = samples[start],
      b = samples[end],
      dx = b.x - a.x,
      dy = b.y - a.y
    let error = tolerance,
      index = -1
    for (let i = start + 1; i < end; i++) {
      const p = samples[i]
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)
      const delta = dist(p, mix(a, b, Math.min(1, Math.max(0, t))))
      if (delta > error) {
        error = delta
        index = i
      }
    }
    if (index >= 0) pending.push({ start, end, index, error })
  }
  measure(0, samples.length - 1)
  while (pending.length && bends.size < 32) {
    pending.sort((a, b) => a.error - b.error)
    const { start, end, index } = pending.pop()!
    bends.add(index)
    measure(start, index)
    measure(index, end)
  }
  return [...bends].sort((a, b) => a - b).map((i) => samples[i])
}

// Trim touches inside a station and soften corners locally. Endpoints always
// stay at the exact stop centers, regardless of travel direction or zoom.
export function ink(a: string, b: string, raw: Point[], scale: number): Curves {
  const first = stops.get(a)!,
    last = stops.get(b)!
  if (!first || !last || a === b || !(scale > 0)) return {}
  const radius = Math.min(18 / scale, dist(first, last) * 0.23)
  let from = 0,
    to = raw.length
  while (from < to && dist(first, raw[from]) <= radius) from++
  while (to > from && dist(last, raw[to - 1]) <= radius) to--
  const samples = [first]
  for (let i = from; i < to; i++) {
    const p = raw[i]
    if (dist(samples.at(-1)!, p) * scale >= 1.5 && Math.abs(p.x) < 10000 && Math.abs(p.y) < 10000)
      samples.push(p)
  }
  samples.push(last)
  const spine = simplify(samples, 2.3 / scale)
  if (spine.length === 2) return {}
  const points: Point[] = [first]
  for (let i = 1; i < spine.length - 1; i++) {
    const p = spine[i],
      prev = spine[i - 1],
      next = spine[i + 1]
    const r = Math.min(8 / scale, dist(p, prev) * 0.34, dist(p, next) * 0.34)
    const u = mix(p, prev, r / dist(p, prev)),
      v = mix(p, next, r / dist(p, next))
    for (const t of [0, 1 / 3, 2 / 3, 1]) {
      const q = mix(mix(u, p, t), mix(p, v, t), t)
      if (dist(points.at(-1)!, q) > 0.001) points.push(q)
    }
  }
  points.push(last)
  return { [key(a, b)]: a < b ? points : points.reverse() }
}

// Only the drawn links change. A straight redraw explicitly removes a bend.
export function reshape(
  ids: string[],
  curves: Curves,
  strokes: string[] = [],
  drawn: Curves = {},
): Curves {
  const replaced = new Set(strokes.slice(1).map((b, i) => key(strokes[i], b)))
  const result: Curves = {}
  for (let i = 1; i < ids.length; i++) {
    const k = key(ids[i - 1], ids[i]),
      link = replaced.has(k) ? drawn[k] : curves[k]
    if (link) result[k] = link
  }
  return result
}
