// Ring of low hills around the airport, shared by the airport scenes and
// flight-mode collisions.
export const HILLS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + 0.3;
  const r = 3200 + ((i * 937) % 900);
  return { p: [Math.cos(a) * r, 0, Math.sin(a) * r - 1000], h: 120 + ((i * 53) % 160), w: 500 + ((i * 211) % 500) };
});
