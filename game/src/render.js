// Scene renderer: a projected terrain mesh (fjord water, snow walls,
// glacier, ice plateau), then every landmark as painter-sorted geometry —
// harbour town, lighthouse with a sweeping beam, rescue ship, ice runway
// with approach lights, and the mission rings as glowing hoops.
import { clamp, lerp, project, hash2, smooth } from './math3d.js';
import { terrainHeight, fjordCentre, HOUSES, BOATS, TREES, LIGHTHOUSE, SHIP, RUNWAY, ALL_RINGS } from './world.js';
import { drawSky } from './effects.js';
import { currentTarget, MISSIONS } from './missions.js';

function mix(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function terrainColour(x, y, z, slope, depth, time) {
  const fog = smooth(900, 6200, depth);
  let c;
  if (y < 1.5) {
    // Fjord water: deep teal with an aurora sheen band and wave sparkle.
    const sheen = 0.5 + 0.5 * Math.sin(x * 0.02 + z * 0.013 + time * 0.7);
    c = mix([6, 34, 56], [12, 70, 86], sheen * 0.26);
  } else if (z < -1500 && z > -2450 && x < fjordCentre(z) - 140 && y < 130) {
    c = mix([86, 178, 220], [190, 236, 252], clamp(y / 130, 0, 1));       // glacier ice
  } else if (Math.abs(z + 3150) < 430 && x > fjordCentre(z) + 120 && y < 30) {
    c = mix([168, 200, 226], [226, 240, 252], hash2(Math.round(x / 90), Math.round(z / 90)) * 0.5); // ice plateau
  } else if (y < 26) {
    c = mix([52, 74, 84], [120, 140, 150], y / 26);                        // shore rock
  } else {
    const snow = smooth(60, 260, y);
    c = mix([44, 62, 86], [178, 205, 234], snow);                          // rock to snow
    c = mix(c, [96, 138, 188], clamp(slope * 1.7, 0, 0.62));              // blue shadowed faces
    if (y > 430) c = mix(c, [228, 240, 252], 0.55);                         // bright summits
  }
  return css(mix(c, [30, 60, 94], fog * 0.78));
}

function drawTerrain(ctx, g, cam) {
  const rows = 52, cols = 40;
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const grid = [];
  for (let i = 0; i <= rows; i++) {
    const depth = 55 * Math.pow(1.135, i);              // 55 m .. ~6.5 km
    const row = [];
    for (let j = 0; j <= cols; j++) {
      const lat = (j / cols - 0.5) * 2 * depth * 1.45;
      const x = cam.pos.x + sh * depth + ch * lat;
      const z = cam.pos.z - ch * depth + sh * lat;
      const y = terrainHeight(x, z);
      row.push({ x, y, z, depth, p: project(cam, { x, y, z }) });
    }
    grid.push(row);
  }
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = 0; j < cols; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      if (!a.p || !b.p || !c.p || !d.p) continue;
      const y = (a.y + b.y + c.y + d.y) / 4;
      const slope = clamp(Math.abs(c.y - a.y) / Math.max(40, c.depth - a.depth), 0, 1);
      ctx.fillStyle = terrainColour((a.x + c.x) / 2, y, (a.z + c.z) / 2, slope, a.depth, g.time);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath(); ctx.fill();
      // Snow sparkle and water glints on near cells.
      if (a.depth < 900 && hash2(i * 31 + j, Math.round(a.z / 120)) > 0.86) {
        ctx.fillStyle = y < 1.5 ? 'rgba(170,255,225,.5)' : 'rgba(255,255,255,.55)';
        ctx.fillRect((a.p.x + c.p.x) / 2, (a.p.y + c.p.y) / 2, 2.4, 2.4);
      }
    }
  }
}

function quad(ctx, cam, pts, fill) {
  const ps = pts.map((p) => project(cam, p));
  if (ps.some((p) => !p)) return null;
  ctx.beginPath();
  ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  return ps;
}

