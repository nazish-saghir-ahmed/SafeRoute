const $ = (selector) => document.querySelector(selector);

let network = { nodes: [], roads: [] };
let cityMap = null;
let routeLine = null;
let checkpointLayer = null;
let incidentLayer = null;
let routeLayer = null;
let lastStreetRouteRequest = 0;
let routeCalculationInProgress = false;

const demoNetwork = {
  nodes: [
    ['MINAR-E-PAKISTAN', 'Minar-e-Pakistan', 31.5925, 74.3095],
    ['LIBERTY', 'Liberty Chowk', 31.5102, 74.3436],
    ['GULBERG', 'Gulberg Main Boulevard', 31.5204, 74.3587],
    ['KALMA', 'Kalma Chowk', 31.5007, 74.3415],
    ['THOKAR', 'Thokar Niaz Baig', 31.4697, 74.2457],
    ['AIRPORT', 'Allama Iqbal Airport', 31.5216, 74.4036],
    ['DHA', 'DHA Phase 5', 31.4697, 74.4089],
    ['RING', 'Lahore Ring Road', 31.4936, 74.4213]
  ].map(([id, name, lat, lon]) => ({ id, name, lat, lon })),
  roads: [
    ['R1', 'Canal Road', 'GULBERG', 'AIRPORT', 5],
    ['R2', 'Ferozepur Road', 'LIBERTY', 'KALMA', 4],
    ['R3', 'Main Boulevard', 'LIBERTY', 'GULBERG', 2],
    ['R4', 'Ring Road North', 'MINAR-E-PAKISTAN', 'AIRPORT', 8],
    ['R5', 'Multan Road', 'KALMA', 'THOKAR', 7],
    ['R6', 'DHA Link', 'KALMA', 'DHA', 6],
    ['R7', 'Ring Road South', 'THOKAR', 'RING', 5],
    ['R8', 'Airport Link', 'AIRPORT', 'DHA', 6]
  ].map(([id, name, from, to, distanceKm]) => ({
    id, name, from, to, distanceKm, bidirectional: true, activeIncidents: []
  }))
};

let demoIncidents = JSON.parse(localStorage.getItem('saferoute-incidents') || '[]');

function saveDemo() {
  localStorage.setItem('saferoute-incidents', JSON.stringify(demoIncidents));
}

