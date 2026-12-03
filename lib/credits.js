// Third-party 3D models. All CC-BY-4.0: credit the author, link the source
// and licence, and say what was changed.

const LICENSE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
const ANDERTAN = { name: 'andertan', url: 'https://sketchfab.com/andertan' };

export const MODEL_CREDITS = {
  su27: {
    title: 'Sukhoi Su-27 "Flanker"',
    url: 'https://sketchfab.com/3d-models/sukhoi-su-27-flanker-2541c1dbc6c1499cb7b38b5bf1314750',
    author: ANDERTAN,
    license: LICENSE,
    usedFor: 'Home page intro (missing man formation)',
    changes: 'Compressed for the web.',
  },
  su30: {
    title: 'Sukhoi Su-30 flanker c',
    url: 'https://sketchfab.com/3d-models/sukhoi-su-30-flanker-c-92ca062c90fd45ffb6ce8144dc46004a',
    author: ANDERTAN,
    license: LICENSE,
    usedFor: 'Fighter Aircraft · Su-30MKI viewer, intro and Blender render',
    changes: 'Red stars replaced with Indian Air Force roundels; compressed for the web.',
  },
  su57: {
    title: 'Sukhoi Su-57 "Felon"',
    url: 'https://sketchfab.com/3d-models/sukhoi-su-57-felon-09d546b4355c4fa6882ca46e05069bee',
    author: ANDERTAN,
    license: LICENSE,
    usedFor: 'Strategic Heavy Lift · Aurora X-900 air wing, intro and Blender render',
    changes: 'Red stars replaced with Indian Air Force roundels; compressed, plus a simplified copy for the 32 wing-bay jets.',
  },
};

// Map and data sources (not 3D models).
export const DATA_CREDITS = [
  {
    title: 'Official boundary map of India (TopoJSON)',
    url: 'https://www.npmjs.com/package/india-map-react',
    author: 'india-map-react',
    license: { name: 'MIT', url: 'https://opensource.org/licenses/MIT' },
    usedFor: 'Air Defence Systems · 3D map of India',
    changes: 'States merged into a national outline and simplified.',
  },
];
