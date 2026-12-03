# AVGEEKS

An interactive 3D website about aircraft and air defence, built around six segments: fighter aircraft, attack helicopters, helicopters, passenger aircraft, strategic heavy lift and air defence systems.

**Live site:** https://avgeeks.vercel.app

![Su-30MKI rendered in Blender](public/og/su30.jpg)

## What's on the site

| Page | What you can do |
| --- | --- |
| Home | Missing-man formation intro, then cards for every segment |
| Fighter Aircraft | Su-30MKI and the FX-31 Vayu concept: hotspots, exploded schematic, afterburner, weapons |
| Attack Helicopters | RudraStealth-X: internal bays, stealth facets, exploded view, scripted missions over terrain |
| Helicopters | GarudLift-X tandem-rotor lifter and Vayu-LT utility helicopter, each with an exploded view |
| Passenger Aircraft | Meridian NX-750 airliner: X-ray cabin, freighter variant, departure, arrival, cruise and cargo missions |
| Strategic Heavy Lift | Aurora X-900 Mk III flying carrier with a 32-jet Su-57 air wing |
| Air Defence Systems | India's layered air defence on a 3D map, an S-400 battery, interceptor missions and the Trishul-X concept |
| Compare | Any two aircraft side by side at true scale, with bars for speed, range, ceiling, weight and size |
| Fly | Fly six of the aircraft yourself, in arcade or sim handling, on keyboard, touch or gamepad |

Every segment opens with a short 3D intro. The top bar also sets graphics quality, sound, time of day and weather.

Concept platforms (FX-31 Vayu, RudraStealth-X, GarudLift-X, Vayu-LT, Meridian NX-750, Aurora X-900, Trishul-X) are fictional designs. Real platforms use public figures. Air defence site positions on the map are illustrative, not real locations.

## Tech

- [Next.js](https://nextjs.org) (app router, statically generated pages)
- [React Three Fiber](https://r3f.docs.pmnd.rs) and [drei](https://drei.docs.pmnd.rs) on [three.js](https://threejs.org)
- [Zustand](https://zustand.docs.pmnd.rs) for settings that persist between pages
- Web Audio API for synthesised jet and rotor sound
- Concept aircraft are modelled in code (lofted and lathed geometry, shader liveries). The Su-27, Su-30 and Su-57 are glTF models, compressed with glTF-Transform.
- Segment card images are Cycles renders made in Blender from the site's own models.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Build

```bash
npm run build
npm start
```

## Project layout

```
app/                  pages (home, segments, compare, fly, credits, 404, sitemap)
components/models/    aircraft, helicopters and air defence models
components/scenes/    intros, missions, sky, terrain and the India map
components/segment/   one viewer per segment, hotspots, loaders
components/fly/       flight controls and HUD
lib/                  platform data, mission timelines, flight physics, audio
public/               glTF models, textures, fonts, renders and share images
```

## Credits

The Su-27, Su-30 and Su-57 models are by andertan on Sketchfab, used under CC BY 4.0. The India boundary comes from india-map-react (MIT). Full credits and the changes made to each asset are on the [credits page](https://avgeeks.vercel.app/credits).
