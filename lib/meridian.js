// Passenger Aircraft segment data: the Meridian NX-750 concept airliner.
// Figures come from the Revision F blueprint in the AVGEEKS source folder.
// Model space: nose along -Z, wheels on the ground at y = 0 (1 unit ≈ 1 m).

export const MERIDIAN = {
  id: 'meridian',
  name: 'Meridian NX-750',
  short: 'NX-750',
  tagline: 'Higher comfort · greater cargo · optimised for long-haul',
  role: 'Long-range widebody twinjet',
  operator: 'Revision F · entry into service 2038 (projected)',
  summary:
    'A next-generation widebody twinjet with a dual-deck cabin: 350 passengers on the main deck, and a service deck below for cargo, a dedicated crew rest module and the systems bay. It flies 16,800 km at Mach 0.86 on two 115,000 lbf engines.',
  stats: [
    { label: 'Capacity', value: '350 pax', detail: 'Fixed three-class layout: 44 business, 56 premium economy and 250 economy.' },
    { label: 'Range', value: '16,800 km', detail: 'About 9,100 nmi — Delhi to New York or Mumbai to Los Angeles non-stop.' },
    { label: 'Cruise speed', value: 'Mach 0.86', detail: 'About 1,060 km/h.' },
    { label: 'Service ceiling', value: '43,000 ft', detail: 'About 13,100 m.' },
    { label: 'MTOW', value: '345,000 kg', detail: 'Maximum take-off weight. Empty weight is 163,000 kg.' },
    { label: 'Engines', value: '2 × AE-900', detail: 'Meridian AE-900 high-bypass turbofans, about 115,000 lbf of thrust each.' },
    { label: 'Cargo', value: '200–240 m³', detail: 'Two full-length holds on the service deck, LD-3 / LD-11 and pallet compatible.' },
    { label: 'Cabin height', value: '3.20 m', detail: 'Main deck. The service deck below is 2.40 m high.' },
    { label: 'Fuselage width', value: '7.82 m', detail: 'External. The cabin inside is 6.58 m wide and 66.8 m long.' },
    { label: 'Dimensions', value: '83.6 × 68.4 m', detail: 'Length 83.6 m, wingspan 68.4 m, height 22.1 m.' },
  ],
  hotspots: [
    { id: 'cockpit', label: 'Flight deck', pos: [0, 8.9, -38.6], text: 'A two-pilot flight deck with AI-based operations support: the systems watch engine and airframe health and flag maintenance before a fault grounds the aircraft.', bullets: ['Two-crew glass cockpit', 'AI-based predictive maintenance', 'Long-haul crew rotation via the rest module'] },
    { id: 'cabin', label: 'Main deck — 350 seats', pos: [-3.2, 8.4, -14], text: 'A 66.8 m cabin with a 3.20 m ceiling — higher than any widebody flying today. Business is 1-2-1, premium economy 2-4-2 and economy 3-4-3.', bullets: ['44 business (1-2-1)', '56 premium economy (2-4-2)', '250 economy (3-4-3)'] },
    { id: 'cargo', label: 'Service deck — cargo holds', pos: [3.6, 4.2, -20], text: 'Below the main deck is a full service deck. Forward and aft holds each take 100–120 m³ through wide 3.8 × 3.0 m doors, and accept LD-3, LD-11 and PMC pallets.', bullets: ['200–240 m³ total', 'Wide cargo doors 3.8 × 3.0 m', 'Optional automated cargo handling'] },
    { id: 'crewrest', label: 'Crew rest module', pos: [3.4, 4.6, -2], text: 'A dedicated, isolated crew rest zone between the holds with 12–16 berths, insulated from noise and light, with its own temperature control and ventilation.', bullets: ['12–16 rest berths (expandable)', 'Noise and light insulated', 'Controlled temperature and ventilation'] },
    { id: 'avionics', label: 'Systems & avionics bay', pos: [3.2, 4.3, 6.4], text: 'The systems bay sits on the service deck next to the crew rest module, so technicians can reach avionics racks without opening the cabin floor.', bullets: ['Accessible avionics racks', 'AI health monitoring', 'Next-gen lighter, stronger materials'] },
    { id: 'engine', label: 'AE-900 engines', pos: [11.8, 5.0, -5.6], text: 'Two Meridian AE-900 high-bypass turbofans of about 115,000 lbf each. Big fans and next-gen aerodynamics give the higher fuel efficiency the blueprint claims.', bullets: ['≈ 115,000 lbf each', 'High-bypass turbofan', 'Thrust reversers for short rollouts'] },
    { id: 'wing', label: 'Wing & high-lift', pos: [22, 6.9, 7.5], text: 'A 68.4 m swept wing with upswept raked tips, flaps for take-off and landing and spoilers that dump lift on touchdown.', bullets: ['68.4 m span', 'Fowler flaps and spoilers', 'Raked, upswept wingtips'] },
    { id: 'gear', label: 'Landing gear', pos: [5.8, 1.9, 6.1], text: 'Two six-wheel main bogies spread the 345-tonne take-off weight; a twin-wheel nose gear steers on the ground.', bullets: ['2 × six-wheel main bogies', 'Twin-wheel steerable nose gear', 'Retracts into the wing root and belly'] },
    { id: 'tail', label: 'Tail & fin', pos: [0, 17.5, 33.5], text: 'A tall swept fin carries the Meridian chevron and the Indian tricolour. The total height of the aircraft to the fin tip is 22.1 m.', bullets: ['Height 22.1 m', 'All-moving horizontal stabiliser', 'Fin-mounted Meridian livery'] },
  ],
  variants: [
    { id: 'pax', label: 'NX-750', note: '350 passengers · standard model' },
    { id: 'f', label: 'NX-750F', note: 'Freighter · ≈ 240 m³ cargo, main-deck cargo door' },
    { id: 'lr', label: 'NX-750LR', note: 'Ultra-long range · ≈ 17,500 km' },
  ],
  cabin: [
    { cls: 'Business', seats: 44, layout: '1-2-1', color: '#3d6fe0' },
    { cls: 'Premium Economy', seats: 56, layout: '2-4-2', color: '#a35ad8' },
    { cls: 'Economy', seats: 250, layout: '3-4-3', color: '#e8c071' },
  ],
  missions: [
    { name: 'Intercontinental long-haul', text: 'Non-stop routes up to 16,800 km, such as India to the US west coast.' },
    { name: 'High-density trunk routes', text: '350 seats in a fixed three-class cabin for busy city pairs.' },
    { name: 'Ultra-long-haul (LR)', text: 'About 17,500 km with the crew rotating through the rest module.' },
    { name: 'Dedicated freight (F)', text: 'About 240 m³ of cargo with a main-deck cargo door.' },
  ],
  innovations: [
    'Extended fuselage for more seats and cargo',
    'Higher cabin ceiling (3.20 m)',
    'Expanded cargo volume (200–240 m³)',
    'Dedicated crew rest module',
    'Next-gen materials: lighter, stronger, more durable',
    'Quieter cabin with better air quality',
    'AI-based predictive maintenance',
  ],
  advantages: [
    'Enhanced passenger comfort — higher cabin and more space',
    'Large cargo capability — 200–240 m³',
    'Dedicated crew rest module for long-haul',
    'Higher fuel efficiency — next-gen engines and aerodynamics',
    'Long-range, multi-role operations',
  ],
};

