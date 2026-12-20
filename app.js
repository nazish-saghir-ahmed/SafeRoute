import { CHECKPOINTS, ROADS, DEFAULT_TRIP, DEMO_STORAGE_KEY, INCIDENT_TYPES } from './data.js';
import { routeAlternatives } from './routing.js';
import { createLahoreMap } from './map.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const checkpointById = Object.fromEntries(CHECKPOINTS.map((node) => [node.id, node]));
const roadById = Object.fromEntries(ROADS.map((road) => [road.id, road]));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const fmt = (value, digits = 1) => Number(value).toFixed(digits);

let incidents = loadIncidents();
let mapView;
let routeViews = [];
let selectedRouteIndex = 0;
let walkIndex = -1;
let lastOSRMRequest = 0;
let calculating = false;

function loadIncidents() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((item) => item.status === 'ACTIVE') : [];
  } catch { return []; }
}
function saveIncidents() { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(incidents)); }
function announce(message, isError = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.dataset.kind = isError ? 'error' : 'success';
  toast.classList.add('is-visible');
  clearTimeout(window.__safeToastTimer);
  window.__safeToastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3400);
}
function nodeName(id) { return checkpointById[id]?.name || id; }

function fillLocationSelect(selector, selectedValue) {
  const select = $(selector);
  const zones = new Map();
  CHECKPOINTS.forEach((point) => {
    if (!zones.has(point.zone)) zones.set(point.zone, []);
    zones.get(point.zone).push(point);
  });
  select.innerHTML = '<option value="">Choose a checkpoint…</option>' + [...zones.entries()].map(([zone, points]) =>
    `<optgroup label="${esc(zone)}">${points.map((point) => `<option value="${esc(point.id)}">${esc(point.name)} · ${esc(point.tag.toLowerCase())}</option>`).join('')}</optgroup>`
  ).join('');
  select.value = selectedValue;
}
function fillRoadSelect() {
  $('#incident-road').innerHTML = ROADS.map((road) => `<option value="${esc(road.id)}">${esc(road.name)}</option>`).join('');
}
function updateCounters() {
  $('#hero-node-count').textContent = CHECKPOINTS.length;
  $('#hero-road-count').textContent = ROADS.length;
  $('#hero-incident-count').textContent = incidents.length;
  $('#incident-tally').textContent = `${incidents.length} ACTIVE`;
}

function incidentLocation(incident) {
  const road = roadById[incident.roadId];
  if (!road) return null;
  const from = checkpointById[road.from];
  const to = checkpointById[road.to];
  return { lat: (from.lat + to.lat) / 2, lon: (from.lon + to.lon) / 2 };
}
function renderIncidentList() {
  const list = $('#incidentList');
  if (!incidents.length) {
    list.innerHTML = '<p class="quiet-copy">No simulated incidents. The baseline network is clear.</p>';
    updateCounters();
    return;
  }
  list.innerHTML = incidents.map((item) => {
    const type = INCIDENT_TYPES.find((entry) => entry.id === item.type);
    const road = roadById[item.roadId];
    return `<article class="incident-row ${esc(item.type.toLowerCase())}"><span class="incident-sign">${item.type === 'ROAD_CLOSURE' ? '×' : '!'}</span><div class="incident-row-copy"><strong>${esc(type?.label || item.type)} <small>SEV ${Number(item.severity)}/5</small></strong><span>${esc(road?.name || item.roadId)}${item.note ? ` · ${esc(item.note)}` : ''}</span></div><button type="button" class="remove-incident" data-remove-incident="${esc(item.id)}" aria-label="Remove simulated ${esc(type?.label || item.type)}">×</button></article>`;
  }).join('');
  updateCounters();
}

function getEngineIncidents() {
  const mode = $('#route-mode').value;
  if (mode === 'shortest') return incidents.filter((item) => item.type === 'ROAD_CLOSURE');
  return incidents;
}

