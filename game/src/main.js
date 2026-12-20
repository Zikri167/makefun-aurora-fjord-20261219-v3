// Aurora Fjord — Seaplane Rescue. Main loop, cameras, overlays and the
// shot mode (?shot=1..4) that poses the real game for its screenshots.
import { clamp, makeCamera } from './math3d.js';
import { newGame, poseShot } from './state.js';
import { makeInput } from './input.js';
import { stepFlight } from './physics.js';
import { stepMissions, dropCrate, MISSIONS } from './missions.js';
import { drawScene } from './render.js';
import { drawSeaplane } from './aircraft.js';
import { drawCockpit } from './cockpit.js';
import { drawHud } from './hud.js';
import { drawSnow, drawBursts, stepEffects, spawnBurst } from './effects.js';
import { makeAudio } from './audio.js';
import { project } from './math3d.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
let g = newGame();
const shotParam = new URLSearchParams(location.search).get('shot');
const shotMode = shotParam ? clamp(parseInt(shotParam, 10) || 1, 1, 4) : 0;
if (shotMode) poseShot(g, shotMode);

function cameraFor() {
  const fwd = { x: Math.sin(g.heading), z: -Math.cos(g.heading) };
  if (g.camera === 'cockpit') {
    return makeCamera({ x: g.pos.x, y: g.pos.y + 4, z: g.pos.z }, g.heading, g.pitch - 0.02, g.roll * 0.92);
  }
  if (g.camera === 'orbit') {
    const a = g.heading + g.orbitAngle;
    return makeCamera(
      { x: g.pos.x - Math.sin(a) * 170, y: g.pos.y + 42, z: g.pos.z + Math.cos(a) * 170 },
      a, -0.14, 0,
    );
  }
  // Chase: behind and above, looking a touch down the valley.
  return makeCamera(
    { x: g.pos.x - fwd.x * 105, y: g.pos.y + 34, z: g.pos.z - fwd.z * 105 },
    g.heading, g.pitch * 0.5 - 0.075, g.roll * 0.55,
  );
}

