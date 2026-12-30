import { drawBase, drawDetails } from './map'
import { key, path, water, type Point, type Curves } from './tracks'
import { ink as shapeLink, reshape } from './ink'
import { drawOverpasses } from './overpass'
import { COLORS, travelTime, type Run } from './sim'

type Stroke = {
  pointer: number
  down: Point
  tip: Point
  moved: boolean
  ids: string[]
  raw: Point[]
  curves: Curves
}
type Stop = Run['stops'][number]
type View = {
  guidePair?: string
  allowed?: string
  draft?: string[]
  curves?: Curves
  insert?: number
  navigate?: boolean
  service: string
  highlight: string
  selected: string
  reduced: boolean
  alpha: number
  menu: boolean
}
type Ctx = CanvasRenderingContext2D
type Rect = Point & { w: number; h: number }
type Rail = {
  a: string
  b: string
  service: string
  color: string
  preview: boolean
  muted: boolean
  shape: string
  offsets: number[]
  vertices: Point[]
  bridge: boolean
}
const tau = Math.PI * 2
const ink = '#071723',
  paper = '#f4fcfb',
  cyan = '#5de1d4',
  gold = '#fac567',
  red = '#ff635c'
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const font = (size: number, weight = 800) => weight + ' ' + size + 'px Manrope, system-ui, sans-serif'

function rect(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  border?: string,
  width = 1,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
  if (border) {
    c.strokeStyle = border
    c.lineWidth = width
    c.stroke()
  }
}
function circle(c: Ctx, r: number, color: string, width: number, from = 0, to = tau) {
  c.beginPath()
  c.arc(0, 0, r, from, to)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function glow(c: Ctx, r: number, color: string) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(-r, -r, r * 2, r * 2)
}
// Two services share a corridor only when the full geometry matches.
const shapeIds = new WeakMap<Point[], string>()
function shapeId(a: string, b: string, curves?: Curves) {
  const id = key(a, b),
    points = curves?.[id]
  if (!points) return id
  if (!shapeIds.has(points)) shapeIds.set(points, id + JSON.stringify(points))
  return shapeIds.get(points)!
}

// Once a stroke snaps to a stop, its points are immutable. Reuse the
// shoreline check until that link is redrawn, even while moving the map.
const shoreCache = new WeakMap<Point[], boolean>()
function bridge(a: string, b: string, macon: boolean, curves?: Curves) {
  const line = curves?.[key(a, b)]
  if (!line) return water(a, b, macon)
  if (!shoreCache.has(line)) shoreCache.set(line, water(a, b, macon, curves))
  return shoreCache.get(line)!
}

function parallel(points: Point[], offset: number) {
  return points.map((p, i) => {
    const before = points[i - 1] || p,
      after = points[i + 1] || p
    const angle = Math.atan2(after.y - before.y, after.x - before.x)
    return { x: p.x - Math.sin(angle) * offset, y: p.y + Math.cos(angle) * offset }
  })
}

// Project once when the map or route changes. The center and two wheels
// can then sample a bend without measuring every segment three times.
function along({ vertices, offsets }: Rail, d: number) {
  let lo = 0,
    hi = vertices.length - 1
  if (d <= 0) return vertices[0]
  if (d >= offsets[hi]) return vertices[hi]
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (offsets[mid] <= d) lo = mid
    else hi = mid
  }
  const a = vertices[lo],
    b = vertices[hi]
  const t = (d - offsets[lo]) / (offsets[hi] - offsets[lo])
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

// A short, dotted gesture shows the next pair, never an actual track.
// Leave room for both station signs and stop drawing it under a finger.
function guide(c: Ctx, from: Point, to: Point, now: number, reduced: boolean, tint: string) {
  const span = distance(from, to) - 48
  if (span < 12) return
  c.save()
  c.translate(from.x, from.y)
  c.rotate(Math.atan2(to.y - from.y, to.x - from.x))
  c.translate(24, 0)
  c.lineCap = 'round'
  c.setLineDash([1, 9])
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(span, 0)
  c.lineWidth = 4
  c.strokeStyle = ink
  c.stroke()
  c.lineWidth = 2.5
  c.strokeStyle = paper
  c.stroke()
  c.setLineDash([])
  const phase = reduced ? 0.63 : Math.min(1, (now % 2.2) / 1.75)
  c.translate(4 + (span - 8) * phase, 0)
  c.beginPath()
  c.moveTo(-5, -6)
  c.lineTo(1, 0)
  c.lineTo(-5, 6)
  c.lineWidth = 7
  c.strokeStyle = ink
  c.stroke()
  c.lineWidth = 4
  c.strokeStyle = tint
  c.stroke()
  c.restore()
}

