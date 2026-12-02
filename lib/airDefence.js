// Air Defence Systems segment data.
// "Current network" uses public reporting up to December 2026. Map positions
// are illustrative sectors, not real deployment sites.
// "Trishul-X" figures come from the Meridian Trishul-X blueprint (concept).

// ---------- map projection ----------
// 1 unit ≈ 10 km. Map centred near 82.5°E, 22°N; north is −Z.
const LON0 = 82.5;
const LAT0 = 22;
const KX = 11.1 * Math.cos((LAT0 * Math.PI) / 180);
const KZ = 11.1;
export const KM = 0.1; // units per km on the ground
export const ALT = 0.3; // units per km of altitude (exaggerated ×3)

export function geo(lon, lat) {
  return [(lon - LON0) * KX, (LAT0 - lat) * KZ];
}

// ---------- current network ----------

export const LAYERS = [
  { id: 'long', n: 4, label: 'Long range', color: '#ff5a5a', note: 'S-400 — aircraft, cruise and ballistic missiles out to 400 km' },
  { id: 'medium', n: 3, label: 'Medium range', color: '#ffb43c', note: 'MRSAM / Barak-8 and Akash' },
  { id: 'short', n: 2, label: 'Short range', color: '#3cc8ff', note: 'SPYDER, QRSAM and shoulder-fired missiles' },
  { id: 'cuas', n: 1, label: 'Counter-drone & guns', color: '#b48cff', note: 'Anti-drone systems, L-70 and ZU-23 guns' },
];

export const SYSTEMS = [
  {
    id: 's400',
    name: 'S-400 Triumf',
    alias: '“Sudarshan Chakra” in IAF service',
    layer: 'long',
    origin: 'Russia',
    operator: 'Indian Air Force',
    rangeKm: 400,
    status: '4 of 5 squadrons delivered; the 5th is expected in early 2027',
    text: 'The long-range shield. Each battery has a 91N6E surveillance radar, a 92N6E fire-control radar, a 55K6E command post and road-mobile launchers with four missiles each. Its missiles reach out to about 400 km against aircraft, cruise missiles and ballistic missiles.',
    bullets: [
      'Range up to ≈ 400 km, depending on the missile',
      'Tracks around 100–300 targets at once',
      'Reported 314 km kill of a special-mission aircraft in May 2025',
      'Five more squadrons approved by the Defence Acquisition Council (2026)',
    ],
  },
  {
    id: 'mrsam',
    name: 'MRSAM / Barak-8',
    alias: 'Medium-Range Surface-to-Air Missile',
    layer: 'medium',
    origin: 'India–Israel (DRDO + IAI)',
    operator: 'IAF, Army and Navy',
    rangeKm: 70,
    status: 'In service with all three services',
    text: 'Jointly developed by DRDO and Israel Aerospace Industries. It has an active radar seeker and a dual-pulse motor and engages aircraft, helicopters, drones and cruise missiles. Your infographic lists it as under development; it has since entered service and was used in May 2025.',
    bullets: ['Range ≈ 70 km (naval LRSAM up to ≈ 100 km)', 'Vertical launch, 360° coverage', 'Further Army regiments approved in 2026'],
  },
  {
    id: 'akash',
    name: 'Akash / Akash-NG',
    alias: 'Indigenous area-defence missile',
    layer: 'medium',
    origin: 'India (DRDO, BDL, BEL)',
    operator: 'IAF and Army',
    rangeKm: 30,
    status: 'Akash in service; Akash-NG finished user trials in Dec 2025, induction expected 2026–27',
    text: 'India’s home-grown medium-range system with the Rajendra phased-array radar. Akash protected air bases and formations in May 2025. The next-generation Akash-NG is canisterised, has an active seeker and reaches about 70–80 km.',
    bullets: ['Akash / Akash Prime ≈ 25–30 km', 'Akash-NG ≈ 70–80 km, up to 20 km altitude', 'Engages several targets at once'],
  },
  {
    id: 'spyder',
    name: 'SPYDER',
    alias: 'Surface-to-air Python and Derby',
    layer: 'short',
    origin: 'Israel (Rafael)',
    operator: 'Indian Air Force',
    rangeKm: 15,
    status: 'In service',
    text: 'A quick-reaction system that fires the Python-5 and Derby air-to-air missiles from a truck. It guards air bases against aircraft, helicopters and drones at short range.',
    bullets: ['Range ≈ 15 km (short-range version)', 'Lock-on before or after launch', 'Fast reaction for point defence'],
  },
  {
    id: 'qrsam',
    name: 'QRSAM “Anant Shastra”',
    alias: 'Quick Reaction Surface-to-Air Missile',
    layer: 'short',
    origin: 'India (DRDO, BEL, BDL)',
    operator: 'Army (and IAF planned)',
    rangeKm: 30,
    status: 'Being inducted; first deliveries expected from late 2026',
    text: 'A fully mobile system that can search and track on the move and fire from a short halt, built to protect armoured columns. It plugs into the Army’s Akashteer network.',
    bullets: ['Range ≈ 30 km', 'Search-on-move, fire-on-short-halt', 'Integrated with Akashteer'],
  },
  {
    id: 'cuas',
    name: 'Counter-drone & guns',
    alias: 'Inner layer',
    layer: 'cuas',
    origin: 'India and partners',
    operator: 'Army and IAF',
    rangeKm: 5,
    status: 'In service; new guns and anti-drone EW being added',
    text: 'The last layer: L-70 and ZU-23 anti-aircraft guns, shoulder-fired missiles, and DRDO anti-drone systems that jam, spoof or shoot down small drones. Approvals in 2026 add the Akash Tarang anti-drone EW system and V-SHORADS.',
    bullets: ['Guns: L-70, ZU-23, Shilka', 'MANPADS: Igla-S, V-SHORADS', 'Jam, spoof and hard-kill anti-drone systems'],
  },
  {
    id: 'iaccs',
    name: 'IACCS & Akashteer',
    alias: 'The network that ties it together',
    layer: null,
    origin: 'India',
    operator: 'IAF (IACCS) and Army (Akashteer)',
    rangeKm: 0,
    status: 'Operational',
    text: 'The Integrated Air Command and Control System fuses military and civil radars, airborne sensors and weapons into one air picture. The Army’s Akashteer network does the same for its air defence units, so every threat is handed to the best-placed weapon.',
    bullets: ['Real-time common air picture', 'Assigns threats to the right layer', 'Coordinated the grid in May 2025'],
  },
];