export const VARIANT_TITLE = { pax: 'NX-750', f: 'NX-750F', lr: 'NX-750LR' };

// Flight missions. Times are seconds from mission start.
export const FLIGHT_LENGTH = 30;

export const FLIGHT_SCENARIOS = [
  {
    id: 'departure',
    variant: 'pax',
    label: 'Take-off & climb-out',
    summary: 'Lined up on a 4 km runway, full take-off thrust, rotation at about 270 km/h, gear and flaps up, and a climb through the cloud base.',
    phases: [
      { t: 0, label: 'Line-up', text: 'Holding on the runway centreline, flaps set for take-off.' },
      { t: 1.5, label: 'Take-off thrust', text: 'Both AE-900s spool up to full take-off power.' },
      { t: 5, label: 'Take-off roll', text: 'Accelerating down the centreline lights.' },
      { t: 12.5, label: 'Rotate', text: 'The nose lifts at about 270 km/h.' },
      { t: 14, label: 'Lift-off', text: '345 tonnes leave the runway.' },
      { t: 16, label: 'Gear up', text: 'Positive climb — main bogies fold into the wing root.' },
      { t: 21, label: 'Flaps up', text: 'Flaps retract as the speed builds.' },
      { t: 24, label: 'Climb', text: 'Climb thrust set, up through the cloud base.' },
    ],
  },
  {
    id: 'arrival',
    variant: 'pax',
    label: 'Approach & landing',
    summary: 'On the 3° glide path: gear down, full flaps, flare and touchdown, then spoilers, reverse thrust and brakes bring it down to taxi speed.',
    phases: [
      { t: 0, label: 'Final approach', text: 'Established on the 3° glide path.' },
      { t: 0.6, label: 'Gear down', text: 'Six-wheel bogies lowered and locked.' },
      { t: 3, label: 'Landing flaps', text: 'Full flap for the lowest approach speed.' },
      { t: 11.4, label: 'Flare', text: 'Nose raised to cushion the touchdown.' },
      { t: 13, label: 'Touchdown', text: 'Main gear on the aiming point.' },
      { t: 13.4, label: 'Spoilers & reverse', text: 'Spoilers dump lift; reversers and brakes slow it.' },
      { t: 22, label: 'Reversers stowed', text: 'Below about 110 km/h the reversers close.' },
      { t: 26.5, label: 'Taxi', text: 'Slowed to taxi speed to clear the runway.' },
    ],
  },
  {
    id: 'cruise',
    variant: 'lr',
    label: 'Ultra-long-haul cruise (LR)',
    summary: 'The NX-750LR above the clouds at Mach 0.86: a step climb as the fuel burns off, then a gentle turn around weather picked up by its AI route planning.',
    phases: [
      { t: 0, label: 'Cruise FL410', text: 'Mach 0.86, about 1,060 km/h, 14 hours into a 17,500 km flight.' },
      { t: 7, label: 'Step climb', text: 'Lighter after hours of fuel burn, it climbs for better efficiency.' },
      { t: 13, label: 'FL430', text: 'Level at the 43,000 ft service ceiling.' },
      { t: 16, label: 'Weather deviation', text: 'AI route planning steers around a storm cell ahead.' },
      { t: 23, label: 'Back on track', text: 'Rejoins the great-circle route.' },
      { t: 27, label: 'Crew change', text: 'The relief crew takes over from the rest module.' },
    ],
  },
  {
    id: 'freight',
    variant: 'f',
    label: 'Freighter turnaround (F)',
    summary: 'The NX-750F on a cargo stand: the main-deck cargo door swings up, a K-loader lifts pallets to the sill and five pallets roll inside before engine start.',
    phases: [
      { t: 0, label: 'On stand', text: 'Chocks in, ground power on.' },
      { t: 1, label: 'Door open', text: 'The main-deck cargo door swings up and out.' },
      { t: 4, label: 'Loading', text: 'The K-loader lifts each pallet to the sill and rolls it in.' },
      { t: 24, label: 'Door closed', text: 'Five pallets secured on the main deck.' },
      { t: 27, label: 'Engine start', text: 'Engines spool up for departure.' },
    ],
  },
];
