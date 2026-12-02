// Compare mode: every flying platform on the site with the same set of
// figures. Concept figures are design targets from the blueprints.

export const METRICS = [
  { id: 'speed', label: 'Top speed', unit: 'km/h', log: false },
  { id: 'range', label: 'Range', unit: 'km', log: true },
  { id: 'ceiling', label: 'Ceiling', unit: 'm', log: false },
  { id: 'mtow', label: 'Max take-off weight', unit: 'kg', log: true },
  { id: 'length', label: 'Length', unit: 'm', log: true },
  { id: 'span', label: 'Span / rotor', unit: 'm', log: true },
];

export const PLATFORMS = [
  {
    id: 'su30',
    name: 'Sukhoi Su-30MKI',
    segment: 'fighter-aircraft',
    type: 'real',
    role: 'Twin-seat multirole fighter',
    crew: '2',
    values: { speed: 2120, range: 3000, ceiling: 17300, mtow: 38800, length: 21.9, span: 14.7 },
    height: 6.36,
    notes: { range: 'Internal fuel', speed: 'Mach 2.0 at altitude' },
  },
  {
    id: 'fx31',
    name: 'Meridian FX-31 Vayu',
    segment: 'fighter-aircraft',
    type: 'concept',
    role: 'Stealth multirole fighter',
    crew: '1',
    values: { speed: 3500, range: 5500, ceiling: 37650, mtow: 42500, length: 22.8, span: 15.6 },
    height: 6.4,
    notes: { range: 'Ferry, with external tanks', speed: 'Mach 2.83' },
  },
  {
    id: 'rudra',
    name: 'RudraStealth-X',
    segment: 'attack-helicopters',
    type: 'concept',
    role: 'Stealth attack helicopter',
    crew: '2',
    values: { speed: 1235, range: 8000, ceiling: 9000, mtow: 16500, length: 17.5, span: 14.8 },
    height: 4.8,
    notes: { range: 'Ferry, with external tanks', speed: 'Mach 1.0 concept figure' },
  },
  {
    id: 'garud',
    name: 'GarudLift-X',
    segment: 'helicopters',
    type: 'concept',
    role: 'Tandem-rotor heavy lift',
    crew: '3–5 + 55–60 troops',
    values: { speed: 610, range: 7500, ceiling: 8000, mtow: 68000, length: 30.5, span: 21.3 },
    height: 8.4,
    notes: { range: 'With auxiliary tanks' },
  },
  {
    id: 'vayu',
    name: 'Vayu-LT',
    segment: 'helicopters',
    type: 'concept',
    role: 'Light utility helicopter',
    crew: '2 + 10–12 troops',
    values: { speed: 300, range: 1500, ceiling: 6500, mtow: 7000, length: 14.2, span: 12.6 },
    height: 4.1,
  },
  {
    id: 'meridian',
    name: 'Meridian NX-750',
    segment: 'passenger-aircraft',
    type: 'concept',
    role: 'Long-range widebody airliner',
    crew: '350 passengers',
    values: { speed: 1060, range: 16800, ceiling: 13100, mtow: 345000, length: 83.6, span: 68.4 },
    height: 22.1,
    notes: { speed: 'Cruise, Mach 0.86' },
  },
  {
    id: 'aurora',
    name: 'Aurora X-900 Mk III',
    segment: 'strategic-heavy-lift',
    type: 'concept',
    role: 'Nuclear flying aircraft carrier',
    crew: '600 + 32 fighters',
    values: { speed: 1800, range: null, ceiling: null, mtow: 3400000, length: 185, span: 480 },
    height: 40,
    notes: { range: 'Unlimited — nuclear powered', ceiling: 'Not given in the blueprint', speed: 'Dash on afterburner' },
  },
];

export const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));

export function formatValue(m, v) {
  if (v == null) return '—';
  if (m.unit === 'm' && v < 1000) return `${v.toLocaleString('en-IN')} m`;
  return `${Math.round(v).toLocaleString('en-IN')} ${m.unit}`;
}

// Bar length 0–1 for a pair; log scale where values differ by orders of magnitude.
export function barLength(m, v, other) {
  if (v == null) return m.id === 'range' ? 1 : 0;
  const top = Math.max(v, other ?? 0);
  if (!top) return 0;
  if (!m.log) return v / top;
  const lo = Math.min(v, other ?? v) / 10;
  return Math.max(0.04, Math.log(v / lo) / Math.log(top / lo));
}
