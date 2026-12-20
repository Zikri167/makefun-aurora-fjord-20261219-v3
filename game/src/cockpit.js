// Cockpit view: windshield frame with aurora reflections, a glareshield,
// eight lit analogue gauges, annunciator lights, throttle quadrant and a
// yoke that moves with the stick. Drawn over the 3D scene.
import { clamp, deg } from './math3d.js';

function gauge(ctx, x, y, r, label, frac, colour, ticks = 9) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = '#0b1420'; ctx.fill();
  ctx.strokeStyle = '#3d5a78'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, 7);
  ctx.strokeStyle = 'rgba(120,200,255,.25)'; ctx.lineWidth = 1.4; ctx.stroke();
  for (let i = 0; i < ticks; i++) {
    const a = Math.PI * 0.75 + (i / (ticks - 1)) * Math.PI * 1.5;
    ctx.strokeStyle = i % 2 ? '#7fa6c8' : '#dceeff'; ctx.lineWidth = i % 2 ? 1.6 : 2.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11));
    ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - Math.cos(na) * 7, y - Math.sin(na) * 7);
  ctx.lineTo(x + Math.cos(na) * (r - 13), y + Math.sin(na) * (r - 13)); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 7); ctx.fillStyle = '#e8f2ff'; ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc4e4'; ctx.fillText(label, x, y + r - 13);
}

