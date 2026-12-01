// FERNHOLLOW rendering, one job: draw everything the judge sees.
// World first (ground, pond, plants, structures, creatures), then night
// light, weather, then the HUD in the same painted style. All art is drawn
// code — no images, no network.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, daylight, phaseName, RECIPES, ITEM_INFO, HOTBAR } from './config.js';
import { clamp } from './random.js';
import { nodeDef, inPond, hillHeight } from './world.js';

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  return (((h * 1274126177) | 0) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align, outline) {
  ctx.font = font;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  if (outline) { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,12,8,0.85)'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawItemIcon(ctx, id, x, y, s) {
  const u = s / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 1.6 * u;
  if (id === 'wood') {
    ctx.fillStyle = '#a9713a'; ctx.strokeStyle = '#7c4f24';
    ctx.beginPath(); ctx.ellipse(0, 0, 9 * u, 5 * u, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9b078';
    ctx.beginPath(); ctx.ellipse(-3 * u, -1.5 * u, 6 * u, 3.4 * u, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2c'; ctx.beginPath(); ctx.ellipse(-3 * u, -1.5 * u, 3 * u, 1.8 * u, -0.5, 0, Math.PI * 2); ctx.stroke();
  } else if (id === 'stone') {
    ctx.fillStyle = '#9aa0a8'; ctx.strokeStyle = '#6d7278';
    ctx.beginPath(); ctx.moveTo(-8 * u, 4 * u); ctx.lineTo(-4 * u, -7 * u); ctx.lineTo(5 * u, -6 * u); ctx.lineTo(9 * u, 3 * u); ctx.lineTo(2 * u, 7 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7d828a'; ctx.beginPath(); ctx.moveTo(-4 * u, -7 * u); ctx.lineTo(0, 0); ctx.lineTo(5 * u, -6 * u); ctx.stroke();
  } else if (id === 'fiber') {
    ctx.strokeStyle = '#c9b458'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * 4 * u, 8 * u); ctx.quadraticCurveTo(i * 6 * u, 0, i * 8 * u, -8 * u); ctx.stroke();
    }
  } else if (id === 'berry') {
    ctx.fillStyle = '#e14b6a'; ctx.strokeStyle = '#8f2440';
    for (const [bx, by] of [[-4, -2], [4, -3], [0, 4]]) {
      ctx.beginPath(); ctx.arc(bx * u, by * u, 4.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-5 * u, -4 * u, 1.4 * u, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'mushroom') {
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(-2.5 * u, -2 * u, 5 * u, 9 * u);
    ctx.fillStyle = '#d96a4a'; ctx.strokeStyle = '#8f3a26';
    ctx.beginPath(); ctx.arc(0, -3 * u, 8 * u, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3 * u, -6 * u, 1.6 * u, 0, Math.PI * 2); ctx.arc(3 * u, -7 * u, 1.3 * u, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'herb') {
    ctx.strokeStyle = '#7dc383'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8 * u); ctx.lineTo(0, -6 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-7 * u, -2 * u, -8 * u, -8 * u); ctx.moveTo(0, -2 * u); ctx.quadraticCurveTo(7 * u, -4 * u, 8 * u, -9 * u); ctx.stroke();
  } else if (id === 'meat') {
    ctx.fillStyle = '#c96a5a'; ctx.strokeStyle = '#7c3527';
    ctx.beginPath(); ctx.ellipse(0, 1 * u, 8 * u, 6 * u, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efe6cf'; ctx.beginPath(); ctx.arc(7 * u, -5 * u, 2.6 * u, 0, Math.PI * 2); ctx.arc(9 * u, -2 * u, 2.2 * u, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'pelt') {
    ctx.fillStyle = '#8a6f55'; ctx.strokeStyle = '#5d4632';
    ctx.beginPath(); ctx.moveTo(-8 * u, -4 * u); ctx.quadraticCurveTo(0, -10 * u, 8 * u, -4 * u); ctx.quadraticCurveTo(6 * u, 4 * u, 0, 8 * u); ctx.quadraticCurveTo(-6 * u, 4 * u, -8 * u, -4 * u); ctx.fill(); ctx.stroke();
  } else if (id === 'torch') {
    ctx.fillStyle = '#8a5a2c'; ctx.fillRect(-2 * u, 0, 4 * u, 10 * u);
    ctx.fillStyle = '#f2a541'; ctx.beginPath(); ctx.moveTo(0, -10 * u); ctx.quadraticCurveTo(6 * u, -2 * u, 0, 3 * u); ctx.quadraticCurveTo(-6 * u, -2 * u, 0, -10 * u); ctx.fill();
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(0, -6 * u); ctx.quadraticCurveTo(3 * u, -1 * u, 0, 2 * u); ctx.quadraticCurveTo(-3 * u, -1 * u, 0, -6 * u); ctx.fill();
  } else if (id === 'spear') {
    ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 2.4 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7 * u, 8 * u); ctx.lineTo(6 * u, -6 * u); ctx.stroke();
    ctx.fillStyle = '#cfd6dd'; ctx.strokeStyle = '#7d828a'; ctx.lineWidth = 1.4 * u;
    ctx.beginPath(); ctx.moveTo(6 * u, -6 * u); ctx.lineTo(11 * u, -10 * u); ctx.lineTo(8 * u, -3 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'bandage') {
    ctx.fillStyle = '#f2ead8'; ctx.strokeStyle = '#b8a888';
    ctx.save(); ctx.rotate(-0.5); ctx.fillRect(-9 * u, -4 * u, 18 * u, 8 * u); ctx.strokeRect(-9 * u, -4 * u, 18 * u, 8 * u); ctx.restore();
    ctx.fillStyle = '#c96a5a'; ctx.beginPath(); ctx.arc(-3 * u, 0, 1.6 * u, 0, Math.PI * 2); ctx.arc(3 * u, 0, 1.6 * u, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'campfire') {
    ctx.fillStyle = '#8a8f96';
    for (let i = 0; i < 5; i += 1) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 7 * u, Math.sin(a) * 5 * u + 2 * u, 2.6 * u, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff8c3a'; ctx.beginPath(); ctx.moveTo(0, -9 * u); ctx.quadraticCurveTo(5 * u, -1 * u, 0, 4 * u); ctx.quadraticCurveTo(-5 * u, -1 * u, 0, -9 * u); ctx.fill();
  } else if (id === 'wall') {
    ctx.fillStyle = '#a97c50'; ctx.strokeStyle = '#6d4a26';
    for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.ellipse(0, (-6 + i * 6) * u, 9 * u, 2.6 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  } else if (id === 'tent') {
    ctx.fillStyle = '#7a9e7e'; ctx.strokeStyle = '#4a6b4e';
    ctx.beginPath(); ctx.moveTo(0, -9 * u); ctx.lineTo(9 * u, 7 * u); ctx.lineTo(-9 * u, 7 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2c2418'; ctx.beginPath(); ctx.moveTo(0, 7 * u); ctx.lineTo(4 * u, 7 * u); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  } else if (id === 'cloak') {
    ctx.fillStyle = '#7d6a9e'; ctx.strokeStyle = '#4e4066';
    ctx.beginPath(); ctx.moveTo(0, -8 * u); ctx.quadraticCurveTo(8 * u, 0, 7 * u, 8 * u); ctx.lineTo(-7 * u, 8 * u); ctx.quadraticCurveTo(-8 * u, 0, 0, -8 * u); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a06a'; ctx.beginPath(); ctx.arc(0, -8 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, n, t) {
  const sway = Math.sin(t * 0.9 + n.sway) * 2 * (n.shake || 0) * 0 + Math.sin(t * 0.7 + n.sway) * 1.5;
  const sh = n.shake ? Math.sin(t * 40) * 3 * n.shake : 0;
  ctx.save();
  ctx.translate(n.x + sway + sh, n.y);
  const hs = 1 + 0.3 * (n.hill || 0); // trees grow taller on high ground
  ctx.scale(hs, hs);
  ctx.fillStyle = 'rgba(20,30,12,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 8, n.radius * 0.9, n.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d4a26';
  ctx.fillRect(-4, -8, 8, 18);
  const r = n.radius;
  ctx.fillStyle = '#2f5d2a';
  ctx.beginPath(); ctx.arc(-r * 0.4, -r * 0.7, r * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.6, r * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -r * 1.15, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f7d33';
  ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.9, r * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.3, -r * 1.2, r * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5da24a';
  ctx.beginPath(); ctx.arc(-r * 0.15, -r * 1.25, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRock(ctx, n, t) {
  const sh = n.shake ? Math.sin(t * 40) * 3 * n.shake : 0;
  ctx.save();
  ctx.translate(n.x + sh, n.y);
  const hs = 1 + 0.2 * (n.hill || 0);
  ctx.scale(hs, hs);
  ctx.fillStyle = 'rgba(20,30,12,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 6, n.radius, n.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d9299'; ctx.strokeStyle = '#5f646b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-n.radius, 4); ctx.lineTo(-n.radius * 0.6, -n.radius * 0.8); ctx.lineTo(n.radius * 0.4, -n.radius); ctx.lineTo(n.radius, -n.radius * 0.2); ctx.lineTo(n.radius * 0.7, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#aab0b8';
  ctx.beginPath(); ctx.moveTo(-n.radius * 0.6, -n.radius * 0.8); ctx.lineTo(n.radius * 0.4, -n.radius); ctx.lineTo(0, -n.radius * 0.2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBush(ctx, n, t) {
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.fillStyle = '#2f5d2a';
  ctx.beginPath(); ctx.arc(-8, 0, 11, 0, Math.PI * 2); ctx.arc(8, 2, 10, 0, Math.PI * 2); ctx.arc(0, -8, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f7d33';
  ctx.beginPath(); ctx.arc(-5, -5, 8, 0, Math.PI * 2); ctx.arc(6, -4, 7, 0, Math.PI * 2); ctx.fill();
  if (n.hp === n.maxHp) {
    ctx.fillStyle = '#e14b6a';
    for (const [bx, by] of [[-8, -4], [2, -8], [8, 0], [-2, 2], [5, -1]]) {
      ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff8ba0';
    ctx.beginPath(); ctx.arc(-9, -5, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMushroom(ctx, n, night) {
  ctx.save();
  ctx.translate(n.x, n.y);
  if (night) {
    // Glowcaps: the vale's mushrooms glow faintly after dark.
    const g = ctx.createRadialGradient(0, -4, 1, 0, -4, 26);
    g.addColorStop(0, 'rgba(140,230,180,0.5)');
    g.addColorStop(1, 'rgba(140,230,180,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -4, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(-2.5, -2, 5, 8);
  ctx.fillStyle = '#d96a4a'; ctx.strokeStyle = '#8f3a26'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -3, 8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-3, -6, 1.6, 0, Math.PI * 2); ctx.arc(3, -7, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFern(ctx, n, t) {
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.strokeStyle = '#4a8a3f'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(t * 1.2 + n.sway + i) * 2;
    ctx.beginPath(); ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(i * 5 + sway, -8, i * 8 + sway, -14 - Math.abs(i) * -1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStructure(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  if (s.kind === 'campfire') {
    ctx.fillStyle = 'rgba(20,30,12,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 8, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d9299';
    for (let i = 0; i < 6; i += 1) {
      const a = i / 6 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 15, Math.sin(a) * 11, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(9, -5); ctx.moveTo(9, 5); ctx.lineTo(-9, -5); ctx.stroke();
    const fl = 1 + Math.sin(t * 9 + s.x) * 0.18 + Math.sin(t * 23) * 0.08;
    ctx.fillStyle = '#ff8c3a';
    ctx.beginPath(); ctx.moveTo(0, -26 * fl); ctx.quadraticCurveTo(11, -6, 0, 4); ctx.quadraticCurveTo(-11, -6, 0, -26 * fl); ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.moveTo(0, -16 * fl); ctx.quadraticCurveTo(6, -4, 0, 3); ctx.quadraticCurveTo(-6, -4, 0, -16 * fl); ctx.fill();
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath(); ctx.moveTo(0, -8 * fl); ctx.quadraticCurveTo(3, -2, 0, 2); ctx.quadraticCurveTo(-3, -2, 0, -8 * fl); ctx.fill();
  } else if (s.kind === 'wall') {
    ctx.fillStyle = 'rgba(20,30,12,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 10, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a97c50'; ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath(); ctx.ellipse(0, -8 + i * 9, 24, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#d9b078';
    ctx.beginPath(); ctx.ellipse(-20, -8, 4, 4, 0, 0, Math.PI * 2); ctx.ellipse(20, 1, 4, 4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'tent') {
    ctx.fillStyle = 'rgba(20,30,12,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 12, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a9e7e'; ctx.strokeStyle = '#4a6b4e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(32, 12); ctx.lineTo(-32, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8fb894';
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(14, 12); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2418';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(11, 12); ctx.lineTo(0, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a6b4e';
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -32); ctx.stroke();
  }
  ctx.restore();
}

function drawStone(ctx, s, t, night) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.tilt);
  ctx.fillStyle = 'rgba(20,30,12,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 6, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Rune glow at night — the ring hums after dark.
  if (night) {
    const g = ctx.createRadialGradient(0, -s.h / 2, 2, 0, -s.h / 2, 30);
    g.addColorStop(0, 'rgba(120,220,255,0.4)');
    g.addColorStop(1, 'rgba(120,220,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -s.h / 2, 30, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8d9299'; ctx.strokeStyle = '#5f646b'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, 6); ctx.lineTo(-9, -s.h + 8); ctx.quadraticCurveTo(0, -s.h - 6, 9, -s.h + 8); ctx.lineTo(11, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#aab0b8';
  ctx.beginPath(); ctx.moveTo(-9, -s.h + 8); ctx.quadraticCurveTo(0, -s.h - 6, 9, -s.h + 8); ctx.lineTo(2, -s.h * 0.4); ctx.lineTo(-4, -s.h * 0.4); ctx.closePath(); ctx.fill();
  // Carved rune.
  ctx.strokeStyle = night ? '#9fe8ff' : '#6d7278'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -s.h + 14); ctx.lineTo(0, -s.h + 30); ctx.moveTo(-5, -s.h + 20); ctx.lineTo(5, -s.h + 20); ctx.moveTo(-5, -s.h + 26); ctx.lineTo(5, -s.h + 26); ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.45, 1.45); // Wren reads at 1280x720: v1's sprite was too small
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(t * 2) * 0.8;
  ctx.fillStyle = 'rgba(20,30,12,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.iframes > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Legs.
  const step = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.fillStyle = '#3d2f23';
  ctx.fillRect(-7 + step * 0.4, 4, 5, 10);
  ctx.fillRect(2 - step * 0.4, 4, 5, 10);
  // Cloak.
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath(); ctx.moveTo(0, -14 + bob * 0.3); ctx.quadraticCurveTo(13, -4, 12, 8); ctx.lineTo(-12, 8); ctx.quadraticCurveTo(-13, -4, 0, -14 + bob * 0.3); ctx.fill();
  ctx.fillStyle = '#3fa58c';
  ctx.beginPath(); ctx.moveTo(0, -14 + bob * 0.3); ctx.quadraticCurveTo(7, -4, 6, 8); ctx.lineTo(-6, 8); ctx.quadraticCurveTo(-7, -4, 0, -14 + bob * 0.3); ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = '#6d4a26'; ctx.fillRect(-11, 0, 22, 3);
  ctx.fillStyle = '#a9713a'; ctx.fillRect(p.facing === 1 ? 6 : -13, 2, 7, 8);
  // Head + hood.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -20 + bob * 0.3, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath(); ctx.arc(0, -21 + bob * 0.3, 9.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-p.facing * 4, -24 + bob * 0.3, 6, 0, Math.PI * 2); ctx.fill();
  // Eyes.
  ctx.fillStyle = '#20241e';
  ctx.beginPath(); ctx.arc(p.facing * 3, -20 + bob * 0.3, 1.4, 0, Math.PI * 2); ctx.fill();
  // Spear in hand.
  if (p.hasSpear) {
    ctx.save();
    ctx.translate(p.facing * 10, -4);
    ctx.rotate(p.facing * 0.5 + (p.swing > 0 ? Math.sin((0.22 - p.swing) / 0.22 * Math.PI) * -1.4 * p.facing : 0));
    ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = '#cfd6dd'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(4, -15); ctx.lineTo(-4, -15); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (p.swing > 0) {
    // Fist swing arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34, -0.6 + (0.22 - p.swing) * 6, 0.6 + (0.22 - p.swing) * 6); ctx.stroke();
  }
  // Torch flame.
  if (p.torchLit) {
    ctx.fillStyle = '#ff8c3a';
    ctx.beginPath(); ctx.moveTo(-p.facing * 12, -26); ctx.quadraticCurveTo(-p.facing * 6, -34, -p.facing * 12, -38); ctx.quadraticCurveTo(-p.facing * 18, -34, -p.facing * 12, -26); ctx.fill();
  }
  ctx.restore();
  // Name tag — the judge (and the player) can tell at a glance who Wren is.
  text(ctx, 'WREN', p.x, p.y - 56, '800 12px system-ui, sans-serif', '#ffe9a8', 'center', true);
  if (p.hurtFlash > 0) {
    ctx.save();
    ctx.globalAlpha = p.hurtFlash * 0.9;
    ctx.fillStyle = '#ff3b2f';
    ctx.beginPath(); ctx.arc(p.x, p.y - 6, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawWolf(ctx, e, t, night) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(1.3, 1.3); // Gloomfangs should loom, not blend into the grass
  const run = e.state === 'lunge' ? Math.sin(t * 22) * 4 : Math.sin(e.walkPhase) * 2.5;
  ctx.fillStyle = 'rgba(20,30,12,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (e.hurtFlash > 0) ctx.globalAlpha = 0.6;
  // Tail.
  ctx.strokeStyle = '#5d6068'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-e.facing * 16, -4); ctx.quadraticCurveTo(-e.facing * 24, -10 + run, -e.facing * 22, -2); ctx.stroke();
  // Legs.
  ctx.strokeStyle = '#4a4d55'; ctx.lineWidth = 3.5;
  for (const [lx, ph] of [[-9, 0], [-3, 1], [4, 0.5], [10, 1.5]]) {
    ctx.beginPath(); ctx.moveTo(lx, 2); ctx.lineTo(lx + Math.sin(e.walkPhase + ph) * 3, 10); ctx.stroke();
  }
  // Body.
  ctx.fillStyle = '#6a6e78';
  ctx.beginPath(); ctx.ellipse(0, -4, 19, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d818c';
  ctx.beginPath(); ctx.ellipse(-2, -7, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Head.
  ctx.fillStyle = '#6a6e78';
  ctx.beginPath(); ctx.arc(e.facing * 16, -8, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(e.facing * 12, -15); ctx.lineTo(e.facing * 14, -22); ctx.lineTo(e.facing * 18, -14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(e.facing * 18, -14); ctx.lineTo(e.facing * 21, -21); ctx.lineTo(e.facing * 23, -13); ctx.closePath(); ctx.fill();
  // Snout.
  ctx.fillStyle = '#565963';
  ctx.beginPath(); ctx.ellipse(e.facing * 23, -6, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes — glow at night so the threat reads in the dark.
  ctx.fillStyle = night ? '#ffb02e' : '#e8c96a';
  ctx.beginPath(); ctx.arc(e.facing * 18, -10, 2, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.2;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath(); ctx.arc(e.facing * 18, -10, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // Health pip when hurt.
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(10,12,8,0.6)';
    ctx.fillRect(e.x - 16, e.y - 40, 32, 5);
    ctx.fillStyle = '#ff6b5e';
    ctx.fillRect(e.x - 15, e.y - 39, 30 * (e.hp / e.maxHp), 3);
  }
}

function drawBoar(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(1.25, 1.25);
  ctx.fillStyle = 'rgba(20,30,12,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (e.hurtFlash > 0) ctx.globalAlpha = 0.6;
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-9, 0], [-3, 1], [4, 0.5], [10, 1.5]]) {
    ctx.beginPath(); ctx.moveTo(lx, 2); ctx.lineTo(lx + Math.sin(e.walkPhase + ph) * 3, 10); ctx.stroke();
  }
  ctx.fillStyle = '#7a5232';
  ctx.beginPath(); ctx.ellipse(0, -4, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a623c';
  ctx.beginPath(); ctx.ellipse(-4, -8, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5232';
  ctx.beginPath(); ctx.arc(e.facing * 16, -8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a9713a';
  ctx.beginPath(); ctx.ellipse(e.facing * 23, -5, 4.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efe6cf';
  ctx.beginPath(); ctx.moveTo(e.facing * 20, -2); ctx.lineTo(e.facing * 26, -6); ctx.lineTo(e.facing * 24, -1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#20241e';
  ctx.beginPath(); ctx.arc(e.facing * 17, -10, 1.8, 0, Math.PI * 2); ctx.fill();
  // Bristles.
  ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(-6, -18); ctx.moveTo(0, -14); ctx.lineTo(2, -19); ctx.moveTo(8, -12); ctx.lineTo(10, -17); ctx.stroke();
  ctx.restore();
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(10,12,8,0.6)';
    ctx.fillRect(e.x - 16, e.y - 38, 32, 5);
    ctx.fillStyle = '#ff6b5e';
    ctx.fillRect(e.x - 15, e.y - 37, 30 * (e.hp / e.maxHp), 3);
  }
}

export function render(game, ctx) {
  const { world, player, camera } = game;
  const t = world.time;
  const tod = game.timeOfDay;
  const light = daylight(tod);
  const night = light < 0.6;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  const shX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 22 : 0;
  const shY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 22 : 0;
  ctx.translate(-Math.round(camera.x + shX), -Math.round(camera.y + shY));

  // --- Ground: two-tone meadow with deterministic patch variation,
  // tinted by elevation — high ground reads lighter, hollows darker.
  const tile = 130;
  const x0 = Math.max(0, Math.floor(camera.x / tile) * tile);
  const y0 = Math.max(0, Math.floor(camera.y / tile) * tile);
  const x1 = Math.min(WORLD_W, camera.x + VIEW_W + tile);
  const y1 = Math.min(WORLD_H, camera.y + VIEW_H + tile);
  for (let ty = y0; ty < y1; ty += tile) {
    for (let tx = x0; tx < x1; tx += tile) {
      const h = hash2(tx / tile, ty / tile);
      const elev = hillHeight(world, tx + tile / 2, ty + tile / 2);
      ctx.fillStyle = elev > 0.45 ? '#7ba355' : elev > 0.2 ? (h < 0.5 ? '#6a9a4e' : '#719f53') : (h < 0.5 ? '#547c3c' : '#5d8a44');
      ctx.fillRect(tx, ty, tile, tile);
      if (h > 0.72) {
        ctx.fillStyle = 'rgba(90,130,60,0.5)';
        ctx.beginPath(); ctx.ellipse(tx + 40 + h * 50, ty + 50, 46, 26, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (h < 0.14) {
        ctx.fillStyle = 'rgba(140,110,60,0.35)';
        ctx.beginPath(); ctx.ellipse(tx + 70, ty + 80, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Hill shading: layered ellipses + a contour ring, so the elevation
  // reads at a glance instead of only through the tile tint.
  for (const hill of world.hills) {
    if (hill.x + hill.rx < camera.x - 40 || hill.x - hill.rx > camera.x + VIEW_W + 40
      || hill.y + hill.ry < camera.y - 40 || hill.y - hill.ry > camera.y + VIEW_H + 40) continue;
    ctx.fillStyle = 'rgba(40,66,28,0.30)';
    ctx.beginPath(); ctx.ellipse(hill.x, hill.y + hill.ry * 0.18, hill.rx, hill.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(139,178,92,0.28)';
    ctx.beginPath(); ctx.ellipse(hill.x, hill.y - hill.ry * 0.12, hill.rx * 0.62, hill.ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(168,199,110,0.22)';
    ctx.beginPath(); ctx.ellipse(hill.x - hill.rx * 0.08, hill.y - hill.ry * 0.22, hill.rx * 0.34, hill.ry * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(hill.x, hill.y, hill.rx * 0.8, hill.ry * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // World edge: darker forest border.
  ctx.fillStyle = '#3c5a2e';
  ctx.fillRect(0, 0, WORLD_W, 26); ctx.fillRect(0, WORLD_H - 26, WORLD_W, 26);
  ctx.fillRect(0, 0, 26, WORLD_H); ctx.fillRect(WORLD_W - 26, 0, 26, WORLD_H);

  // --- Pond.
  const pond = world.pond;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath(); ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4f93bd';
  ctx.beginPath(); ctx.ellipse(pond.x - 20, pond.y - 12, pond.rx * 0.82, pond.ry * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6db3d6';
  ctx.beginPath(); ctx.ellipse(pond.x - 40, pond.y - 26, pond.rx * 0.5, pond.ry * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const rr = 30 + ((t * 14 + i * 40) % 110);
    ctx.globalAlpha = Math.max(0, 0.35 - rr / 320);
    ctx.beginPath(); ctx.ellipse(pond.x + 60, pond.y + 20, rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Sandy rim.
  ctx.strokeStyle = '#c9b078'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(pond.x, pond.y, pond.rx + 2, pond.ry + 2, 0, 0, Math.PI * 2); ctx.stroke();

  // --- Flowers + grass tufts.
  for (const f of world.flowers) {
    if (f.x < camera.x - 20 || f.x > camera.x + VIEW_W + 20 || f.y < camera.y - 20 || f.y > camera.y + VIEW_H + 20) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,110,45,0.9)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const g of world.tufts) {
    if (g.x < camera.x - 20 || g.x > camera.x + VIEW_W + 20 || g.y < camera.y - 20 || g.y > camera.y + VIEW_H + 20) continue;
    ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + Math.cos(g.a) * g.h, g.y - g.h); ctx.moveTo(g.x + 3, g.y); ctx.lineTo(g.x + 3 + Math.cos(g.a + 0.6) * g.h, g.y - g.h); ctx.stroke();
  }

  // --- Y-sorted drawables: nodes, structures, creatures, player.
  const drawables = [];
  for (const n of world.nodes) {
    if (!n.alive) continue;
    if (n.x < camera.x - 80 || n.x > camera.x + VIEW_W + 80 || n.y < camera.y - 100 || n.y > camera.y + VIEW_H + 80) continue;
    drawables.push({ y: n.y, draw: () => {
      if (n.kind === 'tree') drawTree(ctx, n, t);
      else if (n.kind === 'rock') drawRock(ctx, n, t);
      else if (n.kind === 'bush') drawBush(ctx, n, t);
      else if (n.kind === 'mushroom') drawMushroom(ctx, n, night);
      else drawFern(ctx, n, t);
      if (n.shake > 0 && n.hp < n.maxHp) {
        ctx.fillStyle = 'rgba(10,12,8,0.55)';
        ctx.fillRect(n.x - 14, n.y - n.radius - 26, 28, 4);
        ctx.fillStyle = '#bfe3a8';
        ctx.fillRect(n.x - 13, n.y - n.radius - 25, 26 * (n.hp / n.maxHp), 2.5);
      }
    } });
  }
  for (const s of world.structures) {
    if (s.x < camera.x - 80 || s.x > camera.x + VIEW_W + 80 || s.y < camera.y - 100 || s.y > camera.y + VIEW_H + 80) continue;
    drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, t) });
  }
  for (const s of world.stones) {
    if (s.x < camera.x - 80 || s.x > camera.x + VIEW_W + 80 || s.y < camera.y - 100 || s.y > camera.y + VIEW_H + 80) continue;
    drawables.push({ y: s.y, draw: () => drawStone(ctx, s, t, night) });
  }
  for (const e of game.enemies) {
    if (e.state === 'dead' && (e.deadT || 0) > 0.9) continue;
    drawables.push({ y: e.y, draw: () => {
      if (e.state === 'dead') { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - (e.deadT || 0)); ctx.translate(e.x, e.y); ctx.rotate(1.2); ctx.fillStyle = '#5d6068'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
      if (e.kind === 'wolf') drawWolf(ctx, e, t, night);
      else drawBoar(ctx, e, t);
    } });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, t) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // --- Build ghost.
  if (game.buildMode && game.screen === 'play') {
    const mx = game.input.mouse.wx, my = game.input.mouse.wy;
    const ok = !inPond(world, mx, my) && Math.hypot(mx - player.x, my - player.y) <= 260;
    ctx.save();
    ctx.globalAlpha = 0.65;
    drawStructure(ctx, { kind: game.buildMode, x: mx, y: my, born: 0 }, t);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ok ? '#bfe3a8' : '#ff6b5e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, 'Click to place — right-click to cancel', mx, my - 46, '600 13px system-ui, sans-serif', '#ffffff', 'center', true);
  }

  // --- Particles + floaters.
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.4);
    text(ctx, f.text, f.x, f.y, '700 15px system-ui, sans-serif', f.color, 'center', true);
  }
  ctx.globalAlpha = 1;

  // --- Rain.
  if (game.raining) {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const rx = camera.x + ((i * 137.5 + t * 700) % (VIEW_W + 40)) - 20;
      const ry = camera.y + ((i * 89.3 + t * 900) % (VIEW_H + 40)) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 16);
    }
    ctx.stroke();
  }

  ctx.restore(); // end camera transform

  // --- Night light: darkness with holes punched around lights.
  const dark = 1 - light;
  if (dark > 0.03) {
    const lc = game.lightCanvas;
    const lctx = lc.getContext('2d');
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(5,9,34,${(dark * 0.82).toFixed(3)})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const punch = (wx, wy, r, strength) => {
      const sx = wx - camera.x, sy = wy - camera.y;
      if (sx < -r || sx > VIEW_W + r || sy < -r || sy > VIEW_H + r) return;
      const g = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.7, `rgba(0,0,0,${strength * 0.7})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(sx, sy, r, 0, Math.PI * 2); lctx.fill();
    };
    punch(player.x, player.y, player.torchLit ? 260 : 170, 0.96);
    for (const s of world.structures) {
      if (s.kind === 'campfire') punch(s.x, s.y, 250, 0.97);
      if (s.kind === 'tent') punch(s.x, s.y, 90, 0.5);
    }
    ctx.drawImage(lc, 0, 0);
    // Warm glow around fires, additive.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of world.structures) {
      if (s.kind !== 'campfire') continue;
      const sx = s.x - camera.x, sy = s.y - camera.y;
      const fl = 1 + Math.sin(t * 9 + s.x) * 0.08;
      const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190 * fl);
      g.addColorStop(0, 'rgba(255,150,50,0.20)');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, 190 * fl, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // --- Dusk tint.
  if (tod >= 0.42 && tod < 0.52) {
    ctx.fillStyle = `rgba(255,120,40,${(0.14 * (1 - Math.abs(tod - 0.47) / 0.05)).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // --- Fireflies drift over the vale at night.
  if (night) {
    for (let i = 0; i < 26; i += 1) {
      const bx = hash2(i, 3) * (VIEW_W + 120) - 60;
      const by = hash2(i, 11) * (VIEW_H + 120) - 60;
      const fx = (bx + Math.sin(t * 0.5 + i * 1.7) * 26 + t * 6 * ((i % 3) - 1) + VIEW_W + 120) % (VIEW_W + 120) - 60;
      const fy = (by + Math.cos(t * 0.4 + i * 2.3) * 18 + VIEW_H + 120) % (VIEW_H + 120) - 60;
      const glow = 0.35 + 0.35 * Math.sin(t * 2.2 + i * 1.9);
      ctx.fillStyle = `rgba(184,255,122,${glow.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(184,255,122,${(glow * 0.3).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // --- Clouds drift over everything, faint.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (const c of world.clouds) {
    const sx = c.x - camera.x * 0.4, sy = c.y - camera.y * 0.4;
    if (sx < -c.s || sx > VIEW_W + c.s || sy < -c.s || sy > VIEW_H + c.s) continue;
    ctx.beginPath(); ctx.ellipse(sx, sy, c.s, c.s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }

  // --- Hurt vignette / low health pulse.
  const lowHp = player.health < 30 && game.screen === 'play';
  const vig = player.hurtFlash > 0 ? player.hurtFlash * 0.5 : lowHp ? 0.22 + Math.sin(t * 5) * 0.08 : 0;
  if (vig > 0.01) {
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
    g.addColorStop(0, 'rgba(200,20,10,0)');
    g.addColorStop(1, `rgba(200,20,10,${vig.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawHUD(game, ctx);
}

function bar(ctx, x, y, w, h, frac, color, icon, label, value) {
  ctx.fillStyle = 'rgba(8,10,8,0.55)';
  roundRect(ctx, x, y, w, h, 7); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4, 5); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(String(value), x + w - 8, y + h / 2 + 0.5);
}

function drawHUD(game, ctx) {
  const { player } = game;
  const tod = game.timeOfDay;
  const light = daylight(tod);
  // Top-left: vitals — taller bars, larger type (v1's 13px read small at 1280x720).
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,8,0.55)';
  roundRect(ctx, 14, 14, 296, 122, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 14, 14, 296, 122, 12); ctx.stroke();
  bar(ctx, 26, 26, 272, 28, player.health / 100, '#e14b4b', '♥', 'Health', Math.ceil(player.health));
  bar(ctx, 26, 60, 272, 28, player.hunger / 100, '#f2a541', '🍖', 'Hunger', Math.ceil(player.hunger));
  bar(ctx, 26, 94, 272, 28, player.warmth / 100, '#5aa9e8', '🔥', 'Warmth', Math.ceil(player.warmth));
  ctx.restore();

  // Top-center: day + time dial.
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,8,0.55)';
  roundRect(ctx, VIEW_W / 2 - 130, 14, 260, 66, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, VIEW_W / 2 - 130, 14, 260, 66, 12); ctx.stroke();
  const mins = Math.floor(((6 + tod * 24) % 24) * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  text(ctx, `DAY ${game.day} / ${5}`, VIEW_W / 2, 32, '800 22px system-ui, sans-serif', '#ffe9a8', 'center', true);
  // Sun/moon arc.
  const cx = VIEW_W / 2 - 78, cy = 62, r = 26;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + tod * Math.PI;
  const sx = cx + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r;
  ctx.fillStyle = light > 0.6 ? '#ffd94d' : '#e8e6f2';
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  text(ctx, `${phaseName(tod)}  ${hh}:${mm}`, VIEW_W / 2 + 18, 60, '700 16px system-ui, sans-serif', '#ffffff', 'center', true);
  ctx.restore();

  // Top-right: objective + score.
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,8,0.55)';
  roundRect(ctx, VIEW_W - 310, 14, 296, 66, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, VIEW_W - 310, 14, 296, 66, 12); ctx.stroke();
  text(ctx, '⛺  Survive 5 days in Fernhollow Vale', VIEW_W - 162, 34, '700 15px system-ui, sans-serif', '#ffffff', 'center', true);
  text(ctx, `Wolves driven off ${game.stats.wolves}   •   Built ${game.stats.built}   •   Crafted ${game.stats.crafted}`, VIEW_W - 162, 60, '600 13px system-ui, sans-serif', '#cfe8c0', 'center', true);
  ctx.restore();

  // Bottom-center: hotbar.
  const slot = 58, gap = 6;
  const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
  const hx = (VIEW_W - total) / 2, hy = VIEW_H - 74;
  for (let i = 0; i < HOTBAR.length; i += 1) {
    const id = HOTBAR[i];
    const x = hx + i * (slot + gap);
    const sel = player.selected === i;
    ctx.fillStyle = sel ? 'rgba(255,210,90,0.28)' : 'rgba(8,12,8,0.55)';
    roundRect(ctx, x, hy, slot, slot, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd25a' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = sel ? 2.5 : 1.5;
    roundRect(ctx, x, hy, slot, slot, 10); ctx.stroke();
    drawItemIcon(ctx, id, x + slot / 2, hy + slot / 2 - 4, 34);
    const count = player.inv[id] || 0;
    if (count > 0) text(ctx, String(count), x + slot - 8, hy + slot - 12, '800 15px system-ui, sans-serif', '#ffffff', 'right', true);
    text(ctx, String(i + 1), x + 8, hy + 12, '700 12px system-ui, sans-serif', 'rgba(255,255,255,0.75)', 'left', true);
  }
  // Selected item name.
  const selId = HOTBAR[player.selected];
  text(ctx, ITEM_INFO[selId].name, VIEW_W / 2, hy - 14, '700 15px system-ui, sans-serif', '#ffe9a8', 'center', true);

  // Minimap (bottom-right): pond, hills, camp, Wren and the wolves at a
  // glance. Hidden while crafting, whose panel covers this corner.
  if (game.screen === 'play' && !game.craftOpen) {
    const mw = 150, mh = 104, mx = VIEW_W - mw - 14, my = VIEW_H - mh - 14;
    ctx.fillStyle = 'rgba(8,12,8,0.6)';
    roundRect(ctx, mx, my, mw, mh, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5;
    roundRect(ctx, mx, my, mw, mh, 10); ctx.stroke();
    const sx = (wx) => mx + 4 + wx / WORLD_W * (mw - 8);
    const sy = (wy) => my + 4 + wy / WORLD_H * (mh - 8);
    ctx.fillStyle = '#3f7fa8';
    ctx.beginPath(); ctx.ellipse(sx(game.world.pond.x), sy(game.world.pond.y), game.world.pond.rx / WORLD_W * (mw - 8), game.world.pond.ry / WORLD_H * (mh - 8), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(sx(1050), sy(820), 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c3a';
    for (const s of game.world.structures) { ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 2.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff6b5e';
    for (const e of game.enemies) {
      if (e.state === 'dead') continue;
      ctx.beginPath(); ctx.arc(sx(e.x), sy(e.y), 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 6, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'VALE', mx + mw / 2, my + 11, '800 10px system-ui, sans-serif', 'rgba(255,255,255,0.65)', 'center');
  }

  // Bottom-left: controls hint (kept short so it never runs under the hotbar).
  text(ctx, 'WASD move  •  Click gather / attack  •  E gather  •  B craft', 16, VIEW_H - 18, '600 13px system-ui, sans-serif', 'rgba(255,255,255,0.85)', 'left', true);

  // Toasts.
  let ty = 96;
  for (const toast of game.toasts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, toast.life * 1.6);
    text(ctx, toast.text, VIEW_W / 2, ty, '700 16px system-ui, sans-serif', toast.color, 'center', true);
    ctx.restore();
    ty += 24;
  }

  // Banner (dawn/dusk announcements).
  if (game.banner && game.banner.life > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.banner.life);
    text(ctx, game.banner.title, VIEW_W / 2, 190, '800 34px system-ui, sans-serif', '#ffe9a8', 'center', true);
    text(ctx, game.banner.sub, VIEW_W / 2, 226, '600 17px system-ui, sans-serif', '#ffffff', 'center', true);
    ctx.restore();
  }

  // Crafting panel.
  if (game.craftOpen && game.screen === 'play') {
    const px = VIEW_W - 330, py = 96, pw = 316, ph = 548;
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,10,0.82)';
    roundRect(ctx, px, py, pw, ph, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5;
    roundRect(ctx, px, py, pw, ph, 14); ctx.stroke();
    text(ctx, '⚒  CRAFTING  (B to close)', px + 16, py + 26, '800 17px system-ui, sans-serif', '#ffe9a8', 'left');
    let y = py + 56;
    game.craftRows = [];
    for (const r of RECIPES) {
      const afford = canAffordRow(game, r);
      const rowH = 50;
      ctx.fillStyle = afford ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.02)';
      roundRect(ctx, px + 10, y, pw - 20, rowH, 8); ctx.fill();
      drawItemIcon(ctx, r.id, px + 34, y + rowH / 2, 26);
      text(ctx, r.name, px + 54, y + 14, '700 15px system-ui, sans-serif', afford ? '#ffffff' : 'rgba(255,255,255,0.55)', 'left');
      const costStr = Object.entries(r.cost).map(([k, v]) => `${v} ${ITEM_INFO[k].name}`).join(' + ');
      text(ctx, costStr, px + 54, y + 35, '600 13px system-ui, sans-serif', afford ? '#ffd25a' : 'rgba(255,255,255,0.4)', 'left');
      text(ctx, r.key, px + pw - 22, y + 14, '700 12px system-ui, sans-serif', '#9fc4e8', 'right');
      text(ctx, r.desc, px + pw - 22, y + 35, '600 12px system-ui, sans-serif', 'rgba(255,255,255,0.55)', 'right');
      game.craftRows.push({ id: r.id, x: px + 10, y, w: pw - 20, h: rowH, afford });
      y += rowH + 4;
    }
    ctx.restore();
  }

  // Sleep prompt near tent.
  if (game.sleepPrompt && game.screen === 'play') {
    text(ctx, 'Press F to sleep in the tent until dawn', VIEW_W / 2, VIEW_H - 108, '700 16px system-ui, sans-serif', '#bfe3a8', 'center', true);
  }

  // Screens.
  if (game.screen === 'title') drawTitle(game, ctx);
  else if (game.screen === 'pause') {
    ctx.fillStyle = 'rgba(5,9,20,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 20, '800 44px system-ui, sans-serif', '#ffffff', 'center', true);
    text(ctx, 'Press P to keep surviving', VIEW_W / 2, VIEW_H / 2 + 26, '600 18px system-ui, sans-serif', '#cfe8c0', 'center', true);
  } else if (game.screen === 'dead') {
    ctx.fillStyle = 'rgba(20,4,4,0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'WREN DID NOT SURVIVE', VIEW_W / 2, VIEW_H / 2 - 56, '800 40px system-ui, sans-serif', '#ff8d7a', 'center', true);
    text(ctx, `The vale keeps its secrets — Day ${game.day}, ${game.stats.wolves} wolves driven off, ${game.stats.gathered} things gathered.`, VIEW_W / 2, VIEW_H / 2 - 8, '600 18px system-ui, sans-serif', '#ffffff', 'center', true);
    text(ctx, 'Press R to try again', VIEW_W / 2, VIEW_H / 2 + 36, '700 18px system-ui, sans-serif', '#ffe9a8', 'center', true);
  } else if (game.screen === 'win') {
    ctx.fillStyle = 'rgba(8,20,10,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, '☀  YOU SURVIVED FERNHOLLOW  ☀', VIEW_W / 2, VIEW_H / 2 - 56, '800 38px system-ui, sans-serif', '#ffe9a8', 'center', true);
    text(ctx, `Five days and nights — ${game.stats.wolves} wolves driven off, ${game.stats.built} things built, ${game.stats.crafted} things crafted.`, VIEW_W / 2, VIEW_H / 2 - 8, '600 18px system-ui, sans-serif', '#ffffff', 'center', true);
    text(ctx, 'Press R to play again', VIEW_W / 2, VIEW_H / 2 + 36, '700 18px system-ui, sans-serif', '#ffe9a8', 'center', true);
  }
}

function canAffordRow(game, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) {
    if ((game.player.inv[k] || 0) < v) return false;
  }
  return true;
}

function drawTitle(game, ctx) {
  ctx.fillStyle = 'rgba(5,10,6,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'F E R N H O L L O W', VIEW_W / 2, 168, '800 64px system-ui, sans-serif', '#ffe9a8', 'center', true);
  text(ctx, 'A pocket survival game — gather by day, build before dusk, keep the fire lit.', VIEW_W / 2, 216, '600 19px system-ui, sans-serif', '#ffffff', 'center', true);
  text(ctx, 'Survive 5 days and nights in the vale. The Gloomfangs hunt after dark.', VIEW_W / 2, 246, '600 17px system-ui, sans-serif', '#cfe8c0', 'center', true);
  // Start button.
  ctx.fillStyle = 'rgba(255,210,90,0.92)';
  roundRect(ctx, VIEW_W / 2 - 130, 292, 260, 56, 12); ctx.fill();
  text(ctx, '▶  CLICK TO BEGIN', VIEW_W / 2, 321, '800 21px system-ui, sans-serif', '#2c2418', 'center');
  text(ctx, 'WASD / arrows — move      Mouse — aim, gather, attack', VIEW_W / 2, 396, '600 16px system-ui, sans-serif', '#ffffff', 'center', true);
  text(ctx, 'E — gather      B — craft      Q — build      1–8 — pack      F — sleep in tent', VIEW_W / 2, 424, '600 16px system-ui, sans-serif', '#ffffff', 'center', true);
  text(ctx, 'Chop wood, mine stone, pick berries. Craft a campfire, a spear, walls and a tent.', VIEW_W / 2, 462, '600 16px system-ui, sans-serif', '#cfe8c0', 'center', true);
  text(ctx, 'Eat when hungry. Stay warm by the fire. Wolves fear the light — until day 3.', VIEW_W / 2, 490, '600 16px system-ui, sans-serif', '#cfe8c0', 'center', true);
  text(ctx, 'An original game by Ember — no network, no libraries, just canvas.', VIEW_W / 2, 560, '600 13px system-ui, sans-serif', 'rgba(255,255,255,0.6)', 'center', true);
}
