// The hero: a big red-orange amphibious rescue plane seen from behind-left
// and above, hand-drawn with paths and gradients — high wing, twin floats,
// blurred prop, lit cabin windows, nav lights and rescue lettering.
import { clamp } from './math3d.js';

function poly(ctx, pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.stroke(); }
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

export function drawSeaplane(ctx, g, cx, cy, scale) {
  const t = g.time;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.1) * 4);
  ctx.rotate(-g.roll * 0.82 - 0.05);
  ctx.scale(scale, scale);
  const outline = 'rgba(38,10,8,.85)';

  // Soft shadow-glow under the airframe so it lifts off the fjord.
  ctx.fillStyle = 'rgba(2,12,26,.35)';
  ctx.beginPath(); ctx.ellipse(6, 128, 252, 30, 0, 0, 7); ctx.fill();

  // Far (right) wing first, slightly higher and smaller: depth cue.
  poly(ctx, [[16, -52], [258, -104], [282, -88], [44, -18]], grad(ctx, 0, -110, 0, -10, [[0, '#ff7a3c'], [0.55, '#e8481f'], [1, '#a8260f']]), outline);
  poly(ctx, [[44, -34], [252, -86], [262, -76], [58, -20]], 'rgba(255,214,170,.55)');
  // Aileron line + flap track on the far wing.
  ctx.strokeStyle = 'rgba(90,18,6,.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(120, -52); ctx.lineTo(238, -88); ctx.stroke();

  // Tailplane behind everything at the near end of the fuselage.
  poly(ctx, [[-148, 96], [-24, 74], [96, 84], [104, 102], [-16, 104], [-140, 116]], grad(ctx, 0, 70, 0, 120, [[0, '#f25c26'], [1, '#9c240e']]), outline);
  // Vertical fin rising toward the viewer, with a white rescue cross.
  poly(ctx, [[-16, 108], [-6, 6], [16, -2], [34, 96], [22, 112]], grad(ctx, -16, 0, 34, 0, [[0, '#c93414'], [0.5, '#ff6a30'], [1, '#8f1f0a']]), outline);
  ctx.fillStyle = '#fff6ec';
  ctx.fillRect(2, 34, 13, 42); ctx.fillRect(-7, 48, 31, 13);

  // Fuselage: foreshortened body running away from the camera to the prop.
  const body = grad(ctx, -58, 0, 62, 0, [[0, '#8f1f0a'], [0.28, '#e8481f'], [0.52, '#ff8a48'], [0.74, '#f25c26'], [1, '#7c1a08']]);
  ctx.beginPath();
  ctx.moveTo(-30, 112);
  ctx.bezierCurveTo(-58, 66, -62, 6, -52, -42);
  ctx.bezierCurveTo(-44, -84, -24, -108, 4, -116);
  ctx.bezierCurveTo(34, -108, 50, -80, 54, -38);
  ctx.bezierCurveTo(58, 14, 46, 72, 24, 112);
  ctx.bezierCurveTo(4, 126, -16, 124, -30, 112);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 2.6; ctx.stroke();
  // Cream cheatline sweeping along both flanks.
  ctx.strokeStyle = '#ffe3c2'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-50, 38); ctx.bezierCurveTo(-52, -16, -40, -62, -18, -92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(50, 38); ctx.bezierCurveTo(52, -16, 44, -60, 26, -90); ctx.stroke();
  ctx.strokeStyle = '#173a5e'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-50, 50); ctx.bezierCurveTo(-52, -4, -41, -52, -20, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(50, 50); ctx.bezierCurveTo(52, -4, 45, -50, 28, -82); ctx.stroke();

  // Cabin roof and a row of warm lit windows.
  poly(ctx, [[-38, -88], [38, -88], [46, -34], [-44, -34]], grad(ctx, 0, -92, 0, -30, [[0, '#fff1de'], [1, '#ffb37a']]), outline);
  for (let i = 0; i < 4; i++) {
    const x = -33 + i * 19, y = -76 + (i % 2) * 3;
    const wg = grad(ctx, x, y, x, y + 30, [[0, '#fff3b0'], [1, '#ff9d3c']]);
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.roundRect(x, y, 14.5, 30, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(60,24,8,.8)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x + 2.5, y + 3, 3.4, 12);
  }
  // Windshield glinting aurora green.
  poly(ctx, [[-30, -104], [30, -104], [38, -88], [-38, -88]], grad(ctx, -30, -104, 30, -88, [[0, '#123a4e'], [0.45, '#2ee6a8'], [0.62, '#b8fff0'], [1, '#0d2c44']]), outline);

  // Near (left) wing, the biggest shape in frame, with rescue lettering.
  poly(ctx, [[-18, -46], [-292, -6], [-306, 22], [-34, 26]], grad(ctx, 0, -50, 0, 30, [[0, '#ffa257'], [0.45, '#f25c26'], [1, '#a8260f']]), outline);
  poly(ctx, [[-34, -30], [-282, 2], [-288, 14], [-40, 12]], 'rgba(255,226,190,.5)');
  ctx.strokeStyle = 'rgba(90,18,6,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-96, -22); ctx.lineTo(-272, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-150, -30); ctx.lineTo(-146, 16); ctx.stroke();
  ctx.save();
  ctx.translate(-208, -8); ctx.rotate(0.115);
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,236,.94)';
  ctx.fillText('AURORA RESCUE', 0, 8);
  ctx.restore();
  // Roundel on the near wing.
  ctx.beginPath(); ctx.arc(-84, -8, 17, 0, 7); ctx.fillStyle = '#173a5e'; ctx.fill();
  ctx.beginPath(); ctx.arc(-84, -8, 11, 0, 7); ctx.fillStyle = '#fff6ec'; ctx.fill();
  ctx.beginPath(); ctx.arc(-84, -8, 5.5, 0, 7); ctx.fillStyle = '#e8481f'; ctx.fill();

  // Wing struts down to the floats.
  ctx.strokeStyle = '#5d1408'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [[-190, 14, -148, 92], [-96, 20, -120, 94], [150, -52, 128, 66], [66, -30, 104, 68], [-40, 44, -118, 92], [42, 44, 102, 66]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  // Twin floats with step, spray rails and orange tips.
  for (const fx of [-132, 114]) {
    const fg = grad(ctx, fx - 24, 0, fx + 24, 0, [[0, '#7c1a08'], [0.4, '#f25c26'], [0.62, '#ff9a55'], [1, '#6d1506']]);
    ctx.beginPath();
    ctx.moveTo(fx - 19, 84); ctx.lineTo(fx + 19, 84);
    ctx.bezierCurveTo(fx + 22, 116, fx + 12, 138, fx, 146);
    ctx.bezierCurveTo(fx - 14, 138, fx - 22, 114, fx - 19, 84);
    ctx.closePath(); ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#ffe3c2'; ctx.fillRect(fx - 19, 96, 38, 7);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(fx - 9, 86, 5, 46);
  }
  // Retractable wheels peeking out when the gear is down.
  if (g.gear) {
    for (const fx of [-132, 114]) {
      ctx.fillStyle = '#14181f'; ctx.beginPath(); ctx.arc(fx, 150, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#c8d4e2'; ctx.beginPath(); ctx.arc(fx, 150, 6, 0, 7); ctx.fill();
    }
  }
  // Exhaust stubs and a heat shimmer hint.
  ctx.fillStyle = '#2b2f36';
  ctx.beginPath(); ctx.ellipse(-46, -58, 9, 5, 0.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(50, -58, 9, 5, -0.5, 0, 7); ctx.fill();

  // Propeller: translucent blur disc, two ghost blades, bright spinner.
  const propY = -122;
  ctx.save();
  ctx.globalAlpha = 0.3 + g.throttle * 0.22;
  const disc = grad(ctx, -96, propY, 96, propY, [[0, 'rgba(200,230,255,0)'], [0.5, 'rgba(220,240,255,.85)'], [1, 'rgba(200,230,255,0)']]);
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(2, propY, 102, 21, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(230,245,255,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(2, propY, 102, 21, 0, 0, 7); ctx.stroke();
  const bladeA = t * (14 + g.throttle * 46);
  for (let i = 0; i < 3; i++) {
    const a = bladeA + i * (Math.PI * 2 / 3);
    ctx.strokeStyle = 'rgba(24,20,18,.55)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2, propY);
    ctx.lineTo(2 + Math.cos(a) * 96, propY + Math.sin(a) * 19); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(2, propY, 13, 0, 7);
  ctx.fillStyle = grad(ctx, -8, propY - 12, 12, propY + 12, [[0, '#fff1de'], [0.5, '#ff8a48'], [1, '#a8260f']]); ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();

  // Navigation lights: red left, green right, strobing white tail.
  const strobe = (t * 1.4) % 1 < 0.09;
  const light = (x, y, c, r) => {
    const halo = ctx.createRadialGradient(x, y, 1, x, y, r * 4.2);
    halo.addColorStop(0, c); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fill();
  };
  light(-302, 8, 'rgba(255,60,50,.9)', 7);
  light(278, -92, 'rgba(60,255,140,.9)', 7);
  if (strobe) light(0, 118, 'rgba(255,255,255,.95)', 8);
  // Landing light beam when low or gear down.
  if (g.gear || g.pos.y < 120) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const beam = grad(ctx, 0, -110, 60, -330, [[0, 'rgba(255,244,200,.34)'], [1, 'rgba(255,244,200,0)']]);
    poly(ctx, [[-12, -112], [20, -112], [120, -340], [-70, -340]], beam);
    ctx.restore();
  }
  ctx.restore();
  return clamp(scale, 0.2, 2);
}
