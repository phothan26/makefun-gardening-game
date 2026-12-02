// Input and garden actions for THISTLEDOWN: keyboard, mouse, toolbelt,
// seed panel, well, stall, and every overlay button.
import { CROPS, CROP_ORDER, seasonOf, plotRipe, cropAllowedIn, sellBasket, buySeeds, sleepToMorning, addFloat, setToast, createGame, CAN_MAX, WORLD_W, WORLD_H } from './state.js';

export function createInput(g, audio, canvas) {
  const input = {
    onKey: null,
  };

  function screenPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function worldFromScreen(sx, sy) {
    const cam = g.camera;
    const viewScale = canvas.width / 1280;
    return {
      x: cam.x + (sx / viewScale - 640) / cam.scale,
      y: cam.y + (sy / viewScale - 360) / cam.scale,
    };
  }

  function plotAt(wx, wy) {
    return g.plots.find((p) => wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h) || null;
  }

  function near(x, y, r) {
    return Math.hypot(g.ilsa.x - x, g.ilsa.y - y) < r;
  }

  function useTool(wx, wy) {
    const p = plotAt(wx, wy);
    // Weeds, aphids and slugs are pulled/shooed by clicking them directly.
    if (p) {
      if (p.weed) {
        p.weed = false;
        g.stats.weedsPulled++;
        audio.shoo();
        addFloat(g, p.x + p.w / 2, p.y, 'weed pulled', '#dfe8c8');
        spawnPuff(g, p.x + p.w / 2, p.y + p.h / 2, '#b9c48a');
        return;
      }
      if (p.aphids) {
        p.aphids = false;
        g.stats.pestsShooed++;
        audio.shoo();
        addFloat(g, p.x + p.w / 2, p.y, 'aphids shooed', '#dfe8c8');
        return;
      }
      if (p.slug) {
        p.slug = false;
        g.stats.pestsShooed++;
        audio.shoo();
        addFloat(g, p.x + p.w / 2, p.y, 'slug shooed', '#dfe8c8');
        return;
      }
    }
    const tool = g.selectedTool;
    if (!p) {
      // Clicking the well refills, the stall opens the shop.
      if (Math.hypot(wx - 1380, wy - 150) < 70) { refillCan(g, audio); return; }
      if (Math.hypot(wx - 1050, wy - 880) < 110) { g.shopOpen = true; audio.click(); return; }
      if (Math.hypot(wx - 170, wy - 150) < 60) { setToast(g, 'The bees hum softly. They visit flowering crops.'); audio.click(); return; }
      return;
    }
    if (tool === 'trowel') {
      if (!p.tilled) {
        p.tilled = true;
        p.moisture = 10;
        audio.dig();
        spawnPuff(g, p.x + p.w / 2, p.y + p.h / 2, '#6b4a2f');
      } else audio.error();
    } else if (tool === 'seed') {
      const id = g.selectedSeed;
      const c = CROPS[id];
      if (!p.tilled) { setToast(g, 'Till the soil first (trowel, key 1).'); audio.error(); return; }
      if (p.crop) { setToast(g, 'Something already grows here.'); audio.error(); return; }
      if (!cropAllowedIn(id, seasonOf(g.day).id)) { setToast(g, `${c.name} cannot be sown in ${seasonOf(g.day).name}.`); audio.error(); return; }
      if ((g.seeds[id] || 0) <= 0) { setToast(g, `No ${c.name} seeds — buy a packet at the stall.`); audio.error(); return; }
      g.seeds[id]--;
      p.crop = id;
      p.growth = 0;
      p.dryDays = 0;
      p.wilted = false;
      audio.pluck();
      addFloat(g, p.x + p.w / 2, p.y, `sowed ${c.name}`, '#dfe8c8');
      spawnPuff(g, p.x + p.w / 2, p.y + p.h / 2, c.leaf);
    } else if (tool === 'can') {
      if (!p.tilled) { audio.error(); return; }
      if (g.canWater <= 0) { setToast(g, 'The can is empty — refill at the well (E).'); audio.error(); return; }
      g.canWater--;
      g.stats.watered++;
      if (p.wilted) {
        p.moisture = Math.min(100, p.moisture + 60);
        if (p.moisture >= 100) { p.wilted = false; p.dryDays = 0; addFloat(g, p.x + p.w / 2, p.y, 'revived!', '#dfe8c8'); }
      } else {
        p.moisture = 100;
        p.dryDays = 0;
      }
      g.ilsa.watering = 0.5;
      audio.sprinkle();
      spawnDrops(g, p.x + p.w / 2, p.y + 10);
    } else if (tool === 'shears') {
      if (plotRipe(p)) {
        const c = CROPS[p.crop];
        g.harvest[p.crop] = (g.harvest[p.crop] || 0) + 1;
        g.stats.harvested++;
        p.crop = null;
        p.growth = 0;
        p.moisture = 40;
        p.compost = true;
        audio.chime();
        addFloat(g, p.x + p.w / 2, p.y, `+1 ${c.name}`, '#f7efdc');
        spawnPuff(g, p.x + p.w / 2, p.y + p.h / 2, c.fruit);
        setToast(g, 'Spent plant went to the compost heap (+compost).');
      } else if (p.crop) {
        setToast(g, 'Not ripe yet — keep it watered.');
        audio.error();
      }
    } else if (tool === 'compost') {
      if (!p.tilled || !p.crop || plotRipe(p)) { setToast(g, 'Compost goes on a growing crop.'); audio.error(); return; }
      if (p.compost) { setToast(g, 'Already composted.'); audio.error(); return; }
      p.compost = true;
      g.stats.compostUsed++;
      audio.pop();
      addFloat(g, p.x + p.w / 2, p.y, '+compost', '#dfe8c8');
    }
  }

  function refillCan(g, audio) {
    if (g.canWater >= CAN_MAX) { setToast(g, 'The can is already full.'); return; }
    g.canWater = CAN_MAX;
    audio.sprinkle();
    addFloat(g, 1380, 110, 'can refilled', '#bfe3f2');
    setToast(g, 'Watering can refilled at the well.');
  }

  function interact(g, audio) {
    if (near(1380, 150, 110)) { refillCan(g, audio); return; }
    if (near(1050, 880, 140)) {
      g.shopOpen = true;
      audio.click();
      return;
    }
    if (near(170, 150, 100)) { setToast(g, 'The bees hum softly. They visit flowering crops.'); return; }
    if (near(170, 880, 110)) { setToast(g, 'Compost heap — spent plants feed the next crop.'); return; }
  }

  function spawnPuff(g, x, y, color) {
    for (let i = 0; i < 8; i++) {
      g.particles.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 14, r: 2 + Math.random() * 3, color, t: 0, life: 0.6 + Math.random() * 0.4, vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 20 });
    }
  }

  function spawnDrops(g, x, y) {
    for (let i = 0; i < 10; i++) {
      g.particles.push({ x: x + (Math.random() - 0.5) * 60, y: y + Math.random() * 10, r: 2, color: '#6db3e8', t: 0, life: 0.5, vx: 0, vy: 60 + Math.random() * 40 });
    }
  }

  function hudClick(sx, sy) {
    const W = canvas.width, H = canvas.height;
    // Toolbelt: y H-78..H-12, x 12..312, five slots of 58px.
    if (sy >= H - 78 && sy <= H - 12 && sx >= 12 && sx <= 312) {
      const i = Math.floor((sx - 34 + 22) / 58);
      const ids = ['trowel', 'seed', 'can', 'shears', 'compost'];
      if (i >= 0 && i < ids.length) {
        g.selectedTool = ids[i];
        audio.click();
        return true;
      }
    }
    // Seed panel: x W-332..W-12, y H-278..H-84, 2 cols x 3 rows.
    if (sx >= W - 332 && sx <= W - 12 && sy >= H - 278 && sy <= H - 84) {
      const px = W - 332 + 12;
      const py = H - 278 + 26;
      const col = Math.floor((sx - px) / 156);
      const row = Math.floor((sy - py) / 56);
      if (col >= 0 && col < 2 && row >= 0 && row < 3) {
        const id = CROP_ORDER[row * 2 + col];
        if (id) {
          if ((g.seeds[id] || 0) <= 0) {
            if (buySeeds(g, id)) {
              audio.coin();
              setToast(g, `Bought 3 ${CROPS[id].name} seeds.`);
            } else {
              setToast(g, 'Not enough coins for seeds.');
              audio.error();
            }
          } else {
            g.selectedSeed = id;
            g.selectedTool = 'seed';
            audio.click();
          }
          return true;
        }
      }
    }
    return false;
  }

  function clickAt(sx, sy) {
    audio.unlock();
    if (g.screen === 'title') {
      if (sx >= 640 - 110 && sx <= 640 + 110 && sy >= 478 && sy <= 530) startGame(g, audio);
      return;
    }
    if (g.screen === 'night') {
      if (sx >= 640 - 110 && sx <= 640 + 110 && sy >= 452 && sy <= 500) wakeUp(g, audio);
      return;
    }
    if (g.screen === 'festival') {
      if (sx >= 640 - 110 && sx <= 640 + 110 && sy >= 484 && sy <= 532) restart(g, audio);
      return;
    }
    if (g.seasonCard) { g.seasonCard = null; audio.click(); return; }
    if (g.shopOpen) { g.shopOpen = false; audio.click(); return; }
    if (g.paused) return;
    if (hudClick(sx, sy)) return;
    const w = worldFromScreen(sx, sy);
    useTool(w.x, w.y);
  }

  function startGame(g, audio) {
    g.screen = 'play';
    g.startedAt = performance.now();
    audio.chime();
    audio.startHum();
  }

  function wakeUp(g, audio) {
    g.screen = 'play';
    g.nightReport = null;
    audio.chime();
  }

  function restart(g, audio) {
    const seed = g.seed + 7;
    const ng = createGame(seed);
    Object.keys(g).forEach((k) => delete g[k]);
    Object.assign(g, ng);
    g.screen = 'play';
    audio.chime();
  }

  canvas.addEventListener('pointerdown', (e) => {
    const s = screenPos(e);
    g.mouse.x = s.x; g.mouse.y = s.y; g.mouse.down = true;
    clickAt(s.x, s.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const s = screenPos(e);
    g.mouse.x = s.x; g.mouse.y = s.y;
    const w = worldFromScreen(s.x, s.y);
    g.mouse.wx = w.x; g.mouse.wy = w.y;
    g.hoverPlot = g.screen === 'play' ? plotAt(w.x, w.y) : null;
  });
  canvas.addEventListener('pointerup', () => { g.mouse.down = false; });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    g.keys[k] = true;
    audio.unlock();
    if (k === 'm') { g.muted = audio.toggleMute(); setToast(g, g.muted ? 'Sound off.' : 'Sound on.'); return; }
    if (g.screen === 'title' && (k === 'enter' || k === ' ')) { startGame(g, audio); return; }
    if (g.screen === 'festival' && k === 'r') { restart(g, audio); return; }
    if (g.screen === 'night' && (k === 'n' || k === 'enter')) { wakeUp(g, audio); return; }
    if (g.screen !== 'play') { if (g.seasonCard && (k === 'enter' || k === ' ')) g.seasonCard = null; return; }
    if (k === 'p') { g.paused = !g.paused; return; }
    if (g.shopOpen) { if (k === 'e' || k === 'escape') { g.shopOpen = false; } return; }
    if (g.seasonCard) { g.seasonCard = null; return; }
    if (k === '1') g.selectedTool = 'trowel';
    if (k === '2' || k === '3' || k === '4') {
      const owned = CROP_ORDER.filter((id) => (g.seeds[id] || 0) > 0);
      const list = owned.length ? owned : CROP_ORDER;
      const idx = list.indexOf(g.selectedSeed);
      g.selectedSeed = list[(idx + 1) % list.length];
      g.selectedTool = 'seed';
    }
    if (k === '5') g.selectedTool = 'can';
    if (k === '6') g.selectedTool = 'shears';
    if (k === '7') g.selectedTool = 'compost';
    if (k === 'e') {
      if (near(1050, 880, 140) && g.shopOpen) {
        const got = sellBasket(g);
        if (got > 0) { audio.coin(); setToast(g, `Sold the basket for ${got}¢.`); }
        else setToast(g, 'The basket is empty.');
        g.shopOpen = false;
      } else interact(g, audio);
    }
    if (k === 'n') {
      if (g.day >= 20) { sleepToMorning(g); }
      else {
        sleepToMorning(g);
        g.screen = 'night';
        audio.sleep();
      }
    }
  });
  window.addEventListener('keyup', (e) => { g.keys[e.key.toLowerCase()] = false; });

  return input;
}