function drawRunway(ctx, g, cam) {
  const { x, y, z, length, width } = RUNWAY;
  const hw = width / 2, hl = length / 2;
  quad(ctx, cam, [
    { x: x - hw, y, z: z - hl }, { x: x + hw, y, z: z - hl },
    { x: x + hw, y, z: z + hl }, { x: x - hw, y, z: z + hl },
  ], '#cfe4f4');
  quad(ctx, cam, [
    { x: x - hw + 4, y: y + 0.4, z: z - hl + 6 }, { x: x + hw - 4, y: y + 0.4, z: z - hl + 6 },
    { x: x + hw - 4, y: y + 0.4, z: z + hl - 6 }, { x: x - hw + 4, y: y + 0.4, z: z + hl - 6 },
  ], '#9fc2de');
  // Centreline dashes and threshold bars.
  for (let i = 0; i < 11; i++) {
    const zz = z + hl - 36 - i * 52;
    quad(ctx, cam, [
      { x: x - 2.4, y: y + 0.8, z: zz - 15 }, { x: x + 2.4, y: y + 0.8, z: zz - 15 },
      { x: x + 2.4, y: y + 0.8, z: zz + 15 }, { x: x - 2.4, y: y + 0.8, z: zz + 15 },
    ], '#ffffff');
  }
  for (let i = -2; i <= 2; i++) {
    quad(ctx, cam, [
      { x: x + i * 11 - 3, y: y + 0.8, z: z + hl - 26 }, { x: x + i * 11 + 3, y: y + 0.8, z: z + hl - 26 },
      { x: x + i * 11 + 3, y: y + 0.8, z: z + hl - 4 }, { x: x + i * 11 - 3, y: y + 0.8, z: z + hl - 4 },
    ], '#ffffff');
  }
  // Edge lights and the approach-light ladder reaching toward the pilot.
  const light = (p, colour, r) => {
    const s = project(cam, p); if (!s) return;
    const rad = clamp(r * s.scale, 1.6, 9);
    const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad * 3.4);
    halo.addColorStop(0, colour); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(s.x, s.y, rad * 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, rad * 0.5, 0, 7); ctx.fill();
  };
  for (let i = 0; i <= 12; i++) {
    const zz = z - hl + i * (length / 12);
    light({ x: x - hw - 5, y: y + 2, z: zz }, 'rgba(255,190,80,.95)', 2.6);
    light({ x: x + hw + 5, y: y + 2, z: zz }, 'rgba(255,190,80,.95)', 2.6);
  }
  for (let i = 1; i <= 7; i++) {
    const zz = z + hl + i * 62, yy = y + 2 + i * 3.2;
    light({ x, y: yy, z: zz }, 'rgba(255,240,190,.95)', 3);
    if (i % 2 === 0) { light({ x: x - 16, y: yy, z: zz }, 'rgba(255,240,190,.8)', 2.2); light({ x: x + 16, y: yy, z: zz }, 'rgba(255,240,190,.8)', 2.2); }
  }
  // PAPI-style glidepath lamps beside the threshold.
  for (let i = 0; i < 4; i++) {
    light({ x: x - hw - 22 - i * 9, y: y + 3, z: z + hl - 120 }, i < 2 ? 'rgba(255,80,60,.95)' : 'rgba(255,255,255,.95)', 2.6);
  }
}

