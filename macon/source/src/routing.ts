import { travelTime, type Run } from './sim'

type Leg = { service: string; direction: 1 | -1; exit: string }
type Node = { service: string; stop: string; wait: number; edges: Edge[] }
type Edge = { to: Node; cost: number; direction?: 1 | -1 }
type Network = {
  revision: number
  stations: Map<string, Node[]>
  paths: Map<string, Map<string, Leg>>
}
const cache = new WeakMap<Run, Network>()

function build(r: Run) {
  const stations = new Map<string, Node[]>()
  for (const s of r.services) {
    if (!s.tramIds.length || s.retiring) continue
    const times = s.stopIds.map((id, i) =>
      i ? travelTime(s.stopIds[i - 1], id, r.macon, s.curves) + 1.2 : 0,
    )
    const wait = times.reduce((sum, t) => sum + t, 0) / s.tramIds.length
    let previous: Node | undefined
    s.stopIds.forEach((stop, i) => {
      const node: Node = { service: s.id, stop, wait, edges: [] }
      if (previous) {
        previous.edges.push({ to: node, cost: times[i], direction: 1 })
        node.edges.push({ to: previous, cost: times[i], direction: -1 })
      }
      const interchange = stations.get(stop) ?? []
      for (const other of interchange) {
        node.edges.push({ to: other, cost: other.wait + 3 })
        other.edges.push({ to: node, cost: wait + 3 })
      }
      interchange.push(node)
      stations.set(stop, interchange)
      previous = node
    })
  }
  const graph: Network = { revision: r.networkRevision, stations, paths: new Map() }
  cache.set(r, graph)
  return graph
}

// Dijkstra over (station, service) nodes. At most 56 nodes, so scan the
// frontier directly and cache an entire source tree across all its riders.
function routesFrom(graph: Network, from: string) {
  const paths = new Map<string, Leg>()
  const costs = new Map<Node, number>(),
    legs = new Map<Node, Leg>()
  const frontier = new Set(graph.stations.get(from))
  for (const n of frontier) costs.set(n, n.wait)
  while (frontier.size) {
    let node: Node | undefined
    for (const n of frontier) if (!node || costs.get(n)! < costs.get(node)!) node = n
    const current = node!
    frontier.delete(current)
    const first = legs.get(current)
    if (first && !paths.has(current.stop)) paths.set(current.stop, first)
    for (const { to, cost, direction } of current.edges) {
      const total = costs.get(current)! + cost
      if (total >= (costs.get(to) ?? Infinity)) continue
      costs.set(to, total)
      if (!first && direction) legs.set(to, { service: to.service, direction, exit: to.stop })
      else if (first)
        legs.set(
          to,
          direction && to.service === first.service && current.stop === first.exit
            ? { ...first, exit: to.stop }
            : first,
        )
      frontier.add(to)
    }
  }
  graph.paths.set(from, paths)
  return paths
}

export function nextLegs(r: Run, from: string): ReadonlyMap<string, Leg> {
  let graph = cache.get(r)
  if (!graph || graph.revision !== r.networkRevision) graph = build(r)
  return graph.paths.get(from) ?? routesFrom(graph, from)
}

export function firstLeg(r: Run, from: string, to: string) {
  return nextLegs(r, from).get(to)
}
