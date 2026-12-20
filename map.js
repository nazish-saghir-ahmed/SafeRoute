const center = [31.54, 74.342];
const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function createLahoreMap({ checkpoints, roads, onPickCheckpoint, onMove, onTileError }) {
  const map = L.map('networkMap', { zoomControl: false, scrollWheelZoom: true }).setView(center, 12);
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map);

  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom: 7,
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
    crossOrigin: true
  }).addTo(map);
  let errors = 0;
  tiles.on('tileerror', () => { errors += 1; if (errors >= 3) onTileError?.(); });
  tiles.on('tileload', () => { if (errors) errors = Math.max(0, errors - 1); });

  const modelLayer = L.layerGroup();
  const checkpointLayer = L.layerGroup().addTo(map);
  const incidentLayer = L.layerGroup().addTo(map);
  const routeLayer = L.layerGroup().addTo(map);
  const checkpointById = Object.fromEntries(checkpoints.map((point) => [point.id, point]));

  map.on('mousemove', (event) => onMove?.(event.latlng));
  map.on('click', (event) => onMove?.(event.latlng));

  function renderNetwork(incidents = []) {
    modelLayer.clearLayers();
    checkpointLayer.clearLayers();
    incidentLayer.clearLayers();

    for (const road of roads) {
      const from = checkpointById[road.from];
      const to = checkpointById[road.to];
      if (!from || !to) continue;
      const active = incidents.find((incident) => incident.roadId === road.id && incident.status === 'ACTIVE');
      const line = L.polyline([[from.lat, from.lon], [to.lat, to.lon]], {
        color: active?.type === 'ROAD_CLOSURE' ? '#ff6473' : active ? '#ffb15e' : '#7e95a7',
        weight: active ? 2.5 : 1.25,
        opacity: active ? 0.8 : 0.34,
        dashArray: active?.type === 'ROAD_CLOSURE' ? '5 7' : '2 7',
        interactive: true
      }).bindTooltip(`<strong>${esc(road.name)}</strong><br><small>Illustrative model link · ${road.distanceKm.toFixed(1)} km-eq${road.oneWay ? ' · one-way' : ''}</small>`);
      line.addTo(modelLayer);

      if (active) {
        const mid = [(from.lat + to.lat) / 2, (from.lon + to.lon) / 2];
        L.marker(mid, {
          keyboard: true,
          icon: L.divIcon({ className: `incident-marker ${active.type.toLowerCase()}`, html: `<span>${active.type === 'ROAD_CLOSURE' ? '×' : '!'}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] })
        }).bindPopup(`<strong>${esc(active.type.replaceAll('_', ' '))}</strong><br>${esc(road.name)}<br><small>Simulated location · approximate link midpoint</small>`).addTo(incidentLayer);
      }
    }

    for (const point of checkpoints) {
      const marker = L.marker([point.lat, point.lon], {
        keyboard: true,
        title: `${point.name} · ${point.zone}`,
        icon: L.divIcon({ className: 'checkpoint-icon-wrap', html: `<span class="checkpoint-marker"><i></i></span>`, iconSize: [20, 20], iconAnchor: [10, 10] })
      });
      marker.bindPopup(`<div class="map-popup"><span class="mono">${esc(point.tag)} · ${esc(point.zone)}</span><strong>${esc(point.name)}</strong><div><button type="button" data-map-pick="origin" data-node="${esc(point.id)}">Set origin</button><button type="button" data-map-pick="destination" data-node="${esc(point.id)}">Set destination</button></div></div>`);
      marker.on('popupopen', (event) => {
        event.popup.getElement()?.querySelectorAll('[data-map-pick]').forEach((button) => {
          button.addEventListener('click', () => onPickCheckpoint?.(button.dataset.node, button.dataset.mapPick));
        });
      });
      marker.addTo(checkpointLayer);
    }
  }

  function drawRoutes(routes = [], selectedIndex = 0) {
    routeLayer.clearLayers();
    routes.forEach((route, index) => {
      const coordinates = route.street?.coordinates?.length > 1
        ? route.street.coordinates
        : route.path.map((id) => checkpointById[id]).filter(Boolean).map((point) => [point.lat, point.lon]);
      if (coordinates.length < 2) return;
      const selected = index === selectedIndex;
      const polyline = L.polyline(coordinates, {
        color: selected ? '#67e8c2' : (index === 1 ? '#97a6ff' : '#b3c1ca'),
        weight: selected ? 6 : 3,
        opacity: selected ? 0.95 : 0.56,
        dashArray: selected ? null : '8 8',
        lineCap: 'round',
        lineJoin: 'round'
      });
      polyline.bindTooltip(`${selected ? 'SELECTED' : `OPTION ${index + 1}`} · ${route.street ? `${route.street.distanceKm.toFixed(1)} km` : `${route.model.distanceKm.toFixed(1)} km-eq`}`);
      polyline.addTo(routeLayer);
      if (selected) polyline.bringToFront();
    });
  }

  function focusRoute(route) {
    if (!route) return;
    const points = route.street?.coordinates?.length > 1
      ? route.street.coordinates
      : route.path.map((id) => checkpointById[id]).filter(Boolean).map((point) => [point.lat, point.lon]);
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 14, animate: true });
  }

  function setLayer(name, visible) {
    const layers = { model: modelLayer, checkpoints: checkpointLayer, incidents: incidentLayer };
    const layer = layers[name];
    if (!layer) return;
    if (visible && !map.hasLayer(layer)) layer.addTo(map);
    if (!visible && map.hasLayer(layer)) map.removeLayer(layer);
  }

  renderNetwork();
  window.setTimeout(() => map.invalidateSize(), 250);
  return { map, renderNetwork, drawRoutes, focusRoute, setLayer, closePopup: () => map.closePopup(), checkpointById };
}
