import { lakes, roads, highways, rails } from './macon-data'
import { water, type Point } from './geo'

type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
const shore = new Path2D('M' + water.join('L') + 'Z')

// Only rasterize the central play area at high resolution. A cheaper outer chart
// fills the margins on very wide displays or when panning out to sea.
let chart: HTMLCanvasElement | undefined
let margins: HTMLCanvasElement | undefined
const lamps: Point[] = [
  [78, 131],
  [156, 161],
  [493, 112],
  [415, 223],
  [549, 375],
  [552, 517],
  [546, 552],
  [572, 643],
  [631, 170],
  [572, 226],
  [690, 391],
  [690, 458],
  [682, 553],
  [750, 646],
  [876, 703],
  [972, 671],
]
const buoys: Point[] = [
  [530, 144],
  [516, 279],
  [632, 377],
  [618, 496],
  [673, 654],
  [104, 72],
]
const lane: Point[] = [
  [445, -270],
  [514, -74],
  [572, 87],
  [562, 147],
  [490, 226],
  [537, 293],
  [639, 357],
  [657, 404],
  [591, 505],
  [626, 600],
  [742, 746],
  [813, 975],
]

function circle(c: Pen, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
}
function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, color)
  halo.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = halo
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

function stroke(c: Pen, p: Path2D | string, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(typeof p === 'string' ? new Path2D(p) : p)
}
function label(c: Pen, name: string, x: number, y: number, color = '#8bafbd88', size = 11) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.font = '600 ' + size + 'px Manrope, system-ui, sans-serif'
  let offset = 0
  const widths = Array.from(name, (ch) => c.measureText(ch).width + size * 0.28)
  const center = widths.reduce((a, b) => a + b) / 2
  for (const [i, ch] of Array.from(name).entries()) {
    c.fillText(ch, x + offset - center + widths[i] / 2, y)
    offset += widths[i]
  }
}

// Each borough has its own survey axis. Draw rooms and narrow streets
// together in batches so zooming in reveals the grain of the town.
function borough(
  c: Pen,
  outline: string,
  x: number,
  y: number,
  angle: number,
  radius: number,
  random: () => number,
) {
  const border = new Path2D(outline)
  c.save()
  c.clip(border)
  c.translate(x, y)
  c.rotate(angle)
  const streets = new Path2D()
  const plots = [new Path2D(), new Path2D(), new Path2D()]
  for (let row = -radius; row < radius; row += 34) {
    streets.moveTo(-radius, row)
    streets.lineTo(radius, row)
    for (let col = -radius; col < radius; col += 48) {
      if (row === -radius) {
        streets.moveTo(col, row)
        streets.lineTo(col, radius)
      }
      if (random() < 0.08) continue
      const halves = random() < 0.75
      for (let h = 0; h < (halves ? 2 : 1); h++) {
        const size = halves ? 11 : 26
        let i = 4
        while (i < 38) {
          const w = Math.min(44 - i, 7 + random() * 19)
          plots[Math.floor(random() * 3)].rect(col + i, row + 4 + h * 15, w, size - 3 * random())
          i += w + 2
        }
      }
    }
  }
  for (const [i, color] of ['#132937', '#142e3b', '#162e3c'].entries()) {
    c.fillStyle = color
    c.fill(plots[i])
  }
  stroke(c, streets, '#1b3746', 1.55)
  c.restore()
  stroke(c, border, '#20404e', 3)
}

function hills(c: Pen, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(1.3, 0.88)
  c.rotate(Math.sin(x) * 0.86)
  const contours = new Path2D()
  for (let h = r; h >= 6; h -= r > 100 ? 16 : 10) {
    const rings = new Path2D()
    for (let i = 0; i <= 86; i++) {
      const a = (tau * i) / 86
      const d =
        h *
        (1 + 0.11 * Math.cos(3 * a - 0.7) + 0.04 * Math.cos(6 * a + h / 90) + 0.026 * Math.sin(11 * a))
      rings.lineTo(d * Math.cos(a), d * Math.sin(a))
    }
    rings.closePath()
    if (h === r) {
      c.fillStyle = '#102b32'
      c.fill(rings)
    }
    contours.addPath(rings)
  }
  stroke(c, contours, '#24504b88', 1)
  c.restore()
}

