// Attack Helicopters segment data: RudraStealth-X concept.
// Figures come from the RudraStealth-X blueprint in the AVGEEKS source folder.
// Model space: nose points along -Z, about 17.5 units long (1 unit ≈ 1 m).

export const RUDRA = {
  id: 'rudrastealth-x',
  name: 'RudraStealth-X',
  short: 'RudraStealth-X',
  tagline: 'The invisible strike force',
  pillars: ['Strike', 'Recon', 'Survive', 'Dominate'],
  role: 'Next-generation stealth attack helicopter',
  operator: 'Indian Air Force (concept)',
  summary:
    'A two-seat stealth attack helicopter concept that pairs a faceted, radar-absorbent airframe with high speed and long reach. Weapons ride inside side bays until the moment of launch, and a nose cannon covers close-in work. It is built for deep strike, anti-armour and SEAD missions, including high-altitude operations along the LAC and LoC.',
  stats: [
    { label: 'Max speed', value: 'Mach 1.0', detail: 'About 1,235 km/h, a concept figure far beyond any rotorcraft flying today.' },
    { label: 'Combat radius', value: '≈ 4,000 km', detail: 'Out-and-back radius with a full mission load.' },
    { label: 'Range', value: '≈ 8,000 km', detail: 'Ferry range with external tanks fitted.' },
    { label: 'Ceiling', value: '≈ 9,000 m', detail: 'About 30,000 ft, for operations over Himalayan passes.' },
    { label: 'Endurance', value: '10–12 h', detail: 'Long loiter for armed reconnaissance and escort.' },
    { label: 'MTOW', value: '≈ 16,500 kg', detail: 'Maximum take-off weight.' },
    { label: 'Crew', value: '2', detail: 'Pilot and weapon systems officer in tandem.' },
    { label: 'Dimensions', value: '17.5 × 4.8 m', detail: 'Length 17.5 m, height 4.8 m, main rotor diameter 14.8 m.' },
  ],
  hotspots: [
    {
      id: 'sensors',
      label: 'Nose sensor turret',
      pos: [0, -1.05, -6.75],
      text: 'A stabilised ball under the nose fuses radar, electro-optical/infrared cameras and electronic support measures into one target picture.',
      bullets: ['Sensor fusion: radar + EO/IR + ESM', 'AI-enabled targeting and decision support', 'Day, night and bad-weather targeting'],
    },
    {
      id: 'cannon',
      label: '20/30 mm chain cannon',
      pos: [0, -1.45, -5.4],
      text: 'An internally mounted chain cannon with a high rate of fire. It slews with the crew’s helmet sight, so the gun points wherever the gunner looks.',
      bullets: ['20 or 30 mm calibre', 'Helmet-cued aiming', 'Close-in fire support and self-defence'],
    },
    {
      id: 'cockpit',
      label: 'Tandem cockpit',
      pos: [0, 1.25, -4.4],
      text: 'Pilot and weapon systems officer sit in tandem under a faceted canopy coated to reduce radar returns from the cockpit.',
      bullets: ['Helmet-mounted display with target cueing', 'Manned–unmanned teaming with combat drones', 'Secure real-time datalink to IAF and tri-service networks'],
    },
    {
      id: 'bay',
      label: 'Internal weapons bay',
      pos: [1.45, -0.75, -0.9],
      text: 'Missiles and rockets ride inside side bays behind gull-wing doors. The doors open only for launch, then close again so the airframe stays stealthy.',
      bullets: ['Air-to-surface missiles (precision strike, anti-armour)', 'Air-to-air missiles (short and medium range)', 'Multi-role guided rockets: HE, thermobaric, anti-structure'],
    },
    {
      id: 'rotor',
      label: 'Low-noise main rotor',
      pos: [0, 2.6, 0.2],
      text: 'A five-blade rotor shaped to cut blade-slap, with an advanced flight control system for instant turns and a 360° attack envelope.',
      bullets: ['Acoustic suppression', 'Advanced flight control system (AFCS)', 'Rotor diameter about 14.8 m'],
    },
    {
      id: 'engines',
      label: 'Engines & IR suppression',
      pos: [0.95, 1.55, 2.4],
      text: 'Twin turboshafts breathe through shielded intakes, and the hot exhaust is mixed with cool air and directed upward to hide it from heat-seeking missiles.',
      bullets: ['Infrared signature reduction', 'Exhaust vented upward, away from ground threats', 'Shielded intakes hide engine faces from radar'],
    },
    {
      id: 'skin',
      label: 'Stealth shaping & RAM',
      pos: [1.25, 0.55, -2.4],
      text: 'Flat, angled panels bounce radar energy away from the emitter, and radar-absorbent material soaks up the rest. The blueprint quotes a radar cross-section of about 0.01–0.05 m².',
      bullets: ['RCS ≈ 0.01–0.05 m²', 'Radar-absorbent coating', 'Reduced visual and electronic signature'],
    },
    {
      id: 'ew',
      label: 'EW suite',
      pos: [0, 1.95, 1.2],
      text: 'An integrated electronic-warfare suite warns of radar and missile threats and can jam or deceive them.',
      bullets: ['Jamming and deception', 'Missile approach warning', 'Countermeasure dispensers'],
    },
    {
      id: 'tail',
      label: 'Ducted tail rotor',
      pos: [0.45, 1.05, 8.35],
      text: 'A shrouded fan in the tail replaces an open tail rotor. It is quieter, safer near the ground, and the shroud hides the spinning blades from radar.',
      bullets: ['Lower noise and radar return', 'Protected from strikes in tight valleys', 'Canted fin adds yaw stability at speed'],
    },
  ],
  weapons: [
    { name: 'Air-to-surface missiles', note: 'Precision strike, anti-armour' },
    { name: 'Air-to-air missiles', note: 'Short and medium range' },
    { name: 'Multi-role guided rockets', note: 'HE, thermobaric, anti-structure' },
    { name: '20 / 30 mm chain cannon', note: 'Internal, high rate of fire' },
  ],
  missions: [
    { name: 'Deep strike & precision attack', text: 'Penetrates defended airspace low and quiet, strikes high-value targets with stand-off missiles, and leaves before the defence can react.' },
    { name: 'Anti-armour & anti-structure', text: 'Hunts tank columns and fortified positions from behind terrain, popping up only to fire top-attack missiles.' },
    { name: 'Air defence suppression (SEAD)', text: 'Finds enemy radar by its emissions and destroys it, opening a corridor for fighters behind.' },
    { name: 'Armed reconnaissance', text: 'Loiters for 10–12 hours, watching with its sensor turret and striking targets of opportunity.' },
    { name: 'Network-centric warfare', text: 'Shares its picture over the datalink and directs combat drones as a manned–unmanned team.' },
    { name: 'High-altitude operations', text: 'A 9,000 m ceiling lets it work over Himalayan passes along the LAC and LoC.' },
  ],
  advantages: [
    'Stealth, speed and range in a single platform',
    'Deep penetration and stand-off strike',
    'High survivability in contested airspace',
    'Built for deserts, mountains and maritime theatres',
  ],
  // Mission simulator scenarios. Times are seconds from mission start.
  scenarios: [
    {
      id: 'anti-armour',
      label: 'Anti-armour strike',
      terrain: 'plains',
      target: 'tanks',
      summary: 'An armoured column is moving up a valley. RudraStealth-X flies in below the ridgeline, unmasks, and fires two top-attack missiles from its internal bay.',
      shots: [
        { t: 9.2, kind: 'missile', target: 0 },
        { t: 9.9, kind: 'missile', target: 2 },
      ],
      phases: [
        { t: 0, label: 'Ingress', text: 'Nap-of-the-earth flight down the valley, under enemy radar.' },
        { t: 6.2, label: 'Unmask', text: 'Rises behind the ridge until the nose turret clears the crest.' },
        { t: 8.0, label: 'Bay open', text: 'Gull-wing doors open; missiles extend on their launch rails.' },
        { t: 9.2, label: 'Launch', text: 'Two missiles away. They climb and dive onto the thin top armour.' },
        { t: 12.2, label: 'Impact', text: 'Both tanks hit through their roofs. The bay is already closed again.' },
        { t: 14.5, label: 'Egress', text: 'Drops back below the ridge and turns for home.' },
      ],
    },
    {
      id: 'sead',
      label: 'SEAD',
      terrain: 'plains',
      target: 'sam',
      summary: 'An enemy surface-to-air site guards the pass. The EW suite locates its radar, an anti-radiation missile rides the beam down, and a second missile takes out the launcher.',
      shots: [
        { t: 9.2, kind: 'missile', target: 0 },
        { t: 10.0, kind: 'missile', target: 1 },
      ],
      phases: [
        { t: 0, label: 'Ingress', text: 'Low and quiet; the EW suite listens for radar emissions.' },
        { t: 6.2, label: 'Locate', text: 'Search radar detected and geo-located from its emissions.' },
        { t: 8.0, label: 'Bay open', text: 'Anti-radiation missile readied in the bay.' },
        { t: 9.2, label: 'Launch', text: 'Missile homes on the radar’s own transmissions; second shot at the launcher.' },
        { t: 12.2, label: 'Impact', text: 'Radar and launcher destroyed. Corridor open for following fighters.' },
        { t: 14.5, label: 'Egress', text: 'Doors closed, back below the terrain mask.' },
      ],
    },
    {
      id: 'high-altitude',
      label: 'High-altitude (LAC)',
      terrain: 'snow',
      target: 'bunkers',
      summary: 'Intruders have dug in on a Himalayan pass. Working near its 9,000 m ceiling, RudraStealth-X fires guided rockets at the bunkers and finishes with a cannon burst.',
      shots: [
        { t: 9.2, kind: 'missile', target: 0 },
        { t: 10.2, kind: 'missile', target: 1 },
        { t: 11.4, kind: 'cannon', target: 2 },
      ],
      phases: [
        { t: 0, label: 'Ingress', text: 'Thin air, high winds: the AFCS keeps the aircraft steady through the gorge.' },
        { t: 6.2, label: 'Unmask', text: 'Pops up over the snow ridge with targets marked by the sensor turret.' },
        { t: 8.0, label: 'Bay open', text: 'Guided rockets readied for anti-structure work.' },
        { t: 9.2, label: 'Rockets', text: 'Two guided rockets on the bunkers.' },
        { t: 11.4, label: 'Cannon', text: 'Helmet-cued cannon burst on the last position.' },
        { t: 14.5, label: 'Egress', text: 'Turns back down the gorge toward base.' },
      ],
    },
  ],
};

export const MISSION_LENGTH = 20;