export const SYSTEM_BY_ID = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]));

// Illustrative positions only — sectors from public reporting.
export const SITES = [
  { sys: 's400', lon: 75.6, lat: 31.4, label: 'Punjab sector' },
  { sys: 's400', lon: 72.9, lat: 26.6, label: 'Western sector' },
  { sys: 's400', lon: 76.4, lat: 33.9, label: 'Northern sector' },
  { sys: 's400', lon: 88.5, lat: 26.8, label: 'Eastern sector' },
  { sys: 's400', lon: 93.6, lat: 27.2, label: 'Eastern sector (due 2027)', pending: true },
  { sys: 'mrsam', lon: 77.2, lat: 28.6, label: 'National Capital Region' },
  { sys: 'mrsam', lon: 74.9, lat: 32.6, label: 'Jammu' },
  { sys: 'mrsam', lon: 72.9, lat: 19.1, label: 'Mumbai' },
  { sys: 'mrsam', lon: 74.9, lat: 30.2, label: 'Bathinda' },
  { sys: 'akash', lon: 73.4, lat: 29.9, label: 'Sri Ganganagar' },
  { sys: 'akash', lon: 70.9, lat: 26.9, label: 'Jaisalmer' },
  { sys: 'akash', lon: 70.0, lat: 23.3, label: 'Kutch' },
  { sys: 'akash', lon: 92.8, lat: 26.6, label: 'Tezpur' },
  { sys: 'akash', lon: 77.6, lat: 34.2, label: 'Leh' },
  { sys: 'spyder', lon: 75.0, lat: 31.6, label: 'Amritsar' },
  { sys: 'spyder', lon: 73.1, lat: 26.3, label: 'Jodhpur' },
  { sys: 'qrsam', lon: 74.4, lat: 31.2, label: 'Firozpur' },
  { sys: 'qrsam', lon: 71.6, lat: 25.7, label: 'Barmer' },
  { sys: 'cuas', lon: 74.8, lat: 34.1, label: 'Srinagar' },
  { sys: 'cuas', lon: 75.4, lat: 32.3, label: 'Pathankot' },
  { sys: 'cuas', lon: 74.9, lat: 31.7, label: 'Amritsar' },
];