function rose(c: Pen) {
  c.save()
  c.translate(45, 58)
  c.strokeStyle = '#94c7d799'
  c.lineWidth = 1
  circle(c, 0, 0, 17)
  c.stroke()
  for (let i = 0; i < 16; i++) {
    c.rotate(tau / 16)
    c.fillStyle = '#94c7d799'
    c.fillRect(-0.5, 19, 1, i % 2 ? 2 : 4)
  }
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i === 0 ? '#b7e4efcc' : '#90c5d688'
    const tip = i === 0 ? -25 : -17
    c.fill(new Path2D('M0 ' + tip + 'L-4 0L0 0Z'))
    stroke(c, 'M0 ' + tip + 'L4 0H-4Z', '#94c7d788', 0.8)
    c.rotate(tau / 4)
  }
  label(c, 'N', 0, -29, '#cce9eda0', 10)
  c.restore()
}

function paint(c: Pen, central: boolean) {
  let seed = 1361
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  c.lineJoin = 'round'
  c.fillStyle = '#0e202e'
  c.fillRect(-1000, -1000, 3000, 2700)
  c.save()
  // The town slopes up into the hills beyond the survey area.
  hills(c, -285, 81, 206)
  hills(c, -220, 645, 275)
  hills(c, 154, -296, 224)
  hills(c, 1224, 100, 244)
  hills(c, 1268, 484, 146)
  if (central) {
    borough(c, 'M-194 -20H260L290 134L206 294L-158 312Z', 100, 170, 0, 405, random)
    borough(c, 'M260 -20L591 -87L577 369L430 387L206 294L290 134Z', 373, 160, 0.38, 351, random)
    borough(c, 'M-158 312L206 294L328 345L227 567L-61 550Z', 94, 410, -0.08, 324, random)
    borough(c, 'M328 345L430 387L636 361L660 679L295 714L227 567Z', 380, 528, -0.278, 359, random)
    borough(c, 'M-61 550L227 567L295 714L293 825L-31 807Z', 120, 632, 0.066, 249, random)
    borough(c, 'M540 -121L1052 -60L1021 242L806 316L570 274Z', 828, 107, -0.324, 401, random)
    borough(c, 'M570 274L806 316L1021 242L1077 498L782 507L637 471Z', 850, 406, 0.178, 338, random)
    borough(c, 'M637 471L782 507L1077 498L1193 814L650 779Z', 941, 630, 0, 381, random)
    hills(c, 44, 469, 62)
    hills(c, 356, 13, 73)
    hills(c, 975, 132, 70)
    hills(c, 1048, 389, 57)
    hills(c, 326, 773, 95)
  }

  const avenues = new Path2D(
    'M-208 227L184 226L326 165L366 117L366 -164M84 -5L84 182L108 208L108 298L185 396L423 550L537 697M-278 751L172 639L232 569L237 495L369 295L361 222L295 141M12 735L187 541L563 432M-119 420H156L267 389L403 415L475 492L515 621L492 780M780 -212L789 206L861 364L814 499L825 608L1034 834M1126 60L966 249L883 304L734 336L669 331M1247 416L943 442L781 509L702 516M1013 180L921 345L785 439L768 513L808 549L1050 566',
  )
  stroke(c, avenues, '#0e2130', 7)
  stroke(c, avenues, '#234351', 3)
  stroke(c, shore, '#0d202e', 22)
  stroke(c, shore, '#274654', 14)
  stroke(c, shore, '#102533', 10)

  // Freight warehouses, parallel sidings, wharf bollards.
  for (const [x, y, angle, n] of [
    [43, 192, 0, 7],
    [477, 134, 2.2, 5],
    [529, 500, Math.PI / 2, 6],
    [706, 642, -0.28, 8],
    [706, 411, -Math.PI / 2, 4],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    for (let i = 0; i < n; i++) {
      c.fillStyle = '#274250'
      c.fillRect(i * 13, 0, 10, 21)
      c.fillStyle = '#1b3644'
      c.fillRect(i * 13, 1, 5, 20)
      c.fillStyle = '#88a7ae88'
      c.fillRect(i * 13, -7, 2.5, 2.5)
    }
    stroke(c, 'M-6 25h' + (n * 13 + 10) + 'M-6 28h' + (n * 13 + 10), '#294857', 1)
    c.restore()
  }
  c.restore()

  // Depth bands follow the actual coast, never an approximate collision mask.
  c.save()
  c.clip(shore)
  c.fillStyle = '#123c51'
  c.fill(shore)
  glow(c, 490, 100, 480, '#1677896b')
  glow(c, 704, 670, 350, '#0979875a')
  for (const [i, width] of [98, 74, 53, 36, 22, 11].entries()) {
    stroke(c, shore, '#48a9b951', width)
    stroke(c, shore, ['#154a5d', '#164f62', '#185366', '#195769', '#1a5e70', '#1d6778'][i], width - 1.5)
  }
  c.setLineDash([5, 7])
  stroke(c, 'M' + lane.join('L'), '#9cdbdb55', 1.35)
  c.setLineDash([])
  seed = 4627
  const ripples = new Path2D()
  for (let j = 0; j < 1100; j++) {
    const x = random() * 1200 - 100,
      y = random() * 1100 - 200
    ripples.rect(x, y, 3 + random() * 10, 1)
  }
  c.fillStyle = '#88d2da31'
  c.fill(ripples)
  c.restore()
  stroke(c, shore, '#74c5c8b0', 1.35)
  surveyGrid(c)
  for (const [x, y] of lamps) glow(c, x, y, 17, '#fab76053')
  rose(c)
  label(c, 'NORTH QUAYS', 311, 201)
  label(c, 'OLD TOWN', 174, 538)
  label(c, 'EAST BANK', 753, 119)
  label(c, 'SHIPYARD', 856, 519)
  label(c, 'WEST HEIGHTS', -126, 391, '#95b7be66', 10)
  label(c, 'OUTER HARBOR', 657, 791, '#93d9df88', 12)
  label(c, 'HAVEN SOUND', 510, -117, '#93d9df88', 11)
}

function surveyGrid(c: Pen) {
  const grid = new Path2D(),
    ticks = new Path2D()
  for (let i = -1000; i <= 2000; i += 100) {
    grid.moveTo(i, -1000)
    grid.lineTo(i, 1700)
    grid.moveTo(-1000, i)
    grid.lineTo(2000, i)
    for (let j = -1000; j <= 1700; j += 100) {
      ticks.moveTo(i - 3, j)
      ticks.lineTo(i + 3, j)
      ticks.moveTo(i, j - 3)
      ticks.lineTo(i, j + 3)
    }
  }
  stroke(c, grid, '#86c3d413', 1)
  stroke(c, ticks, '#83bdcb52', 1)
}

const junctions: Point[] = [
  [255, 383],
  [310, 396],
  [405, 414],
  [602, 336],
  [670, 302],
  [668, 334],
  [696, 417],
  [696, 556],
  [610, 549],
  [554, 544],
]

function highwaySign(c: Pen, number: string, x: number, y: number) {
  c.save()
  c.translate(x, y)
  const shape = new Path2D(
    'M0 -10Q5 -8 9 -10Q13 -7 10 -2Q13 7 4 9L0 11L-4 9Q-13 7 -10 -2Q-13 -7 -9 -10Q-5 -8 0 -10Z',
  )
  c.fillStyle = '#122835'
  c.fill(shape)
  stroke(c, shape, '#82abb9', 1.4)
  c.font = 'bold 12px Manrope, system-ui, sans-serif'
  c.textAlign = 'center'
  c.fillStyle = '#9fc1ce'
  c.fillText(number, 0, 4)
  c.restore()
}

function paintMacon(c: Pen, central: boolean) {
  // Decorative farmland, contours and building footprints. The transport
  // corridors and the two lake outlines use the projected Census data.
  c.fillStyle = '#102332'
  c.fillRect(-1000, -1000, 3000, 2700)
  let seed = 8123
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  c.save()
  c.rotate(0.018)
  for (let y = -1100; y < 1820; y += 90) {
    for (let x = -1100; x < 2110; x += 90) {
      if (Math.hypot(x - 611, y - 403) < 252) continue
      const width = 30 + random() * 55
      c.fillStyle = random() > 0.45 ? '#132e36' : '#102937'
      c.fillRect(x, y, width, 88)
      c.fillStyle = random() > 0.55 ? '#152d36' : '#102732'
      c.fillRect(x + width + 2, y, 86 - width, 88)
    }
  }
  c.restore()
  for (const [x, y, r] of [
    [-195, 314, 227],
    [82, 195, 146],
    [249, -64, 149],
    [320, 302, 76],
    [442, 68, 70],
    [515, 185, 37],
    [728, 56, 71],
    [993, 177, 92],
    [208, 515, 76],
    [435, 561, 43],
    [108, 703, 130],
    [846, 726, 123],
    [1035, 465, 98],
    [500, 938, 90],
    [1272, -172, 174],
    [1502, 870, 166],
  ])
    hills(c, x, y, r)

  const streets = new Path2D(roads)
  const highway = new Path2D(highways)
  const rail = new Path2D(rails)
  c.lineJoin = 'round'
  if (central) {
    c.save()
    c.clip(
      new Path2D('M259 360L499 241L804 267L942 350L958 503L761 555L732 743L478 708L488 568L283 431Z'),
    )
    c.setLineDash([8, 2, 6, 3, 11, 2, 4, 2])
    stroke(c, streets, '#1a3644', 17)
    c.setLineDash([6, 10, 3, 19])
    stroke(c, streets, '#162f3c', 19)
    c.restore()
  }
  stroke(c, streets, '#0f2230', 5)
  stroke(c, streets, '#275061', 1.7)
  stroke(c, rail, '#0a1d29', 7)
  c.setLineDash([1.7, 4])
  stroke(c, rail, '#6d7163', 7)
  c.setLineDash([])
  stroke(c, rail, '#858576', 4)
  stroke(c, rail, '#142b36', 2)
  stroke(c, highway, '#0b202d', 9)
  stroke(c, highway, '#427083', 5)
  stroke(c, highway, '#234656', 2.5)

  const shoreline = new Path2D(lakes.map((ring) => 'M' + ring.join('L') + 'Z').join(''))
  stroke(c, shoreline, '#0c2330', 7)
  stroke(c, shoreline, '#2d5558', 4)
  c.fillStyle = '#13475c'
  c.fill(shoreline)
  c.save()
  c.clip(shoreline)
  glow(c, 131, 171, 326, '#11849c4d')
  for (const width of [62, 35, 16]) {
    stroke(c, shoreline, '#74d3da50', width)
    stroke(c, shoreline, width === 62 ? '#174f64' : width === 35 ? '#18596b' : '#1a6675', width - 1.6)
  }
  const waterMarks = new Path2D()
  for (let i = 0; i < 980; i++) {
    waterMarks.rect(random() * 584 - 64, random() * 700 - 282, random() * 11 + 2, 1)
  }
  c.fillStyle = '#90dee236'
  c.fill(waterMarks)
  c.restore()
  stroke(c, shoreline, '#72bfc5', 1.05)
  surveyGrid(c)
  for (const [x, y] of junctions) {
    glow(c, x, y, 18, '#fec57653')
    circle(c, x, y, 1.65)
    c.fillStyle = '#ffd79b'
    c.fill()
  }
  c.save()
  c.translate(899, 6)
  rose(c)
  c.restore()
  highwaySign(c, '36', 139, 380)
  highwaySign(c, '36', 443, 402)
  highwaySign(c, '36', 877, 286)
  highwaySign(c, '63', 670, 216)
  highwaySign(c, '63', 695, 537)
  label(c, 'DOWNTOWN', 637, 434, '#a6c9d6a6')
  label(c, 'SUNSET HILLS', 386, 490)
  label(c, 'EAST SIDE', 840, 410)
  label(c, 'NORTH END', 573, 201)
  label(c, 'LONG BRANCH', 143, 167, '#afddebb8', 10)
  label(c, 'LAKE', 143, 183, '#afddebb8', 10)
  label(c, 'STATE PARK', 291, 73, '#9fd5cf96', 10)
  c.save()
  c.translate(392, 195)
  c.rotate(-Math.PI / 2)
  label(c, 'MACON LAKE', 0, 0, '#afddebb8', 9)
  c.restore()
}

// A few distant running lights follow the divided section of US Route 36.
const us36: Point[] = [
  [-25, 344],
  [48, 369],
  [95, 378],
  [255, 384],
  [294, 393],
  [337, 406],
  [370, 418],
  [405, 415],
  [442, 402],
  [506, 378],
  [536, 365],
  [601, 336],
  [669, 303],
  [712, 286],
  [743, 284],
  [861, 286],
  [1034, 289],
]

function traffic(c: Pen, time: number) {
  c.save()
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? -1 : 1
    const x = ((((i * 123 + time * (12 + i / 2) * side) % 1058) + 1058) % 1058) - 25
    const k = us36.findIndex(([u]) => u > x)
    const [a, b] = us36[k - 1],
      [u, v] = us36[k]
    const y = b + ((x - a) * (v - b)) / (u - a) + side * 1.6
    c.globalAlpha = Math.min(1, (x + 25) / 75, (1034 - x) / 75)
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(v - b, u - a))
    c.scale(side, 1)
    c.fillStyle = '#c2ebe688'
    c.fillRect(-3.5, -0.85, 5, 1.7)
    c.fillStyle = '#f4f2c8'
    c.fillRect(0, -0.85, 1.7, 1.7)
    c.restore()
  }
  c.restore()
  launch(c, 163 + Math.sin(time * 0.13) * 7, 239 + Math.cos(time * 0.18) * 5, -0.9, 16)
  launch(c, 379 + Math.sin(time * 0.15) * 5, 339 + Math.cos(time * 0.16) * 6, 1.85, 13)
}

