// Renderer for THISTLEDOWN: every pixel is canvas vector shapes and soft
// gradients — no image assets, no network. Painterly and realistic, not blocky.
import { WORLD_W, WORLD_H, CROPS, CROP_ORDER, seasonOf, plotStage, plotRipe, daysToRipe, beautyScore, TOTAL_DAYS, CAN_MAX } from './state.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
  ctx.fill();
  ctx.restore();
}

function softShadow(ctx, x, y, rx, ry, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(20, 30, 15, ${alpha || 0.18})`;
  ellipse(ctx, x, y, rx, ry);
  ctx.restore();
}

// ---------------------------------------------------------------- the world
export function drawWorld(ctx, g, cam, viewW, viewH) {
  const s = seasonOf(g.day);
  const winter = s.id === 'winter';
  // Grass base.
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  grad.addColorStop(0, s.grass);
  grad.addColorStop(1, s.grass2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Mown stripes for a tended look.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(0, i * 125, WORLD_W, 62);
  }
  ctx.restore();
  if (winter) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#e8eef2';
    for (let i = 0; i < 40; i++) {
      const x = ((i * 173) % WORLD_W) + 40;
      const y = ((i * 271) % WORLD_H) + 30;
      ellipse(ctx, x, y, 42 + (i % 5) * 8, 18 + (i % 3) * 6);
    }
    ctx.restore();
  }
  drawFlowerBorders(ctx, g, s);
  drawPath(ctx);
  drawWall(ctx, g, s);
  drawWell(ctx, g);
  drawStall(ctx, g);
  drawCompost(ctx, g);
  drawHive(ctx, g);
  drawBeds(ctx, g, s);
  drawCritters(ctx, g, s);
  drawIlsa(ctx, g);
  drawParticles(ctx, g);
  drawFloats(ctx, g);
  drawWeather(ctx, g, cam, viewW, viewH);
  // Dusk gold wash late in the day.
  if (g.time > 0.72 && g.screen === 'play') {
    ctx.save();
    ctx.globalAlpha = Math.min(0.22, (g.time - 0.72) * 0.8);
    ctx.fillStyle = '#e8a33a';
    ctx.fillRect(cam.x - viewW / 2, cam.y - viewH / 2, viewW + 40, viewH + 40);
    ctx.restore();
  }
  if (g.weather === 'mist') {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#eef2f2';
    ctx.fillRect(cam.x - viewW / 2, cam.y - viewH / 2, viewW + 40, viewH + 40);
    ctx.restore();
  }
}

function drawFlowerBorders(ctx, g, s) {
  const colors = ['#e56b8c', '#f2c94c', '#8e6bc0', '#f2f2f2', '#d94f30', '#e8a33a'];
  const inBloom = s.id === 'spring' || s.id === 'summer';
  const n = inBloom ? 90 : 34;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    let x, y;
    const side = i % 4;
    if (side === 0) { x = 50 + t * (WORLD_W - 100); y = 52; }
    else if (side === 1) { x = 50 + t * (WORLD_W - 100); y = WORLD_H - 52; }
    else if (side === 2) { x = 52; y = 60 + t * (WORLD_H - 120); }
    else { x = WORLD_W - 52; y = 60 + t * (WORLD_H - 120); }
    const c = colors[i % colors.length];
    ctx.fillStyle = c;
    ellipse(ctx, x, y, 5, 5);
    ctx.fillStyle = '#f7e6a8';
    ellipse(ctx, x, y, 2, 2);
    ctx.fillStyle = '#4a7d3a';
    ellipse(ctx, x + 4, y + 5, 4, 2.5);
  }
}

function drawPath(ctx) {
  ctx.fillStyle = '#cbb693';
  rr(ctx, 768, 96, 64, 884, 20);
  ctx.fill();
  ctx.fillStyle = '#b39a72';
  for (let i = 0; i < 60; i++) {
    const x = 776 + ((i * 37) % 48);
    const y = 110 + ((i * 53) % 850);
    ellipse(ctx, x, y, 3, 2);
  }
  // Gate at the bottom of the path.
  ctx.fillStyle = '#7a5a38';
  rr(ctx, 748, 962, 104, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#8f6c44';
  for (let i = 0; i < 5; i++) ctx.fillRect(754 + i * 20, 964, 12, 22);
}

function drawWall(ctx, g, s) {
  const stones = ['#9a938a', '#8a8378', '#a8a29a', '#7e776c'];
  ctx.fillStyle = '#8a8378';
  ctx.fillRect(0, 0, WORLD_W, 30);
  ctx.fillRect(0, WORLD_H - 30, WORLD_W, 30);
  ctx.fillRect(0, 0, 30, WORLD_H);
  ctx.fillRect(WORLD_W - 30, 0, 30, WORLD_H);
  for (let x = 8; x < WORLD_W; x += 46) {
    ctx.fillStyle = stones[(x / 46 | 0) % 4];
    rr(ctx, x, 4, 40, 22, 6); ctx.fill();
    rr(ctx, x, WORLD_H - 26, 40, 22, 6); ctx.fill();
  }
  for (let y = 8; y < WORLD_H; y += 46) {
    ctx.fillStyle = stones[(y / 46 | 0) % 4];
    rr(ctx, 4, y, 22, 40, 6); ctx.fill();
    rr(ctx, WORLD_W - 26, y, 22, 40, 6); ctx.fill();
  }
  // Ivy on the wall in spring and summer.
  if (s.id === 'spring' || s.id === 'summer') {
    ctx.fillStyle = '#4a7d3a';
    for (let i = 0; i < 26; i++) {
      const x = 60 + ((i * 197) % 1480);
      ellipse(ctx, x, 14, 12, 7);
      ellipse(ctx, x + 8, 24, 9, 5);
    }
  }
  if (s.id === 'winter') {
    ctx.fillStyle = 'rgba(232, 238, 242, 0.85)';
    ctx.fillRect(0, 0, WORLD_W, 8);
    ctx.fillRect(0, WORLD_H - 8, WORLD_W, 8);
  }
}

function drawWell(ctx, g) {
  const x = 1380, y = 150;
  softShadow(ctx, x, y + 34, 52, 14);
  ctx.fillStyle = '#8a8378';
  ctx.beginPath(); ctx.arc(x, y, 42, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6e675c';
  ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2e4a5a';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(180, 220, 235, 0.5)';
  ctx.beginPath(); ctx.arc(x - 6, y - 6, 14, 0, TAU); ctx.fill();
  // Wooden roof on posts.
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(x - 46, y - 78, 8, 60);
  ctx.fillRect(x + 38, y - 78, 8, 60);
  ctx.fillStyle = '#a34a2e';
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 72); ctx.lineTo(x, y - 118); ctx.lineTo(x + 58, y - 72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98a4a';
  ctx.fillRect(x - 8, y - 66, 16, 10);
  label(ctx, 'WELL', x, y + 62, '#fff8e8');
}

function drawStall(ctx, g) {
  const x = 1050, y = 880;
  softShadow(ctx, x, y + 30, 90, 16);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f2f2e8' : '#c25a3a';
    ctx.fillRect(x - 90 + i * 30, y - 64, 30, 26);
  }
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(x - 92, y - 40, 8, 66);
  ctx.fillRect(x + 84, y - 40, 8, 66);
  // Counter with produce.
  ctx.fillStyle = '#8f6c44';
  rr(ctx, x - 96, y - 38, 192, 52, 8); ctx.fill();
  ctx.fillStyle = '#a87e50';
  rr(ctx, x - 96, y - 38, 192, 14, 8); ctx.fill();
  const goods = ['#e56b8c', '#e8c33a', '#d94f30', '#d97b2f', '#5b2d8e', '#f2d06b'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = goods[i];
    ellipse(ctx, x - 76 + i * 30, y - 42, 11, 9);
  }
  // Price sign.
  ctx.fillStyle = '#f7efdc';
  rr(ctx, x - 52, y - 108, 104, 40, 8); ctx.fill();
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2;
  rr(ctx, x - 52, y - 108, 104, 40, 8); ctx.stroke();
  label(ctx, 'MARKET', x, y - 94, '#5a4028', 13);
  label(ctx, 'sell · seeds', x, y - 78, '#7a5a38', 11);
}

function drawCompost(ctx, g) {
  const x = 170, y = 880;
  softShadow(ctx, x, y + 20, 56, 12);
  ctx.fillStyle = '#5b3d26';
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 18); ctx.quadraticCurveTo(x - 40, y - 34, x, y - 40);
  ctx.quadraticCurveTo(x + 40, y - 34, x + 52, y + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2e';
  ellipse(ctx, x - 18, y - 8, 16, 8);
  ellipse(ctx, x + 20, y - 2, 14, 7);
  ctx.strokeStyle = '#7fae4e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x - 14, y - 46); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x, y - 48); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x + 2, y - 44); ctx.stroke();
  label(ctx, 'COMPOST', x, y + 44, '#fff8e8');
}

function drawHive(ctx, g) {
  const x = 170, y = 150;
  softShadow(ctx, x, y + 44, 34, 10);
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(x - 4, y - 6, 8, 52);
  const cols = ['#e8c33a', '#f2d06b', '#d9a83a'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = cols[i];
    rr(ctx, x - 26, y - 58 + i * 20, 52, 18, 6); ctx.fill();
    ctx.fillStyle = 'rgba(90, 60, 20, 0.5)';
    ctx.fillRect(x - 26, y - 44 + i * 20, 52, 2);
  }
  ctx.fillStyle = '#2e2018';
  ellipse(ctx, x, y - 20, 5, 4);
  label(ctx, 'HIVE', x, y + 64, '#fff8e8');
}

function drawBeds(ctx, g, s) {
  for (const bed of g.plots.length ? bedRects(g) : []) {
    ctx.fillStyle = '#8f6c44';
    rr(ctx, bed.x - 4, bed.y - 4, bed.w + 8, bed.h + 8, 10); ctx.fill();
    ctx.fillStyle = '#a87e50';
    rr(ctx, bed.x - 4, bed.y - 4, bed.w + 8, 10, 5); ctx.fill();
  }
  for (const p of g.plots) drawPlot(ctx, g, p, s);
}

function bedRects(g) {
  const seen = new Set();
  const out = [];
  for (const p of g.plots) {
    const key = `${Math.floor(p.x / 260)}-${Math.floor(p.y / 290)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ x: p.x - 6, y: p.y - 6, w: 248, h: 148 });
  }
  return out;
}