export const CITIES = [
  { name: 'New Delhi', lon: 77.21, lat: 28.61, capital: true },
  { name: 'Mumbai', lon: 72.88, lat: 19.08 },
  { name: 'Kolkata', lon: 88.36, lat: 22.57 },
  { name: 'Chennai', lon: 80.27, lat: 13.08 },
  { name: 'Bengaluru', lon: 77.59, lat: 12.97 },
  { name: 'Hyderabad', lon: 78.49, lat: 17.39 },
  { name: 'Nagpur', lon: 79.09, lat: 21.15 },
  { name: 'Srinagar', lon: 74.8, lat: 34.08 },
  { name: 'Guwahati', lon: 91.74, lat: 26.14 },
  { name: 'Ahmedabad', lon: 72.57, lat: 23.02 },
];

export const REGION_LABELS = [
  { name: 'ARABIAN SEA', lon: 65.5, lat: 16, size: 1.4 },
  { name: 'BAY OF BENGAL', lon: 88.5, lat: 15.5, size: 1.4 },
  { name: 'INDIAN OCEAN', lon: 80, lat: 3.5, size: 1.4 },
  { name: 'PAKISTAN', lon: 67.2, lat: 28.3, size: 1.1, dim: true },
  { name: 'CHINA', lon: 88, lat: 33.8, size: 1.1, dim: true },
];

export const CURRENT = {
  id: 'current',
  name: 'India’s air defence today',
  short: 'Current network',
  badge: 'In service',
  asOf: 'December 2026',
  summary:
    'India defends its airspace with four overlapping layers tied together by the IAF’s Integrated Air Command and Control System (IACCS) and the Army’s Akashteer network. The grid was used in combat in May 2025, and new systems are joining it under Mission Sudarshan Chakra, the national air-defence shield announced in August 2025 with a 2035 target.',
  stats: [
    { label: 'S-400 squadrons', value: '4 of 5', detail: 'Delivered under the 2018 deal; the fifth is expected in early 2027. Five more were approved in 2026 (reported).' },
    { label: 'Longest reach', value: '≈ 400 km', detail: 'S-400 with its longest-range missile. A 314 km kill was reported in May 2025.' },
    { label: 'Layers', value: '4', detail: 'Long, medium and short range, plus counter-drone and guns.' },
    { label: 'Command network', value: 'IACCS', detail: 'Fuses military and civil radars into one air picture; Akashteer does this for the Army.' },
    { label: 'Indigenous systems', value: 'Akash, QRSAM', detail: 'Akash-NG and QRSAM are joining service; Project Kusha is developing long-range interceptors.' },
    { label: 'National shield', value: '2035', detail: 'Target year of Mission Sudarshan Chakra, announced on 15 August 2025.' },
  ],
  thenNow: [
    { item: 'S-400', then: '5 systems ordered', now: '4 squadrons in India; 5th due early 2027; 5 more approved' },
    { item: 'Barak-8 / MRSAM', then: 'Missile under development', now: 'In service with the IAF, Army and Navy' },
    { item: 'Akash', then: '25 km, in service', now: 'Akash-NG (70–80 km) finished user trials in Dec 2025' },
    { item: 'Spyder', then: '15 km, in service', now: 'Still in service, joined by QRSAM “Anant Shastra”' },
    { item: 'Command & control', then: 'Not shown', now: 'IACCS and Akashteer link every layer' },
  ],
};

// ---------- Meridian Trishul-X (concept) ----------