function drawShip(ctx, g, cam) {
  const c = project(cam, { x: SHIP.x, y: 16, z: SHIP.z });
  if (!c || c.depth > 5200) return;
  const s = c.scale * 1.65;
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(s, s);
  // Wake and hull reflection.
  ctx.fillStyle = 'rgba(180,230,255,.22)';
  ctx.beginPath(); ctx.ellipse(0, 26, 118, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,80,.2)';
  ctx.fillRect(-70, 20, 140, 4);
  // Hull with a raked bow.
  ctx.beginPath();
  ctx.moveTo(-104, 14); ctx.lineTo(78, 14); ctx.lineTo(112, -8); ctx.lineTo(96, -26);
  ctx.lineTo(-92, -26); ctx.lineTo(-104, -6); ctx.closePath();
  const hull = ctx.createLinearGradient(0, -26, 0, 16);
  hull.addColorStop(0, '#274b63'); hull.addColorStop(1, '#10222f');
  ctx.fillStyle = hull; ctx.fill();
  ctx.fillStyle = '#c23a22'; ctx.fillRect(-100, 6, 196, 8);
  ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#dceeff';
  ctx.fillText('RV AURORA', 0, 2);
  // Containers and superstructure with lit bridge windows.
  const boxes = [['#b8442c', -78], ['#2e7f9e', -40], ['#3c7a4e', -2], ['#c9862e', 36]];
  for (const [col, bx] of boxes) { ctx.fillStyle = col; ctx.fillRect(bx, -48, 34, 22); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.strokeRect(bx, -48, 34, 22); }
  ctx.fillStyle = '#e8eef4'; ctx.fillRect(58, -78, 42, 52);
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 4; i++) ctx.fillRect(63 + i * 9.5, -72, 6.5, 8);
  ctx.fillStyle = '#c23a22'; ctx.fillRect(66, -96, 16, 20);
  ctx.strokeStyle = '#0e1a26'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-88, -26); ctx.lineTo(-88, -92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-88, -92); ctx.lineTo(-30, -50); ctx.stroke();
  // Deck floodlights and a rescue cross banner.
  ctx.fillStyle = '#fff6ec'; ctx.fillRect(-58, -70, 44, 20);
  ctx.fillStyle = '#d23a22'; ctx.fillRect(-41, -67, 9, 14); ctx.fillRect(-46.5, -62.5, 20, 4.5);
  for (const lx of [-88, 79]) {
    const halo = ctx.createRadialGradient(lx, -94, 0, lx, -94, 26);
    halo.addColorStop(0, 'rgba(255,230,170,.9)'); halo.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, -94, 26, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawLighthouse(ctx, g, cam) {
  const base = project(cam, LIGHTHOUSE);
  if (!base || base.depth > 5600) return;
  const s = base.scale;
  // Sweeping beam first, additive over the water.
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ang = g.time * 0.55;
  const beamLen = 340 * s;
  const bg = ctx.createLinearGradient(base.x, base.y - 118 * s, base.x + Math.cos(ang) * beamLen, base.y - 118 * s + Math.sin(ang) * beamLen * 0.32);
  bg.addColorStop(0, 'rgba(255,240,190,.5)'); bg.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - 118 * s);
  ctx.lineTo(base.x + Math.cos(ang) * beamLen, base.y - 118 * s + Math.sin(ang) * beamLen * 0.32 - 26 * s);
  ctx.lineTo(base.x + Math.cos(ang) * beamLen, base.y - 118 * s + Math.sin(ang) * beamLen * 0.32 + 26 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(base.x, base.y); ctx.scale(s, s);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8eef4' : '#c23a22';
    const w0 = 30 - i * 3.4, w1 = 30 - (i + 1) * 3.4;
    ctx.beginPath();
    ctx.moveTo(-w0 / 2, -i * 21); ctx.lineTo(w0 / 2, -i * 21);
    ctx.lineTo(w1 / 2, -(i + 1) * 21); ctx.lineTo(-w1 / 2, -(i + 1) * 21);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#14222f'; ctx.fillRect(-15, -118, 30, 14);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-9, -115, 18, 9);
  ctx.beginPath(); ctx.moveTo(-17, -118); ctx.lineTo(0, -136); ctx.lineTo(17, -118); ctx.closePath();
  ctx.fillStyle = '#8f2413'; ctx.fill();
  ctx.restore();
}

function drawHouse(ctx, cam, h) {
  const p = project(cam, { x: h.x, y: h.y, z: h.z });
  if (!p || p.depth > 4800) return;
  const s = p.scale, w = h.w * s, bh = h.h * s;
  if (w < 2) { ctx.fillStyle = 'rgba(255,205,130,.9)'; ctx.fillRect(p.x - 1, p.y - 2, 2.4, 2.4); return; }
  ctx.fillStyle = h.hue; ctx.fillRect(p.x - w / 2, p.y - bh, w, bh);
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - bh); ctx.lineTo(p.x, p.y - bh - w * 0.42); ctx.lineTo(p.x + w * 0.62, p.y - bh);
  ctx.closePath(); ctx.fillStyle = '#e9f2fa'; ctx.fill();   // snow roof
  ctx.fillStyle = `rgba(255,205,120,${h.lit})`;
  const cols = Math.max(1, Math.floor(w / 11)), rows = Math.max(1, Math.floor(bh / 12));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (hash2(h.x + i * 7, h.z + j * 11) > 0.3) ctx.fillRect(p.x - w / 2 + 4 + i * 11, p.y - bh + 5 + j * 12, 5.5, 7);
  }
  // Warm reflection streak on the water in front of shore houses.
  ctx.fillStyle = 'rgba(255,180,90,.16)';
  ctx.fillRect(p.x - 2, p.y + 3, 4, Math.min(34, bh * 1.4));
}

