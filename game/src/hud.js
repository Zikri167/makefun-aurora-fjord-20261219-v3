// Flight HUD: compass tape, altitude/speed tapes with big digital boxes,
// mission card, score and combo, fuel/hull bars, minimap of the fjord and
// a target marker. Kept to the frame edges so the plane stays the hero.
import { clamp, deg, project, bearingTo, wrapAngle } from './math3d.js';
import { MISSIONS, currentTarget } from './missions.js';
import { fjordCentre, SHIP, RUNWAY, LIGHTHOUSE } from './world.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(6,20,38,.68)'; ctx.fill();
  ctx.strokeStyle = 'rgba(110,200,255,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, size, colour, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

function tape(ctx, x, y, value, step, fmt, label, colour) {
  panel(ctx, x, y, 92, 252);
  text(ctx, label, x + 46, y + 24, 13, '#9fc4e4', 'center');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 32, 86, 186, 8); ctx.clip();
  const mid = y + 125;
  const base = Math.round(value / step) * step;
  for (let i = -6; i <= 6; i++) {
    const v = base + i * step;
    const yy = mid - (v - value) / step * 30;
    ctx.strokeStyle = 'rgba(190,225,255,.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 12, yy); ctx.lineTo(x + (i % 2 ? 30 : 40), yy); ctx.stroke();
    text(ctx, fmt(v), x + 84, yy + 5, 14, '#dceeff', 'right', 700);
  }
  ctx.restore();
  // Digital readout box pinned at the centre line.
  ctx.beginPath(); ctx.roundRect(x + 8, mid - 19, 76, 38, 8);
  ctx.fillStyle = '#0a2c1e'; ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, fmt(Math.round(value)), x + 46, mid + 8, 22, colour, 'center', 900);
}

