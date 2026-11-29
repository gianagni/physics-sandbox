// Tumbleworks renderer: draws the yard, every body with material texture,
// the target ring, the tower line, the ghost preview, particles and flashes.
// All art is drawn in code, so the game needs no image files.
import { WORLD, MATERIALS } from './config.js';

const SKY_TOP = '#1d2b45';
const SKY_BOTTOM = '#3a4a6b';
const GROUND_FILL = '#4a3b2a';
const GROUND_TOP = '#6b8f4e';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The yard backdrop: sky gradient, hills, clouds, ground slabs and the gap. */
export function drawBackdrop(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const [cx, cy, s] of [[180, 90, 1], [520, 60, 0.7], [900, 110, 0.9], [1150, 70, 0.6]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40 * s, cy + 8, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2c3d5c';
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(300, 540, 640, WORLD.groundY);
  ctx.quadraticCurveTo(980, 540, 1280, WORLD.groundY);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = GROUND_FILL;
  ctx.fillRect(0, WORLD.groundY, WORLD.gapLeft, h - WORLD.groundY);
  ctx.fillRect(WORLD.gapRight, WORLD.groundY, w - WORLD.gapRight, h - WORLD.groundY);
  ctx.fillStyle = GROUND_TOP;
  ctx.fillRect(0, WORLD.groundY, WORLD.gapLeft, 10);
  ctx.fillRect(WORLD.gapRight, WORLD.groundY, w - WORLD.gapRight, 10);
  ctx.fillStyle = 'rgba(255, 217, 138, 0.85)';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GAP - bridge it!', (WORLD.gapLeft + WORLD.gapRight) / 2, WORLD.groundY + 26);
}

/** The dashed tower line and the target ring on the right slab. */
export function drawMarkers(ctx, challenges) {
  ctx.save();
  ctx.strokeStyle = challenges.tower ? '#7ddb8a' : '#ffc857';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(240, WORLD.towerLineY);
  ctx.lineTo(520, WORLD.towerLineY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = challenges.tower ? '#7ddb8a' : '#ffc857';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOWER LINE - stack 10 parts above here', 246, WORLD.towerLineY - 8);
  ctx.strokeStyle = challenges.target ? '#7ddb8a' : '#ff5d5d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(WORLD.targetX, WORLD.targetY, WORLD.targetR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = challenges.target ? '#7ddb8a' : '#ff5d5d';
  ctx.beginPath();
  ctx.arc(WORLD.targetX, WORLD.targetY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET RING', WORLD.targetX, WORLD.targetY - WORLD.targetR - 10);
  ctx.restore();
}

/** Wood grain: a fill plus two darker grain lines along the plank. */
function drawWood(ctx, body, mat) {
  ctx.fillStyle = mat.fill;
  ctx.fill();
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, -4);
  ctx.lineTo(52, -4);
  ctx.moveTo(-52, 4);
  ctx.lineTo(52, 4);
  ctx.stroke();
  ctx.fillStyle = mat.dark;
  ctx.beginPath();
  ctx.arc(-52, 0, 3, 0, Math.PI * 2);
  ctx.arc(52, 0, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** Steel: a bright fill with a bolt at each end and a centre stripe. */
function drawSteel(ctx, body, mat) {
  ctx.fillStyle = mat.fill;
  ctx.fill();
  ctx.fillStyle = mat.light;
  ctx.fillRect(-70, -4, 140, 3);
  ctx.fillStyle = mat.dark;
  ctx.beginPath();
  ctx.arc(-64, 0, 4, 0, Math.PI * 2);
  ctx.arc(64, 0, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** A ball or wheel: coloured disc, hub and a spoke so spin is visible. */
function drawDisc(ctx, body, mat, radius, isWheel) {
  ctx.fillStyle = mat.fill;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = mat.light;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(radius * 0.85, 0);
  ctx.stroke();
  if (isWheel) {
    ctx.strokeStyle = mat.light;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A barrel: red body, yellow hazard band and a fuse spark. */
function drawBarrel(ctx, body, mat, radius) {
  ctx.fillStyle = mat.fill;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-radius, -6, radius * 2, 12);
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOOM', 0, 0);
  ctx.textBaseline = 'alphabetic';
}

/** True width and height of a rectangle body, carried on the body at spawn time
 * (Matter chamfers rectangle corners, so the first vertices sit on one corner). */
function rectSize(body) {
  const info = body.plugin.tumble || {};
  if (info.w && info.h) return { w: info.w, h: info.h };
  const v = body.vertices;
  if (!v || v.length < 3) return { w: 100, h: 16 };
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of v) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { w: maxX - minX, h: maxY - minY };
}

/** One body, drawn in its own translated and rotated frame. */
export function drawBody(ctx, body) {
  const info = body.plugin.tumble || {};
  const kind = info.kind || 'plank';
  const mat = MATERIALS[info.material] || MATERIALS.wood;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  if (kind === 'ground') {
    ctx.restore();
    return;
  }
  if (kind === 'ramp') {
    ctx.fillStyle = '#7a6a52';
    ctx.beginPath();
    roundRect(ctx, -100, -12, 200, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#ffc857';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAMP', 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
    return;
  }
  if (kind === 'plank' || kind === 'crate') {
    const { w, h } = rectSize(body);
    ctx.beginPath();
    roundRect(ctx, -w / 2, -h / 2, w, h, 3);
    if (kind === 'crate') {
      ctx.fillStyle = mat.fill;
      ctx.fill();
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.moveTo(w / 2, -h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.stroke();
    } else {
      drawWood(ctx, body, mat);
    }
    ctx.restore();
    return;
  }
  if (kind === 'beam') {
    const { w, h } = rectSize(body);
    ctx.beginPath();
    roundRect(ctx, -w / 2, -h / 2, w, h, 2);
    drawSteel(ctx, body, mat);
    ctx.restore();
    return;
  }
  if (kind === 'ball') { drawDisc(ctx, body, mat, 24, false); ctx.restore(); return; }
  if (kind === 'wheel') { drawDisc(ctx, body, mat, 26, true); ctx.restore(); return; }
  if (kind === 'barrel') { drawBarrel(ctx, body, mat, 22); ctx.restore(); return; }
  if (kind === 'rope') {
    ctx.fillStyle = mat.fill;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.fillStyle = mat.fill;
  ctx.fillRect(-20, -8, 40, 16);
  ctx.restore();
}

/** Draw every constraint as a thin line (ropes and car axles). */
export function drawConstraints(ctx, constraints) {
  ctx.save();
  ctx.strokeStyle = 'rgba(233, 196, 106, 0.9)';
  ctx.lineWidth = 2;
  for (const c of constraints) {
    if (!c.bodyA && !c.bodyB) continue;
    const a = c.bodyA ? { x: c.bodyA.position.x + (c.pointA.x || 0), y: c.bodyA.position.y + (c.pointA.y || 0) } : c.pointA;
    const b = c.bodyB ? { x: c.bodyB.position.x + (c.pointB.x || 0), y: c.bodyB.position.y + (c.pointB.y || 0) } : c.pointB;
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Explosion flashes and spark particles. */
export function drawEffects(ctx, state) {
  for (const f of state.flashes) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (2 - f.life), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b3d';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (1.4 - f.life * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

/** The ghost preview of the part about to be placed, with its rotation. */
export function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  ctx.fillStyle = '#ffc857';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  if (ghost.shape === 'rect') {
    ctx.fillRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
    ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  } else if (ghost.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (ghost.shape === 'rope') {
    ctx.fillRect(-ghost.w / 2, -3, ghost.w, 6);
    ctx.strokeRect(-ghost.w / 2, -3, ghost.w, 6);
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ghost.label + ' - click to place, R to rotate', ghost.x + 14, ghost.y - 14);
  ctx.restore();
}