async function requestOSRM(pathIds) {
  if (pathIds.length < 2) return null;
  const delay = Math.max(0, 1050 - (Date.now() - lastOSRMRequest));
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  lastOSRMRequest = Date.now();
  const coordinates = pathIds.map((id) => {
    const point = checkpointById[id];
    return `${point.lon},${point.lat}`;
  }).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=false`;
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`OSRM returned ${response.status}`);
  const data = await response.json();
  if (data.code !== 'Ok' || !data.routes?.[0]?.geometry?.coordinates?.length) throw new Error('No street route returned for these checkpoints.');
  const first = data.routes[0];
  const streetNames = (first.legs || []).flatMap((leg) => leg.steps || []).map((step) => step.name).filter(Boolean);
  return {
    coordinates: first.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    distanceKm: first.distance / 1000,
    durationMin: first.duration / 60,
    streetNames: [...new Set(streetNames)].slice(0, 5)
  };
}

function routeLabel(route, index) {
  if (index === 0) return 'BEST BALANCED';
  return `ALTERNATIVE ${String(index).padStart(2, '0')}`;
}
function renderRouteAlternatives() {
  const list = $('#routeAlternatives');
  $('#route-count-label').textContent = routeViews.length ? `${routeViews.length} OPTIONS` : '—';
  if (!routeViews.length) {
    list.innerHTML = '<p class="quiet-copy">Your alternatives will appear here.</p>';
    return;
  }
  const highestCost = Math.max(...routeViews.map((route) => route.model.cost), 0.1);
  list.innerHTML = routeViews.map((route, index) => {
    const selected = index === selectedRouteIndex;
    const distance = route.street ? `${fmt(route.street.distanceKm)} km` : `${fmt(route.model.distanceKm)} km-eq`;
    const time = route.street ? `${Math.round(route.street.durationMin)} min` : '—';
    const costWidth = Math.max(8, Math.min(100, (route.model.cost / highestCost) * 100));
    return `<button type="button" class="alternative-card ${selected ? 'is-selected' : ''}" data-select-route="${index}" aria-pressed="${selected}"><span class="alt-rank">0${index + 1}</span><span class="alt-main"><strong>${esc(routeLabel(route, index))}</strong><small>${route.path.map((id) => esc(nodeName(id))).join(' → ')}</small><span class="alt-cost-track" role="img" aria-label="Relative simulated model cost; higher is longer"><i style="width:${costWidth}%"></i></span></span><span class="alt-metrics"><b>${distance}</b><small>${time} · ${fmt(route.model.cost)} km-eq</small></span><span class="alt-arrow">${selected ? '●' : '↗'}</span></button>`;
  }).join('') + '<p class="alt-cost-note">Relative model cost · longer bar means higher simulated cost</p>';
}

function renderSelectedRoute() {
  const route = routeViews[selectedRouteIndex];
  if (!route) {
    $('#routeSummary').innerHTML = '<div class="summary-empty"><span class="empty-glyph">⌁</span><p>Pick two Lahore checkpoints to inspect the corridor.</p></div>';
    $('#routeInspector').innerHTML = '<div class="inspector-empty"><span>◎</span><p>Calculate a route to see the checkpoint chain, street distance and decision score.</p></div>';
    $('#active-route-tag').textContent = 'NO ROUTE';
    $('#map-route-chip').innerHTML = '<span class="map-route-icon">↗</span><span><small>SELECT A CORRIDOR</small><strong>Choose origin & destination</strong></span>';
    renderRouteAlternatives();
    return;
  }
  const street = route.street;
  const origin = $('#origin').value;
  const destination = $('#destination').value;
  const pathNames = route.path.map(nodeName);
  const metricLabel = street ? 'OSRM STREET ROUTE' : 'MODEL FALLBACK';
  $('#routeSummary').innerHTML = `<div class="summary-kicker"><span class="status-dot mint"></span>${metricLabel}<span class="summary-id mono">LHE / ${String(selectedRouteIndex + 1).padStart(2, '0')}</span></div><h4>${esc(nodeName(origin))}<span>→</span>${esc(nodeName(destination))}</h4><div class="summary-stats"><div><small>DISTANCE</small><strong>${street ? `${fmt(street.distanceKm)}<i> km</i>` : `${fmt(route.model.distanceKm)}<i> km-eq</i>`}</strong></div><div><small>EST. DRIVE</small><strong>${street ? `${Math.round(street.durationMin)}<i> min</i>` : '—'}</strong></div><div><small>RISK SCORE</small><strong>${fmt(route.model.cost)}<i> km-eq</i></strong></div></div><p class="summary-path">${pathNames.map((name) => `<span>${esc(name)}</span>`).join('<b>›</b>')}</p><p class="summary-source">${street ? `Street geometry from OSRM demo${street.streetNames.length ? ` · ${street.streetNames.map(esc).join(', ')}` : ''}. Not live traffic.` : 'OSRM is unavailable; showing checkpoint-corridor fallback. Distance/time are not street measurements.'}</p>`;

  $('#routeInspector').innerHTML = `<div class="inspector-stats"><div><span>GRAPH LINKS</span><strong>${route.model.edgeIds.length}</strong></div><div><span>SETTLED NODES</span><strong>${route.model.explored}</strong></div><div><span>SIMULATED PENALTY</span><strong>+${fmt(route.model.riskPenalty)} km-eq</strong></div></div><ol class="checkpoint-chain">${route.path.map((id, index) => `<li class="${index === 0 ? 'start' : index === route.path.length - 1 ? 'end' : ''}"><span class="chain-marker">${String(index + 1).padStart(2, '0')}</span><span><strong>${esc(nodeName(id))}</strong><small>${index === 0 ? 'ORIGIN' : index === route.path.length - 1 ? 'DESTINATION' : esc(checkpointById[id]?.zone || 'CHECKPOINT')}</small></span></li>`).join('')}</ol>`;
  $('#active-route-tag').textContent = route.street ? 'OSRM MATCHED' : 'MODEL FALLBACK';
  $('#map-route-chip').innerHTML = `<span class="map-route-icon">↗</span><span><small>${esc(nodeName(origin))} → ${esc(nodeName(destination))}</small><strong>${street ? `${fmt(street.distanceKm)} km · ${Math.round(street.durationMin)} min` : `${fmt(route.model.distanceKm)} km-eq · model only`}</strong></span>`;
  renderRouteAlternatives();
  renderWalkthrough(true);
}

function renderWalkthrough(reset = false) {
  const route = routeViews[selectedRouteIndex];
  const trace = route?.model?.steps || [];
  if (reset) walkIndex = -1;
  if (!trace.length) {
    $('#graphTrace').innerHTML = '<p class="quiet-copy">Calculate a route to generate a step-by-step traversal trace.</p>';
    $('#queueView').innerHTML = '<span class="queue-placeholder">—</span>';
    $('#settledView').innerHTML = '<span class="queue-placeholder">None yet</span>';
    $('#settledCount').textContent = '0';
    $('#stepProgress').textContent = 'WAITING FOR ROUTE';
    $('#traceCaption').textContent = 'Each settled node updates the frontier; simulated hazards change edge weights before the search begins.';
    return;
  }
  if (walkIndex < 0) {
    $('#graphTrace').innerHTML = `<div class="trace-intro"><span class="trace-origin">${esc(nodeName(route.path[0]))}</span><span class="trace-line"></span><span class="trace-destination">${esc(nodeName(route.path.at(-1)))}</span></div><p>Ready to inspect ${trace.length} priority-queue operations for this route.</p>`;
    $('#queueView').innerHTML = '<span class="queue-placeholder">Press “Next step”</span>';
    $('#settledView').innerHTML = '<span class="queue-placeholder">None yet</span>';
    $('#settledCount').textContent = '0';
    $('#stepProgress').textContent = `0 / ${trace.length} OPERATIONS`;
    return;
  }
  const step = trace[Math.min(walkIndex, trace.length - 1)];
  const settled = trace.slice(0, walkIndex + 1).map((item) => item.settled);
  const pathSet = new Set(route.path);
  $('#graphTrace').innerHTML = `<div class="trace-progress"><span class="trace-count">STEP ${String(walkIndex + 1).padStart(2, '0')}</span><strong>${esc(nodeName(step.settled))}</strong><span class="mono">settled at ${fmt(step.cost)} km-eq</span></div><div class="trace-rail">${route.path.map((id, index) => `<div class="trace-node ${settled.includes(id) ? 'is-settled' : ''} ${id === step.settled ? 'is-current' : ''} ${pathSet.has(id) ? 'is-path' : ''}"><span>${String(index + 1).padStart(2, '0')}</span><strong>${esc(nodeName(id))}</strong></div>`).join('')}</div><p>Settled the lowest-cost frontier node, then relaxed its outgoing links.</p>`;
  const frontier = step.frontier.slice(0, 7);
  $('#queueView').innerHTML = frontier.length ? frontier.map((item, index) => `<span class="queue-chip ${index === 0 ? 'first' : ''}"><b>${esc(nodeName(item.node))}</b><i>${fmt(item.cost)}</i></span>`).join('') : '<span class="queue-placeholder">Frontier empty</span>';
  $('#settledView').innerHTML = settled.map((id) => `<span class="settled-chip">${esc(nodeName(id))}</span>`).join('');
  $('#settledCount').textContent = String(settled.length);
  $('#stepProgress').textContent = `${String(walkIndex + 1).padStart(2, '0')} / ${String(trace.length).padStart(2, '0')} OPERATIONS`;
  $('#traceCaption').textContent = `Dijkstra settles ${nodeName(step.settled)} at ${fmt(step.cost)} km-equivalent. Hazard penalties are already included in the edge costs.`;
}

async function calculateRoute(event, { keepSelection = false } = {}) {
  event?.preventDefault();
  const origin = $('#origin').value;
  const destination = $('#destination').value;
  if (!origin || !destination) return announce('Choose both a Lahore origin and destination.', true);
  if (origin === destination) return announce('Choose two different checkpoints.', true);
  if (calculating) return;
  calculating = true;
  const button = $('#routeForm button[type="submit"]');
  button.disabled = true;
  button.classList.add('is-loading');
  button.querySelector('span').textContent = 'SEARCHING CORRIDORS…';
  $('#routeSummary').innerHTML = '<div class="route-loading"><span class="loading-pulse"></span><span>Scoring the corridor graph, then asking OSRM for street geometry…</span></div>';
  try {
    const limit = Number($('#route-count').value) || 3;
    const models = routeAlternatives(origin, destination, { roads: ROADS, incidents: getEngineIncidents(), limit });
    if (!models.length) {
      routeViews = [];
      renderSelectedRoute();
      announce('No open route exists in this simulated network. Remove a closure or choose another pair.', true);
      return;
    }
    routeViews = models.map((model) => ({ model, path: model.path, street: null }));
    selectedRouteIndex = keepSelection ? Math.min(selectedRouteIndex, routeViews.length - 1) : 0;
    renderSelectedRoute();
    mapView.renderNetwork(incidents);
    mapView.drawRoutes(routeViews, selectedRouteIndex);
    $('#traceCaption').textContent = 'Route selected. Matching the candidate corridors to public street geometry…';

    for (const route of routeViews) {
      try { route.street = await requestOSRM(route.path); }
      catch (error) { console.info('OSRM fallback:', error.message); }
    }
    renderSelectedRoute();
    mapView.drawRoutes(routeViews, selectedRouteIndex);
    mapView.focusRoute(routeViews[selectedRouteIndex]);
    if (!routeViews.some((route) => route.street)) announce('OSRM demo did not respond; model corridor fallback is shown.', true);
  } catch (error) {
    console.error(error);
    announce(error.message || 'Route calculation failed.', true);
  } finally {
    calculating = false;
    button.disabled = false;
    button.classList.remove('is-loading');
    button.querySelector('span').textContent = 'CALCULATE CORRIDORS';
  }
}

function injectIncident({ roadId, type, severity, note = '' }) {
  incidents.unshift({ id: `SIM-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, roadId, type, severity: Number(severity), note, status: 'ACTIVE', createdAt: new Date().toISOString() });
  incidents = incidents.slice(0, 12);
  saveIncidents();
  renderIncidentList();
  mapView.renderNetwork(incidents);
  if ($('#origin').value && $('#destination').value) calculateRoute(null, { keepSelection: false });
}

