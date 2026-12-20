export const CHECKPOINTS = [
  { id: 'MINAR', name: 'Minar-e-Pakistan', zone: 'Walled City', lat: 31.5925559, lon: 74.3094848, tag: 'LANDMARK' },
  { id: 'LIBERTY', name: 'Liberty Chowk', zone: 'Gulberg', lat: 31.5100178, lon: 74.3406101, tag: 'JUNCTION' },
  { id: 'GULBERG', name: 'Gulberg Main Boulevard', zone: 'Gulberg', lat: 31.5204, lon: 74.3587, tag: 'CORRIDOR' },
  { id: 'MAIN_MARKET', name: 'Main Market', zone: 'Gulberg II', lat: 31.5242296, lon: 74.3461065, tag: 'LANDMARK' },
  { id: 'SIDDIQUE', name: 'Siddique Trade Center', zone: 'Jail Road', lat: 31.5311471, lon: 74.3525688, tag: 'LANDMARK' },
  { id: 'QURTABA', name: 'Qurtaba Chowk', zone: 'Jail / Ferozepur', lat: 31.5487238, lon: 74.3151182, tag: 'JUNCTION' },
  { id: 'CHARING', name: 'Charing Cross', zone: 'Mall Road', lat: 31.5595887, lon: 74.3245067, tag: 'JUNCTION' },
  { id: 'REGAL', name: 'Regal Chowk', zone: 'Mall Road', lat: 31.5615941, lon: 74.3194334, tag: 'JUNCTION' },
  { id: 'GPO', name: 'GPO Chowk', zone: 'Mall Road', lat: 31.5655787, lon: 74.3141842, tag: 'JUNCTION' },
  { id: 'DATA', name: 'Data Darbar', zone: 'Lower Mall', lat: 31.5789316, lon: 74.3037186, tag: 'LANDMARK' },
  { id: 'RAILWAY', name: 'Lahore Junction Station', zone: 'Empress Road', lat: 31.5770346, lon: 74.3361624, tag: 'LANDMARK' },
  { id: 'GARHI_SHAHU', name: 'Garhi Shahu', zone: 'Canal / Empress Road', lat: 31.5618522, lon: 74.3485656, tag: 'AREA' },
  { id: 'DHARAMPURA', name: 'Dharampura', zone: 'Canal Bank Road', lat: 31.5525905, lon: 74.3652268, tag: 'AREA' },
  { id: 'FORTRESS', name: 'Fortress Stadium', zone: 'Lahore Cantt', lat: 31.5317842, lon: 74.3660636, tag: 'LANDMARK' },
  { id: 'CAVALRY', name: 'Cavalry Ground', zone: 'Lahore Cantt', lat: 31.5023961, lon: 74.3691863, tag: 'AREA' },
  { id: 'KALMA', name: 'Kalma Chowk', zone: 'Ferozepur Road', lat: 31.5043561, lon: 74.3314138, tag: 'JUNCTION' },
  { id: 'BARKAT', name: 'Barkat Market', zone: 'Garden Town', lat: 31.4994344, lon: 74.3210367, tag: 'LANDMARK' },
  { id: 'ICHHRA', name: 'Ichhra Morr', zone: 'Ferozepur Road', lat: 31.5297476, lon: 74.3132286, tag: 'AREA' },
  { id: 'MOZANG', name: 'Mozang Chungi', zone: 'Mozang', lat: 31.5488201, lon: 74.3149705, tag: 'JUNCTION' },
  { id: 'THOKAR', name: 'Thokar Niaz Baig', zone: 'Southern Lahore', lat: 31.4697, lon: 74.2457, tag: 'JUNCTION' },
  { id: 'AIRPORT', name: 'Allama Iqbal Airport', zone: 'Airport Road', lat: 31.5194982, lon: 74.4010236, tag: 'LANDMARK' },
  { id: 'DHA', name: 'DHA Phase 5', zone: 'DHA', lat: 31.4697, lon: 74.4089, tag: 'AREA' },
  { id: 'RING', name: 'Lahore Ring Road', zone: 'Southern Loop', lat: 31.4936, lon: 74.4213, tag: 'CORRIDOR' }
];