function drawPlot(ctx, g, p, s) {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  // Soil.
  if (!p.tilled) {
    ctx.fillStyle = s.id === 'winter' ? '#a8b598' : '#8a9a5e';
    rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(90, 110, 60, 0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const wx = p.x + 14 + i * 28;
      ctx.beginPath(); ctx.moveTo(wx, p.y + p.h - 8); ctx.lineTo(wx + 3, p.y + p.h - 26); ctx.moveTo(wx + 6, p.y + p.h - 8); ctx.lineTo(wx + 3, p.y + p.h - 24); ctx.stroke();
    }
  } else {
    ctx.fillStyle = p.moisture > 30 ? '#5d4128' : '#77543a';
    rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(p.x + 8, p.y + 12 + i * 20, p.w - 16, 3);
    }
    if (p.moisture > 30) {
      ctx.fillStyle = 'rgba(120, 170, 220, 0.25)';
      rr(ctx, p.x + 4, p.y + 4, p.w - 8, p.h - 8, 6); ctx.fill();
    }
  }
  if (s.id === 'winter' && p.tilled) {
    ctx.fillStyle = 'rgba(232, 238, 242, 0.5)';
    rr(ctx, p.x, p.y, p.w, 12, 6); ctx.fill();
  }
  // Compost sparkle.
  if (p.compost) {
    ctx.fillStyle = '#7fae4e';
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, p.x + 16 + i * 30, p.y + 8, 3, 3);
    }
  }
  if (p.crop) drawCrop(ctx, p, s);
  if (p.weed) drawWeed(ctx, p);
  if (p.aphids) drawAphids(ctx, p);
  if (p.slug) drawSlug(ctx, p);
  if (p.bee) {
    ctx.fillStyle = '#e8c33a';
    ellipse(ctx, cx + 30, cy - 26, 6, 4.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(cx + 30, cy - 32, 5, 3, -0.5, 0, TAU); ctx.stroke();
  }
  // Moisture meter.
  if (p.tilled && p.crop && !plotRipe(p)) {
    const mw = 44;
    ctx.fillStyle = 'rgba(20, 30, 15, 0.55)';
    rr(ctx, cx - mw / 2, p.y - 10, mw, 6, 3); ctx.fill();
    ctx.fillStyle = p.moisture > 30 ? '#6db3e8' : '#e8a33a';
    rr(ctx, cx - mw / 2 + 1, p.y - 9, (mw - 2) * Math.max(0, p.moisture / 100), 4, 2); ctx.fill();
  }
  if (p.wilted) {
    ctx.fillStyle = 'rgba(120, 120, 110, 0.9)';
    label(ctx, 'wilted — water ×2', cx, p.y - 16, '#e8e8e0', 11);
  }
}

