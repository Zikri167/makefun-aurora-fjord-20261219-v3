// Atmosphere: aurora curtains, stars, drifting snow, ring bursts and
// spray. Screen-space and cheap, but it sells the arctic night.
import { hash2, clamp } from './math3d.js';

const bursts = [];
export function spawnBurst(x, y, colour) {
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2, sp = 60 + hash2(i, x) * 190;
    bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.9, colour });
  }
}
export function stepEffects(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const p = bursts[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.life -= dt;
    if (p.life <= 0) bursts.splice(i, 1);
  }
}
export function drawBursts(ctx) {
  for (const p of bursts) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSky(ctx, g, camHeading) {
  const grad = ctx.createLinearGradient(0, 0, 0, 520);
  grad.addColorStop(0, '#020818'); grad.addColorStop(0.42, '#0a2148');
  grad.addColorStop(0.72, '#17456e'); grad.addColorStop(1, '#2b6a8a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  // Stars, parallaxed a little against heading.
  for (let i = 0; i < 240; i++) {
    const x = ((hash2(i, 3) * 1600 - camHeading * 160) % 1280 + 1280) % 1280;
    const y = hash2(i, 5) * 400;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(g.time * 1.4 + i));
    ctx.globalAlpha = tw * (1 - y / 460);
    ctx.fillStyle = i % 9 ? '#dfeaff' : '#ffe9b8';
    ctx.fillRect(x, y, i % 13 ? 1.6 : 2.6, i % 13 ? 1.6 : 2.6);
  }
  ctx.globalAlpha = 1;
  // Moon with a soft halo, fixed to the north-east sky.
  const mx = 905 - camHeading * 120, my = 92;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
  halo.addColorStop(0, 'rgba(240,248,255,.85)'); halo.addColorStop(0.25, 'rgba(190,220,255,.28)'); halo.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 120, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(160,185,215,.5)';
  for (const [dx, dy, r] of [[-8, -4, 6], [9, 8, 4.5], [3, -13, 3.5]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }

  // Aurora: three layered curtains, green cores with violet fringes,
  // ray striations scrolling slowly. Additive so they glow over the sky.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [
    { base: 118, amp: 58, thick: 120, hue: '64,255,170', alpha: 0.34, speed: 0.16 },
    { base: 168, amp: 74, thick: 150, hue: '52,220,190', alpha: 0.26, speed: 0.11 },
    { base: 84, amp: 44, thick: 90, hue: '150,110,255', alpha: 0.2, speed: 0.2 },
  ];
  for (const b of bands) {
    ctx.beginPath();
    for (let x = -40; x <= 1320; x += 22) {
      const y = b.base + Math.sin(x * 0.0042 + g.time * b.speed + b.base) * b.amp
        + Math.sin(x * 0.011 - g.time * b.speed * 1.7) * 18 - camHeading * 26;
      x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = 1320; x >= -40; x -= 22) {
      const y = b.base + b.thick + Math.sin(x * 0.0042 + g.time * b.speed + b.base) * b.amp
        + Math.sin(x * 0.011 - g.time * b.speed * 1.7) * 18 - camHeading * 26;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const ag = ctx.createLinearGradient(0, b.base - b.amp, 0, b.base + b.thick + b.amp);
    ag.addColorStop(0, `rgba(${b.hue},0)`);
    ag.addColorStop(0.3, `rgba(${b.hue},${b.alpha})`);
    ag.addColorStop(1, `rgba(${b.hue},0)`);
    ctx.fillStyle = ag; ctx.fill();
    // Vertical rays.
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = `rgb(${b.hue})`; ctx.lineWidth = 3;
    for (let x = 0; x < 1280; x += 47) {
      const sway = Math.sin(x * 0.01 + g.time * 0.5) * 14;
      const y0 = b.base + Math.sin(x * 0.0042 + g.time * b.speed + b.base) * b.amp;
      ctx.beginPath(); ctx.moveTo(x + sway, y0); ctx.lineTo(x + sway * 1.8, y0 + b.thick * 0.92); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Wind-blown snow streaking past the camera.
export function drawSnow(ctx, g) {
  ctx.strokeStyle = 'rgba(235,245,255,.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  const n = g.mode === 'flying' ? 90 : 40;
  for (let i = 0; i < n; i++) {
    const speed = 130 + g.speed * 2.4;
    const x = ((hash2(i, 61) * 1400 - g.time * speed * 0.55) % 1400 + 1400) % 1400 - 60;
    const y = ((hash2(i, 67) * 760 + g.time * (46 + hash2(i, 71) * 70)) % 760);
    ctx.moveTo(x, y); ctx.lineTo(x + 9 + g.speed * 0.1, y + 3);
  }
  ctx.stroke();
}