let usingMacon = false

function raster(central: boolean) {
  const layer = document.createElement('canvas')
  layer.width = central ? 2240 : 2250
  layer.height = central ? 1760 : 2025
  const c = layer.getContext('2d', { alpha: false })!
  const scale = central ? 1.6 : 0.75
  c.scale(scale, scale)
  c.translate(central ? 200 : 1000, central ? 200 : 1000)
  if (usingMacon) paintMacon(c, central)
  else paint(c, central)
  return layer
}

function launch(c: Pen, x: number, y: number, heading: number, length: number) {
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.scale(length / 22, length / 22)
  const wake = c.createLinearGradient(-46, 0, -7, 0)
  wake.addColorStop(0, '#c3e5e500')
  wake.addColorStop(1, '#c3e5e5a0')
  c.fillStyle = wake
  c.fill(new Path2D('M-6 -3L-46 -14L-10 -3L-43 0L-10 3L-46 14L-6 3Z'))
  c.fillStyle = '#0a2939'
  c.fill(new Path2D('M-11 -4H5L12 0L5 4H-11Z'))
  stroke(c, 'M-11 -4H5L12 0L5 4H-11Z', '#8cb8bf', 1.2)
  c.fillStyle = '#76aab6'
  c.fillRect(-8, -2, 8, 4)
  c.fillStyle = '#ffc484'
  c.fillRect(2, -2, 2, 4)
  c.restore()
}