export const TRISHUL_LAYERS = [
  { id: 'exo', label: 'Exo-atmospheric', band: '1,000–3,000 km', color: '#9b6bff', text: 'Anti-ballistic and anti-hypersonic intercepts outside the atmosphere, cued by space-based sensors.', fit: 'Trishul-3000' },
  { id: 'high', label: 'High-altitude', band: '200–1,000 km', color: '#3c8cff', text: 'Long-range interceptors for ballistic missile defence and glide vehicles.', fit: 'Trishul-LR' },
  { id: 'upper', label: 'Upper air', band: '100–200 km', color: '#2fd17a', text: 'Advanced SAMs against high-altitude aircraft.', fit: 'Trishul-MR' },
  { id: 'mid', label: 'Mid-level', band: '40–100 km', color: '#ffc23c', text: 'Area-defence SAMs (Akash-NG class) and cruise-missile interception.', fit: 'Trishul-MR' },
  { id: 'low', label: 'Low-level', band: '0–40 km', color: '#ff4f4f', text: 'Counter-UAV and anti-drone point defence for bases and cities.', fit: 'Trishul-SR' },
];

export const INTERCEPTORS = [
  { id: 't3000', name: 'Trishul-3000', role: 'Strategic interceptor', range: '3,000 km', speed: 'Mach 20', alt: 'up to 1,000 km', use: 'BMD / hypersonic', band: '#e8b54a', h: 14 },
  { id: 'tlr', name: 'Trishul-LR', role: 'Long range', range: '1,000 km', speed: 'Mach 20', alt: 'up to 300 km', use: 'Aircraft / cruise / MRBM', band: '#f08a2c', h: 11 },
  { id: 'tmr', name: 'Trishul-MR', role: 'Medium range', range: '200 km', speed: 'Mach 20', alt: 'up to 100 km', use: 'Tactical air defence', band: '#2f6bff', h: 8 },
  { id: 'tsr', name: 'Trishul-SR', role: 'Short range', range: '40 km', speed: 'Mach 5', alt: 'up to 40 km', use: 'UAV / drone / loitering', band: '#f08a2c', h: 5.5 },
];

export const TRISHUL = {
  id: 'trishul',
  name: 'Meridian Trishul-X',
  short: 'Trishul-X',
  badge: 'Concept',
  tagline: 'A shield over India — no threat from the skies',
  motto: 'Detect · Track · Intercept · Neutralise',
  summary:
    'A next-generation, multi-layered, AI-enabled national air defence dome. Space, air, ground and naval sensors feed a National Air Defence Command Centre, which assigns one of four Trishul interceptors to every threat — from drone swarms to hypersonic glide vehicles — across five altitude layers.',
  stats: [
    { label: 'Max range', value: '3,000 km', detail: 'Trishul-3000 strategic interceptor — longest in its class.' },
    { label: 'Interceptor speed', value: 'Mach 20', detail: 'About 24,696 km/h.' },
    { label: 'Reaction time', value: '< 6 s', detail: 'From detection to launch.' },
    { label: 'Max altitude', value: '1,000 km', detail: 'Exo-atmospheric intercepts.' },
    { label: 'Kill probability', value: '≥ 0.98', detail: 'Single shot (Pk).' },
    { label: 'Guidance', value: 'Multi-mode', detail: 'AI + inertial + GNSS + active radar.' },
  ],
  targets: 'Ballistic missiles, hypersonic glide vehicles, aircraft, cruise missiles, UAVs and satellite threats in low Earth orbit',
  architecture: [
    { name: 'Space layer', text: 'Early-warning and tracking satellites' },
    { name: 'Air layer', text: 'AEW&C and fighter integration' },
    { name: 'Ground layer', text: 'Radars, SAMs and launchers' },
    { name: 'Naval layer', text: 'Sea-based air defence' },
    { name: 'NADCC', text: 'National Air Defence Command Centre with an AI threat engine (detection, classification, prediction, engagement)' },
    { name: 'Tri-service & ISRO', text: 'IAF, Army, Navy, DRDO and ISRO in one network' },
  ],
  coverage: ['Pan-India integrated coverage', 'Complete border shield', 'Critical assets protection', 'Mobile and fixed units (hybrid deployment)', 'Redundant, survivable network'],
  advantages: [
    'Nationwide air defence dome',
    '3,000 km strategic reach',
    'Mach 20 hypersonic interception',
    'Multi-layered and scalable',
    'AI-enabled, autonomous response',
    'Tri-service and space integration',
    'Future-ready for new threats',
  ],
  hotspots: [
    { id: 'satellites', label: 'Space layer', text: 'Early-warning satellites watch for launches anywhere in the region and track threats through boost and midcourse.', bullets: ['Launch detection', 'Midcourse tracking', 'Data fusion with ISRO'] },
    { id: 'nadcc', label: 'NADCC', text: 'The National Air Defence Command Centre runs the AI threat engine: it detects, classifies, predicts the path and picks the interceptor in under six seconds.', bullets: ['AI threat engine', 'Tri-service integration', 'Reaction time < 6 s'] },
    { id: 'dome', label: 'Five-layer dome', text: 'Five overlapping altitude layers from the ground to 3,000 km, so a threat that leaks through one layer meets the next.', bullets: ['Exo-atmospheric to low-level', '360° coverage', 'Resilient, jam-proof network'] },
    { id: 'batteries', label: 'Trishul batteries', text: 'Mobile and fixed launcher batteries spread across India, with radars and canisterised Trishul interceptors.', bullets: ['Hybrid fixed and mobile deployment', 'All-weather operation', 'Redundant and survivable'] },
  ],
};