function drawCrop(ctx, p, s) {
  const c = CROPS[p.crop];
  const cx = p.x + p.w / 2;
  const base = p.y + p.h - 6;
  const stage = plotStage(p);
  const winter = s.id === 'winter';
  if (stage === 0) {
    ctx.fillStyle = '#3f2d1e';
    ellipse(ctx, cx, base - 4, 12, 5);
    ctx.fillStyle = '#5b3d26';
    ellipse(ctx, cx - 4, base - 7, 4, 3);
    ellipse(ctx, cx + 5, base - 6, 4, 3);
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 4, base - 6, 16, 7, -2.4, c.leaf);
    leaf(ctx, cx + 4, base - 6, 16, 7, -0.7, c.leaf2);
    return;
  }
  const h = c.height * (stage === 2 ? 0.7 : 1);
  const wilt = p.wilted;
  const leafCol = wilt ? '#8a8a7a' : c.leaf;
  const leafCol2 = wilt ? '#75755f' : c.leaf2;
  // Cane trellis for beans and tomato.
  if ((p.crop === 'beans' || p.crop === 'tomato') && stage >= 2) {
    ctx.strokeStyle = '#a87e50';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 16, base); ctx.lineTo(cx - 6, base - h - 12);
    ctx.moveTo(cx + 16, base); ctx.lineTo(cx + 6, base - h - 12);
    ctx.moveTo(cx - 12, base - h * 0.5); ctx.lineTo(cx + 12, base - h * 0.5);
    ctx.stroke();
  }
  if (p.crop === 'corn') {
    // Tall stalks.
    for (const off of [-14, 0, 14]) {
      ctx.strokeStyle = leafCol;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + off, base); ctx.lineTo(cx + off * 0.7, base - h); ctx.stroke();
      leaf(ctx, cx + off, base - h * 0.55, 18, 7, -2.2, leafCol2);
      leaf(ctx, cx + off, base - h * 0.4, 18, 7, -0.9, leafCol);
    }
    if (stage === 3) {
      ctx.fillStyle = c.fruit;
      ellipse(ctx, cx - 12, base - h * 0.55, 7, 11);
      ellipse(ctx, cx + 12, base - h * 0.45, 7, 11);
      ctx.fillStyle = '#f7e6a8';
      ellipse(ctx, cx, base - h - 6, 5, 8);
    }
    return;
  }
  // Bushy plant: layered leaves.
  const n = stage === 3 ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = -2.6 + (i / (n - 1)) * 2.2;
    leaf(ctx, cx, base - 4, h * 0.62, 9, a, i % 2 ? leafCol2 : leafCol);
  }
  if (stage === 3) {
    if (plotRipe(p)) {
      // Soft ripe glow.
      const glow = ctx.createRadialGradient(cx, base - h * 0.5, 4, cx, base - h * 0.5, 46);
      glow.addColorStop(0, 'rgba(255, 240, 170, 0.5)');
      glow.addColorStop(1, 'rgba(255, 240, 170, 0)');
      ctx.fillStyle = glow;
      ellipse(ctx, cx, base - h * 0.5, 46, 40);
    }
    if (p.crop === 'radish') {
      for (const off of [-16, 0, 16]) {
        ctx.fillStyle = c.fruit;
        ellipse(ctx, cx + off, base - 8, 9, 8);
        ctx.fillStyle = '#f7c6d8';
        ellipse(ctx, cx + off - 3, base - 11, 3, 3);
      }
    } else if (p.crop === 'chard') {
      ctx.fillStyle = c.fruit;
      for (let i = 0; i < 4; i++) {
        ellipse(ctx, cx - 18 + i * 12, base - h * 0.55, 5, 12);
      }
    } else if (p.crop === 'squash') {
      ctx.fillStyle = c.fruit;
      ellipse(ctx, cx - 12, base - 10, 15, 12);
      ellipse(ctx, cx + 14, base - 8, 12, 10);
      ctx.fillStyle = '#8a5a1e';
      ellipse(ctx, cx - 12, base - 20, 3, 3);
    } else if (p.crop === 'tomato') {
      ctx.fillStyle = c.fruit;
      for (const [ox, oy] of [[-14, -18], [10, -26], [2, -12], [18, -10]]) {
        ellipse(ctx, cx + ox, base + oy, 7, 7);
        ctx.fillStyle = '#f2a93b';
        ellipse(ctx, cx + ox - 2, base + oy - 2, 2, 2);
        ctx.fillStyle = c.fruit;
      }
    } else if (p.crop === 'beans') {
      ctx.fillStyle = c.flower;
      for (const [ox, oy] of [[-12, -30], [8, -38], [0, -20]]) ellipse(ctx, cx + ox, base + oy, 5, 4);
      ctx.fillStyle = c.fruit;
      for (const [ox, oy] of [[-8, -14], [10, -18]]) ellipse(ctx, cx + ox, base + oy, 3, 9);
    }
    // Small basket icon on ripe plots.
    ctx.fillStyle = '#8f6c44';
    rr(ctx, cx + 30, base - 26, 18, 12, 3); ctx.fill();
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx + 39, base - 26, 7, Math.PI, 0); ctx.stroke();
  }
}