// Corridor weights and links are a teaching/simulation model, not an official live road graph.
export const ROADS = [
  { id: 'R01', name: 'Main Boulevard · Kalma — Liberty', from: 'KALMA', to: 'LIBERTY', distanceKm: 1.59, corridor: 'MAIN BOULEVARD' },
  { id: 'R02', name: 'Main Boulevard · Liberty — Gulberg', from: 'LIBERTY', to: 'GULBERG', distanceKm: 1.45, corridor: 'MAIN BOULEVARD' },
  { id: 'R03', name: 'Main Boulevard · Liberty — Main Market', from: 'LIBERTY', to: 'MAIN_MARKET', distanceKm: 1.31, corridor: 'MAIN BOULEVARD' },
  { id: 'R04', name: 'Gulberg Boulevard · Main Market — Siddique', from: 'MAIN_MARKET', to: 'SIDDIQUE', distanceKm: 1.25, corridor: 'GULBERG' },
  { id: 'R05', name: 'Sarwar Road · Siddique — Fortress', from: 'SIDDIQUE', to: 'FORTRESS', distanceKm: 2.38, corridor: 'SARWAR ROAD' },
  { id: 'R06', name: 'Cavalry Link · Cavalry — Liberty', from: 'CAVALRY', to: 'LIBERTY', distanceKm: 1.96, corridor: 'CANTT LINK' },
  { id: 'R07', name: 'Cantt Boulevard · Cavalry — Fortress', from: 'CAVALRY', to: 'FORTRESS', distanceKm: 2.66, corridor: 'CANTT BOULEVARD' },
  { id: 'R08', name: 'Aziz Bhatti Road · Fortress — Dharampura', from: 'FORTRESS', to: 'DHARAMPURA', distanceKm: 2.44, corridor: 'AZIZ BHATTI' },
  { id: 'R09', name: 'Allama Iqbal Road · Dharampura — Garhi Shahu', from: 'DHARAMPURA', to: 'GARHI_SHAHU', distanceKm: 1.79, corridor: 'ALLAMA IQBAL ROAD' },
  { id: 'R10', name: 'Empress Road · Garhi Shahu — Charing Cross', from: 'GARHI_SHAHU', to: 'CHARING', distanceKm: 2.13, corridor: 'EMPRESS ROAD' },
  { id: 'R11', name: 'Empress Road · Garhi Shahu — Railway Station', from: 'GARHI_SHAHU', to: 'RAILWAY', distanceKm: 1.8, corridor: 'EMPRESS ROAD' },
  { id: 'R12', name: 'Mall Road · Charing Cross — Regal', from: 'CHARING', to: 'REGAL', distanceKm: 1.1, corridor: 'MALL ROAD' },
  { id: 'R13', name: 'Mall Road · Regal — GPO Chowk', from: 'REGAL', to: 'GPO', distanceKm: 0.78, oneWay: true, corridor: 'MALL ROAD' },
  { id: 'R14', name: 'Lower Mall · GPO — Data Darbar', from: 'GPO', to: 'DATA', distanceKm: 1.17, corridor: 'LOWER MALL' },
  { id: 'R15', name: 'Circular Road · Railway — Data Darbar', from: 'RAILWAY', to: 'DATA', distanceKm: 3, corridor: 'CIRCULAR ROAD' },
  { id: 'R16', name: 'McLeod Road · Railway — Regal', from: 'RAILWAY', to: 'REGAL', distanceKm: 2.21, oneWay: true, corridor: 'MCLEOD ROAD' },
  { id: 'R17', name: 'Mozang Road · Mozang — Regal', from: 'MOZANG', to: 'REGAL', distanceKm: 1.68, corridor: 'MOZANG ROAD' },
  { id: 'R18', name: 'Outfall Link · Mozang — GPO', from: 'MOZANG', to: 'GPO', distanceKm: 2.25, corridor: 'OUTFALL LINK' },
  { id: 'R19', name: 'Ferozepur Road · Kalma — Ichhra', from: 'KALMA', to: 'ICHHRA', distanceKm: 2.02, corridor: 'FEROZEPUR ROAD' },
  { id: 'R20', name: 'Ferozepur Road · Ichhra — Qurtaba', from: 'ICHHRA', to: 'QURTABA', distanceKm: 1.28, corridor: 'FEROZEPUR ROAD' },
  { id: 'R21', name: 'Jail / Ferozepur Link · Qurtaba — Mozang', from: 'QURTABA', to: 'MOZANG', distanceKm: 1.28, corridor: 'JAIL ROAD' },
  { id: 'R22', name: 'Garden Town Boulevard · Barkat — Kalma', from: 'BARKAT', to: 'KALMA', distanceKm: 0.79, corridor: 'GARDEN TOWN' },
  { id: 'R23', name: 'Canal Link · Barkat — Ichhra', from: 'BARKAT', to: 'ICHHRA', distanceKm: 1.91, corridor: 'CANAL LINK' },
  { id: 'R24', name: 'Gulberg Main Boulevard · Gulberg — Airport', from: 'GULBERG', to: 'AIRPORT', distanceKm: 5, corridor: 'AIRPORT ROAD' },
  { id: 'R25', name: 'Airport Link · Airport — DHA Phase 5', from: 'AIRPORT', to: 'DHA', distanceKm: 6, corridor: 'AIRPORT ROAD' },
  { id: 'R26', name: 'Ring Road North · Minar — Airport', from: 'MINAR', to: 'AIRPORT', distanceKm: 8, corridor: 'RING ROAD' },
  { id: 'R27', name: 'Ring Road South · Thokar — Ring Road', from: 'THOKAR', to: 'RING', distanceKm: 5, corridor: 'RING ROAD' },
  { id: 'R28', name: 'DHA Link · Ring Road — DHA Phase 5', from: 'RING', to: 'DHA', distanceKm: 4.1, corridor: 'RING ROAD' },
  { id: 'R29', name: 'Multan Road · Kalma — Thokar', from: 'KALMA', to: 'THOKAR', distanceKm: 7, corridor: 'MULTAN ROAD' },
  { id: 'R30', name: 'Fortress Link · Gulberg — Fortress', from: 'GULBERG', to: 'FORTRESS', distanceKm: 2.4, corridor: 'CANTT LINK' },
  { id: 'R31', name: 'Walled City Link · Minar — Data Darbar', from: 'MINAR', to: 'DATA', distanceKm: 2.2, corridor: 'LOWER MALL' }
];

export const DEFAULT_TRIP = { origin: 'LIBERTY', destination: 'AIRPORT' };
export const DEMO_STORAGE_KEY = 'saferoute-lahore-demo-v2';
export const INCIDENT_TYPES = [
  { id: 'ACCIDENT', label: 'Accident', multiplier: 2.5, color: '#ffb15e' },
  { id: 'OBSTRUCTION', label: 'Obstruction', multiplier: 1.2, color: '#b69cff' },
  { id: 'ROAD_CLOSURE', label: 'Road closure', multiplier: 1, color: '#ff6b78' }
];
