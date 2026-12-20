// Flight model: pitch/roll/throttle with stall, drag from gear and flaps,
// gusts off the fjord walls, terrain collision and water spray height.
import { clamp, lerp, wrapAngle } from './math3d.js';
import { terrainHeight } from './world.js';

export function stepFlight(g, input, dt) {
  // Steering: keys push the stick, the mouse holds an offset from centre.
  const stickPitch = clamp(input.pitchKey + input.mouseY * 0.9, -1, 1);
  const stickRoll = clamp(input.rollKey + input.mouseX * 1.1, -1, 1);
  g.throttle = clamp(g.throttle + input.throttleKey * dt * 0.55, 0, 1);

  const authority = clamp(g.speed / 55, 0.35, 1.15);
  g.roll = lerp(g.roll, stickRoll * 1.05, 1 - Math.exp(-dt * 3.2));
  g.pitch = clamp(g.pitch + stickPitch * dt * 0.85 * authority, -0.62, 0.55);
  if (Math.abs(stickPitch) < 0.05) g.pitch = lerp(g.pitch, 0.01, dt * 0.35);
  // Banking turns the nose; steeper bank, faster turn.
  g.heading = wrapAngle(g.heading + Math.sin(g.roll) * dt * 0.62 * authority);

  // Energy: thrust against drag, gravity along the flight path.
  const drag = 0.00042 * g.speed * g.speed + (g.gear ? 2.6 : 0) + g.flaps * 1.7;
  const thrust = g.throttle * 26;
  g.speed = clamp(g.speed + (thrust - drag - Math.sin(g.pitch) * 17) * dt, 12, 118);

  // Stall: slow with the nose high. The nose drops and the airframe shakes.
  const stallSpeed = 34 - g.flaps * 4;
  g.stall = g.speed < stallSpeed && g.pitch > 0.08;
  if (g.stall) { g.pitch -= dt * 0.9; g.shake = Math.max(g.shake, 0.55); }

  // Gusts rolling off the cliffs, stronger low over the water.
  g.wind = Math.sin(g.time * 0.7 + g.pos.z * 0.004) * (g.pos.y < 140 ? 3.2 : 1.4);

  const climb = Math.sin(g.pitch) * g.speed - (g.speed < stallSpeed ? (stallSpeed - g.speed) * 0.55 : 0);
  g.pos.x += (Math.sin(g.heading) * g.speed + g.wind) * dt;
  g.pos.z += -Math.cos(g.heading) * g.speed * dt;
  g.pos.y = clamp(g.pos.y + climb * dt, 4, 880);

  g.fuel = clamp(g.fuel - dt * (0.22 + g.throttle * 0.85), 0, 100);
  if (g.fuel <= 0) g.throttle = Math.max(0, g.throttle - dt * 0.4);

  // Terrain: scrape and bounce with damage, or a hard arrival ends the run.
  const ground = terrainHeight(g.pos.x, g.pos.z);
  const floorY = Math.max(ground, 0) + 7;
  if (g.pos.y < floorY) {
    const impact = Math.abs(climb) + (g.speed > 72 ? 14 : 0);
    g.pos.y = floorY;
    if (impact > 21) { g.hull = 0; g.mode = 'crashed'; }
    else if (impact > 7) {
      g.hull = clamp(g.hull - (impact - 5) * 2.2, 0, 100);
      g.shake = 1; g.pitch = Math.max(g.pitch, 0.1);
      if (g.hull <= 0) g.mode = 'crashed';
    }
    g.speed = Math.max(g.speed * 0.82, 26);
  }
  g.shake = Math.max(0, g.shake - dt * 1.6);
  return { ground, climb };
}
