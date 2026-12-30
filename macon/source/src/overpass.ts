import { intersections, type Curves, type Point } from './tracks'
import type { Run } from './sim'

type Pen = CanvasRenderingContext2D
type Mark = { point: Point; angle: number; lanes: number; paid: boolean }

const ink = '#071723'
const cache = new WeakMap<Run, { revision: string; marks: Mark[] }>()

// The last track painted at an intersection is the elevated one. Keep its
// service pattern and the spacing of shared tracks visible through the deck.
function crossings(run: Run, draft: string[] | undefined, service: string, curves?: Curves) {
  const revision = [
    run.macon,
    run.networkRevision,
    draft && service,
    draft?.join(''),
    draft && JSON.stringify(curves),
    run.overpasses.length,
  ].join('/')
  const previous = cache.get(run)
  if (previous?.revision === revision) return previous.marks

  const paths = run.services
    .filter((s) => !s.retiring && !(draft && s.id === service))
    .map((s) => ({ ids: s.stopIds, curves: s.curves }))
  if (draft) paths.push({ ids: draft, curves })
  const marks = intersections(paths, run.macon).map((crossing) => ({
    ...crossing,
    paid: run.overpasses.includes(crossing.key),
  }))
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
  project: (point: Point) => Point,
  draft: string[] | undefined,
  service: string,
  size: number,
  curves?: Curves,
) {
  if (!run.noCrossings) return
  for (const { point, angle, paid, lanes } of crossings(run, draft, service, curves)) {
    const p = project(point)
    c.save()
    c.translate(p.x, p.y)
    if (paid) {
      c.rotate(angle)
      c.scale(size, size)
      deck(c, 3.5 + ((lanes - 1) * (6 + 3 / size)) / 2)
    } else {
      c.scale(Math.max(0.87, size), Math.max(0.87, size))
      warning(c)
    }
    c.restore()
  }
}
