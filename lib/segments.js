// Segment and platform data. Real platforms use public figures; concept
// platforms come from the blueprints in the AVGEEKS source folders.

export const MOTTOS = {
  iaf: {
    deva: 'नभः स्पृशं दीप्तम्',
    english: 'Touch the sky with glory — Indian Air Force',
  },
  army: {
    deva: 'स्वयं से पहले सेवा',
    english: 'Service before self — Indian Army',
  },
  airDefence: {
    deva: 'आकाशे शत्रून् जहि',
    english: 'Kill the enemy in the sky — Corps of Army Air Defence',
  },
  world: {
    deva: 'वसुधैव कुटुम्बकम्',
    english: 'The world is one family',
  },
};

export const SEGMENTS = [
  {
    slug: 'fighter-aircraft',
    render: { src: '/renders/su30.webp', og: '/og/su30.jpg', alt: 'Su-30MKI rendered in Blender' },
    index: '01',
    name: 'Fighter Aircraft',
    motto: MOTTOS.iaf,
    status: 'live',
    summary:
      'Air superiority and deep strike. The Su-30MKI is the backbone of the Indian Air Force fighter fleet; the Meridian FX-31 Vayu is a stealth concept built for speed and altitude.',
    platforms: [
      { name: 'Sukhoi Su-30MKI', type: 'real' },
      { name: 'Meridian FX-31 Vayu', type: 'concept' },
    ],
  },
  {
    slug: 'attack-helicopters',
    render: { src: '/renders/rudra.webp', og: '/og/rudra.jpg', alt: 'RudraStealth-X rendered in Blender' },
    index: '02',
    name: 'Attack Helicopters',
    motto: MOTTOS.army,
    status: 'live',
    summary:
      'Low-level armed rotorcraft for anti-armour and close support. RudraStealth-X is a stealth attack helicopter concept with an internal weapons bay and a nose cannon.',
    platforms: [{ name: 'RudraStealth-X', type: 'concept' }],
  },
  {
    slug: 'helicopters',
    render: { src: '/renders/garud.webp', og: '/og/garud.jpg', alt: 'GarudLift-X rendered in Blender' },
    index: '03',
    name: 'Helicopters',
    motto: MOTTOS.iaf,
    status: 'live',
    summary:
      'Utility and heavy-lift rotorcraft. GarudLift-X is a tandem-rotor concept for 26-tonne loads; Vayu-LT is a light utility concept carrying 10–12 troops.',
    platforms: [
      { name: 'GarudLift-X', type: 'concept' },
      { name: 'Vayu-LT', type: 'concept' },
    ],
  },
  {
    slug: 'passenger-aircraft',
    render: { src: '/renders/meridian.webp', og: '/og/meridian.jpg', alt: 'Meridian NX-750 rendered in Blender' },
    index: '04',
    name: 'Passenger Aircraft',
    motto: MOTTOS.world,
    status: 'live',
    summary:
      'Long-haul civil transport. The Meridian NX-750 is a 350-seat, dual-deck airliner concept with a 16,800 km range and F and LR variants.',
    platforms: [{ name: 'Meridian NX-750', type: 'concept' }],
  },
  {
    slug: 'strategic-heavy-lift',
    render: { src: '/renders/aurora.webp', og: '/og/aurora.jpg', alt: 'Aurora X-900 Mk III rendered in Blender' },
    index: '05',
    name: 'Strategic Heavy Lift',
    motto: MOTTOS.iaf,
    status: 'live',
    summary:
      'Global reach at massive scale. The Aurora X-900 Mk III is a nuclear-powered flying-carrier concept: 480 m span, 32 embarked fighters, 8 refuelling stations and 600 crew.',
    platforms: [
      { name: 'Aurora X-900 Mk III', type: 'concept' },
      { name: 'Sukhoi Su-57 (air wing)', type: 'real' },
    ],
  },
  {
    slug: 'air-defence-systems',
    render: { src: '/renders/battery.webp', og: '/og/battery.jpg', alt: 'S-400 battery layout rendered in Blender' },
    index: '06',
    name: 'Air Defence Systems',
    motto: MOTTOS.airDefence,
    status: 'live',
    summary:
      "India's four-layer air defence grid today — S-400, MRSAM/Barak-8, Akash, SPYDER, QRSAM and counter-drone guns, tied together by IACCS — alongside the Meridian Trishul-X, a five-layer national defence-dome concept with four interceptor types.",
    platforms: [
      { name: 'India’s air defence network', type: 'real' },
      { name: 'Meridian Trishul-X', type: 'concept' },
    ],
  },
];

export function getSegment(slug) {
  return SEGMENTS.find((s) => s.slug === slug);
}
