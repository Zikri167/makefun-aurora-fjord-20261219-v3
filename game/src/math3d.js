// Small vector helpers and the pinhole projection every renderer shares.
// World axes: x east, y up, z south. Heading 0 faces north (-z), growing clockwise.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const deg = (r) => r * 180 / Math.PI;

// Deterministic hash noise so terrain, stars and town layout never change between runs.
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function valueNoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}

// A camera is a position plus heading/pitch/roll. project() returns screen
// coordinates on the 1280x720 canvas, depth ahead, and a scale for sizing sprites.
export function makeCamera(pos, heading, pitch, roll) {
  return { pos, heading, pitch, roll, focal: 620 };
}
export function project(cam, p) {
  const rx = p.x - cam.pos.x, ry = p.y - cam.pos.y, rz = p.z - cam.pos.z;
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const right = rx * ch + rz * sh;
  const depth = rx * sh - rz * ch;
  if (depth < 4) return null;
  const up = ry - Math.tan(cam.pitch) * depth;
  let sx = 640 + (right / depth) * cam.focal;
  let sy = 360 - (up / depth) * cam.focal;
  // Roll the whole frame around the centre, opposite the bank, like a real horizon.
  const cr = Math.cos(-cam.roll), sr = Math.sin(-cam.roll);
  const dx = sx - 640, dy = sy - 360;
  sx = 640 + dx * cr - dy * sr;
  sy = 360 + dx * sr + dy * cr;
  return { x: sx, y: sy, depth, scale: cam.focal / depth };
}
export function bearingTo(from, to) {
  return Math.atan2(to.x - from.x, -(to.z - from.z));
}
export function dist3(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