export function drawCockpit(ctx, g) {
  const knots = g.speed * 1.944, feet = g.pos.y * 3.281;
  // Windshield pillars and header.
  ctx.fillStyle = '#101c2a';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(210, 0); ctx.lineTo(330, 470); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(1070, 0); ctx.lineTo(950, 470); ctx.lineTo(1280, 560); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, 1280, 46);
  ctx.strokeStyle = '#2c4a68'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(210, 46); ctx.lineTo(330, 470); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1070, 46); ctx.lineTo(950, 470); ctx.stroke();
  // Aurora reflection streaks sliding on the glass.
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 380 + i * 130 + Math.sin(g.time * 0.4 + i) * 22;
    const rg = ctx.createLinearGradient(x, 60, x + 90, 430);
    rg.addColorStop(0, 'rgba(64,255,170,.13)'); rg.addColorStop(1, 'rgba(150,110,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(x, 56); ctx.lineTo(x + 44, 56); ctx.lineTo(x + 130, 440); ctx.lineTo(x + 70, 440); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const hdg = ((Math.round(deg(g.heading)) % 360) + 360) % 360;

  // Glareshield + instrument panel.
  const panel = ctx.createLinearGradient(0, 452, 0, 720);
  panel.addColorStop(0, '#1b2c42'); panel.addColorStop(0.18, '#122034'); panel.addColorStop(1, '#081222');
  ctx.fillStyle = panel;
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 520); ctx.quadraticCurveTo(640, 428, 1280, 520); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3d5a78'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 520); ctx.quadraticCurveTo(640, 428, 1280, 520); ctx.stroke();
  // Panel backlight wash.
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const wash = ctx.createRadialGradient(640, 600, 60, 640, 600, 620);
  wash.addColorStop(0, 'rgba(90,180,255,.16)'); wash.addColorStop(1, 'rgba(90,180,255,0)');
  ctx.fillStyle = wash; ctx.fillRect(0, 440, 1280, 280); ctx.restore();

  // Attitude indicator, big and centre-left.
  const ax = 452, ay = 586, ar = 74;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-g.roll);
  ctx.fillStyle = '#1c5f9e'; ctx.fillRect(-ar, -ar - g.pitch * 90, ar * 2, ar + g.pitch * 90);
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(-ar, -g.pitch * 90, ar * 2, ar * 2);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-ar, -g.pitch * 90); ctx.lineTo(ar, -g.pitch * 90); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2;
  for (const dy of [-36, -18, 18, 36]) { ctx.beginPath(); ctx.moveTo(-26, dy - g.pitch * 90); ctx.lineTo(26, dy - g.pitch * 90); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.strokeStyle = '#3d5a78'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 46, ay); ctx.lineTo(ax - 14, ay); ctx.lineTo(ax, ay + 10); ctx.lineTo(ax + 14, ay); ctx.lineTo(ax + 46, ay); ctx.stroke();
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#9fc4e4';
  ctx.fillText('ATTITUDE', ax, ay + ar - 12);

  gauge(ctx, 296, 586, 62, 'AIRSPEED KT', knots / 220, '#ffd23c');
  gauge(ctx, 612, 586, 62, 'ALTITUDE', (feet % 1000) / 1000, '#8ef0c8');
  gauge(ctx, 748, 586, 62, 'VERT SPEED', clamp(0.5 + Math.sin(g.pitch) * g.speed / 60, 0, 1), '#7fd4ff');
  gauge(ctx, 884, 586, 62, 'HEADING', hdg / 360, '#ffb3e2');
  gauge(ctx, 296, 690, 40, 'RPM', g.throttle, '#ff9d5c', 7);
  gauge(ctx, 392, 690, 40, 'FUEL', g.fuel / 100, '#ffd23c', 7);
  gauge(ctx, 612, 690, 40, 'OIL', 0.72 + Math.sin(g.time * 2) * 0.02, '#8ef0c8', 7);
  gauge(ctx, 708, 690, 40, 'VOLTS', 0.8, '#7fd4ff', 7);
  // Digital readouts under the big gauges.
  ctx.font = '800 21px ui-monospace, monospace'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`${Math.round(knots)}`, 296, 668);
  ctx.fillText(`${Math.round(feet).toLocaleString('en-US')}`, 612, 668);

  // Annunciators: gear, flaps, stall, fuel.
  const lamp = (x, label, on, colour) => {
    ctx.beginPath(); ctx.roundRect(x, 486, 92, 30, 7);
    ctx.fillStyle = on ? colour : '#16263a'; ctx.fill();
    ctx.strokeStyle = '#3d5a78'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#101c2a' : '#5d7d9e'; ctx.fillText(label, x + 46, 507);
  };
  lamp(238, g.gear ? 'GEAR ▼' : 'GEAR ▲', g.gear, '#51e08a');
  lamp(342, `FLAPS ${g.flaps}`, g.flaps > 0, '#ffd23c');
  lamp(846, 'STALL', g.stall && (g.time * 3) % 1 < 0.7, '#ff5040');
  lamp(950, 'LOW FUEL', g.fuel < 22, '#ff9d3c');

  // Throttle quadrant on the right with three levers.
  ctx.fillStyle = '#0b1420'; ctx.beginPath(); ctx.roundRect(1058, 540, 150, 150, 12); ctx.fill();
  ctx.strokeStyle = '#3d5a78'; ctx.stroke();
  const lever = (x, frac, colour, label) => {
    ctx.strokeStyle = '#35506e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 656); ctx.lineTo(x, 572); ctx.stroke();
    const y = 656 - frac * 84;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fillStyle = colour; ctx.fill();
    ctx.strokeStyle = '#0b1420'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#9fc4e4'; ctx.textAlign = 'center';
    ctx.fillText(label, x, 684);
  };
  lever(1096, g.throttle, '#e8481f', 'THR');
  lever(1136, 0.78, '#ffd23c', 'PROP');
  lever(1176, 0.62, '#7fd4ff', 'MIX');

  // Yoke, deflected by roll and pitch, in front of the panel.
  ctx.save();
  ctx.translate(452 + g.roll * 26, 700 - g.pitch * 30);
  ctx.rotate(g.roll * 0.75);
  ctx.strokeStyle = '#0a0f16'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-86, -34); ctx.quadraticCurveTo(0, 16, 86, -34); ctx.stroke();
  ctx.strokeStyle = '#26374c'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-86, -34); ctx.quadraticCurveTo(0, 16, 86, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 66); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -2, 21, 0, 7); ctx.fillStyle = '#16263a'; ctx.fill();
  ctx.strokeStyle = '#e8481f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffb37a';
  ctx.fillText('AF', 0, 4);
  ctx.restore();

  // Checklist placard, left pillar.
  ctx.save();
  ctx.translate(172, 262); ctx.rotate(0.1);
  ctx.fillStyle = 'rgba(240,246,255,.92)'; ctx.beginPath(); ctx.roundRect(-62, -86, 124, 172, 8); ctx.fill();
  ctx.fillStyle = '#173a5e'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('RESCUE CHECK', 0, -60);
  ctx.font = '600 12.5px system-ui, sans-serif'; ctx.fillStyle = '#2c4a68'; ctx.textAlign = 'left';
  ['☐ crate aboard', '☐ floats pumped', '☐ aurora watch', '☐ fuel sampled', '☐ ship on radio', '☐ thermos full'].forEach((s, i) => ctx.fillText(s, -50, -32 + i * 24));
  ctx.restore();
}
