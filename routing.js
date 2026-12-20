class MinHeap {
  constructor() { this.items = []; }
  push(item) {
    this.items.push(item);
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.items[parent].cost <= item.cost) break;
      this.items[i] = this.items[parent];
      i = parent;
    }
    this.items[i] = item;
  }
  pop() {
    if (!this.items.length) return null;
    const root = this.items[0];
    const tail = this.items.pop();
    if (this.items.length) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1;
        const right = left + 1;
        if (left >= this.items.length) break;
        const child = right < this.items.length && this.items[right].cost < this.items[left].cost ? right : left;
        if (this.items[child].cost >= tail.cost) break;
        this.items[i] = this.items[child];
        i = child;
      }
      this.items[i] = tail;
    }
    return root;
  }
  get size() { return this.items.length; }
  sorted() { return [...this.items].sort((a, b) => a.cost - b.cost); }
}

export function incidentPenalty(roadId, incidents = []) {
  return incidents.reduce((total, incident) => {
    if (incident.roadId !== roadId || incident.status !== 'ACTIVE') return total;
    const severity = Math.max(1, Math.min(5, Number(incident.severity) || 1));
    if (incident.type === 'ROAD_CLOSURE') return Infinity;
    if (incident.type === 'ACCIDENT') return total + severity * 2.5;
    if (incident.type === 'OBSTRUCTION') return total + severity * 1.2;
    return total;
  }, 0);
}

function makeAdjacency(roads, incidents, bannedRoadIds) {
  const adjacency = new Map();
  const add = (node, step) => {
    if (!adjacency.has(node)) adjacency.set(node, []);
    adjacency.get(node).push(step);
  };
  for (const road of roads) {
    if (bannedRoadIds.has(road.id)) continue;
    const penalty = incidentPenalty(road.id, incidents);
    if (!Number.isFinite(penalty)) continue;
    const distanceKm = Number(road.distanceKm) || 0;
    const step = { roadId: road.id, name: road.name, distanceKm, penalty, cost: distanceKm + penalty };
    add(road.from, { ...step, from: road.from, to: road.to });
    if (!road.oneWay) add(road.to, { ...step, from: road.to, to: road.from });
  }
  return adjacency;
}

export function shortestPath(origin, destination, { roads, incidents = [], bannedRoadIds = [] } = {}) {
  if (!origin || !destination || !Array.isArray(roads)) throw new TypeError('Origin, destination and roads are required.');
  if (origin === destination) return { path: [origin], edgeIds: [], distanceKm: 0, riskPenalty: 0, cost: 0, explored: 0, steps: [] };

  const adjacency = makeAdjacency(roads, incidents, new Set(bannedRoadIds));
  const distances = new Map([[origin, 0]]);
  const previous = new Map();
  const visited = new Set();
  const heap = new MinHeap();
  const steps = [];
  heap.push({ node: origin, cost: 0 });

  while (heap.size) {
    const current = heap.pop();
    if (visited.has(current.node) || current.cost > (distances.get(current.node) ?? Infinity)) continue;
    visited.add(current.node);
    const frontier = heap.sorted().filter((entry) => !visited.has(entry.node)).map((entry) => ({ node: entry.node, cost: entry.cost }));
    steps.push({ settled: current.node, cost: current.cost, frontier });
    if (current.node === destination) break;

    for (const edge of adjacency.get(current.node) || []) {
      const candidate = current.cost + edge.cost;
      if (candidate < (distances.get(edge.to) ?? Infinity)) {
        distances.set(edge.to, candidate);
        previous.set(edge.to, { node: current.node, edge });
        heap.push({ node: edge.to, cost: candidate });
      }
    }
  }

  if (!distances.has(destination)) return null;
  const path = [destination];
  const edges = [];
  let cursor = destination;
  while (cursor !== origin) {
    const entry = previous.get(cursor);
    if (!entry) return null;
    edges.unshift(entry.edge);
    cursor = entry.node;
    path.unshift(cursor);
  }
  const distanceKm = edges.reduce((sum, edge) => sum + edge.distanceKm, 0);
  const riskPenalty = edges.reduce((sum, edge) => sum + edge.penalty, 0);
  return {
    path,
    edgeIds: edges.map((edge) => edge.roadId),
    edges,
    distanceKm,
    riskPenalty,
    cost: distanceKm + riskPenalty,
    explored: visited.size,
    steps
  };
}

export function routeAlternatives(origin, destination, { roads, incidents = [], limit = 3 } = {}) {
  const first = shortestPath(origin, destination, { roads, incidents });
  if (!first) return [];
  const accepted = [first];
  const acceptedKeys = new Set([first.edgeIds.join('|')]);
  const candidates = new Map();

  while (accepted.length < limit) {
    for (const route of accepted) {
      for (const edgeId of route.edgeIds) {
        const candidate = shortestPath(origin, destination, { roads, incidents, bannedRoadIds: [edgeId] });
        if (!candidate) continue;
        const key = candidate.edgeIds.join('|');
        if (!acceptedKeys.has(key)) candidates.set(key, candidate);
      }
    }
    const next = [...candidates.entries()].sort((a, b) => a[1].cost - b[1].cost)[0];
    if (!next) break;
    candidates.delete(next[0]);
    acceptedKeys.add(next[0]);
    accepted.push(next[1]);
  }
  return accepted;
}
