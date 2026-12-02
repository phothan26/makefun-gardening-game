// Deterministic screenshot staging for THISTLEDOWN. The game reads
// ?shot=<name>&seed=1 and arranges the exact scene, so each screenshot is a
// real render of this game's own code: beds at several growth stages, Ilsa
// holding the watering can, seed and harvest panels, and the season calendar.
import { createGame, CROPS, seasonOf } from './state.js';

function tillAndSow(g, plots, crop, growth, opts) {
  for (const p of plots) {
    p.tilled = true;
    p.crop = crop;
    p.growth = growth;
    p.moisture = (opts && opts.moisture !== undefined) ? opts.moisture : 80;
    p.weed = false;
    p.aphids = false;
    p.slug = false;
    p.wilted = false;
    p.bee = !!(opts && opts.bee);
    p.compost = !!(opts && opts.compost);
  }
}

function setDay(g, day, time, weather) {
  g.day = day;
  g.time = time;
  g.weather = weather;
}

function frameWholeGarden(g) {
  // Fit the whole walled garden into the 1280x720 view for screenshots.
  g.camera.scale = 0.72;
  g.camera.x = 800;
  g.camera.y = 500;
}

export function stageShot(g, name, seed) {
  const ng = createGame(seed || 1);
  Object.keys(g).forEach((k) => delete g[k]);
  Object.assign(g, ng);
  g.screen = 'play';
  g.shotMode = name;
  g.selectedTool = 'can';
  g.canWater = 8;

  if (name === 'start') {
    // Spring morning, fresh tilled beds, Ilsa with the watering can.
    setDay(g, 1, 0.2, 'sun');
    for (const p of g.plots) { p.tilled = true; p.moisture = 40; }
    tillAndSow(g, g.plots.slice(0, 4), 'radish', 0.05, { moisture: 90 });
    tillAndSow(g, g.plots.slice(8, 10), 'chard', 0.12, { moisture: 90 });
    g.ilsa.x = 800; g.ilsa.y = 470;
    g.seeds = { radish: 6, chard: 4, beans: 2, squash: 0, tomato: 0, corn: 0 };
    g.coins = 40;
    g.harvest = {};
  } else if (name === 'play') {
    // High summer, crops at several stages side by side, bees over flowers.
    setDay(g, 8, 0.35, 'sun');
    tillAndSow(g, g.plots.slice(0, 4), 'corn', 0.12, { moisture: 85 });
    tillAndSow(g, g.plots.slice(4, 8), 'tomato', 0.45, { moisture: 90 });
    tillAndSow(g, g.plots.slice(8, 12), 'beans', 0.75, { moisture: 80, bee: true });
    tillAndSow(g, g.plots.slice(12, 16), 'squash', 1, { moisture: 70 });
    tillAndSow(g, g.plots.slice(16, 20), 'chard', 1, { moisture: 95 });
    tillAndSow(g, g.plots.slice(20, 24), 'radish', 0.35, { moisture: 60 });
    for (const p of g.plots.slice(24)) { p.tilled = true; p.moisture = 50; }
    g.plots[2].weed = true;
    g.plots[9].bee = true;
    g.ilsa.x = 700; g.ilsa.y = 400;
    g.ilsa.watering = 1;
    g.seeds = { radish: 4, chard: 6, beans: 3, squash: 2, tomato: 2, corn: 1 };
    g.harvest = { radish: 3, chard: 2 };
    g.coins = 86;
  } else if (name === 'harvest') {
    // Autumn, ripe squash and corn, full basket, stall in view, falling leaves.
    setDay(g, 13, 0.55, 'sun');
    tillAndSow(g, g.plots.slice(0, 8), 'squash', 1, { moisture: 65 });
    tillAndSow(g, g.plots.slice(8, 16), 'corn', 1, { moisture: 60 });
    tillAndSow(g, g.plots.slice(16, 20), 'radish', 1, { moisture: 70 });
    tillAndSow(g, g.plots.slice(20, 24), 'chard', 0.6, { moisture: 75 });
    for (const p of g.plots.slice(24)) { p.tilled = true; p.moisture = 45; }
    g.ilsa.x = 950; g.ilsa.y = 760;
    g.ilsa.watering = 0;
    g.seeds = { radish: 5, chard: 3, beans: 0, squash: 2, tomato: 0, corn: 0 };
    g.harvest = { squash: 4, corn: 5, radish: 6, chard: 2 };
    g.coins = 142;
  } else if (name === 'winter') {
    // Winter, frost-dusted beds with chard and radish, snow, calendar on Winter.
    setDay(g, 18, 0.3, 'snow');
    tillAndSow(g, g.plots.slice(0, 6), 'chard', 0.7, { moisture: 55 });
    tillAndSow(g, g.plots.slice(6, 12), 'radish', 1, { moisture: 50 });
    tillAndSow(g, g.plots.slice(12, 16), 'chard', 0.25, { moisture: 60 });
    for (const p of g.plots.slice(16)) { p.tilled = true; p.moisture = 30; }
    g.ilsa.x = 1150; g.ilsa.y = 300;
    g.seeds = { radish: 8, chard: 5, beans: 0, squash: 0, tomato: 0, corn: 0 };
    g.harvest = { chard: 3, radish: 4 };
    g.coins = 210;
  } else {
    setDay(g, 1, 0.2, 'sun');
  }
  frameWholeGarden(g);
  // Bees near the flowers for the summer shot.
  if (name === 'play' || name === 'harvest') {
    g.bees.forEach((b, i) => { b.x = 500 + i * 90; b.y = 200 + (i % 3) * 60; });
  }
  return g;
}
