import { lakes } from './macon-data'

// Fictional tram platforms on the local Census grid. Keep A, B, D and E
// connected on land, with the Long Branch service crossing Macon Lake.
export const maconStops = [
  { id: 'A', name: 'Cardinal', x: 456, y: 442, zone: 'Sunset Hills' },
  { id: 'B', name: 'Rollins', x: 618, y: 487, zone: 'Downtown' },
  { id: 'C', name: 'Walnut East', x: 844, y: 476, zone: 'East Side' },
  { id: 'D', name: 'Macon Lake Rd', x: 554, y: 275, zone: 'North End' },
  { id: 'E', name: 'East Briggs', x: 793, y: 335, zone: 'East Side' },
  { id: 'F', name: 'Long Branch', x: 294, y: 184, zone: 'Lakeside' },
  { id: 'G', name: 'South 63', x: 693, y: 624, zone: 'Downtown' },
  { id: 'H', name: 'North 63', x: 651, y: 126, zone: 'North End' },
  { id: 'I', name: 'West Shore', x: 57, y: 89, zone: 'Lakeside' },
  { id: 'J', name: 'Sunset', x: 252, y: 392, zone: 'Lakeside' },
  { id: 'K', name: 'Jet Road', x: 351, y: 609, zone: 'Sunset Hills' },
  { id: 'L', name: 'Allen', x: 548, y: 615, zone: 'Downtown' },
  { id: 'M', name: 'Kellogg', x: 828, y: 128, zone: 'North End' },
  { id: 'N', name: 'Southwest', x: 99, y: 590, zone: 'Sunset Hills' },
]

type Platform = (typeof maconStops)[number]
function needsBridge(a: Platform, b: Platform) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  return lakes.some((ring) =>
    ring.some(([x, y], i) => {
      if (!i) return false
      const [u, v] = ring[i - 1]
      const det = dx * (v - y) - dy * (u - x)
      if (!det) return false
      const t = ((x - a.x) * (v - y) - (y - a.y) * (u - x)) / det
      const s = ((x - a.x) * dy - (y - a.y) * dx) / det
      return t > 0 && t < 1 && s >= 0 && s <= 1
    }),
  )
}

const bridges = new Set<string>()
for (const a of maconStops)
  for (const b of maconStops) if (a.id < b.id && needsBridge(a, b)) bridges.add(a.id + b.id)

export function maconCrosses(a: string, b: string): boolean {
  return bridges.has(a < b ? a + b : b + a)
}