function drawRing(ctx, g, cam, r, isTarget) {
  const colours = { gold: '#ffc93c', cyan: '#3ce8ff', violet: '#c07aff' };
  const col = r.done ? '#51e08a' : colours[r.kind];
  const pulse = isTarget ? 1 + Math.sin(g.time * 4) * 0.035 : 1;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const p = project(cam, { x: r.x + Math.cos(a) * r.r * pulse, y: r.y + Math.sin(a) * r.r * pulse, z: r.z });
    if (!p) return;
    pts.push(p);
  }
  const depth = pts[0].depth;
  if (depth > 6200) return;
  // Beacon pillar so the next ring reads from far away.
  if (isTarget) {
    const top = project(cam, { x: r.x, y: r.y + 320, z: r.z });
    const bot = project(cam, { x: r.x, y: 0, z: r.z });
    if (top && bot) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(0, top.y, 0, bot.y);
      bg.addColorStop(0, 'rgba(255,220,120,0)'); bg.addColorStop(0.5, 'rgba(255,220,120,.12)'); bg.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = bg;
      const w = clamp(26 * pts[0].scale, 3, 46);
      ctx.fillRect(bot.x - w / 2, top.y, w, bot.y - top.y);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.globalAlpha = r.done ? 0.45 : 1;
  ctx.shadowColor = col; ctx.shadowBlur = isTarget ? 26 : 12;
  ctx.strokeStyle = col; ctx.lineWidth = clamp(7.5 * pts[0].scale, 2, 17); ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = clamp(2.4 * pts[0].scale, 1, 5.5);
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
  // Chevrons on the hoop, marching around it.
  ctx.fillStyle = col;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + g.time * 0.7;
    const p = project(cam, { x: r.x + Math.cos(a) * r.r * pulse, y: r.y + Math.sin(a) * r.r * pulse, z: r.z });
    if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, clamp(5 * p.scale, 1.6, 9), 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

function drawCrate(ctx, g, cam) {
  if (!g.crate) return;
  const p = project(cam, g.crate.pos);
  if (!p) return;
  const s = clamp(p.scale, 0.12, 1.25);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
  if (!g.crate.landed) {
    ctx.beginPath(); ctx.arc(0, -34, 30, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = '#ff7a3c'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-28, -34); ctx.lineTo(-8, -8); ctx.moveTo(28, -34); ctx.lineTo(8, -8); ctx.moveTo(0, -62); ctx.lineTo(0, -10); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-13, -10, 26, 22);
  ctx.strokeStyle = '#5d3c1c'; ctx.lineWidth = 2.4; ctx.strokeRect(-13, -10, 26, 22);
  ctx.fillStyle = '#fff6ec'; ctx.fillRect(-3.5, -6, 7, 14); ctx.fillRect(-7, -2.5, 14, 7);
  ctx.fillStyle = '#d23a22'; ctx.fillRect(-2, -5, 4, 12); ctx.fillRect(-6, -1.5, 12, 4);
  ctx.restore();
}

export function drawScene(ctx, g, cam) {
  drawSky(ctx, g, cam.heading);
  drawTerrain(ctx, g, cam);
  // Low cloud wisps drifting through the valley.
  for (let i = 0; i < 14; i++) {
    const z = 900 - i * 330 + Math.sin(g.time * 0.05 + i) * 40;
    const p = project(cam, { x: fjordCentre(z) + (hash2(i, 83) - 0.5) * 900, y: 330 + hash2(i, 89) * 160, z });
    if (!p || p.depth > 5200) continue;
    ctx.fillStyle = 'rgba(190,220,245,.13)';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(p.x + (k - 1.5) * 46 * p.scale, p.y + Math.sin(k * 2.1) * 7 * p.scale, 62 * p.scale, 13 * p.scale, 0, 0, 7);
      ctx.fill();
    }
  }
  drawRunway(ctx, g, cam);
  // Painter-sort the landmarks by depth.
  const items = [];
  for (const h of HOUSES) items.push({ d: Math.hypot(h.x - cam.pos.x, h.z - cam.pos.z), f: () => drawHouse(ctx, cam, h) });
  for (const t of TREES) items.push({
    d: Math.hypot(t.x - cam.pos.x, t.z - cam.pos.z), f: () => {
      const p = project(cam, t); if (!p || p.depth > 2600) return;
      const s = p.scale;
      ctx.fillStyle = '#173d2c';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - t.s * 2.1 * s); ctx.lineTo(p.x - t.s * 0.55 * s, p.y); ctx.lineTo(p.x + t.s * 0.55 * s, p.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(235,245,255,.8)';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - t.s * 2.1 * s); ctx.lineTo(p.x - t.s * 0.3 * s, p.y - t.s * 1.35 * s); ctx.lineTo(p.x + t.s * 0.3 * s, p.y - t.s * 1.35 * s); ctx.closePath(); ctx.fill();
    },
  });
  for (const b of BOATS) items.push({
    d: Math.hypot(b.x - cam.pos.x, b.z - cam.pos.z), f: () => {
      const p = project(cam, { x: b.x, y: 4, z: b.z }); if (!p || p.depth > 3600) return;
      const s = p.scale;
      ctx.fillStyle = b.hue;
      ctx.beginPath(); ctx.moveTo(p.x - 22 * s, p.y); ctx.lineTo(p.x + 24 * s, p.y); ctx.lineTo(p.x + 15 * s, p.y - 9 * s); ctx.lineTo(p.x - 15 * s, p.y - 9 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = Math.max(1, 1.6 * s);
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 9 * s); ctx.lineTo(p.x, p.y - 34 * s); ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,150,.95)'; ctx.beginPath(); ctx.arc(p.x, p.y - 34 * s, Math.max(1.4, 2.6 * s), 0, 7); ctx.fill();
    },
  });
  items.push({ d: Math.hypot(SHIP.x - cam.pos.x, SHIP.z - cam.pos.z), f: () => drawShip(ctx, g, cam) });
  items.push({ d: Math.hypot(LIGHTHOUSE.x - cam.pos.x, LIGHTHOUSE.z - cam.pos.z), f: () => drawLighthouse(ctx, g, cam) });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.f();
  const target = currentTarget(g);
  const active = MISSIONS[g.mission]?.rings || [];
  for (const r of active) drawRing(ctx, g, cam, r, target === r);
  drawCrate(ctx, g, cam);
}