function rail(c: Ctx, line: Rail, width: number, clock: number, fresh: number) {
  const { vertices, color, preview, muted } = line
  c.save()
  c.globalAlpha = muted ? 0.34 : 1
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(vertices[0].x, vertices[0].y)
  for (let i = 1; i < vertices.length; i++) c.lineTo(vertices[i].x, vertices[i].y)
  function stroke(size: number, style: string) {
    c.lineWidth = size
    c.strokeStyle = style
    c.stroke()
  }
  if (line.bridge) {
    // Bridge deck with parallel parapets and regularly spaced piers.
    c.lineCap = 'butt'
    stroke(width + 12, ink)
    c.setLineDash([3, 10])
    stroke(width + 12, '#749aa9')
    c.setLineDash([])
    stroke(width + 8, '#b8d6d6')
    stroke(width + 6, '#234052')
    c.lineCap = 'round'
  }
  stroke(width + 5, ink + 'df')
  if (preview) {
    stroke(width, color + '30')
    c.setLineDash([9, 10])
    c.lineDashOffset = -(clock * 24) % 19
  } else {
    stroke(width + 7, color + '22')
    stroke(width + 2, color + '55')
  }
  stroke(width, color)
  stroke(width * 0.32, '#ffffff48')
  if (!preview && line.service !== 'A') {
    c.setLineDash(line.service === 'B' ? [6, 13] : line.service === 'C' ? [0.2, 9] : [2, 5, 2, 11])
    stroke(width * 0.45, '#08182477')
    c.setLineDash([])
  }
  if (fresh > 0 && !preview && !muted) {
    c.globalAlpha = fresh * 0.65
    stroke(width + 4, '#f3fffe')
  }
  c.restore()
}

// The loose end follows the pointer. It never becomes a link until the
// pointer visits another marker, so a detour can bypass intermediate stops.
function drawTail(c: Ctx, anchor: Point, stroke: Stroke, color: string, width: number) {
  const { raw, tip } = stroke
  if (distance(anchor, tip) < 22) return
  c.save()
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(anchor.x, anchor.y)
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i],
      next = raw[i + 1] || tip
    c.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2)
  }
  c.lineTo(tip.x, tip.y)
  c.lineWidth = width + 5
  c.strokeStyle = ink + 'aa'
  c.stroke()
  const beam = c.createLinearGradient(anchor.x, anchor.y, tip.x, tip.y)
  beam.addColorStop(0, color + '88')
  beam.addColorStop(0.85, color)
  beam.addColorStop(1, paper)
  c.lineWidth = width
  c.strokeStyle = beam
  c.stroke()
  c.translate(tip.x, tip.y)
  glow(c, 27, color + '99')
  circle(c, 9, color, 2)
  circle(c, 2, paper, 4)
  c.restore()
}

function tram(c: Ctx, x: number, y: number, angle: number, color: string, size: number, load: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  // Light fans and a narrow wake follow the cab, even on return trips.
  const light = c.createLinearGradient(12, 0, 47, 0)
  light.addColorStop(0, '#fffdddca')
  light.addColorStop(1, '#fffddd00')
  c.beginPath()
  c.moveTo(12, -4)
  c.lineTo(47, -13)
  c.lineTo(47, 13)
  c.lineTo(12, 4)
  c.fillStyle = light
  c.fill()
  const tail = c.createLinearGradient(-45, 0, -12, 0)
  tail.addColorStop(0, color + '00')
  tail.addColorStop(1, '#ffffffbb')
  c.fillStyle = tail
  c.fillRect(-45, -2, 34, 4)
  glow(c, 26, color + '94')
  rect(c, -16, -8, 32, 16, 6, ink, ink, 2)
  rect(c, -15, -7, 30, 14, 5, color, paper, 1.5)
  rect(c, -12, -4.7, 24, 9.4, 3, '#123145')
  for (let i = 0; i < 4; i++) {
    rect(c, -10 + i * 5.2, -3, 3.8, 6, 1, i / 4 < load ? paper : color + '8a')
  }
  for (const y of [-4, 4]) {
    rect(c, 13, y - 1.5, 3.5, 3, 1.5, '#fffbe5')
    rect(c, -16, y - 1, 2, 2, 1, '#ff9574')
  }
  c.restore()
}

function overlaps(p: Rect, q: Rect) {
  return p.x < q.x + q.w && p.y < q.y + q.h && p.x + p.w > q.x && p.y + p.h > q.y
}