function drawWeed(ctx, p) {
  ctx.strokeStyle = '#b9c48a';
  ctx.lineWidth = 2.5;
  const cx = p.x + 18;
  const base = p.y + p.h - 10;
  for (const off of [0, 8, 16]) {
    ctx.beginPath();
    ctx.moveTo(cx + off, base);
    ctx.quadraticCurveTo(cx + off + 3, base - 14, cx + off + 6, base - 20);
    ctx.stroke();
  }
}

function drawAphids(ctx, p) {
  ctx.fillStyle = '#2e2018';
  const cx = p.x + p.w - 22;
  const cy = p.y + 16;
  for (let i = 0; i < 6; i++) ellipse(ctx, cx + (i % 3) * 5, cy + Math.floor(i / 3) * 5, 2.2, 2.2);
}

function drawSlug(ctx, p) {
  ctx.fillStyle = '#8a8a7a';
  ellipse(ctx, p.x + 24, p.y + p.h - 8, 10, 5);
  ctx.strokeStyle = '#8a8a7a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x + 30, p.y + p.h - 12); ctx.lineTo(p.x + 32, p.y + p.h - 18); ctx.stroke();
}

function drawCritters(ctx, g, s) {
  // Bees drift between hive, flowers and flowering crops.
  for (const b of g.bees) {
    ctx.fillStyle = '#3a2a18';
    ellipse(ctx, b.x, b.y, 5, 4);
    ctx.fillStyle = '#e8c33a';
    ellipse(ctx, b.x, b.y, 3, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(ctx, b.x - 2, b.y - 5, 4, 2.5);
  }
  for (const l of g.ladybirds) {
    ctx.fillStyle = '#c23a2e';
    ellipse(ctx, l.x, l.y, 5, 4);
    ctx.fillStyle = '#2e2018';
    ellipse(ctx, l.x + 3, l.y, 1.5, 1.5);
  }
  for (const b of g.butterflies) {
    const flap = Math.sin(b.flap) * 0.6;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.ellipse(-3, 0, 4, 6 + flap * 3, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, 0, 4, 6 + flap * 3, 0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Robin hopping along the wall.
  const t = g.time * 40 + g.day * 7;
  const rx = 300 + ((t * 60) % 1000);
  const ry = 60 + Math.abs(Math.sin(t * 2)) * -8;
  ctx.fillStyle = '#7a5a44';
  ellipse(ctx, rx, ry, 9, 7);
  ctx.fillStyle = '#c25a3a';
  ellipse(ctx, rx + 3, ry + 3, 5, 4);
  ctx.fillStyle = '#2e2018';
  ellipse(ctx, rx + 6, ry - 3, 1.8, 1.8);
  // Drifting petals / leaves.
  for (const pt of g.petals) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = 0.75;
    ellipse(ctx, pt.x, pt.y, 4, 2.5);
  }
  ctx.globalAlpha = 1;
}

function drawIlsa(ctx, g) {
  const il = g.ilsa;
  const x = il.x, y = il.y;
  const bob = il.moving ? Math.sin(g.time * 900) * 1.5 : 0;
  softShadow(ctx, x, y + 16, 20, 7);
  // Dress / apron.
  ctx.fillStyle = '#5d7d4a';
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 14); ctx.quadraticCurveTo(x - 16, y - 4, x, y - 8);
  ctx.quadraticCurveTo(x + 16, y - 4, x + 13, y + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2ead2';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 14); ctx.quadraticCurveTo(x - 9, y - 2, x, y - 5);
  ctx.quadraticCurveTo(x + 9, y - 2, x + 8, y + 14);
  ctx.closePath(); ctx.fill();
  // Arms.
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x - 18, y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, y - 2); ctx.lineTo(x + 18, y + 6); ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, x, y - 16, 9, 9);
  ctx.fillStyle = '#6b4a2f';
  ellipse(ctx, x - 7, y - 14, 4, 6);
  ellipse(ctx, x + 7, y - 14, 4, 6);
  ctx.fillStyle = '#e8c33a';
  ellipse(ctx, x, y - 20, 17, 5);
  ctx.fillStyle = '#d9a83a';
  ellipse(ctx, x, y - 24, 9, 6);
  ctx.fillStyle = '#c25a3a';
  ctx.fillRect(x - 9, y - 25, 18, 2.5);
  drawToolInHand(ctx, g, x + 18, y + 6 + bob);
}

function drawToolInHand(ctx, g, x, y) {
  const tool = g.selectedTool;
  ctx.save();
  if (tool === 'can') {
    const tilt = g.ilsa.watering > 0 ? -0.5 : -0.15;
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = '#5a7d8a';
    rr(ctx, -6, -8, 20, 14, 4); ctx.fill();
    ctx.fillStyle = '#7fa8b8';
    rr(ctx, -6, -8, 20, 5, 3); ctx.fill();
    ctx.strokeStyle = '#4a6a78';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(26, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-14, -8, -12, 2); ctx.stroke();
    ctx.fillStyle = '#6db3e8';
    ellipse(ctx, 28, 6, 3, 2);
    ctx.restore();
    if (g.ilsa.watering > 0) {
      ctx.fillStyle = 'rgba(120, 180, 230, 0.8)';
      for (let i = 0; i < 5; i++) {
        ellipse(ctx, x + 30 + i * 3, y + 14 + i * 5, 2, 3);
      }
    }
  } else if (tool === 'trowel') {
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#8a8a7a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -4); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(-10, -2, 10, 4);
    ctx.restore();
  } else if (tool === 'shears') {
    ctx.translate(x, y);
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -8); ctx.moveTo(0, 0); ctx.lineTo(16, 8); ctx.stroke();
    ctx.fillStyle = '#c25a3a';
    ellipse(ctx, -2, 0, 4, 4);
    ctx.restore();
  } else if (tool === 'compost') {
    ctx.fillStyle = '#5b3d26';
    ellipse(ctx, x, y, 9, 7);
    ctx.fillStyle = '#7fae4e';
    ellipse(ctx, x - 3, y - 4, 3, 2);
    ellipse(ctx, x + 3, y - 5, 3, 2);
    ctx.restore();
  } else {
    // Seed packet in hand.
    ctx.fillStyle = '#f2ead2';
    rr(ctx, x - 4, y - 10, 16, 20, 2); ctx.fill();
    ctx.strokeStyle = '#5d7d4a';
    ctx.lineWidth = 1.5;
    rr(ctx, x - 4, y - 10, 16, 20, 2); ctx.stroke();
    ctx.fillStyle = '#5da24a';
    ellipse(ctx, x + 4, y - 2, 3, 5);
    ctx.restore();
  }
}

