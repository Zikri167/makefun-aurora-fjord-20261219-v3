// The arctic fjord itself: terrain height field, the harbour town, glacier,
// lighthouse, rescue ship, ice runway and every ring the missions use.
// Everything is placed by hand along one northbound valley so a full run
// reads as a journey: town -> lighthouse -> ship -> glacier -> ice strip.
import { clamp, smooth, valueNoise, hash2 } from './math3d.js';

// The water channel snakes gently; its centre line is the flight corridor.
export function fjordCentre(z) {
  return 210 * Math.sin(z * 0.0011) + 90 * Math.sin(z * 0.00037 + 1.7);
}

export function terrainHeight(x, z) {
  const d = Math.abs(x - fjordCentre(z));
  // Open water in the middle, a low shore shelf, then steep fjord walls.
  const wall = smooth(300, 1500, d);
  const ridge = valueNoise(x * 0.0016, z * 0.0016) * 0.65 + valueNoise(x * 0.006, z * 0.006) * 0.35;
  let h = -3 + wall * wall * (520 + ridge * 640);
  // A side glacier pours in from the west around z=-1900: flatten it into blue ice.
  const g = smooth(700, 150, Math.abs(z + 1950)) * smooth(150, 700, fjordCentre(z) - x);
  h = h * (1 - g * 0.82) + (26 + ridge * 30) * g * 0.82;
  // The ice runway plateau on the east shore far north is dead flat.
  const r = smooth(420, 160, Math.abs(z + 3150)) * smooth(120, 420, x - fjordCentre(z));
  h = h * (1 - r) + 14 * r;
  // Harbour shelf under the town so houses sit on land, not water.
  const t = smooth(650, 200, Math.abs(z - 150)) * smooth(180, 520, x - fjordCentre(z));
  h = h * (1 - t * 0.9) + 10 * t * 0.9;
  return h;
}

export const TOWN = { z: 150 };
export const LIGHTHOUSE = { x: fjordCentre(-520) + 330, y: 0, z: -520 };
LIGHTHOUSE.y = Math.max(6, terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z));
export const SHIP = { x: fjordCentre(-1250) - 60, y: 0, z: -1250, heading: 0.35 };
export const RUNWAY = { x: fjordCentre(-3150) + 430, y: 14, z: -3150, length: 620, width: 64 };

// Houses: two streets of cabins climbing the east shore, warm windows.
export const HOUSES = [];
for (let i = 0; i < 64; i++) {
  const row = i % 3;
  const z = 430 - Math.floor(i / 3) * 46 - hash2(i, 7) * 18;
  const x = fjordCentre(z) + 330 + row * 95 + hash2(i, 13) * 46;
  HOUSES.push({
    x, z, y: Math.max(8, terrainHeight(x, z)),
    w: 26 + hash2(i, 3) * 18, h: 15 + hash2(i, 5) * 16, d: 24 + hash2(i, 9) * 14,
    hue: [ '#7a2e22', '#274b63', '#6b5636', '#3c5a46', '#5d2f4e' ][i % 5],
    lit: 0.55 + hash2(i, 21) * 0.45,
  });
}
// Moored boats and harbour cranes near the town quay.
export const BOATS = [];
for (let i = 0; i < 9; i++) {
  const z = 360 - i * 74;
  BOATS.push({ x: fjordCentre(z) + 268 + hash2(i, 31) * 30, z, heading: 0.2 + hash2(i, 33) * 0.5, hue: ['#b8442c', '#2e6f8e', '#c8c2b4'][i % 3] });
}
// Pine trees dusted with snow on the lower slopes.
export const TREES = [];
for (let i = 0; i < 260; i++) {
  const z = 1100 - hash2(i, 41) * 4800;
  const side = i % 2 ? 1 : -1;
  const x = fjordCentre(z) + side * (330 + hash2(i, 43) * 420);
  const y = terrainHeight(x, z);
  if (y > 4 && y < 300) TREES.push({ x, y, z, s: 12 + hash2(i, 47) * 16 });
}

// Mission geometry. Rings are circles the plane must thread; gates are the
// same idea flown lower between the cliffs.
function ringAt(z, dx, y, r, kind) { return { x: fjordCentre(z) + dx, y, z, r, kind, done: false }; }
export const RING_RUN = [
  ringAt(560, 0, 190, 52, 'gold'), ringAt(120, 90, 230, 50, 'gold'),
  ringAt(-330, -70, 205, 50, 'gold'), ringAt(-760, 40, 265, 48, 'gold'),
  ringAt(-1080, -30, 215, 48, 'gold'),
];
export const GATES = [
  ringAt(-1520, -120, 150, 44, 'cyan'), ringAt(-1780, 60, 128, 42, 'cyan'),
  ringAt(-2050, -40, 165, 42, 'cyan'), ringAt(-2330, 90, 140, 44, 'cyan'),
];
export const HARBOUR_RINGS = [
  ringAt(-2560, -60, 185, 46, 'violet'), ringAt(-2780, 120, 150, 44, 'violet'),
  ringAt(-2960, 260, 105, 42, 'violet'),
];
export const ALL_RINGS = [...RING_RUN, ...GATES, ...HARBOUR_RINGS];

export function resetWorld() { for (const r of ALL_RINGS) r.done = false; }
export const clampAlt = (y) => clamp(y, 6, 900);