// Concept batteries and the command centre (illustrative).
export const TRISHUL_SITES = [
  { lon: 77.0, lat: 28.4, kind: 'nadcc', label: 'NADCC' },
  { lon: 74.8, lat: 31.4 },
  { lon: 71.8, lat: 26.2 },
  { lon: 77.6, lat: 34.0 },
  { lon: 88.6, lat: 26.9 },
  { lon: 94.0, lat: 27.6 },
  { lon: 72.9, lat: 19.2 },
  { lon: 80.3, lat: 13.2 },
  { lon: 78.5, lat: 17.4 },
  { lon: 85.8, lat: 20.3 },
  { lon: 79.1, lat: 21.1 },
  { lon: 76.3, lat: 10.0 },
];

// ---------- missions ----------
export const AD_LENGTH = 30;

// Threat kinds: aircraft, awacs, cruise, drone, ballistic, hgv.
// path: [[lon, lat, altKm], …] traversed from t0 to t1. kill: time hit.
// shots: interceptor launches { from: [lon, lat], t, threat, layer }.
export const AD_MISSIONS = [
  {
    id: 'battery',
    tab: 'current',
    kind: 'battery',
    label: 'S-400 battery engagement',
    summary: 'The four steps from your infographic, on the ground: the surveillance radar sweeps, the command post assigns the threat, the fire-control radar locks on and a launcher fires two missiles.',
    phases: [
      { t: 0, label: '1 · Surveillance', text: 'The 91N6E radar sweeps 360° and tracks up to 300 targets.' },
      { t: 5, label: 'Threat detected', text: 'A hostile aircraft is classified 60 km out and closing.' },
      { t: 8, label: '2 · Command post', text: 'The 55K6E command post prioritises it and picks a launcher.' },
      { t: 11, label: '3 · Fire control', text: 'The 92N6E fire-control radar turns and locks on.' },
      { t: 14, label: '4 · Launcher up', text: 'The launcher raises its four canisters.' },
      { t: 17, label: 'Launch', text: 'Two missiles cold-launch, then ignite and turn toward the target.' },
      { t: 25.5, label: 'Intercept', text: 'Proximity fuse — target destroyed.' },
      { t: 27.5, label: 'Assessment', text: 'Kill confirmed; the battery resets.' },
    ],
  },
  {
    id: 'layered',
    tab: 'current',
    kind: 'map',
    label: 'Layered defence: mixed raid',
    summary: 'A raid from the west on the Punjab–Rajasthan sector. IACCS hands each threat to the right layer: S-400 for the aircraft, MRSAM and Akash for cruise missiles, SPYDER, QRSAM and guns for the drones.',
    focus: { lon: 74.0, lat: 29.8, dist: 125, height: 95 },
    threats: [
      { id: 'a1', kind: 'aircraft', path: [[66.5, 30.5, 9], [69.8, 30.2, 9]], t0: 0, t1: 24, kill: 9 },
      { id: 'c1', kind: 'cruise', path: [[68.2, 31.4, 0.4], [74.9, 31.6, 0.4]], t0: 4, t1: 24, kill: 15.5 },
      { id: 'c2', kind: 'cruise', path: [[68.4, 28.2, 0.4], [73.0, 26.3, 0.4]], t0: 6, t1: 26, kill: 18.5 },
      { id: 'd1', kind: 'drone', path: [[72.6, 31.9, 1.5], [74.9, 31.6, 0.5]], t0: 2, t1: 28, kill: 20.5 },
      { id: 'd2', kind: 'drone', path: [[72.4, 31.0, 1.5], [74.4, 31.2, 0.5]], t0: 3, t1: 28, kill: 22 },
      { id: 'd3', kind: 'drone', path: [[71.5, 30.0, 1.5], [73.4, 29.9, 0.5]], t0: 2, t1: 28, kill: 23.5 },
      { id: 'd4', kind: 'drone', path: [[71.6, 27.4, 1.5], [70.9, 26.9, 0.5]], t0: 6, t1: 28, kill: 25 },
    ],
    shots: [
      { from: [75.6, 31.4], t: 5.5, threat: 'a1', layer: 'long' },
      { from: [74.9, 30.2], t: 12.5, threat: 'c1', layer: 'medium' },
      { from: [73.4, 29.9], t: 16, threat: 'c2', layer: 'medium' },
      { from: [75.0, 31.6], t: 19, threat: 'd1', layer: 'short' },
      { from: [74.4, 31.2], t: 20.5, threat: 'd2', layer: 'short' },
      { from: [73.4, 29.9], t: 22.2, threat: 'd3', layer: 'cuas' },
      { from: [70.9, 26.9], t: 23.8, threat: 'd4', layer: 'cuas' },
    ],
    phases: [
      { t: 0, label: 'Raid detected', text: 'IACCS fuses radar tracks: one aircraft, two cruise missiles, four drones.' },
      { t: 5.5, label: 'Long range', text: 'S-400 engages the aircraft before it can launch.' },
      { t: 12.5, label: 'Medium range', text: 'MRSAM and Akash take the low-flying cruise missiles.' },
      { t: 19, label: 'Short range', text: 'SPYDER and QRSAM engage the drones nearing the bases.' },
      { t: 22.2, label: 'Inner layer', text: 'Guns and anti-drone systems finish the last drones.' },
      { t: 26, label: 'All clear', text: 'Seven threats, seven intercepts — none reached its target.' },
    ],
  },
  {
    id: 'longkill',
    tab: 'current',
    kind: 'map',
    label: 'S-400 long-range kill (≈ 314 km)',
    summary: 'Recreates the engagement reported in 2025: an S-400 in the Punjab sector hits a special-mission aircraft orbiting about 314 km away, far behind the border.',
    focus: { lon: 72.7, lat: 30.6, dist: 175, height: 120 },
    threats: [{ id: 'aew', kind: 'awacs', orbit: { lon: 72.4, lat: 31.6, r: 35 }, alt: 9, t0: 0, t1: 30, kill: 21 }],
    shots: [{ from: [75.6, 31.4], t: 11, threat: 'aew', layer: 'long', loft: 42 }],
    phases: [
      { t: 0, label: 'Track', text: 'An airborne early-warning aircraft orbits deep across the border.' },
      { t: 6, label: 'Engagement', text: 'At about 314 km it is inside the S-400’s longest-range envelope.' },
      { t: 11, label: 'Launch', text: 'A long-range missile climbs high to save energy.' },
      { t: 17, label: 'Terminal', text: 'It dives on the target with its own active seeker.' },
      { t: 21, label: 'Intercept', text: 'Reported as one of the longest surface-to-air kills on record.' },
    ],
  },
  {
    id: 'hgv',
    tab: 'trishul',
    kind: 'map',
    label: 'Hypersonic glide vehicle intercept',
    summary: 'Space-layer satellites see a launch far to the north-west; the NADCC AI engine predicts the glide path and fires a Trishul-3000 that kills it in the high-altitude layer.',
    focus: { lon: 76, lat: 27, dist: 330, height: 230 },
    threats: [{ id: 'h1', kind: 'hgv', path: [[62, 40, 0], [66, 37, 120], [71, 33, 80], [77.2, 28.6, 0]], t0: 2, t1: 28, kill: 18 }],
    shots: [{ from: [79.1, 21.1], t: 9.5, threat: 'h1', layer: 'high', loft: 70 }],
    phases: [
      { t: 0, label: 'Space watch', text: 'Early-warning satellites scan the region.' },
      { t: 2, label: 'Launch detected', text: 'Boost plume seen; a glide vehicle separates.' },
      { t: 6, label: 'AI threat engine', text: 'The NADCC classifies it and predicts the glide path.' },
      { t: 9.5, label: 'Trishul-3000', text: 'Launched under six seconds after the decision.' },
      { t: 18, label: 'Intercept', text: 'Mach 20 hit-to-kill in the high-altitude layer.' },
      { t: 22, label: 'Debris', text: 'Fragments fall harmlessly short of the border.' },
    ],
  },
  {
    id: 'saturation',
    tab: 'trishul',
    kind: 'map',
    label: 'Saturation raid — all five layers',
    summary: 'A ballistic missile, aircraft, cruise missiles and a drone swarm arrive at once from land and sea. Every layer of the dome fires at the same time.',
    focus: { lon: 79, lat: 23, dist: 380, height: 300 },
    threats: [
      { id: 'b1', kind: 'ballistic', path: [[63, 36, 0], [70, 33, 300], [77.2, 28.6, 0]], t0: 1, t1: 25, kill: 13 },
      { id: 'a1', kind: 'aircraft', path: [[65, 25, 12], [70.5, 24.5, 12]], t0: 0, t1: 24, kill: 15.5 },
      { id: 'c1', kind: 'cruise', path: [[66, 15, 0.5], [72.9, 19.1, 0.5]], t0: 2, t1: 27, kill: 19 },
      { id: 'c2', kind: 'cruise', path: [[92, 13, 0.5], [80.3, 13.1, 0.5]], t0: 2, t1: 27, kill: 20 },
      { id: 'd1', kind: 'drone', path: [[90.5, 29.5, 3], [92.8, 26.6, 0.5]], t0: 3, t1: 28, kill: 22.5 },
      { id: 'd2', kind: 'drone', path: [[89.5, 29.4, 3], [91.7, 26.1, 0.5]], t0: 3, t1: 28, kill: 23.2 },
      { id: 'd3', kind: 'drone', path: [[88.6, 29.0, 3], [88.6, 26.9, 0.5]], t0: 3, t1: 28, kill: 24 },
    ],
    shots: [
      { from: [77.0, 28.4], t: 7, threat: 'b1', layer: 'exo', loft: 60 },
      { from: [71.8, 26.2], t: 11, threat: 'a1', layer: 'upper' },
      { from: [72.9, 19.2], t: 15.5, threat: 'c1', layer: 'mid' },
      { from: [80.3, 13.2], t: 16.5, threat: 'c2', layer: 'mid' },
      { from: [94.0, 27.6], t: 20.5, threat: 'd1', layer: 'low' },
      { from: [94.0, 27.6], t: 21.2, threat: 'd2', layer: 'low' },
      { from: [88.6, 26.9], t: 22, threat: 'd3', layer: 'low' },
    ],
    phases: [
      { t: 0, label: 'Multi-axis raid', text: 'Threats from the north-west, the Arabian Sea, the Bay of Bengal and the north-east.' },
      { t: 7, label: 'Exo layer', text: 'Trishul-3000 goes for the ballistic missile above the atmosphere.' },
      { t: 11, label: 'Upper air', text: 'Trishul-MR engages the strike aircraft.' },
      { t: 15.5, label: 'Mid-level', text: 'Coastal batteries take the sea-skimming cruise missiles.' },
      { t: 20.5, label: 'Low-level', text: 'Trishul-SR shreds the drone swarm.' },
      { t: 25, label: 'Dome holds', text: 'Seven threats, seven kills.' },
    ],
  },
];