const distances = [0]
for (let i = 1; i < lane.length; i++) {
  distances.push(distances[i - 1] + Math.hypot(lane[i][0] - lane[i - 1][0], lane[i][1] - lane[i - 1][1]))
}
const laneLength = distances[distances.length - 1]
function alongLane(d: number): Point {
  d = Math.max(0, Math.min(laneLength - 0.0001, d))
  const i = distances.findIndex((v) => v > d)
  const t = (d - distances[i - 1]) / (distances[i] - distances[i - 1])
  const [x, y] = lane[i - 1],
    dx = lane[i][0] - x,
    dy = lane[i][1] - y
  return [x + dx * t, y + dy * t]
}
function sail(c: Pen, d: number, size: number) {
  // Use a bow and stern sample to turn gradually through each bend.
  d %= laneLength
  const [x, y] = alongLane(d - 14),
    [u, v] = alongLane(d + 14)
  c.globalAlpha = Math.min(1, d / 55, (laneLength - d) / 55)
  launch(c, (x + u) / 2, (y + v) / 2, Math.atan2(v - y, u - x), size)
  c.globalAlpha = 1
}

export function drawMap(c: Pen, time: number) {
  drawBase(c)
  drawDetails(c, time)
}

export function drawBase(c: Pen, macon = false) {
  if (macon !== usingMacon) {
    // Release the previous city atlas before allocating the next one.
    if (chart) chart.width = 0
    if (margins) margins.width = 0
    chart = margins = undefined
    usingMacon = macon
  }
  const m = c.getTransform()
  if (
    m.e > 200 * m.a ||
    m.f > 200 * m.d ||
    m.e + 1200 * m.a < c.canvas.width ||
    m.f + 900 * m.d < c.canvas.height
  ) {
    margins ??= raster(false)
    c.drawImage(margins, -1000, -1000, 3000, 2700)
  }
  chart ??= raster(true)
  c.drawImage(chart, -200, -200, 1400, 1100)
}

export function drawDetails(c: Pen, time: number, macon = false) {
  if (macon) return traffic(c, time)
  c.save()
  c.fillStyle = '#ffc479'
  for (const [x, y] of lamps) {
    circle(c, x, y, 1.55)
    c.fill()
  }
  for (const [x, y] of buoys) {
    c.fillStyle = '#a1dcd9'
    c.globalAlpha = 0.7 + 0.3 * Math.sin(time * 2 + x)
    circle(c, x, y, 1.5)
    c.fill()
    circle(c, x, y, 4.5)
    c.strokeStyle = '#9ce4e770'
    c.lineWidth = 1
    c.stroke()
  }
  c.globalAlpha = 1
  sail(c, time * 5 + 376, 17)
  sail(c, time * 5 + 675, 25)
  sail(c, time * 5 + 905, 21)
  sail(c, time * 5 + 1301, 18)
  launch(c, 64 + Math.cos(time * 0.19) * 5, 95 + Math.sin(time * 0.25) * 3, 2.7, 20)
  c.restore()
}