// Prefer space outside track corridors. Label placement stays fixed as trams
// pass, and names cede space to station codes and queue counts at small zooms.
function layout(
  c: Ctx,
  stops: Stop[],
  points: Record<string, Point>,
  rails: Rail[],
  box: Rect,
  radius: number,
  size: number,
  menu: boolean,
) {
  const pad = radius + 9
  const taken = stops.map(({ id }) => ({
    x: points[id].x - pad,
    y: points[id].y - pad,
    w: 2 * pad + (menu ? 0 : 10),
    h: 2 * pad,
  }))
  if (!menu) taken.push({ x: box.w - 52, y: box.h - 52, w: 52, h: 52 })
  const segments = rails.flatMap(({ vertices }) =>
    vertices.slice(1).map((end, i) => {
      const start = vertices[i]
      return { start, end, angle: Math.atan2(end.y - start.y, end.x - start.x) }
    }),
  )
  const labels: Record<string, Point> = {}
  c.font = font(size)
  for (const { id, name } of stops) {
    const p = points[id],
      w = c.measureText(name).width + 8,
      h = size + 7
    let best = stops.length > 8 ? 10 : Infinity
    for (const [i, [dx, dy]] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ].entries()) {
      const x = Math.round(
        dx
          ? p.x + dx * (w / 2 + pad + 1 + (dx > 0 && !menu ? 10 : 0))
          : clamp(p.x, box.x + w / 2 + 1, box.x + box.w - w / 2 - 1),
      )
      const y = Math.round(p.y + dy * (h / 2 + pad + 1))
      const r = { x: x - w / 2, y: y - h / 2, w, h }
      if (
        r.x < box.x ||
        r.x + w > box.x + box.w ||
        r.y < box.y ||
        r.y + h > box.y + box.h ||
        taken.some((a) => overlaps(a, r))
      )
        continue
      let score = i
      for (const rail of segments) {
        const co = Math.cos(rail.angle),
          si = Math.sin(rail.angle)
        const margin = 9
        if (
          r.x > Math.max(rail.start.x, rail.end.x) + margin ||
          r.x + w < Math.min(rail.start.x, rail.end.x) - margin ||
          r.y > Math.max(rail.start.y, rail.end.y) + margin ||
          r.y + h < Math.min(rail.start.y, rail.end.y) - margin
        )
          continue
        const off = Math.abs((x - rail.start.x) * si - (y - rail.start.y) * co)
        if (off < (Math.abs(si) * w + Math.abs(co) * h) / 2 + margin) score += 10
      }
      if (score < best) {
        best = score
        labels[id] = { x, y }
      }
    }
    if (labels[id]) {
      const { x, y } = labels[id]
      taken.push({ x: x - w / 2, y: y - h / 2, w, h })
    }
  }
  return labels
}

export class Chart {
  points: Record<string, Point> = {}
  private canvas: HTMLCanvasElement
  private c: Ctx
  private w = 0
  private h = 0
  private scale = 1
  private minScale = 0.4
  private center: Point = { x: 500, y: 350 }
  private fit = true
  private menu = false
  private hover = ''
  private signature = ''
  private layoutKey = ''
  private labels: Record<string, Point> = {}
  private previous: Record<string, string> = {}
  private flash: Record<string, number> = {}
  private current?: Run
  private clock = 0
  private animateFit = false
  private ground = document.createElement('canvas')
  private groundKey = ''
  private networkKey = ''
  private projected: Rail[] = []
  private rails = document.createElement('canvas')
  private painted = false
  private fitRevision = ''
  private fitTarget = { x: 0, y: 0, scale: 1 }
  private pointKey = ''

  private navigate = false
  private allowed?: string
  private stroke?: Stroke
  private fingers = new Map<number, Point>()

  get drawing() {
    return !this.navigate && !!this.stroke?.ids.length
  }

  cancelGesture() {
    this.stroke = undefined
    this.fingers.clear()
    this.hover = ''
    this.canvas.style.cursor = this.navigate ? 'grab' : 'default'
  }