// Update Ilsa's movement and the garden's ambient life each frame.
export function updateGame(g, dt, audio) {
  if (g.screen !== 'play' || g.paused) return;
  const k = g.keys;
  let dx = 0, dy = 0;
  if (k['w'] || k['arrowup']) dy -= 1;
  if (k['s'] || k['arrowdown']) dy += 1;
  if (k['a'] || k['arrowleft']) dx -= 1;
  if (k['d'] || k['arrowright']) dx += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len; dy /= len;
    g.ilsa.x = Math.max(60, Math.min(WORLD_W - 60, g.ilsa.x + dx * g.ilsa.speed * dt));
    g.ilsa.y = Math.max(60, Math.min(WORLD_H - 60, g.ilsa.y + dy * g.ilsa.speed * dt));
    g.ilsa.dir = dx !== 0 ? Math.sign(dx) : g.ilsa.dir;
    g.ilsa.moving = true;
  } else g.ilsa.moving = false;
  if (g.ilsa.watering > 0) g.ilsa.watering -= dt;
  // Day clock.
  g.time += dt / 120;
  if (g.time >= 1) {
    g.time = 0.999;
    setToast(g, 'Dusk — press N to sleep when you are ready.');
  }
  // Camera follows Ilsa.
  const cam = g.camera;
  cam.scale = 1;
  cam.x += (g.ilsa.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (g.ilsa.y - cam.y) * Math.min(1, dt * 4);
  cam.x = Math.max(640, Math.min(WORLD_W - 640, cam.x));
  cam.y = Math.max(360, Math.min(WORLD_H - 360, cam.y));
  // Bees wander; a bee on a flowering crop marks it.
  for (const b of g.bees) {
    b.t -= dt;
    if (b.t <= 0) {
      b.t = 2 + Math.random() * 4;
      const flowering = g.plots.filter((p) => p.crop && p.growth >= 0.5);
      if (flowering.length && Math.random() < 0.6) {
        const p = flowering[Math.floor(Math.random() * flowering.length)];
        b.target = { x: p.x + p.w / 2, y: p.y + p.h / 2, plot: p };
      } else {
        b.target = { x: 120 + Math.random() * 1360, y: 80 + Math.random() * 300, plot: null };
      }
    }
    if (b.target) {
      const dxb = b.target.x - b.x, dyb = b.target.y - b.y;
      const d = Math.hypot(dxb, dyb);
      if (d > 4) {
        b.x += (dxb / d) * 90 * dt;
        b.y += (dyb / d) * 90 * dt;
      } else if (b.target.plot && !b.target.plot.bee) {
        b.target.plot.bee = true;
        g.stats.beesHosted++;
      }
    }
  }
  for (const l of g.ladybirds) {
    l.t -= dt;
    if (l.t <= 0) { l.t = 1 + Math.random() * 3; l.a = Math.random() * Math.PI * 2; }
    l.x = Math.max(50, Math.min(WORLD_W - 50, l.x + Math.cos(l.a) * 26 * dt));
    l.y = Math.max(50, Math.min(WORLD_H - 50, l.y + Math.sin(l.a) * 26 * dt));
  }
  for (const b of g.butterflies) {
    b.flap += dt * 10;
    b.a += (Math.random() - 0.5) * 0.6;
    b.x = Math.max(50, Math.min(WORLD_W - 50, b.x + Math.cos(b.a) * 40 * dt));
    b.y = Math.max(50, Math.min(WORLD_H - 50, b.y + Math.sin(b.a) * 40 * dt));
  }
  for (const pt of g.petals) {
    pt.y += pt.vy * dt;
    pt.sway += dt;
    pt.x += Math.sin(pt.sway) * 12 * dt;
    if (pt.y > WORLD_H) { pt.y = -10; pt.x = Math.random() * WORLD_W; }
  }
  if (g.weather === 'rain') {
    for (const d of g.rainDrops) {
      d.y += d.v * dt;
      d.x -= 40 * dt;
      if (d.y > WORLD_H) { d.y = -20; d.x = Math.random() * (WORLD_W + 100); }
    }
  }
  if (g.weather === 'snow') {
    for (const f of g.snowflakes) {
      f.y += f.v * dt;
      f.sway += dt;
      f.x += Math.sin(f.sway * 2) * 14 * dt;
      if (f.y > WORLD_H) { f.y = -10; f.x = Math.random() * WORLD_W; }
    }
  }
  for (const pt of g.particles) {
    pt.t += dt;
    pt.x += (pt.vx || 0) * dt;
    pt.y += (pt.vy || 0) * dt;
  }
  g.particles = g.particles.filter((pt) => pt.t < pt.life);
  for (const f of g.floats) f.t += dt;
  g.floats = g.floats.filter((f) => f.t < f.life);
  if (g.toastT > 0) g.toastT -= dt;
}