function drawParticles(ctx, g) {
  for (const pt of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ellipse(ctx, pt.x, pt.y, pt.r, pt.r);
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, g) {
  ctx.textAlign = 'center';
  for (const f of g.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    label(ctx, f.text, f.x, f.y - f.t * 26, f.color, 14);
  }
  ctx.globalAlpha = 1;
}

function drawWeather(ctx, g, cam, viewW, viewH) {
  if (g.weather === 'rain') {
    ctx.strokeStyle = 'rgba(170, 200, 230, 0.55)';
    ctx.lineWidth = 1.5;
    for (const d of g.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 6, d.y + 16);
      ctx.stroke();
    }
    // Ripples on wet plots.
    ctx.strokeStyle = 'rgba(200, 220, 240, 0.5)';
    for (const p of g.plots) {
      if (!p.tilled) continue;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12 + (g.time * 40 % 14), 5 + (g.time * 20 % 7), 0, 0, TAU);
      ctx.stroke();
    }
  }
  if (g.weather === 'snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (const f of g.snowflakes) ellipse(ctx, f.x, f.y, 3, 3);
  }
}

// ---------------------------------------------------------------- HUD
export function drawHUD(ctx, g, viewW, viewH) {
  const s = seasonOf(g.day);
  drawTopLeft(ctx, g, s);
  drawCalendar(ctx, g, viewW);
  drawTopRight(ctx, g, s, viewW);
  drawToolbelt(ctx, g, viewH);
  drawSeedPanel(ctx, g, viewW, viewH);
  drawBasketPanel(ctx, g, viewW, viewH);
  if (g.toast && g.toastT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.toastT);
    panel(ctx, viewW / 2 - 190, viewH - 128, 380, 34, 10);
    label(ctx, g.toast, viewW / 2, viewH - 105, '#3a4a2e', 15);
    ctx.restore();
  }
  drawTooltip(ctx, g, viewW, viewH);
}