  constructor(
    canvas: HTMLCanvasElement,
    onStop: (id: string) => void,
    onDraw?: (ids: string[], curves: Curves) => void,
  ) {
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })!
    canvas.style.touchAction = 'none'
    canvas.style.setProperty('-webkit-touch-callout', 'none')
    for (const name of ['contextmenu', 'dragstart', 'selectstart'])
      canvas.addEventListener(name, (e) => e.preventDefault())
    const local = (e: MouseEvent) => {
      const { left, top } = canvas.getBoundingClientRect()
      return { x: e.clientX - left, y: e.clientY - top }
    }
    const fingers = this.fingers
    // Ignore a second contact even if it lands on the surrounding controls.
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.navigate && fingers.size && !fingers.has(e.pointerId)) this.cancelGesture()
      },
      true,
    )
    window.addEventListener('blur', () => this.cancelGesture())
    canvas.addEventListener('pointerdown', (e) => {
      if (this.menu || e.button !== 0 || (!this.navigate && !e.isPrimary)) return
      canvas.setPointerCapture(e.pointerId)
      const down = local(e)
      fingers.set(e.pointerId, down)
      const id = this.hit(down)
      this.stroke =
        fingers.size === 1
          ? {
              pointer: e.pointerId,
              down,
              tip: down,
              moved: false,
              ids: id ? [id] : [],
              raw: [],
              curves: {},
            }
          : undefined
      this.hover = id
    })
    const trace = (stroke: Stroke, event: PointerEvent, release = false) => {
      const tip = local(event)
      if (!stroke.moved && distance(stroke.down, tip) < 7) return
      stroke.moved = true
      if (!stroke.ids.length) return
      // A narrower capture radius in flight leaves a corridor between
      // neighbouring stations. The release gets a full 46px touch target.
      const id = this.hit(tip)
      const radius = event.pointerType === 'touch' ? 18 : 14
      const snap = id && (release || distance(tip, this.points[id]) <= radius)
      if (snap && !stroke.ids.includes(id) && (!this.allowed || this.allowed.includes(id))) {
        // Freeze a segment only when the stroke snaps to its destination.
        // The live view and commit both receive the same canonical path.
        const world = stroke.raw.map((p) => ({
          x: this.center.x + (p.x - this.w / 2) / this.scale,
          y: this.center.y + (p.y - this.h / 2) / this.scale,
        }))
        Object.assign(stroke.curves, shapeLink(stroke.ids.at(-1)!, id, world, this.scale))
        stroke.ids.push(id)
        stroke.raw = []
      } else if (snap && id === stroke.ids.at(-1)) {
        stroke.raw = []
      } else if (!stroke.raw.length || distance(stroke.raw.at(-1)!, tip) >= 2) {
        stroke.raw.push(tip)
        if (stroke.raw.length > 1500) stroke.raw = stroke.raw.filter((_, i) => i % 2 === 0)
      }
      this.hover = snap ? id : ''
      stroke.tip = snap && id === stroke.ids.at(-1) ? this.points[id] : tip
    }
    canvas.addEventListener('pointermove', (e) => {
      if (this.menu) return
      const now = local(e),
        prev = fingers.get(e.pointerId)
      if (!prev) {
        if (!fingers.size) {
          this.hover = this.hit(now)
          canvas.style.cursor = this.hover ? 'pointer' : this.navigate ? 'grab' : 'default'
        }
        return
      }
      const stroke = this.stroke
      if (!this.navigate) {
        if (!stroke || stroke.pointer !== e.pointerId) return
        // Use hardware samples rather than inferring stops from a straight
        // chord between events, which would lose deliberate bends.
        for (const sample of e.getCoalescedEvents?.() || []) trace(stroke, sample)
        trace(stroke, e)
        if (stroke.moved && stroke.ids.length) canvas.style.cursor = 'crosshair'
        return
      }
      if (stroke && !stroke.moved && distance(stroke.down, now) < 7) return
      if (stroke) stroke.moved = true
      fingers.set(e.pointerId, now)
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
      if (other) {
        this.zoom(distance(now, other) / Math.max(1, distance(prev, other)), other)
      } else {
        this.fit = false
        this.center.x -= (now.x - prev.x) / this.scale
        this.center.y -= (now.y - prev.y) / this.scale
        this.bounds()
      }
      this.hover = ''
      canvas.style.cursor = 'grabbing'
    })
    canvas.addEventListener('pointerup', (e) => {
      if (!fingers.delete(e.pointerId)) return
      const stroke = this.stroke
      this.stroke = undefined
      if (!stroke || stroke.pointer !== e.pointerId || this.menu) return
      if (!this.navigate) trace(stroke, e, true)
      canvas.style.cursor = this.navigate ? 'grab' : 'default'
      this.hover = ''
      const ids = stroke.ids
      if (!stroke.moved && ids.length && distance(local(e), stroke.down) < 10) onStop(ids[0])
      else if (!this.navigate && stroke.moved) onDraw?.(ids, stroke.curves)
    })
    canvas.addEventListener('pointerleave', () => {
      this.hover = ''
    })
    const cancel = (e: PointerEvent) => {
      if (fingers.has(e.pointerId)) this.cancelGesture()
    }
    canvas.addEventListener('lostpointercapture', cancel)
    canvas.addEventListener('pointercancel', cancel)
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.menu || !this.navigate || e.ctrlKey || e.metaKey) return
        e.preventDefault()
        this.zoom(e.deltaY > 0 ? 0.86 : 1 / 0.86, local(e))
      },
      { passive: false },
    )
  }

  // Match the editor's prepend, append and insert choices without editing
  // the saved draft. Only pointerup hands a complete stroke to the UI.
  private preview(run: Run, o: View) {
    if (!this.drawing || !this.stroke?.moved) return o
    const ids = this.stroke.ids,
      anchor = ids[0]
    const selected = run.services.find((s) => s.id === o.service && !s.retiring)
    const base = o.draft ?? selected?.stopIds ?? []
    const start = base.indexOf(anchor)
    const redraw =
      ids.length === 2 && start >= 0 && (base[start + 1] === ids[1] || base[start - 1] === ids[1])
    const extend =
      !o.draft &&
      selected &&
      (redraw || (ids.length === 1 && start >= 0) || base[0] === anchor || base.at(-1) === anchor)
    const path = o.draft ?? (extend ? base : [])
    const service =
      o.draft || extend
        ? o.service
        : Object.keys(COLORS).find((id) => !run.services.some((s) => s.id === id)) || ''
    const draft = path.slice()
    if (!redraw) {
      if (path.length && (o.insert ?? -1) < 0 && path[0] !== anchor && path.at(-1) !== anchor) return o
      if (ids.slice(1).some((id) => path.includes(id))) return o
      const additions = ids.filter((id) => !path.includes(id))
      if (o.insert !== undefined && o.insert >= 0) draft.splice(o.insert, 0, ...additions)
      else if (path.length > 1 && anchor === path[0]) draft.unshift(...additions.reverse())
      else draft.push(...additions)
    }
    const existing = o.draft ? o.curves : extend ? selected?.curves : undefined
    const curves = reshape(draft, existing ?? {}, ids, this.stroke.curves)
    return { ...o, draft, service, curves }
  }

  private hit(p: Point) {
    let min = 32,
      hit = ''
    for (const id of Object.keys(this.points)) {
      const q = this.points[id]
      const d = distance(q, p)
      if (Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) <= 23 && d < min) {
        hit = id
        min = d
      }
    }
    return hit
  }
  private bounds() {
    this.center.x = clamp(this.center.x, 0, 1000)
    this.center.y = clamp(this.center.y, 0, 700)
  }
  private restored?: { x: number; y: number; scale: number }
  camera() {
    return this.fit ? undefined : { ...this.center, scale: this.scale }
  }
  restore(camera?: { x: number; y: number; scale: number }) {
    if (camera && [camera.x, camera.y, camera.scale].every(Number.isFinite)) this.restored = camera
  }
  reset() {
    this.fit = true
    this.restored = undefined
  }
  zoom(factor: number, p: Point = { x: this.w / 2, y: this.h / 2 }) {
    const next = clamp(this.scale * factor, this.minScale, Math.max(this.minScale, 4))
    this.fit = false
    const change = 1 / this.scale - 1 / next
    this.center.x += (p.x - this.w / 2) * change
    this.center.y += (p.y - this.h / 2) * change
    this.scale = next
    this.bounds()
  }
  focus(id: string) {
    const p = this.points[id]
    if (p && (p.x < 22 || p.x > this.w - 22 || p.y < 22 || p.y > this.h - 22)) {
      this.center.x += (p.x - this.w / 2) / this.scale
      this.center.y += (p.y - this.h / 2) / this.scale
      this.fit = false
      this.bounds()
    }
  }

  draw(run: Run, o: View) {
    const canvas = this.canvas,
      c = this.c,
      w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || !run.stops.length) return
    if (this.current !== run || o.menu !== this.menu || !!o.navigate !== this.navigate) {
      this.navigate = !!o.navigate
      this.cancelGesture()
    }
    this.allowed = o.allowed
    o = this.preview(run, o)
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    const resized = this.w !== w || this.h !== h
    this.w = w
    this.h = h
    const stops = run.stops,
      menu = (this.menu = o.menu)
    const now = performance.now() / 1000
    const dt = clamp(now - this.clock, 0, 0.05)
    this.clock = now
    const portrait = w / h < 1.05
    const area = menu
      ? portrait
        ? { x: 0, y: 0, w, h: h * 0.5 }
        : { x: w * 0.4, y: 0, w: w * 0.6, h }
      : { x: 0, y: 0, w, h }
    const signature = [w, h, menu, run.macon, ...stops.map((s) => s.id)].join()
    const changed = this.current !== run
    if (this.signature !== signature || changed) {
      this.fit = true
      this.animateFit = !changed && !resized && !menu && !o.reduced
      this.signature = signature
    }
    if (changed) this.fitRevision = ''
    this.current = run
    this.minScale = Math.max(w / 2000, h / 2000)
    if (this.restored) {
      const { x, y, scale } = this.restored
      this.restored = undefined
      this.fit = false
      this.center = { x, y }
      this.bounds()
      this.scale = clamp(scale, this.minScale, 4)
    }
    if (this.fit && !this.drawing) {
      const fitRevision = signature + '/' + run.networkRevision + '/' + run.services.length
      if (changed || fitRevision !== this.fitRevision) {
        this.fitRevision = fitRevision
        const xs = stops.map((s) => s.x),
          ys = stops.map((s) => s.y)
        let left = Math.min(...xs),
          right = Math.max(...xs),
          top = Math.min(...ys),
          bottom = Math.max(...ys)
        // Fitting only the committed geometry keeps the chart still under
        // the pencil while plotting a detour beyond the previous bounds.
        for (const service of run.services) {
          for (const link of Object.values(service.curves ?? {})) {
            for (const p of link) {
              left = Math.min(left, p.x)
              right = Math.max(right, p.x)
              top = Math.min(top, p.y)
              bottom = Math.max(bottom, p.y)
            }
          }
        }
        const px = clamp(area.w * (stops.length < 5 ? 0.17 : 0.115), 36, 108),
          py = clamp(area.h * 0.16, 32, 92)
        // Extra world space on both sides gives the first stops context.
        // As the city grows, preserve separation between nearby touch targets.
        const margin = menu ? 0 : stops.length < 6 ? 88 : 48
        const targetScale = Math.max(
          this.minScale,
          Math.min(
            menu ? 3 : 1.15,
            (area.w - px * 2) / Math.max(1, right - left + margin),
            (area.h - py * 2) / Math.max(1, bottom - top + margin),
          ),
        )
        this.fitTarget = {
          x: (left + right) / 2,
          y: (top + bottom) / 2,
          scale: targetScale,
        }
      }
      const { x: centerX, y: centerY, scale: target } = this.fitTarget
      if (
        Math.abs(this.scale - target) < 0.0001 &&
        Math.abs(this.center.x - centerX) + Math.abs(this.center.y - centerY) < 0.1
      )
        this.animateFit = false
      const f = this.animateFit ? 1 - Math.exp(-dt * 16) : 1
      this.scale += (target - this.scale) * f
      this.center.x += (centerX - this.center.x) * f
      this.center.y += (centerY - this.center.y) * f
    }
    const scale = this.scale,
      tx = area.x + area.w / 2 - this.center.x * scale,
      ty = area.y + area.h / 2 - this.center.y * scale
    // Resample the large geographic rasters once per view, then copy pixel
    // for pixel. Keep moving harbor lights and vessels outside the cache.
    const ground = this.ground
    const viewKey = [canvas.width, canvas.height, scale, tx, ty, dpr, run.macon].join()
    if (this.groundKey !== viewKey) {
      if (ground.width !== canvas.width) ground.width = canvas.width
      if (ground.height !== canvas.height) ground.height = canvas.height
      const g = ground.getContext('2d', { alpha: false })!
      g.resetTransform()
      g.fillStyle = '#102532'
      g.fillRect(0, 0, ground.width, ground.height)
      g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * tx, dpr * ty)
      drawBase(g, run.macon)
      this.groundKey = viewKey
    }
    c.resetTransform()
    c.drawImage(ground, 0, 0)
    c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * tx, dpr * ty)
    drawDetails(c, o.reduced ? 0 : now, run.macon)
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    const project = (p: Point) => ({ x: p.x * scale + tx, y: p.y * scale + ty })
    const pointKey = viewKey + '|' + signature
    if (changed || pointKey !== this.pointKey) {
      this.pointKey = pointKey
      this.points = {}
      for (const s of stops) this.points[s.id] = project(s)
    }
    const points = this.points
    const size = clamp(
      Math.min(area.w / 680, area.h / 440),
      stops.length < 6 ? 0.86 : 0.73,
      menu ? 1.34 : 1.13,
    )
    const width = (menu ? 7 : 6) * size
    const r = Math.round((menu ? 16 : 17) * size)
    // A tram may still be using a removed link. Include only those links
    // in the cache key, not every ordinary departure and arrival.
    const moving = run.trams.flatMap((tram) => {
      const a = tram.currentStopId,
        b = tram.targetStopId
      if (!b) return []
      const shape = shapeId(a, b, tram.curves)
      const line = run.services.find((s) => s.id === tram.serviceId)!
      const i = line.stopIds.indexOf(a)
      const detached =
        i < 0 ||
        (line.stopIds[i - 1] !== b && line.stopIds[i + 1] !== b) ||
        shape !== shapeId(a, b, line.curves)
      return [{ tram, a, b, shape, detached }]
    })
    const detached = moving.filter((m) => m.detached)
    const draftKey = o.draft
      ? o.service +
        o.draft.join('') +
        o.draft
          .slice(1)
          .map((b, i) => shapeId(o.draft![i], b, o.curves))
          .join('/')
      : ''
    const networkKey = [
      pointKey,
      run.networkRevision,
      run.services.length,
      draftKey,
      ...detached.map((m) => m.tram.serviceId + m.shape),
    ].join('|')
    if (changed || networkKey !== this.networkKey) {
      this.networkKey = networkKey
      this.painted = false
      const edges: Rail[] = []
      const tracks = new Map<string, Rail[]>()
      const route = (
        service: string,
        color: string,
        ids: string[],
        preview: boolean,
        muted: boolean,
        curves?: Curves,
      ) => {
        const code =
          ids.join('') +
          ids
            .slice(1)
            .map((b, i) => shapeId(ids[i], b, curves))
            .join('/')
        if (!preview && !muted && code !== this.previous[service]) {
          this.flash[service] = changed ? 0 : now
          this.previous[service] = code
        }
        for (let i = 1; i < ids.length; i++) {
          const a = ids[i - 1],
            b = ids[i]
          if (!points[a] || !points[b] || a === b) continue
          const shape = shapeId(a, b, curves)
          const edge: Rail = {
            a,
            b,
            service,
            color,
            preview,
            muted,
            shape,
            vertices: path(a, b, run.macon, curves).map(project),
            offsets: [0],
            bridge: bridge(a, b, run.macon, curves),
          }
          edges.push(edge)
          if (!tracks.has(shape)) tracks.set(shape, [])
          if (!muted) tracks.get(shape)!.push(edge)
        }
      }
      for (const s of run.services)
        route(
          s.id,
          s.color,
          s.stopIds,
          false,
          !!s.retiring || (!!o.draft && s.id === o.service),
          s.curves,
        )
      for (const { tram, a, b, shape } of detached) {
        if (!edges.some((e) => e.service === tram.serviceId && e.shape === shape))
          route(tram.serviceId, COLORS[tram.serviceId], [a, b], false, true, tram.curves)
      }
      if (o.draft) route(o.service, COLORS[o.service] || cyan, o.draft, true, false, o.curves)
      for (const lines of tracks.values())
        if (lines.length > 1) {
          lines.forEach((e, i) => {
            const d = (i - (lines.length - 1) / 2) * (width + 3) * (e.a < e.b ? 1 : -1)
            e.vertices = parallel(e.vertices, d)
          })
        }
      for (const e of edges) {
        for (let i = 1; i < e.vertices.length; i++)
          e.offsets.push(e.offsets[i - 1] + distance(e.vertices[i - 1], e.vertices[i]))
      }
      this.projected = edges
    }
    const edges = this.projected
    // Reuse the transparent track layer above moving traffic. Keep draft
    // dashes and the brief construction flash live until they settle.
    if (edges.length) {
      const live =
        (this.fit && this.animateFit) ||
        (!o.reduced && edges.some((e) => !e.preview && !e.muted && now - this.flash[e.service] < 0.48))
      if (!this.painted || live) {
        const layer = this.rails
        const ctx = live ? c : layer.getContext('2d')!
        if (!live) {
          if (layer.width !== canvas.width) layer.width = canvas.width
          if (layer.height !== canvas.height) layer.height = canvas.height
          ctx.resetTransform()
          ctx.clearRect(0, 0, layer.width, layer.height)
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.lineJoin = 'round'
        }
        for (const edge of edges)
          if (!edge.preview)
            rail(ctx, edge, width, 0, o.reduced ? 0 : 1 - (now - this.flash[edge.service]) / 0.48)
        if (!o.draft) drawOverpasses(ctx, run, project, undefined, o.service, size)
        this.painted = !live
      }
      if (this.painted) {
        c.resetTransform()
        c.drawImage(this.rails, 0, 0)
        c.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      if (o.draft) {
        for (const edge of edges) if (edge.preview) rail(c, edge, width, o.reduced ? 0 : now, 0)
        drawOverpasses(c, run, project, o.draft, o.service, size, o.curves)
      }
    }
    if (o.guidePair && !this.drawing && !o.navigate) {
      const [a, b] = o.guidePair
      if (points[a] && points[b])
        guide(c, points[a], points[b], now, o.reduced, COLORS[o.service] || cyan)
    }
    if (this.drawing && this.stroke?.moved) {
      const anchor = points[this.stroke.ids.at(-1)!]
      if (anchor) drawTail(c, anchor, this.stroke, COLORS[o.service] || cyan, width)
    }
    for (const { tram: t, shape, a, b } of moving) {
      const rail = edges.find((e) => !e.preview && e.service === t.serviceId && e.shape === shape)!
      const progress = clamp(t.progress + (o.alpha * 0.1) / travelTime(a, b, run.macon, t.curves), 0, 1)
      const direction = rail.a === a ? 1 : -1
      const d = rail.offsets.at(-1)! * (direction > 0 ? progress : 1 - progress)
      const position = along(rail, d)
      // Sample both bogies so the car turns smoothly across short bends.
      const ahead = along(rail, d + direction * 8 * size)
      const behind = along(rail, d - direction * 8 * size)
      tram(
        c,
        position.x,
        position.y,
        Math.atan2(ahead.y - behind.y, ahead.x - behind.x),
        COLORS[t.serviceId] || cyan,
        size,
        t.riderIds.length / t.capacity,
      )
    }
    const labelSize = Math.round(clamp(14 * size, 11, 17))
    const layoutKey = networkKey + '|' + document.fonts.status
    if (changed || this.layoutKey !== layoutKey) {
      this.layoutKey = layoutKey
      this.labels = layout(c, stops, points, edges, area, r, labelSize, menu)
    }
    for (const s of stops) {
      const id = s.id,
        p = points[id],
        label = this.labels[id]
      const connections = run.services.filter((t) => !t.retiring && t.stopIds.includes(id))
      const planned = o.draft?.includes(id)
      const active = id === o.highlight,
        selected = id === o.selected || this.hover === id
      const queue = menu ? 0 : s.waiting.length,
        alert = queue > s.capacity,
        warn = queue >= 9
      const color = alert
        ? red
        : warn
          ? gold
          : planned
            ? COLORS[o.service] || cyan
            : connections[0]?.color || cyan
      const wave = o.reduced ? 0 : (Math.sin(now * 4) + 1) / 2
      if (label) {
        c.font = font(labelSize)
        c.lineWidth = 5
        c.strokeStyle = ink + 'ec'
        c.strokeText(s.name, label.x, label.y)
        c.fillStyle = warn ? color : paper
        c.fillText(s.name, label.x, label.y)
      }
      c.save()
      c.translate(p.x, p.y)
      if (active || warn || selected || menu) glow(c, r * 3.2, color + (active || alert ? '95' : '5e'))
      if (active || warn || selected) {
        c.globalAlpha = 0.75 - 0.48 * wave
        circle(c, r + 9 + wave * 6, color, 2)
        c.globalAlpha = 1
      }
      if (connections.length > 1) {
        circle(c, r + 7, ink, 6)
        connections.forEach((t, i) =>
          circle(
            c,
            r + 7,
            t.color,
            3,
            (i * tau) / connections.length - 0.8,
            ((i + 1) * tau) / connections.length - 0.85,
          ),
        )
      }
      const fill = active || selected || planned || alert
      const border = warn || active || planned || selected ? color : paper
      rect(c, -r, -r + 2, r * 2, r * 2, 6, ink, ink, 4)
      rect(c, -r, -r, r * 2, r * 2, 6, fill ? border : ink, border, 2.4)
      c.fillStyle = fill ? ink : paper
      c.font = font(Math.round(r * 1.12))
      c.fillText(id, 0, 0.4)
      if (!menu) {
        const docked = run.trams.filter((t) => t.currentStopId === id && !t.targetStopId)
        for (const [i, t] of docked.entries()) {
          // A platform light for each dwelling vehicle, aligned to the sign.
          const width = Math.min(r * 1.1, (r * 1.65) / docked.length)
          const x = width * (i - docked.length / 2)
          rect(c, x, r - 2, width - 1, 5, 2, COLORS[t.serviceId], ink, 1)
        }
      }
      if (queue) {
        const n = String(queue)
        const b = Math.max(r - 1, 12)
        const length = n.length * 7 + 10
        rect(c, b - length / 2, -b - 9, length, 18, 9, warn ? color : '#cbe5eb', ink, 1.6)
        c.fillStyle = ink
        c.font = font(11)
        c.fillText(n, b, -b + 0.5)
      }
      if (!menu)
        for (const event of run.events) {
          if (event.stopId !== id) continue
          const f = clamp((run.t - event.t) / 1.2, 0, 1)
          if (event.kind === 'delivery' || event.kind === 'transfer' || event.kind === 'open') {
            const tone = event.kind === 'transfer' ? gold : cyan
            c.globalAlpha = 1 - f
            if (!o.reduced) circle(c, r + 6 + f * 27, tone, 2)
            const text =
              event.kind === 'open' ? 'NEW' : (event.kind === 'delivery' ? '+' : '⇄ ') + event.count
            const y =
              label && label.y > p.y + r
                ? -r - 13 - (o.reduced ? 0 : 8 * f)
                : r + 13 + (o.reduced ? 0 : 8 * f)
            c.font = font(12)
            c.lineWidth = 5
            c.strokeStyle = ink
            c.strokeText(text, 0, y)
            c.fillStyle = tone
            c.fillText(text, 0, y)
          } else if (!o.reduced && event.kind === 'board') {
            c.globalAlpha = 1 - f
            for (let i = 0; i < Math.min(6, event.count); i++) {
              rect(c, -r - 4 - (1 - f) * 16, -8 + i * 3.4, 3, 3, 1.5, color)
            }
          }
        }
      c.restore()
    }
  }
}
