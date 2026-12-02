// Aurora X-900 Mk III — figures from the Mk III concept blueprint
// (STRATEGIC HEAVY LIFT/aurora_x900_mk3_blueprint.pdf). Fictional design study.

export const AURORA = {
  name: 'Aurora X-900 Mk III',
  short: 'Aurora X-900',
  role: 'Nuclear flying aircraft carrier, strategic bomber and airborne command post (concept)',
  summary:
    'A 480 m-span flying carrier powered by a shielded nuclear reactor. It carries 32 fighters in flush wing bays, moves them inboard on rails to a maintenance lift, and refuels from eight tankers at once.',
  stats: [
    { label: 'Wingspan', value: '480 m', detail: 'Cruise span. About 340 m in dash configuration and 240 m parked.' },
    { label: 'Length', value: '~185 m', detail: 'Fuselage about 24 m wide with four decks.' },
    { label: 'Take-off weight', value: '~3,400 t', detail: 'All fighters armed, 40% fuel.' },
    { label: 'Cruise', value: '900 km/h', detail: 'On nuclear power. Endurance is limited only by the crew.' },
    { label: 'Dash', value: '1,800 km/h', detail: 'On afterburner, for about 6 hours.' },
    { label: 'Reactor', value: '7 GWt peak', detail: 'Helium-cooled TRISO pebble-bed; 1.7 GWt in cruise. Ejectable core in a crash-proof cask.' },
    { label: 'Air wing', value: '32 fighters', detail: 'Blueprint mix: 16 Su-57, 8 Su-35S and 8 Su-34, in 2 rows of 8 per wing.' },
    { label: 'Crew', value: '600', detail: 'Includes 40 fighter pilots, 160 maintainers and 30 reactor engineers.' },
    { label: 'Fuel', value: '~2.4 M litres', detail: 'About 1,920 t, in wraparound and wing-root blister tanks.' },
    { label: 'Engines', value: '12 buried', detail: 'Afterburning, with shrouded and cooled exhausts.' },
  ],
  hotspots: [
    {
      id: 'nose',
      label: 'Glazed nose + turret',
      pos: [0, 4, -92],
      text: 'A faceted, gold-coated glazed nose with an electrochromic layer. A retractable gun turret sits behind saw-tooth doors underneath.',
      bullets: ['Bridge and flight deck on Deck 1', 'Separable command module for officials'],
    },
    {
      id: 'reactor',
      label: 'Nuclear reactor',
      pos: [0, 9, 2],
      text: 'Amidships, between shadow shields and wraparound fuel cells. No weapons are carried under the reactor.',
      bullets: ['7 GWt peak, 1.7 GWt cruise', 'W + LiH + borated polyethylene shield', 'Ejectable core with flotation'],
    },
    {
      id: 'rotodome',
      label: 'AWACS rotodome',
      pos: [0, 12, -30],
      text: 'A retractable airborne-warning radar dome, stowed flush in cruise and raised for surveillance. Conformal AESA arrays line the wing leading edges.',
      bullets: ['Command centre + AWACS ops on Deck 1', 'Holographic battlespace table'],
    },
    {
      id: 'bays',
      label: 'Wing bays + rail system',
      pos: [68, 6, -15],
      text: 'Fighters dock under flush stealth doors in two rows per wing. A sled runs each one inboard on the wing-spar rail at about 5 m/s, turns it 90° at the root and lowers it to the Deck 4 hangar.',
      bullets: ['Launch: trapeze drop from the cradle', 'Recovery: AI capture arm + magnetic clamp', 'Bay to lift in 45 s or less'],
    },
    {
      id: 'refuel',
      label: 'Refuelling stations',
      pos: [90, 3, 8],
      text: 'Eight dual-mode stations take a boom or a probe. In the standard mixed formation four KC-135s and four Il-78Ms refuel it at once.',
      bullets: ['Stations 60 m apart (S1–S8)', 'Up to ~25,000 L/min intake', '40% → 100% in about 1 h 21 min'],
    },
    {
      id: 'engines',
      label: '12 buried engines',
      pos: [36, 1, 12],
      text: 'Afterburning engines buried in the wing roots, with shrouded and cooled exhausts to cut the infrared signature.',
      bullets: ['Dash 1,800 km/h on afterburner', '~6 h afterburner endurance'],
    },
    {
      id: 'liftfans',
      label: 'Lift-fan pods',
      pos: [55, -6, -14],
      text: 'Four 50 m pods deploy under the wings for short or vertical take-off. An air-cushion skirt and outriggers spread the load on runways, lakebeds, ice or water.',
      bullets: ['STOL in ~750 m', 'Vertical take-off is emergency-only (~7 GWt)'],
    },
    {
      id: 'dorsal',
      label: 'Drones + shuttle dock',
      pos: [0, 12, 45],
      text: 'Dorsal tubes launch a swarm of about 100 drones, and a VTOL shuttle docks on the spine. Pop-up laser turrets cover the upper hemisphere.',
      bullets: ['Layered defence: AAMs → lasers → drones → shield', 'Flares, chaff, towed decoys and DIRCM'],
    },
    {
      id: 'boom',
      label: 'Lance refuelling boom',
      pos: [0, -2, 96],
      text: 'A tail boom plus six drogue pods let the Aurora act as a tanker for its own air wing and escorts.',
      bullets: ['Outgoing: lance boom + 6 drogue pods'],
    },
  ],
  wingModes: [
    { id: 'cruise', label: 'Cruise 480 m', text: 'All panels out; all 8 refuelling stations live.' },
    { id: 'dash', label: 'Dash ~340 m', text: 'Middle panels sweep 35° and the tips droop for 1,800 km/h.' },
    { id: 'parked', label: 'Parked 240 m', text: 'Middle panels telescope in and the tips fold up.' },
  ],
  airWingNote:
    'All 32 bays are shown with Su-57s for now. The blueprint mix also includes Su-35S and Su-34; their models come in a later phase.',
};

export const SU57 = {
  name: 'Sukhoi Su-57',
  role: 'Stealth air-superiority fighter · Aurora air wing',
  summary:
    'Russia’s fifth-generation twin-engine stealth fighter. On the Aurora it flies the air-superiority role, launched by trapeze drop from the wing bays and recovered by a capture arm.',
  stats: [
    { label: 'Length', value: '20.1 m', detail: 'Wingspan about 14.1 m.' },
    { label: 'Max speed', value: '~Mach 2', detail: 'At altitude, with supercruise capability.' },
    { label: 'Weapons', value: 'Internal bays', detail: 'Two main bays plus side bays keep missiles inside the airframe.' },
    { label: 'Crew', value: '1', detail: 'Single-seat cockpit.' },
  ],
};