function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = 'rgba(247, 239, 220, 0.94)';
  rr(ctx, x, y, w, h, r || 10); ctx.fill();
  ctx.strokeStyle = '#5d7d4a';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, r || 10); ctx.stroke();
  ctx.save();
  ctx.shadowColor = 'rgba(20, 30, 15, 0.25)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, r || 10); ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, color, size, align) {
  ctx.fillStyle = color || '#3a4a2e';
  ctx.font = `${size || 13}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawTopLeft(ctx, g, s) {
  panel(ctx, 12, 12, 218, 64, 10);
  // Coin icon.
  ctx.fillStyle = '#e8c33a';
  ctx.beginPath(); ctx.arc(34, 36, 12, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a87e1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(34, 36, 12, 0, TAU); ctx.stroke();
  label(ctx, '¢', 34, 37, '#7a5a10', 14);
  label(ctx, `${g.coins}`, 56, 36, '#3a4a2e', 18, 'left');
  label(ctx, `Day ${g.day} / ${TOTAL_DAYS}`, 14, 62, '#5a6a4a', 13, 'left');
  label(ctx, s.name, 150, 36, '#3a4a2e', 17, 'left');
  // Water gauge next to coins.
  ctx.fillStyle = 'rgba(20, 30, 15, 0.3)';
  rr(ctx, 150, 52, 64, 7, 3); ctx.fill();
  ctx.fillStyle = '#6db3e8';
  rr(ctx, 151, 53, 62 * (g.canWater / CAN_MAX), 5, 2); ctx.fill();
  label(ctx, 'can', 150, 66, '#5a6a4a', 10, 'left');
}

function drawCalendar(ctx, g, viewW) {
  const x0 = viewW / 2 - 210;
  const y0 = 12;
  panel(ctx, x0, y0, 420, 52, 10);
  label(ctx, 'THE YEAR', x0 + 8, y0 + 12, '#5a6a4a', 10, 'left');
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const se = seasonOf(d);
    const cx = x0 + 14 + (d - 1) * 20;
    const cy = y0 + 32;
    ctx.fillStyle = se.id === 'spring' ? '#8fbf6a' : se.id === 'summer' ? '#e8c33a' : se.id === 'autumn' ? '#d97b2f' : '#b9c4d8';
    if (d === g.day) {
      ctx.fillStyle = '#3a5a2e';
      rr(ctx, cx - 9, cy - 10, 18, 20, 4); ctx.fill();
      label(ctx, `${d}`, cx, cy, '#f7efdc', 11);
    } else {
      rr(ctx, cx - 9, cy - 10, 18, 20, 4); ctx.fill();
      label(ctx, `${d}`, cx, cy, '#3a4a2e', 11);
    }
    // Sprout mark on days a crop ripens.
    const ripens = g.plots.some((p) => p.crop && daysToRipe(p) === (d - g.day) && d >= g.day);
    if (ripens && d !== g.day) {
      ctx.fillStyle = '#2e6b2e';
      ellipse(ctx, cx + 6, cy - 9, 2.5, 2.5);
    }
  }
}

function drawTopRight(ctx, g, s, viewW) {
  panel(ctx, viewW - 230, 12, 218, 64, 10);
  // Weather icon.
  const wx = viewW - 206, wy = 34;
  if (g.weather === 'sun') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.arc(wx, wy, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * 14, wy + Math.sin(a) * 14); ctx.lineTo(wx + Math.cos(a) * 18, wy + Math.sin(a) * 18); ctx.stroke();
    }
  } else if (g.weather === 'rain') {
    ctx.fillStyle = '#8a9aa8';
    ellipse(ctx, wx, wy - 2, 12, 8);
    ctx.fillStyle = '#6db3e8';
    for (let i = 0; i < 3; i++) ellipse(ctx, wx - 7 + i * 7, wy + 10, 2, 3);
  } else if (g.weather === 'snow') {
    ctx.fillStyle = '#dfe9ee';
    ctx.beginPath(); ctx.arc(wx, wy, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a9aa8';
    for (let i = 0; i < 5; i++) ellipse(ctx, wx - 8 + i * 4, wy - 6 + (i % 2) * 10, 2, 2);
  } else {
    ctx.fillStyle = 'rgba(220, 228, 232, 0.9)';
    ellipse(ctx, wx, wy, 14, 8);
    ellipse(ctx, wx + 6, wy + 3, 10, 6);
  }
  label(ctx, g.weather, wx, wy + 24, '#5a6a4a', 11);
  // Sun arc for time of day.
  const ax = viewW - 118, ay = 56;
  ctx.strokeStyle = '#8a9a7a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax, ay, 22, Math.PI, 0); ctx.stroke();
  const ang = Math.PI * (1 - Math.min(1, g.time));
  const sx = ax + Math.cos(ang) * 22;
  const sy = ay - Math.sin(ang) * 22;
  ctx.fillStyle = g.time > 0.8 ? '#e8a33a' : '#f2c94c';
  ctx.beginPath(); ctx.arc(sx, sy, 6, 0, TAU); ctx.fill();
  label(ctx, g.time > 0.8 ? 'dusk' : 'day', ax, ay - 30, '#5a6a4a', 11);
  label(ctx, 'N sleep · P pause · M mute', viewW - 118, 66, '#5a6a4a', 10);
}

function drawToolbelt(ctx, g, viewH) {
  const tools = [
    { id: 'trowel', key: '1', name: 'Trowel' },
    { id: 'seed', key: '2', name: 'Seeds' },
    { id: 'can', key: '5', name: 'Watering can' },
    { id: 'shears', key: '6', name: 'Shears' },
    { id: 'compost', key: '7', name: 'Compost' },
  ];
  const y = viewH - 78;
  panel(ctx, 12, y, 300, 66, 10);
  label(ctx, 'TOOLBELT', 22, y + 12, '#5a6a4a', 10, 'left');
  tools.forEach((t, i) => {
    const x = 34 + i * 58;
    const cy = y + 38;
    const sel = g.selectedTool === t.id;
    ctx.fillStyle = sel ? '#dfe8c8' : 'rgba(255,255,255,0.5)';
    rr(ctx, x - 22, cy - 20, 44, 40, 8); ctx.fill();
    if (sel) {
      ctx.strokeStyle = '#3a5a2e'; ctx.lineWidth = 2;
      rr(ctx, x - 22, cy - 20, 44, 40, 8); ctx.stroke();
    }
    drawToolIcon(ctx, t.id, x, cy - 2, g);
    label(ctx, t.key, x + 16, cy - 14, '#5a6a4a', 10);
    if (t.id === 'can') {
      ctx.fillStyle = 'rgba(20, 30, 15, 0.3)';
      rr(ctx, x - 16, cy + 12, 32, 4, 2); ctx.fill();
      ctx.fillStyle = '#6db3e8';
      rr(ctx, x - 15, cy + 13, 30 * (g.canWater / CAN_MAX), 2, 1); ctx.fill();
    }
  });
}

function drawToolIcon(ctx, id, x, y, g) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'trowel') {
    ctx.fillStyle = '#8a8a7a';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(12, -6); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5a38'; ctx.fillRect(-12, 2, 12, 5);
  } else if (id === 'seed') {
    const c = CROPS[g.selectedSeed];
    ctx.fillStyle = '#f2ead2';
    rr(ctx, -8, -10, 16, 20, 2); ctx.fill();
    ctx.strokeStyle = '#5d7d4a'; ctx.lineWidth = 1.5;
    rr(ctx, -8, -10, 16, 20, 2); ctx.stroke();
    ctx.fillStyle = c.leaf;
    ellipse(ctx, 0, 2, 3, 5);
    ctx.fillStyle = c.fruit;
    ellipse(ctx, 0, -4, 3, 3);
  } else if (id === 'can') {
    ctx.fillStyle = '#5a7d8a';
    rr(ctx, -10, -6, 18, 12, 3); ctx.fill();
    ctx.strokeStyle = '#4a6a78'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(16, 5); ctx.stroke();
    ctx.fillStyle = '#6db3e8';
    ellipse(ctx, 17, 6, 2.5, 2);
  } else if (id === 'shears') {
    ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(10, 6); ctx.moveTo(-8, 6); ctx.lineTo(10, -6); ctx.stroke();
    ctx.fillStyle = '#c25a3a';
    ellipse(ctx, -10, -6, 3, 3); ellipse(ctx, -10, 6, 3, 3);
  } else {
    ctx.fillStyle = '#5b3d26';
    ellipse(ctx, 0, 2, 10, 7);
    ctx.fillStyle = '#7fae4e';
    ellipse(ctx, -4, -3, 3, 2); ellipse(ctx, 3, -4, 3, 2);
  }
  ctx.restore();
}

function drawSeedPanel(ctx, g, viewW, viewH) {
  const x = viewW - 332;
  const y = viewH - 278;
  panel(ctx, x, y, 320, 194, 10);
  label(ctx, 'SEED PACKETS — click to select · empty buys 3', x + 12, y + 12, '#5a6a4a', 10, 'left');
  const s = seasonOf(g.day);
  CROP_ORDER.forEach((id, i) => {
    const c = CROPS[id];
    const px = x + 12 + (i % 2) * 156;
    const py = y + 26 + Math.floor(i / 2) * 56;
    const allowed = c.seasons.includes(s.id);
    const sel = g.selectedSeed === id && g.selectedTool === 'seed';
    ctx.fillStyle = sel ? '#dfe8c8' : 'rgba(255,255,255,0.55)';
    rr(ctx, px, py, 150, 50, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#3a5a2e'; ctx.lineWidth = 2; rr(ctx, px, py, 150, 50, 8); ctx.stroke(); }
    if (!allowed) {
      ctx.fillStyle = 'rgba(180, 190, 200, 0.55)';
      rr(ctx, px, py, 150, 50, 8); ctx.fill();
    }
    ctx.fillStyle = c.leaf;
    ellipse(ctx, px + 12, py + 14, 6, 9);
    ctx.fillStyle = c.fruit;
    ellipse(ctx, px + 12, py + 8, 4, 4);
    label(ctx, c.name, px + 24, py + 10, '#3a4a2e', 11, 'left');
    label(ctx, `×${g.seeds[id] || 0} · ${c.seedCost}¢/seed`, px + 24, py + 26, '#5a6a4a', 10, 'left');
    const shortSeasons = c.seasons.map((sn) => ({ spring: 'spr', summer: 'sum', autumn: 'aut', winter: 'win' })[sn]).join(', ');
    label(ctx, allowed ? `${c.days}d · ${shortSeasons}` : `❄ cannot sow in ${s.name}`, px + 24, py + 40, allowed ? '#5a6a4a' : '#7a8a9a', 9, 'left');
  });
}

function drawBasketPanel(ctx, g, viewW, viewH) {
  const x = viewW - 332;
  const y = viewH - 76;
  panel(ctx, x, y, 320, 64, 10);
  label(ctx, 'HARVEST BASKET — sell at the market stall (E)', x + 12, y + 12, '#5a6a4a', 10, 'left');
  const ids = Object.keys(g.harvest).filter((id) => g.harvest[id] > 0);
  if (!ids.length) {
    label(ctx, 'Empty basket — harvest ripe crops with the shears.', x + 12, y + 36, '#7a6a4a', 11, 'left');
    return;
  }
  let line = '';
  let total = 0;
  for (const id of ids) {
    const n = g.harvest[id];
    total += n * g.prices[id];
    line += `${CROPS[id].name} ×${n}  `;
  }
  label(ctx, line.trim(), x + 12, y + 32, '#3a4a2e', 11, 'left');
  label(ctx, `worth ${total}¢ today`, x + 12, y + 50, '#7a5a10', 11, 'left');
}

function drawTooltip(ctx, g, viewW, viewH) {
  const p = g.hoverPlot;
  if (!p || g.screen !== 'play') return;
  const mx = g.mouse.x, my = g.mouse.y;
  const lines = [];
  if (!p.tilled) lines.push('Untilled soil — till with the trowel (1)');
  else if (!p.crop) lines.push('Tilled bed — sow seeds (2) or water (5)');
  else {
    const c = CROPS[p.crop];
    const stageNames = ['seed', 'sprout', 'growing', 'ripe'];
    lines.push(`${c.name} — ${stageNames[plotStage(p)]}${plotRipe(p) ? ' · harvest with shears (6)' : ` · ripe in ${daysToRipe(p)} day(s)`}`);
    lines.push(`Moisture ${Math.round(p.moisture)}%${p.wilted ? ' · WILTED — water twice' : ''}${p.weed ? ' · weedy' : ''}${p.aphids ? ' · aphids!' : ''}`);
  }
  const w = 300, h = lines.length * 18 + 14;
  let x = Math.min(viewW - w - 8, mx + 16);
  let y = Math.min(viewH - h - 8, my + 14);
  panel(ctx, x, y, w, h, 8);
  lines.forEach((ln, i) => label(ctx, ln, x + 10, y + 16 + i * 18, '#3a4a2e', 12, 'left'));
}

// ---------------------------------------------------------------- overlays
export function drawOverlay(ctx, g, viewW, viewH) {
  if (g.screen === 'title') drawTitle(ctx, g, viewW, viewH);
  else if (g.screen === 'night') drawNight(ctx, g, viewW, viewH);
  else if (g.screen === 'festival') drawFestival(ctx, g, viewW, viewH);
  else if (g.paused) drawPause(ctx, viewW, viewH);
  else if (g.shopOpen) drawShop(ctx, g, viewW, viewH);
  else if (g.seasonCard) drawSeasonCard(ctx, g, viewW, viewH);
}

function dim(ctx, viewW, viewH, alpha) {
  ctx.fillStyle = `rgba(20, 30, 18, ${alpha})`;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawTitle(ctx, g, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.45);
  panel(ctx, viewW / 2 - 330, 84, 660, 480, 16);
  label(ctx, 'THISTLEDOWN', viewW / 2, 140, '#3a5a2e', 44);
  label(ctx, 'A Year in the Walled Garden', viewW / 2, 176, '#7a5a38', 19);
  const how = [
    'You are Ilsa, keeper of a small walled garden at the foot of the',
    'Thistledown hills. Tend it through four seasons — twenty days —',
    'and finish with the richest harvest and the prettiest garden.',
    '',
    'Till the soil · sow seeds · water every day · pull weeds ·',
    'shoo aphids and slugs · harvest ripe crops · sell at the stall.',
    'Rain waters for free. Bees and ladybirds are your friends.',
    'Only chard and radish grow in winter — plan your seasons!',
  ];
  how.forEach((ln, i) => label(ctx, ln, viewW / 2, 216 + i * 22, '#3a4a2e', 15));
  label(ctx, 'WASD / arrows walk · mouse clicks tend · 1–7 tools · E well & stall · N sleep · P pause', viewW / 2, 440, '#5a6a4a', 13);
  // Start button.
  ctx.fillStyle = '#5d7d4a';
  rr(ctx, viewW / 2 - 110, 478, 220, 52, 12); ctx.fill();
  ctx.strokeStyle = '#3a5a2e'; ctx.lineWidth = 2;
  rr(ctx, viewW / 2 - 110, 478, 220, 52, 12); ctx.stroke();
  label(ctx, 'START GARDENING  (Enter)', viewW / 2, 505, '#f7efdc', 17);
}

function drawNight(ctx, g, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.55);
  const r = g.nightReport || { grew: [], wilted: [], weeds: 0, aphids: 0, slugs: 0, bees: 0 };
  panel(ctx, viewW / 2 - 280, 120, 560, 400, 16);
  label(ctx, `Night ${g.day - 1} — the garden sleeps`, viewW / 2, 160, '#3a5a2e', 24);
  const lines = [];
  if (r.grew.length) lines.push(`Grew overnight: ${[...new Set(r.grew)].join(', ')}`);
  else lines.push('Nothing grew overnight — dry beds stall.');
  if (r.wilted.length) lines.push(`Wilted: ${[...new Set(r.wilted)].join(', ')} — water twice to revive.`);
  if (r.weeds) lines.push(`${r.weeds} weed${r.weeds > 1 ? 's' : ''} sprouted — pull them or growth stalls.`);
  if (r.aphids) lines.push('Aphids clustered on a leaf — click them off.');
  if (r.slugs) lines.push('A slug crawled in overnight — shoo it away.');
  if (r.bees) lines.push(`Bees visited ${r.bees} flowering plot${r.bees > 1 ? 's' : ''} — they grow faster tomorrow.`);
  if (g.weather === 'rain') lines.push('Rain fell — the beds drank for free.');
  lines.push('');
  lines.push(`Coins: ${g.coins}¢ · Garden beauty: ${beautyScore(g)} / 100`);
  lines.push(`Day ${g.day} of ${TOTAL_DAYS} — ${seasonOf(g.day).name}, ${g.weather} expected.`);
  lines.forEach((ln, i) => label(ctx, ln, viewW / 2, 210 + i * 26, '#3a4a2e', 15));
  ctx.fillStyle = '#5d7d4a';
  rr(ctx, viewW / 2 - 110, 452, 220, 48, 12); ctx.fill();
  label(ctx, 'WAKE UP  (N)', viewW / 2, 477, '#f7efdc', 17);
}

function drawFestival(ctx, g, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.6);
  const f = g.festival;
  panel(ctx, viewW / 2 - 300, 90, 600, 470, 16);
  label(ctx, 'THE HARVEST FESTIVAL', viewW / 2, 140, '#3a5a2e', 34);
  label(ctx, 'The year is done — the garden rests under winter stars.', viewW / 2, 176, '#7a5a38', 16);
  const rows = [
    ['Coins earned', `${f.coins}¢`],
    ['Garden beauty', `${f.beauty} / 100`],
    ['Crops harvested', `${f.harvested}`],
    ['Crops sold', `${f.sold}`],
    ['Weeds pulled', `${f.weeds}`],
    ['Bees hosted', `${f.bees}`],
    ['Final score', `${f.total}`],
  ];
  rows.forEach(([k, v], i) => {
    label(ctx, k, viewW / 2 - 180, 220 + i * 30, '#3a4a2e', 16, 'left');
    label(ctx, v, viewW / 2 + 180, 220 + i * 30, '#3a5a2e', 16, 'right');
  });
  label(ctx, `Grade: ${f.grade}`, viewW / 2, 452, '#3a5a2e', 24);
  ctx.fillStyle = '#5d7d4a';
  rr(ctx, viewW / 2 - 110, 484, 220, 48, 12); ctx.fill();
  label(ctx, 'GARDEN AGAIN  (R)', viewW / 2, 509, '#f7efdc', 17);
}

function drawPause(ctx, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.5);
  label(ctx, 'PAUSED', viewW / 2, viewH / 2 - 10, '#f7efdc', 40);
  label(ctx, 'Press P to keep gardening', viewW / 2, viewH / 2 + 34, '#f7efdc', 16);
}

function drawShop(ctx, g, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.45);
  panel(ctx, viewW / 2 - 260, 130, 520, 380, 16);
  label(ctx, 'MARKET STALL', viewW / 2, 168, '#3a5a2e', 26);
  label(ctx, `Your basket sells for ${basketValue(g)}¢ at today's prices — press E again to sell`, viewW / 2, 200, '#7a5a38', 14);
  label(ctx, 'SEEDS — click a packet to buy 3 seeds', viewW / 2, 238, '#3a4a2e', 15);
  CROP_ORDER.forEach((id, i) => {
    const c = CROPS[id];
    const y = 268 + i * 36;
    label(ctx, c.name, viewW / 2 - 200, y, '#3a4a2e', 14, 'left');
    label(ctx, `${c.days} days · ${c.seasons.join(', ')}`, viewW / 2 - 40, y, '#5a6a4a', 13, 'left');
    label(ctx, `${c.seedCost * 3}¢ for 3 · have ${g.seeds[id] || 0}`, viewW / 2 + 200, y, '#3a4a2e', 13, 'right');
  });
  label(ctx, 'Click anywhere to close · E sells the basket', viewW / 2, 486, '#5a6a4a', 13);
}

export function basketValue(g) {
  let total = 0;
  for (const id of Object.keys(g.harvest)) total += (g.harvest[id] || 0) * g.prices[id];
  return total;
}

function drawSeasonCard(ctx, g, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.4);
  panel(ctx, viewW / 2 - 260, viewH / 2 - 90, 520, 180, 16);
  label(ctx, `${g.seasonCard.name} has come`, viewW / 2, viewH / 2 - 50, '#3a5a2e', 30);
  label(ctx, g.seasonCard.text, viewW / 2, viewH / 2 - 8, '#3a4a2e', 15);
  label(ctx, 'Click to continue', viewW / 2, viewH / 2 + 44, '#5a6a4a', 13);
}