function clearSimulation() {
  incidents = [];
  saveIncidents();
  renderIncidentList();
  mapView.renderNetwork(incidents);
  if ($('#origin').value && $('#destination').value) calculateRoute(null);
  announce('Local simulation cleared. Baseline graph restored.');
}

function setCheckpoint(id, role) {
  const select = role === 'origin' ? $('#origin') : $('#destination');
  select.value = id;
  mapView.closePopup();
  announce(`${nodeName(id)} set as ${role}.`);
}

function renderRouteState() {
  renderIncidentList();
  mapView.renderNetwork(incidents);
  if ($('#origin').value && $('#destination').value) calculateRoute(null);
}

function init() {
  fillLocationSelect('#origin', DEFAULT_TRIP.origin);
  fillLocationSelect('#destination', DEFAULT_TRIP.destination);
  fillRoadSelect();
  $('#incident-road').value = 'R24';

  mapView = createLahoreMap({
    checkpoints: CHECKPOINTS,
    roads: ROADS,
    onPickCheckpoint: setCheckpoint,
    onMove: (latlng) => { $('#map-coordinates').textContent = `${latlng.lat.toFixed(4)}° N  ${latlng.lng.toFixed(4)}° E`; },
    onTileError: () => { $('#map-error').hidden = false; }
  });

  $('#hero-node-count').textContent = CHECKPOINTS.length;
  $('#hero-road-count').textContent = ROADS.length;
  renderIncidentList();
  renderSelectedRoute();

  $('#routeForm').addEventListener('submit', (event) => calculateRoute(event));
  $('#incidentForm').addEventListener('submit', (event) => {
    event.preventDefault();
    injectIncident({ roadId: $('#incident-road').value, type: $('#incident-type').value, severity: $('#incident-severity').value, note: $('#incident-note').value.trim() });
    $('#incident-note').value = '';
    announce('Simulated incident added locally. Rechecking candidate corridors.');
  });
  $('#routeAlternatives').addEventListener('click', (event) => {
    const button = event.target.closest('[data-select-route]');
    if (!button) return;
    selectedRouteIndex = Number(button.dataset.selectRoute);
    renderSelectedRoute();
    mapView.drawRoutes(routeViews, selectedRouteIndex);
    mapView.focusRoute(routeViews[selectedRouteIndex]);
  });
  $('#incidentList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-incident]');
    if (!button) return;
    incidents = incidents.filter((item) => item.id !== button.dataset.removeIncident);
    saveIncidents();
    renderIncidentList();
    mapView.renderNetwork(incidents);
    if ($('#origin').value && $('#destination').value) calculateRoute(null);
    announce('Simulation removed; route costs recalculated.');
  });
  $$('.layer-toggle').forEach((button) => button.addEventListener('click', () => {
    const active = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-active', active);
    mapView.setLayer(button.dataset.layer, active);
  }));
  $$('[data-scenario]').forEach((button) => button.addEventListener('click', () => {
    const scenario = button.dataset.scenario;
    if (scenario === 'clear') return clearSimulation();
    const type = scenario === 'closure' ? 'ROAD_CLOSURE' : 'ACCIDENT';
    const roadId = 'R24';
    $('#incident-road').value = roadId;
    $('#incident-type').value = type;
    $('#incident-severity').value = scenario === 'closure' ? '5' : '4';
    injectIncident({ roadId, type, severity: $('#incident-severity').value, note: scenario === 'closure' ? 'Demo closure' : 'Demo disruption' });
    announce(`${type.replaceAll('_', ' ').toLowerCase()} scenario applied. All changes are local simulation.`);
  }));
  $$('[data-action="swap-route"]').forEach((button) => button.addEventListener('click', () => {
    const origin = $('#origin').value;
    $('#origin').value = $('#destination').value;
    $('#destination').value = origin;
  }));
  $$('[data-action="reset-demo"]').forEach((button) => button.addEventListener('click', () => {
    clearSimulation();
    fillLocationSelect('#origin', DEFAULT_TRIP.origin);
    fillLocationSelect('#destination', DEFAULT_TRIP.destination);
    routeViews = [];
    renderSelectedRoute();
    mapView.drawRoutes([], 0);
    mapView.map.setView([31.54, 74.342], 12);
    announce('Demo reset to Liberty Chowk → Allama Iqbal Airport. Calculate to request street geometry.');
  }));
  $('#stepWalkButton').addEventListener('click', () => {
    const count = routeViews[selectedRouteIndex]?.model?.steps.length || 0;
    if (!count) return announce('Calculate a route before stepping through Dijkstra.', true);
    walkIndex = Math.min(walkIndex + 1, count - 1);
    renderWalkthrough();
  });
  $$('[data-action="reset-walk"]').forEach((button) => button.addEventListener('click', () => { walkIndex = -1; renderWalkthrough(); }));
}

document.addEventListener('DOMContentLoaded', init, { once: true });