function handleAction(action) {
  audio.ensure();
  if (action === 'mute') { g.message = audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON'; g.messageTimer = 1.6; return; }
  if (g.mode === 'title' && (action === 'start' || action === 'click')) { g.mode = 'flying'; return; }
  if ((g.mode === 'crashed' || g.mode === 'landed') && (action === 'restart' || action === 'start' || action === 'click')) {
    const keep = g.score; g = newGame(); g.mode = 'flying'; g.score = 0; void keep; return;
  }
  if (action === 'restart' && g.mode !== 'title') { g = newGame(); g.mode = 'flying'; return; }
  if (action === 'pause') { g.mode = g.mode === 'paused' ? 'flying' : (g.mode === 'flying' ? 'paused' : g.mode); return; }
  if (action === 'help') { g.mode = g.mode === 'help' ? 'flying' : 'help'; return; }
  if (g.mode !== 'flying') return;
  if (action === 'camera') {
    g.camera = g.camera === 'chase' ? 'cockpit' : g.camera === 'cockpit' ? 'orbit' : 'chase';
    g.message = `CAMERA ${g.camera.toUpperCase()}`; g.messageTimer = 1.4;
  }
  if (action === 'gear') { g.gear = !g.gear; g.message = g.gear ? 'GEAR DOWN' : 'GEAR UP'; g.messageTimer = 1.4; }
  if (action === 'flaps') { g.flaps = (g.flaps + 1) % 3; g.message = `FLAPS ${g.flaps}`; g.messageTimer = 1.4; }
  if (action === 'drop') { const ev = []; dropCrate(g, ev); ev.forEach(runEvent); }
  if (action === 'throttleUp') g.throttle = clamp(g.throttle + 0.08, 0, 1);
  if (action === 'throttleDown') g.throttle = clamp(g.throttle - 0.08, 0, 1);
  if (action === 'click') { const ev = []; dropCrate(g, ev); ev.forEach(runEvent); }
}

function runEvent(ev, cam) {
  if (typeof ev === 'string') { if (audio[ev]) audio[ev](); return; }
  if (ev.burst && cam) {
    const p = project(cam, ev.burst);
    if (p) spawnBurst(p.x, p.y, '#ffd23c');
  }
}

function panel(x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = 'rgba(5,18,34,.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(110,200,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function line(s, x, y, size, colour, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(s, x, y);
}

function drawTitle() {
  panel(54, 64, 560, 592);
  line('AURORA FJORD', 92, 150, 58, '#ffffff', 'left', 900);
  line('SEAPLANE RESCUE', 94, 192, 27, '#51e0c8', 'left', 900);
  line('Five rescue sorties up an arctic fjord at night:', 94, 238, 17, '#b9d6ee', 'left', 600);
  MISSIONS.forEach((m, i) => {
    line(`${i + 1}. ${m.name}`, 94, 276 + i * 34, 18, '#ffe9a8', 'left', 800);
    line(m.brief, 330, 276 + i * 34, 13.5, '#9fc4e4', 'left', 600);
  });
  const controls = [
    'Mouse / ← → ↑ ↓   steer        W / S or wheel   throttle',
    'SPACE / click   drop rescue crate      C   camera (chase/cockpit/orbit)',
    'G   gear        F   flaps        P   pause        H   help        R   restart',
  ];
  controls.forEach((s, i) => line(s, 94, 478 + i * 30, 15.5, '#dceeff', 'left', 650));
  const pulse = 0.72 + Math.sin(g.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  line('▶  PRESS ENTER OR CLICK TO FLY', 94, 606, 24, '#ffd23c', 'left', 900);
  ctx.globalAlpha = 1;
}

function drawHelp() {
  panel(300, 92, 680, 536);
  line('HOW TO FLY THE RESCUE RUN', 640, 152, 30, '#ffffff', 'center', 900);
  const rows = [
    ['Steer', 'Mouse, or ← → roll and ↑ ↓ pitch'],
    ['Throttle', 'W / S, Shift / Ctrl, or mouse wheel'],
    ['Drop crate', 'SPACE or click — lead the ship, fly low and slow'],
    ['Cameras', 'C cycles chase → cockpit → orbit'],
    ['Landing', 'G gear down, F flaps, under 112 kt, wings level'],
    ['Stall', 'Slow + nose high = stall. Nose down, add power'],
    ['Score', 'Rings build combo ×8. Bonuses bank each sortie'],
    ['Pause / restart', 'P pauses, R restarts the whole run, M mutes'],
  ];
  rows.forEach(([a, b], i) => {
    line(a, 356, 208 + i * 46, 19, '#ffe9a8', 'left', 850);
    line(b, 560, 208 + i * 46, 17.5, '#dceeff', 'left', 600);
  });
  line('Press H to return to the sky', 640, 592, 18, '#51e0c8', 'center', 800);
}

function drawEnd() {
  panel(340, 190, 600, 330);
  if (g.mode === 'crashed') {
    line('THE FJORD WINS THIS TIME', 640, 272, 34, '#ff7a5c', 'center', 900);
    line('The rescue plane is down among the ice.', 640, 318, 19, '#b9d6ee', 'center', 600);
  } else {
    line('★ ALL SORTIES COMPLETE ★', 640, 272, 36, '#8ef0c8', 'center', 900);
    line('Crate delivered, gates threaded, ice landing greased.', 640, 318, 19, '#b9d6ee', 'center', 600);
  }
  line(`FINAL SCORE  ${g.score.toLocaleString('en-US')}`, 640, 392, 32, '#ffffff', 'center', 900);
  line(`Fuel ${Math.round(g.fuel)}% · Hull ${Math.round(g.hull)}% · Mission ${Math.min(g.mission + 1, 5)}/5`, 640, 434, 18, '#9fc4e4', 'center', 650);
  line('Press R or ENTER to fly again', 640, 482, 20, '#ffd23c', 'center', 850);
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  while (input.actions.length) handleAction(input.actions.shift());

  if (!shotMode) {
    if (g.mode === 'title') g.time += dt;
    if (g.mode === 'flying') {
      g.time += dt;
      if (g.camera === 'orbit') g.orbitAngle += dt * 0.24;
      const before = g.hull;
      stepFlight(g, input, dt);
      if (g.hull < before) audio.thud();
      const cam0 = cameraFor();
      const events = [];
      stepMissions(g, dt, events);
      events.forEach((ev) => runEvent(ev, cam0));
      if (g.stall && Math.random() < dt * 2.4) audio.warn();
    }
    stepEffects(dt);
  }

  const cam = cameraFor();
  ctx.save();
  if (g.shake > 0 && !shotMode) {
    ctx.translate((Math.random() - 0.5) * g.shake * 13, (Math.random() - 0.5) * g.shake * 11);
  }
  drawScene(ctx, g, cam);
  if (g.camera === 'cockpit' && g.mode !== 'title') {
    drawCockpit(ctx, g);
  } else if (g.mode === 'title') {
    drawSeaplane(ctx, g, 928, 428, 1.06);
  } else if (g.camera === 'orbit') {
    ctx.save();
    ctx.translate(640, 448); ctx.scale(Math.max(0.34, Math.abs(Math.cos(g.orbitAngle))), 1); ctx.translate(-640, -448);
    drawSeaplane(ctx, g, 640, 448, 0.98);
    ctx.restore();
  } else {
    // Chase hero placement: big, low-left, banking across the frame so the
    // ring and the fjord ahead stay clear on the right.
    drawSeaplane(ctx, g, 468, 452, 1.04);
  }
  drawBursts(ctx);
  drawSnow(ctx, g);
  ctx.restore();

  if (g.mode === 'title') drawTitle();
  else {
    drawHud(ctx, g, cam);
    if (g.mode === 'help') drawHelp();
    if (g.mode === 'paused') {
      panel(470, 286, 340, 140);
      line('PAUSED', 640, 352, 40, '#ffffff', 'center', 900);
      line('P to resume · R to restart', 640, 394, 17, '#9fc4e4', 'center', 650);
    }
    if (g.mode === 'crashed' || g.mode === 'landed') drawEnd();
  }
  audio.update(g);
}
requestAnimationFrame(frame);

// Playtest hook: lets a headless driver read state and drive actions
// through the same paths a player uses.
window.__aurora = {
  get state() { return g; },
  act: handleAction,
  setMode(m) { g.mode = m; },
};