export function drawHud(ctx, g, cam) {
  const knots = g.speed * 1.944, feet = g.pos.y * 3.281;
  const hdg = ((Math.round(deg(g.heading)) % 360) + 360) % 360;

  // Compass tape across the top centre.
  panel(ctx, 430, 14, 420, 54);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(436, 18, 408, 46, 8); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let v = 0; v < 360; v += 5) {
    const d = ((v - hdg + 540) % 360) - 180;
    if (Math.abs(d) > 70) continue;
    const x = 640 + d * 2.9;
    ctx.strokeStyle = 'rgba(190,225,255,.8)'; ctx.lineWidth = v % 45 === 0 ? 2.6 : 1.4;
    ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x, v % 45 === 0 ? 34 : 43); ctx.stroke();
    if (names[v]) text(ctx, names[v], x, 31, 16, v === 0 ? '#ffd23c' : '#dceeff', 'center', 900);
    else if (v % 30 === 0) text(ctx, String(v / 10), x, 31, 12, '#9fc4e4', 'center', 700);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.moveTo(640, 62); ctx.lineTo(630, 48); ctx.lineTo(650, 48); ctx.closePath(); ctx.fill();
  // Target caret on the compass.
  const target = currentTarget(g);
  if (target) {
    const rel = clamp(deg(wrapAngle(bearingTo(g.pos, target) - g.heading)), -68, 68);
    ctx.fillStyle = '#51e08a';
    ctx.beginPath(); ctx.moveTo(640 + rel * 2.9, 20); ctx.lineTo(640 + rel * 2.9 - 7, 32); ctx.lineTo(640 + rel * 2.9 + 7, 32); ctx.closePath(); ctx.fill();
  }

  tape(ctx, 18, 196, feet, 100, (v) => String(v), 'ALT FT', '#8ef0c8');
  tape(ctx, 1170, 196, knots, 20, (v) => String(v), 'SPD KT', '#ffd23c');
  text(ctx, `HDG ${String(hdg).padStart(3, '0')}°`, 64, 478, 17, '#dceeff', 'center', 900);
  text(ctx, `THR ${Math.round(g.throttle * 100)}%`, 1216, 478, 17, '#ffb37a', 'center', 900);

  // Mission card, top left.
  const m = MISSIONS[g.mission];
  panel(ctx, 18, 14, 392, 104);
  if (m) {
    text(ctx, `MISSION ${g.mission + 1}/5`, 36, 42, 13, '#7fd4ff');
    text(ctx, m.name, 36, 70, 24, '#ffffff', 'left', 900);
    text(ctx, m.brief, 36, 94, 14.5, '#b9d6ee', 'left', 600);
    if (m.rings) {
      for (let i = 0; i < m.rings.length; i++) {
        ctx.beginPath(); ctx.arc(348 + i * 0, 0, 0, 0, 7);
        ctx.beginPath(); ctx.arc(372 - (m.rings.length - 1 - i) * 26, 40, 9, 0, 7);
        ctx.strokeStyle = i < g.missionCount ? '#51e08a' : 'rgba(190,225,255,.55)';
        ctx.lineWidth = 3.4; ctx.stroke();
        if (i < g.missionCount) { ctx.fillStyle = '#51e08a'; ctx.fill(); }
      }
    }
  } else {
    text(ctx, 'ALL SORTIES COMPLETE', 36, 62, 23, '#8ef0c8', 'left', 900);
  }

  // Score and combo, top right.
  panel(ctx, 946, 14, 316, 104);
  text(ctx, 'SCORE', 964, 42, 13, '#7fd4ff');
  text(ctx, g.score.toLocaleString('en-US'), 1244, 72, 36, '#ffffff', 'right', 900);
  text(ctx, `COMBO ×${g.combo}`, 964, 96, 19, g.combo > 1 ? '#ffd23c' : '#9fc4e4', 'left', 900);
  if (g.combo > 1) {
    ctx.fillStyle = 'rgba(255,210,60,.85)';
    ctx.fillRect(1086, 84, clamp(g.comboTimer / 14, 0, 1) * 150, 7);
  }

  // Fuel and hull bars, bottom left; camera/gear state bottom right.
  // In cockpit view the panel gauges already show these, so skip them.
  const cockpit = g.camera === 'cockpit';
  if (!cockpit) { panel(ctx, 18, 612, 300, 92);
  const bar = (y, label, frac, colour) => {
    text(ctx, label, 36, y + 6, 14, '#9fc4e4');
    ctx.beginPath(); ctx.roundRect(96, y - 9, 196, 17, 8);
    ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(96, y - 9, 196 * clamp(frac, 0, 1), 17, 8);
    ctx.fillStyle = colour; ctx.fill();
  };
  bar(644, 'FUEL', g.fuel / 100, g.fuel < 22 ? '#ff5040' : '#ffd23c');
  bar(680, 'HULL', g.hull / 100, g.hull < 35 ? '#ff5040' : '#51e08a');
  panel(ctx, 1010, 612, 252, 92);
  text(ctx, `CAM ${g.camera.toUpperCase()}`, 1028, 644, 16, '#dceeff');
  text(ctx, `GEAR ${g.gear ? 'DOWN' : 'UP'} · FLAPS ${g.flaps}`, 1028, 670, 16, g.gear ? '#51e08a' : '#9fc4e4');
  text(ctx, 'C camera · H help', 1028, 694, 13.5, '#7d9dbd', 'left', 600); }

  // Minimap: the fjord from above, plane arrow, landmarks, target.
  if (!cockpit) { panel(ctx, 1118, 492, 144, 108);
  const mx = (x) => 1190 + clamp(x / 13, -64, 64);
  const mz = (z) => 546 + clamp((z + 1100) / 46, -48, 48);
  ctx.strokeStyle = 'rgba(90,200,255,.8)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = 1100; z >= -3300; z -= 160) {
    const x = mx(fjordCentre(z)), y = mz(z);
    z === 1100 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(mx(fjordCentre(150) + 420), mz(150), 3.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(mx(SHIP.x), mz(SHIP.z), 3.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(mx(RUNWAY.x) - 2, mz(RUNWAY.z) - 7, 4, 14);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(mx(LIGHTHOUSE.x), mz(LIGHTHOUSE.z), 3, 0, 7); ctx.fill();
  if (target) {
    ctx.strokeStyle = '#51e08a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx(target.x), mz(target.z), 7 + Math.sin(g.time * 5) * 1.6, 0, 7); ctx.stroke();
  }
  ctx.save();
  ctx.translate(mx(g.pos.x), mz(g.pos.z)); ctx.rotate(g.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore(); }

  // Centre reticle and flight-path marker.
  ctx.strokeStyle = 'rgba(160,240,210,.85)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(640, 330, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640 - 34, 330); ctx.lineTo(640 - 21, 330); ctx.moveTo(640 + 21, 330); ctx.lineTo(640 + 34, 330);
  ctx.moveTo(640, 330 - 30); ctx.lineTo(640, 330 - 21);
  ctx.stroke();

  // Target marker with range, clamped to the frame when off-screen.
  if (target && g.mode === 'flying') {
    const p = project(cam, target);
    const dist = Math.hypot(target.x - g.pos.x, target.y - g.pos.y, target.z - g.pos.z);
    let tx, ty;
    if (p) { tx = clamp(p.x, 150, 1130); ty = clamp(p.y, 130, 560); }
    else {
      const rel = wrapAngle(bearingTo(g.pos, target) - g.heading);
      tx = 640 + Math.sin(rel) * 430; ty = 330 + (Math.abs(rel) > 2.4 ? 170 : -40);
    }
    ctx.save();
    ctx.translate(tx, ty); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#51e08a'; ctx.lineWidth = 3;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    text(ctx, `${Math.round(dist)} m`, tx, ty + 38, 16, '#8ef0c8', 'center', 900);
  }

  if (g.stall && g.mode === 'flying' && (g.time * 3) % 1 < 0.72) {
    text(ctx, '⚠ STALL — NOSE DOWN, ADD POWER', 640, 150, 27, '#ff5040', 'center', 900);
  }
  if (g.messageTimer > 0 && g.message) {
    panel(ctx, 390, 552, 500, 46, 23);
    text(ctx, g.message, 640, 583, 21, '#ffe9a8', 'center', 900);
  }
}