async function api(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (!response.ok) throw new Error('API unavailable');
    return response.status === 204 ? null : response.json();
  } catch {
    const method = options.method || 'GET';
    if (url === '/api/network') {
      return {
        ...demoNetwork,
        roads: demoNetwork.roads.map((road) => ({
          ...road,
          activeIncidents: demoIncidents.filter((incident) => incident.roadId === road.id && incident.status === 'ACTIVE')
        }))
      };
    }
    if (url === '/api/incidents' && method === 'GET') return demoIncidents;
    if (url === '/api/incidents' && method === 'POST') {
      const input = JSON.parse(options.body);
      const incident = { ...input, id: Date.now(), status: 'ACTIVE', effective: true, createdAt: new Date().toISOString() };
      demoIncidents.unshift(incident);
      saveDemo();
      return incident;
    }
    if (url.includes('/resolve')) {
      const id = Number(url.split('/')[3]);
      demoIncidents = demoIncidents.map((incident) => incident.id === id
        ? { ...incident, status: 'RESOLVED', effective: false }
        : incident);
      saveDemo();
      return {};
    }
    if (url === '/api/routes' && method === 'POST') {
      const input = JSON.parse(options.body);
      const paths = {
        LIBERTY: {
          GULBERG: ['LIBERTY', 'GULBERG'], AIRPORT: ['LIBERTY', 'GULBERG', 'AIRPORT'],
          DHA: ['LIBERTY', 'KALMA', 'DHA'], THOKAR: ['LIBERTY', 'KALMA', 'THOKAR'],
          'MINAR-E-PAKISTAN': ['LIBERTY', 'GULBERG', 'MINAR-E-PAKISTAN'],
          KALMA: ['LIBERTY', 'KALMA'], RING: ['LIBERTY', 'KALMA', 'THOKAR', 'RING']
        },
        GULBERG: {
          LIBERTY: ['GULBERG', 'LIBERTY'], AIRPORT: ['GULBERG', 'AIRPORT'],
          DHA: ['GULBERG', 'AIRPORT', 'DHA'], KALMA: ['GULBERG', 'LIBERTY', 'KALMA'],
          THOKAR: ['GULBERG', 'LIBERTY', 'KALMA', 'THOKAR'],
          'MINAR-E-PAKISTAN': ['GULBERG', 'MINAR-E-PAKISTAN'],
          RING: ['GULBERG', 'AIRPORT', 'DHA', 'RING']
        },
        KALMA: {
          LIBERTY: ['KALMA', 'LIBERTY'], GULBERG: ['KALMA', 'LIBERTY', 'GULBERG'],
          AIRPORT: ['KALMA', 'LIBERTY', 'GULBERG', 'AIRPORT'], DHA: ['KALMA', 'DHA'],
          THOKAR: ['KALMA', 'THOKAR'], 'MINAR-E-PAKISTAN': ['KALMA', 'LIBERTY', 'GULBERG', 'MINAR-E-PAKISTAN'],
          RING: ['KALMA', 'THOKAR', 'RING']
        }
      };
      const nodes = paths[input.origin]?.[input.destination] || [input.origin, input.destination];
      const estimate = Math.max(2, nodes.length * 2.8);
      return {
        primary: { nodes, roads: [], distanceKm: estimate, cost: estimate, nodesExplored: nodes.length },
        alternatives: [], savedRouteId: null, algorithm: input.algorithm || 'DIJKSTRA'
      };
    }
    throw new Error('This live demo uses local browser storage.');
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function fmtType(type) {
  return (type || '').replaceAll('_', ' ');
}

function fillSelect(selector, items, placeholder) {
  const element = $(selector);
  element.innerHTML = placeholder ? `<option value="">${escapeHtml(placeholder)}</option>` : '';
  items.forEach((item) => {
    const value = typeof item === 'string' ? item : item.value;
    const label = typeof item === 'string' ? item : item.label;
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    element.appendChild(option);
  });
}

function initMap() {
  if (cityMap || !window.L) return;
  cityMap = L.map('networkMap', { zoomControl: true, scrollWheelZoom: true }).setView([31.515, 74.355], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
  }).addTo(cityMap);
  L.control.scale({ metric: true, imperial: false }).addTo(cityMap);
  checkpointLayer = L.layerGroup().addTo(cityMap);
  incidentLayer = L.layerGroup().addTo(cityMap);
  routeLayer = L.layerGroup().addTo(cityMap);
}

function renderMap() {
  initMap();
  if (!cityMap) return;
  checkpointLayer.clearLayers();
  incidentLayer.clearLayers();

  const nodesById = Object.fromEntries(network.nodes.map((node) => [node.id, node]));
  network.nodes.forEach((node) => {
    L.circleMarker([node.lat, node.lon], {
      radius: 7, color: '#54e2e3', fillColor: '#07111f', fillOpacity: 1, weight: 3
    }).bindTooltip(`${escapeHtml(node.name)} · checkpoint`).addTo(checkpointLayer);
  });

  network.roads.forEach((road) => {
    const activeIncidents = road.activeIncidents || [];
    const from = nodesById[road.from];
    const to = nodesById[road.to];
    if (!activeIncidents.length || !from || !to) return;

    // The sample incident data identifies a road segment, not a GPS point.
    // Show its midpoint and label it as approximate rather than implying precision.
    const location = [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2];
    const marker = L.marker(location, {
      icon: L.divIcon({ className: 'incident-map-marker', html: '!', iconSize: [22, 22], iconAnchor: [11, 11] })
    });
    const summary = activeIncidents.map((incident) => escapeHtml(fmtType(incident.type))).join(', ');
    marker.bindPopup(`<strong>${summary}</strong><br>${escapeHtml(road.name)}<br><small>Approximate segment location</small>`);
    marker.addTo(incidentLayer);
  });
}

