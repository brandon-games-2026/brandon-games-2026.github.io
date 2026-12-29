import { activeCrossings, crossingPoint } from './crossings'
import type { Run } from './sim'

type Point = { x: number; y: number }
type Pen = CanvasRenderingContext2D
type Mark = { edge: string; lanes: number; fraction: number; paid: boolean }

const ink = '#071723'
const cache = new WeakMap<Run, { revision: string; marks: Mark[] }>()

// The last track painted at an intersection is the elevated one. Keep its
// service pattern and the spacing of shared tracks visible through the deck.
function crossings(run: Run, draft: string[] | undefined, service: string) {
  const revision = [
    run.macon,
    run.networkRevision,
    draft && service,
    draft?.join(''),
    run.overpasses.length,
  ].join('/')
  const previous = cache.get(run)
  if (previous?.revision === revision) return previous.marks

  const paths = run.services
    .filter((s) => !s.retiring && !(draft && s.id === service))
    .map((s) => s.stopIds)
  if (draft) paths.push(draft)
  const order = new Map<string, number>()
  const lanes = new Map<string, number>()
  let index = 0
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      const edge = a < b ? a + b : b + a
      order.set(edge, ++index)
      lanes.set(edge, (lanes.get(edge) || 0) + 1)
    }
  }

  const survey = new Map(run.stops.map((stop) => [stop.id, stop]))
  const marks = activeCrossings(paths, run.macon).map((key) => {
    const [one, two] = key.split(':')
    const edge = order.get(one)! > order.get(two)! ? one : two
    const a = survey.get(edge[0])!
    const b = survey.get(edge[1])!
    const hit = crossingPoint(key, run.macon)
    const axis = Math.abs(a.x - b.x) > Math.abs(a.y - b.y) ? 'x' : 'y'
    const fraction = (hit[axis] - a[axis]) / (b[axis] - a[axis])
    return { edge, fraction, lanes: lanes.get(edge)!, paid: run.overpasses.includes(key) }
  })
  // A warning takes precedence if two crossings are very close.
  marks.sort((a, b) => Number(b.paid) - Number(a.paid))
  cache.set(run, { revision, marks })
  return marks
}

function warning(c: Pen) {
  c.save()
  c.rotate(Math.PI / 4)
  c.beginPath()
  c.roundRect(-10, -10, 20, 20, 3)
  c.lineWidth = 5
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = '#fac567'
  c.fill()
  c.lineWidth = 1.3
  c.strokeStyle = '#fff0cb'
  c.stroke()
  c.restore()

  c.fillStyle = ink
  c.beginPath()
  c.roundRect(-1.6, -7, 3.2, 9, 1.5)
  c.fill()
  c.beginPath()
  c.arc(0, 5.5, 1.8, 0, Math.PI * 2)
  c.fill()
}

function deck(c: Pen, halfWidth: number) {
  for (const side of [-1, 1]) {
    c.save()
    c.scale(1, side)
    c.translate(0, halfWidth)
    c.fillStyle = ink
    c.fillRect(-14, 0, 28, 7)
    c.fillStyle = '#8cabb6'
    c.fillRect(-12, 2, 24, 2)
    c.fillStyle = '#ebfbff'
    c.fillRect(-12, 2, 24, 1)
    for (const end of [-12, 9]) {
      c.fillStyle = '#fac567'
      c.fillRect(end, 1, 3, 5)
    }
    c.restore()
  }
}

export function drawOverpasses(
  c: Pen,
  run: Run,
  points: Record<string, Point>,
  draft: string[] | undefined,
  service: string,
  size: number,
) {
  if (!run.noCrossings) return
  for (const { edge, fraction, paid, lanes } of crossings(run, draft, service)) {
    const a = points[edge[0]]
    const b = points[edge[1]]
    if (!a || !b) continue
    const dx = b.x - a.x
    const dy = b.y - a.y
    c.save()
    c.translate(a.x + dx * fraction, a.y + dy * fraction)
    if (paid) {
      c.rotate(Math.atan2(dy, dx))
      c.scale(size, size)
      deck(c, 3.5 + ((lanes - 1) * (6 + 3 / size)) / 2)
    } else {
      c.scale(Math.max(0.87, size), Math.max(0.87, size))
      warning(c)
    }
    c.restore()
  }
}
