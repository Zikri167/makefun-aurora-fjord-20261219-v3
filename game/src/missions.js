// Five linked rescue sorties flown north up the fjord in one run.
// Each mission has a live target the HUD marks; finishing one banks a
// bonus and hands straight over to the next.
import { dist3, clamp } from './math3d.js';
import { RING_RUN, GATES, HARBOUR_RINGS, SHIP, RUNWAY } from './world.js';

export const MISSIONS = [
  { name: 'AURORA RING RUN', brief: 'Thread 5 gold rings over the harbour town', rings: RING_RUN, bonus: 1500 },
  { name: 'RESCUE DROP', brief: 'SPACE drops the crate — land it by the ship', rings: null, bonus: 2000 },
  { name: 'FJORD GATES', brief: 'Low cyan gates between the cliffs — mind the walls', rings: GATES, bonus: 2200 },
  { name: 'GLACIER SLALOM', brief: 'Violet rings past the glacier to the ice strip', rings: HARBOUR_RINGS, bonus: 2400 },
  { name: 'ICE RUNWAY LANDING', brief: 'G gear · F flaps · slow, aligned, gentle touchdown', rings: null, bonus: 3000 },
];

export function currentTarget(g) {
  const m = MISSIONS[g.mission];
  if (!m) return null;
  if (m.rings) return m.rings.find((r) => !r.done) || null;
  if (g.mission === 1) return { x: SHIP.x, y: 26, z: SHIP.z };
  return { x: RUNWAY.x, y: RUNWAY.y + 4, z: RUNWAY.z };
}

function say(g, text) { g.message = text; g.messageTimer = 3.2; }
function advance(g, events) {
  const m = MISSIONS[g.mission];
  g.score += m.bonus;
  events.push('fanfare');
  g.mission++; g.missionCount = 0;
  if (g.mission >= MISSIONS.length) { g.mode = 'landed'; say(g, 'ALL SORTIES COMPLETE'); }
  else say(g, `${m.name} COMPLETE  +${m.bonus}`);
}

export function dropCrate(g, events) {
  if (g.crate && !g.crate.landed) return;
  g.crate = {
    pos: { x: g.pos.x, y: g.pos.y - 6, z: g.pos.z },
    vx: Math.sin(g.heading) * g.speed * 0.82, vz: -Math.cos(g.heading) * g.speed * 0.82,
    vy: 0, landed: false,
  };
  events.push('drop');
  say(g, 'CRATE AWAY');
}

export function stepMissions(g, dt, events) {
  g.comboTimer -= dt;
  if (g.comboTimer <= 0) g.combo = 1;
  g.messageTimer = Math.max(0, g.messageTimer - dt);
  const m = MISSIONS[g.mission];
  if (!m) return;

  if (m.rings) {
    for (const r of m.rings) {
      if (!r.done && dist3(g.pos, r) < r.r * 0.92) {
        r.done = true; g.missionCount++;
        const pts = 400 * g.combo;
        g.score += pts; g.combo = clamp(g.combo + 1, 1, 8); g.comboTimer = 14;
        events.push('ring'); events.push({ burst: r });
        say(g, `RING ${g.missionCount}/${m.rings.length}  +${pts}`);
        if (g.missionCount >= m.rings.length) advance(g, events);
        break;
      }
    }
  }

  if (g.crate && !g.crate.landed) {
    const c = g.crate;
    c.vy = Math.max(c.vy - 22 * dt, -13);          // parachute caps the fall
    c.pos.x += c.vx * dt; c.pos.z += c.vz * dt; c.pos.y += c.vy * dt;
    c.vx *= (1 - dt * 0.7); c.vz *= (1 - dt * 0.7);
    if (c.pos.y <= 3) {
      c.pos.y = 3; c.landed = true;
      const d = Math.hypot(c.pos.x - SHIP.x, c.pos.z - SHIP.z);
      events.push('splash');
      if (g.mission === 1 && d < 150) {
        const pts = Math.round(1200 + (150 - d) * 8) * g.combo;
        g.score += pts; say(g, `RESCUE DELIVERED  +${pts}`);
        advance(g, events);
      } else if (g.mission === 1) say(g, `CRATE ${Math.round(d)} m FROM SHIP — TRY AGAIN`);
      else { g.score += 150; say(g, 'SUPPLY DROP +150'); }
      setTimeout(() => { if (g.crate === c) g.crate = null; }, 6000);
    }
  }

  if (g.mission === 4) {
    const onStrip = Math.abs(g.pos.x - RUNWAY.x) < RUNWAY.width
      && Math.abs(g.pos.z - RUNWAY.z) < RUNWAY.length / 2;
    const low = g.pos.y < RUNWAY.y + 13;
    if (onStrip && low && g.gear && g.speed < 58 && Math.abs(g.roll) < 0.35) {
      const pts = Math.round(600 + (58 - g.speed) * 22 + g.hull * 6);
      g.score += pts; g.landedAt = g.time;
      say(g, `TOUCHDOWN  +${pts}`);
      advance(g, events);
    } else if (onStrip && low && !g.gear) {
      say(g, 'GEAR UP — PRESS G');
      events.push('warn');
    }
  }
}