async function fetchStreetRoute(nodeIds) {
  const nodesById = Object.fromEntries(network.nodes.map((node) => [node.id, node]));
  const stops = nodeIds.map((id) => nodesById[id]).filter(Boolean);
  if (stops.length < 2) return null;

  // The OSRM public demo asks clients to keep to at most one request per second.
  const wait = Math.max(0, 1000 - (Date.now() - lastStreetRouteRequest));
  if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
  lastStreetRouteRequest = Date.now();

  const coordinates = stops.map((node) => `${node.lon},${node.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`;
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Street routing service unavailable');
  const data = await response.json();
  if (data.code !== 'Ok' || !data.routes?.[0]?.geometry?.coordinates?.length) {
    throw new Error('No drivable street route was returned');
  }
  const route = data.routes[0];
  return {
    coordinates: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60
  };
}

function renderIncidents(items) {
  const list = $('#incidentList');
  if (!items.length) {
    list.innerHTML = '<div class="loading">No active incidents. Network is clear.</div>';
    return;
  }
  list.innerHTML = items.map((incident) => {
    const typeClass = escapeHtml((incident.type || '').toLowerCase().replace('road_', ''));
    const status = incident.effective ? 'Active now' : 'Expired';
    const resolve = incident.status === 'ACTIVE'
      ? `<button class="resolve-btn" data-resolve="${escapeHtml(incident.id)}">MARK RESOLVED</button>`
      : '<small>RESOLVED</small>';
    return `<div class="incident ${typeClass}"><div class="incident-main"><strong>${escapeHtml(fmtType(incident.type))} · ${escapeHtml(incident.roadId)}</strong><small>${escapeHtml(incident.description || 'No additional details')} · ${status}</small></div><div class="incident-side"><div class="severity">SEV ${escapeHtml(incident.severity)}/5</div>${resolve}</div></div>`;
  }).join('');
  document.querySelectorAll('[data-resolve]').forEach((button) => {
    button.onclick = () => resolveIncident(button.dataset.resolve);
  });
}

async function refresh() {
  try {
    const [updatedNetwork, incidents] = await Promise.all([api('/api/network'), api('/api/incidents')]);
    network = updatedNetwork;
    const active = incidents.filter((incident) => incident.status === 'ACTIVE' && incident.effective);
    $('#nodeCount').textContent = updatedNetwork.nodes.length;
    $('#roadCount').textContent = updatedNetwork.roads.length;
    $('#activeCount').textContent = active.length;
    $('#lastSync').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    fillSelect('#origin', updatedNetwork.nodes.map((node) => ({ value: node.id, label: node.name })), 'Select origin');
    fillSelect('#destination', updatedNetwork.nodes.map((node) => ({ value: node.id, label: node.name })), 'Select destination');
    fillSelect('#roadId', updatedNetwork.roads.map((road) => ({ value: `${road.id} — ${road.name}`, label: `${road.id} — ${road.name}` })), 'Select affected road');
    $('#roadId').onchange = (event) => { event.target.dataset.road = event.target.value.split(' — ')[0]; };
    renderMap();
    renderIncidents(incidents);
  } catch (error) {
    showToast(error.message, true);
  }
}

async function calculate(event) {
  event.preventDefault();
  const origin = $('#origin').value;
  const destination = $('#destination').value;
  if (!origin || !destination || routeCalculationInProgress) return;

  routeCalculationInProgress = true;
  const submitButton = $('#routeForm button[type="submit"]');
  submitButton.disabled = true;
  const box = $('#routeResult');
  box.className = 'route-result';
  box.innerHTML = '<div class="loading">Finding a safe route and matching it to Lahore streets…</div>';

  try {
    const result = await api('/api/routes', {
      method: 'POST',
      body: JSON.stringify({ origin, destination, algorithm: $('#algorithm').value })
    });
    const primary = result.primary;
    let streetRoute = null;
    let geometryMessage = 'Street routing service unavailable; showing the checkpoint corridor on the live map.';

    try {
      streetRoute = await fetchStreetRoute(primary.nodes);
      geometryMessage = 'Road geometry from OpenStreetMap-based routing (OSRM demo); live traffic is not included.';
    } catch (error) {
      console.info('Using checkpoint corridor fallback:', error.message);
    }

    const nodesById = Object.fromEntries(network.nodes.map((node) => [node.id, node]));
    const fallbackCoordinates = primary.nodes.map((id) => nodesById[id]).filter(Boolean).map((node) => [node.lat, node.lon]);
    const coordinates = streetRoute?.coordinates || fallbackCoordinates;
    routeLayer.clearLayers();
    routeLine = coordinates.length > 1
      ? L.polyline(coordinates, { color: '#a78bfa', weight: 7, opacity: 0.94, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayer)
      : null;

    const stopNames = primary.nodes.map((id) => nodesById[id]?.name || id);
    const drivingDetails = streetRoute
      ? `<span>STREET DISTANCE <b>${streetRoute.distanceKm.toFixed(1)} km</b></span><span>EST. DRIVE <b>${Math.round(streetRoute.durationMin)} min</b></span>`
      : `<span>NETWORK DISTANCE <b>${Number(primary.distanceKm).toFixed(1)} km</b></span>`;
    box.innerHTML = `<p class="eyebrow">RECOMMENDED LAHORE ROUTE</p><h3>${escapeHtml(nodesById[origin]?.name || origin)} → ${escapeHtml(nodesById[destination]?.name || destination)}</h3><div class="route-path">${stopNames.map(escapeHtml).join(' → ')}</div><div class="route-meta">${drivingDetails}<span>RISK-ADJUSTED COST <b>${Number(primary.cost).toFixed(1)}</b></span><span>CHECKPOINTS <b>${primary.nodesExplored}</b></span></div><p class="route-source">${escapeHtml(geometryMessage)}</p>`;

    if (routeLine) {
      cityMap.fitBounds(routeLine.getBounds(), { padding: [30, 30], maxZoom: 14 });
    }
  } catch (error) {
    box.innerHTML = `<div class="loading">${escapeHtml(error.message)}</div>`;
  } finally {
    routeCalculationInProgress = false;
    submitButton.disabled = false;
  }
}

async function submitIncident(event) {
  event.preventDefault();
  const road = $('#roadId').dataset.road || $('#roadId').value.split(' — ')[0];
  if (!road) return showToast('Choose an affected road first.', true);
  try {
    await api('/api/incidents', {
      method: 'POST',
      body: JSON.stringify({
        roadId: road,
        type: $('#incidentType').value,
        severity: Number($('#severity').value),
        description: $('#description').value || null
      })
    });
    event.target.reset();
    showToast('Lahore incident reported. Routes will recalculate automatically.');
    await refresh();
  } catch (error) {
    showToast(error.message, true);
  }
}

async function resolveIncident(id) {
  try {
    await api(`/api/incidents/${id}/resolve`, { method: 'POST' });
    showToast('Incident marked as resolved.');
    await refresh();
  } catch (error) {
    showToast(error.message, true);
  }
}

function showToast(message, isError = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.style.color = isError ? 'var(--red)' : 'var(--green)';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => { toast.textContent = ''; }, 5000);
}

$('#routeForm').addEventListener('submit', calculate);
$('#incidentForm').addEventListener('submit', submitIncident);
$('#refreshBtn').addEventListener('click', refresh);
refresh();
setInterval(refresh, 30000);
