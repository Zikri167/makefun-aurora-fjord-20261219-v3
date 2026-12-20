// One mutable game state object, created fresh by newGame(). Shot mode
// (?shot=1..4) poses the same state for the dossier screenshots so the
// pictures are honest renders of the real game, not mock-ups.
import { fjordCentre, resetWorld, SHIP, RUNWAY, RING_RUN, HARBOUR_RINGS } from './world.js';

export function newGame() {
  resetWorld();
  return {
    mode: 'title',            // title | flying | paused | help | crashed | landed
    time: 0,
    pos: { x: fjordCentre(980), y: 215, z: 980 },
    heading: 0, pitch: 0.02, roll: 0,
    speed: 62,                // metres per second; HUD shows knots
    throttle: 0.62,
    gear: false, flaps: 0,    // flaps 0, 1 or 2
    fuel: 100, hull: 100,
    score: 0, combo: 1, comboTimer: 0,
    mission: 0, missionCount: 0,
    camera: 'chase',          // chase | cockpit | orbit
    orbitAngle: 0.7,
    crate: null,              // falling rescue crate {pos, vy, landed}
    message: '', messageTimer: 0,
    shake: 0, stall: false,
    wind: 0,
    landedAt: 0,
  };
}

// Poses for the four screenshots. Each one is a moment a player can reach:
// hero chase over the town, cockpit on ice-runway final, low rescue pass
// by the ship and lighthouse, and a banking night-harbour ring approach.
export function poseShot(g, n) {
  g.mode = 'flying';
  g.score = [2400, 9100, 5200, 7800][n - 1];
  g.combo = [3, 2, 4, 3][n - 1];
  if (n === 1) {
    g.mission = 0; g.missionCount = 1; g.camera = 'chase';
    g.pos = { x: fjordCentre(430) - 40, y: 218, z: 430 };
    g.heading = 0.06; g.pitch = 0.03; g.roll = -0.42; g.speed = 68; g.throttle = 0.74;
    g.fuel = 86; g.hull = 100;
    RING_RUN[0].done = true;
  } else if (n === 2) {
    g.mission = 4; g.missionCount = 0; g.camera = 'cockpit';
    g.pos = { x: RUNWAY.x, y: 112, z: RUNWAY.z + 560 };
    g.heading = 0; g.pitch = -0.055; g.roll = 0.03; g.speed = 41; g.throttle = 0.34;
    g.gear = true; g.flaps = 2; g.fuel = 41; g.hull = 92;
  } else if (n === 3) {
    g.mission = 1; g.missionCount = 0; g.camera = 'chase';
    g.pos = { x: SHIP.x + 345, y: 112, z: SHIP.z + 315 };
    g.heading = -0.92; g.pitch = -0.04; g.roll = 0.42; g.speed = 57; g.throttle = 0.58;
    g.fuel = 68; g.hull = 100;
    g.crate = { pos: { x: SHIP.x + 150, y: 66, z: SHIP.z + 150 }, vy: -6, landed: false };
  } else {
    g.mission = 3; g.missionCount = 0; g.camera = 'chase';
    g.pos = { x: fjordCentre(-2260) - 15, y: 198, z: -2260 };
    g.heading = -0.1; g.pitch = 0.01; g.roll = 0.5; g.speed = 71; g.throttle = 0.8;
    g.fuel = 55; g.hull = 88;
  }
  g.time = 42 + n * 7;
  return g;
}
