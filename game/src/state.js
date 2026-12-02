// Game state for THISTLEDOWN — A Year in the Walled Garden.
// Crops, seasons, days, growth, weather and the garden economy. No rendering
// here; render.js draws whatever this module describes.

import { makeRng } from './rng.js';

export const WORLD_W = 1600;
export const WORLD_H = 1000;
export const DAY_SECONDS = 120;
export const TOTAL_DAYS = 20;
export const CAN_MAX = 10;

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: [1, 2, 3, 4, 5], grass: '#7fae56', grass2: '#6b9c46', soil: '#6b4a2f', accent: '#f2a7c3', sky: '#bfe3c8' },
  { id: 'summer', name: 'Summer', days: [6, 7, 8, 9, 10], grass: '#5d9c3f', grass2: '#4c8a34', soil: '#5f4128', accent: '#f2c94c', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', days: [11, 12, 13, 14, 15], grass: '#a8894a', grass2: '#96783e', soil: '#5b3d26', accent: '#d97b2f', sky: '#f2c98a' },
  { id: 'winter', name: 'Winter', days: [16, 17, 18, 19, 20], grass: '#b9c4a8', grass2: '#a8b598', soil: '#4e3a28', accent: '#cfe4f2', sky: '#dfe9ee' },
];

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / 5))];
}

export const CROPS = {
  radish: { id: 'radish', name: 'Blush radish', days: 2, seasons: ['spring', 'autumn', 'winter'], seedCost: 3, sell: 6, leaf: '#5da24a', leaf2: '#3f7d3a', fruit: '#e56b8c', flower: '#f7c6d8', height: 26, desc: 'Fast and sweet, loves cool soil.' },
  chard: { id: 'chard', name: 'Golden chard', days: 3, seasons: ['spring', 'summer', 'autumn', 'winter'], seedCost: 4, sell: 9, leaf: '#7fae4e', leaf2: '#5d8a3a', fruit: '#e8c33a', flower: '#f2d06b', height: 34, desc: 'Broad golden leaves, grows all year.' },
  beans: { id: 'beans', name: 'Midnight runner beans', days: 4, seasons: ['summer'], seedCost: 6, sell: 14, leaf: '#3f7d3a', leaf2: '#2f6130', fruit: '#5b2d8e', flower: '#8e6bc0', height: 58, desc: 'Climbs a cane, purple flowers.' },
  squash: { id: 'squash', name: 'Copper kuri squash', days: 5, seasons: ['summer', 'autumn'], seedCost: 8, sell: 18, leaf: '#4d8a3f', leaf2: '#3a6e30', fruit: '#d97b2f', flower: '#f2a93b', height: 40, desc: 'Big leaves, heavy copper fruit.' },
  tomato: { id: 'tomato', name: 'Ember tomato', days: 4, seasons: ['summer'], seedCost: 7, sell: 16, leaf: '#4a8a3c', leaf2: '#37682e', fruit: '#d94f30', flower: '#f2d06b', height: 48, desc: 'Needs a cane, ripens ember-red.' },
  corn: { id: 'corn', name: 'Starlight corn', days: 5, seasons: ['summer'], seedCost: 8, sell: 18, leaf: '#6da34a', leaf2: '#548238', fruit: '#f2d06b', flower: '#f7e6a8', height: 72, desc: 'The tallest crop in the garden.' },
};

export const CROP_ORDER = ['radish', 'chard', 'beans', 'squash', 'tomato', 'corn'];
export const TOOLS = ['trowel', 'seed', 'can', 'shears', 'compost'];

export function cropAllowedIn(cropId, seasonId) {
  return CROPS[cropId].seasons.includes(seasonId);
}

// Bed layout: 8 raised beds in two rows of four, a gravel path down the middle.
export function bedLayout() {
  const beds = [];
  const xs = [205, 455, 905, 1155];
  const ys = [285, 575];
  for (const y of ys) {
    for (const x of xs) beds.push({ x, y, w: 250, h: 150 });
  }
  return beds;
}

export function makePlots() {
  const plots = [];
  for (const bed of bedLayout()) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        plots.push({
          x: bed.x + 6 + c * 120, y: bed.y + 6 + r * 70, w: 116, h: 64,
          tilled: false, crop: null, growth: 0, moisture: 0, dryDays: 0,
          wilted: false, weed: false, aphids: false, bee: false,
          compost: false, slug: false, ripeGlow: 0,
        });
      }
    }
  }
  return plots;
}

export function plotStage(p) {
  if (!p.crop) return -1;
  if (p.growth >= 1) return 3;
  return Math.min(3, Math.floor(p.growth * 4));
}

export function plotRipe(p) {
  return p.crop && p.growth >= 1;
}

export function daysToRipe(p) {
  if (!p.crop) return 0;
  const c = CROPS[p.crop];
  return Math.max(0, Math.ceil((1 - p.growth) * c.days));
}

export function weatherFor(day, rng) {
  const s = seasonOf(day).id;
  const r = rng.next();
  if (s === 'spring') return r < 0.6 ? 'sun' : 'rain';
  if (s === 'summer') return r < 0.75 ? 'sun' : 'rain';
  if (s === 'autumn') return r < 0.4 ? 'sun' : r < 0.7 ? 'rain' : 'mist';
  return r < 0.5 ? 'snow' : r < 0.8 ? 'sun' : 'mist';
}

export function createGame(seed) {
  const rng = makeRng(seed || 20261201);
  const g = {
    seed: seed || 20261201,
    rng,
    day: 1,
    time: 0.15,
    screen: 'title',
    coins: 40,
    seeds: { radish: 6, chard: 4, beans: 2, squash: 0, tomato: 0, corn: 0 },
    harvest: {},
    selectedTool: 'can',
    selectedSeed: 'radish',
    canWater: CAN_MAX,
    plots: makePlots(),
    weather: 'sun',
    prices: {},
    ilsa: { x: 800, y: 520, dir: 1, moving: false, watering: 0, speed: 230 },
    camera: { x: 800, y: 500, scale: 1 },
    bees: [],
    ladybirds: [],
    butterflies: [],
    petals: [],
    rainDrops: [],
    snowflakes: [],
    particles: [],
    floats: [],
    hoverPlot: null,
    mouse: { x: 0, y: 0, wx: 0, wy: 0, down: false },
    keys: {},
    paused: false,
    muted: false,
    nightReport: null,
    seasonCard: null,
    shopOpen: false,
    toast: null,
    toastT: 0,
    stats: { harvested: 0, sold: 0, weedsPulled: 0, pestsShooed: 0, beesHosted: 0, compostUsed: 0, watered: 0 },
    dayLog: [],
    festival: null,
    startedAt: 0,
    shotMode: null,
  };
  g.weather = weatherFor(1, rng);
  rollPrices(g);
  spawnCritters(g);
  return g;
}

export function rollPrices(g) {
  for (const id of CROP_ORDER) {
    const base = CROPS[id].sell;
    g.prices[id] = Math.max(1, Math.round(base * (0.8 + g.rng.next() * 0.45)));
  }
}

export function spawnCritters(g) {
  g.bees = [];
  for (let i = 0; i < 5; i++) {
    g.bees.push({ x: 170 + g.rng.range(-30, 30), y: 150 + g.rng.range(-20, 20), a: g.rng.range(0, 6.28), target: null, t: g.rng.range(0, 5) });
  }
  g.ladybirds = [];
  for (let i = 0; i < 3; i++) {
    g.ladybirds.push({ x: g.rng.range(150, 1450), y: g.rng.range(150, 850), a: g.rng.range(0, 6.28), t: 0 });
  }
  g.butterflies = [];
  for (let i = 0; i < 4; i++) {
    g.butterflies.push({ x: g.rng.range(150, 1450), y: g.rng.range(150, 850), a: g.rng.range(0, 6.28), flap: g.rng.range(0, 6), color: g.rng.pick(['#f2a7c3', '#f2c94c', '#a8c8f2', '#e8e8e8']) });
  }
  g.petals = [];
  for (let i = 0; i < 24; i++) {
    g.petals.push({ x: g.rng.range(0, WORLD_W), y: g.rng.range(0, WORLD_H), vy: g.rng.range(8, 22), sway: g.rng.range(0, 6.28), color: seasonOf(g.day).id === 'autumn' ? g.rng.pick(['#d97b2f', '#c25a3a', '#e8a33a']) : g.rng.pick(['#f2a7c3', '#f7c6d8', '#ffffff']) });
  }
  g.rainDrops = [];
  for (let i = 0; i < 90; i++) g.rainDrops.push({ x: g.rng.range(0, WORLD_W), y: g.rng.range(0, WORLD_H), v: g.rng.range(420, 620) });
  g.snowflakes = [];
  for (let i = 0; i < 70; i++) g.snowflakes.push({ x: g.rng.range(0, WORLD_W), y: g.rng.range(0, WORLD_H), v: g.rng.range(18, 42), sway: g.rng.range(0, 6.28) });
}

export function beautyScore(g) {
  let b = 0;
  const s = seasonOf(g.day).id;
  if (s === 'spring' || s === 'summer') b += 25; // flower borders in bloom
  if (s === 'autumn') b += 15;
  if (s === 'winter') b += 5;
  b += Math.min(20, g.stats.beesHosted * 2);
  const weedy = g.plots.filter((p) => p.weed).length;
  b += Math.max(0, 20 - weedy * 4);
  const tidy = g.plots.filter((p) => p.tilled && p.crop).length;
  b += Math.min(20, tidy);
  const ripe = g.plots.filter((p) => plotRipe(p)).length;
  b += Math.min(10, ripe * 2);
  return Math.min(100, b);
}

export function gardenValue(g) {
  return g.coins + beautyScore(g);
}

export function addFloat(g, x, y, text, color) {
  g.floats.push({ x, y, text, color: color || '#fff8e8', t: 0, life: 1.4 });
}

export function setToast(g, text) {
  g.toast = text;
  g.toastT = 3;
}

// --- overnight: growth, wilting, weeds, pests, season change ---------------
export function sleepToMorning(g) {
  const report = { grew: [], wilted: [], weeds: 0, aphids: 0, slugs: 0, bees: 0, sold: 0 };
  const season = seasonOf(g.day);
  for (const p of g.plots) {
    if (!p.crop) {
      p.moisture = Math.max(0, p.moisture - 30);
      continue;
    }
    const wasStage = plotStage(p);
    if (p.wilted) {
      // A wilted plant needs water before it grows again.
      if (p.moisture > 40) { p.wilted = false; p.dryDays = 0; }
      p.moisture = Math.max(0, p.moisture - 25);
      continue;
    }
    if (p.moisture > 0) {
      let gain = 1 / CROPS[p.crop].days;
      if (p.bee) { gain *= 2; report.bees++; p.bee = false; }
      if (p.compost) { gain += 1 / CROPS[p.crop].days; p.compost = false; }
      p.growth = Math.min(1, p.growth + gain);
      p.dryDays = 0;
      if (plotStage(p) > wasStage) report.grew.push(CROPS[p.crop].name);
    } else {
      p.dryDays++;
      if (p.dryDays >= 2 && p.growth < 1) {
        p.wilted = true;
        report.wilted.push(CROPS[p.crop].name);
      }
    }
    p.moisture = Math.max(0, p.moisture - 45);
    if (p.aphids) { p.growth = Math.max(0, p.growth - 0.15); }
  }
  // Morning weeds and aphids.
  const emptyish = g.plots.filter((p) => p.tilled && !p.weed);
  const weedCount = g.rng.int(1, 3);
  for (let i = 0; i < weedCount && emptyish.length; i++) {
    const p = g.rng.pick(emptyish);
    if (!p.weed) { p.weed = true; report.weeds++; }
  }
  const growing = g.plots.filter((p) => p.crop && plotStage(p) >= 1 && !p.aphids);
  if (growing.length && g.rng.chance(0.55)) {
    const p = g.rng.pick(growing);
    const ladyNear = g.ladybirds.some((l) => Math.hypot(l.x - (p.x + p.w / 2), l.y - (p.y + p.h / 2)) < 130);
    if (!ladyNear) { p.aphids = true; report.aphids++; }
  }
  // Slugs crawl at night onto a random damp plot.
  const damp = g.plots.filter((p) => p.crop && p.moisture > 20 && !p.slug);
  if (damp.length && g.rng.chance(0.4)) {
    g.rng.pick(damp).slug = true;
    report.slugs++;
  }
  // Rain overnight waters everything for free.
  if (g.weather === 'rain') {
    for (const p of g.plots) if (p.tilled) p.moisture = 100;
  }
  g.day++;
  g.time = 0.12;
  rollPrices(g);
  if (g.day > TOTAL_DAYS) {
    finishYear(g);
    return report;
  }
  const newSeason = seasonOf(g.day);
  g.weather = weatherFor(g.day, g.rng);
  if (newSeason.id !== season.id) {
    g.seasonCard = { name: newSeason.name, text: seasonCardText(newSeason.id) };
  }
  if (g.weather === 'rain') {
    for (const p of g.plots) if (p.tilled) p.moisture = 100;
  }
  g.nightReport = report;
  return report;
}

function seasonCardText(id) {
  if (id === 'summer') return 'Long golden days — beans, tomatoes and corn love the heat. New seed stock at the stall.';
  if (id === 'autumn') return 'Russet leaves and misty mornings — squash and radish time. The bees slow down.';
  if (id === 'winter') return 'Frost dusts the beds. Only chard and radish will grow now — the rest sleep till spring.';
  return 'Fresh green shoots and blossom on the wall.';
}

export function finishYear(g) {
  const coins = g.coins;
  const beauty = beautyScore(g);
  const total = coins + beauty;
  let grade = 'Seedling';
  if (total >= 260) grade = 'Master Gardener';
  else if (total >= 160) grade = 'Green Thumb';
  else if (total >= 90) grade = 'Keen Gardener';
  g.festival = {
    coins, beauty, total, grade,
    harvested: g.stats.harvested, sold: g.stats.sold,
    weeds: g.stats.weedsPulled, bees: g.stats.beesHosted,
  };
  g.screen = 'festival';
}

export function sellBasket(g) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(g.harvest)) {
    const n = g.harvest[id];
    if (!n) continue;
    total += n * g.prices[id];
    count += n;
  }
  if (count === 0) return 0;
  g.harvest = {};
  g.coins += total;
  g.stats.sold += count;
  return total;
}

export function buySeeds(g, cropId) {
  const c = CROPS[cropId];
  const pack = 3;
  const cost = c.seedCost * pack;
  if (g.coins < cost) return false;
  g.coins -= cost;
  g.seeds[cropId] = (g.seeds[cropId] || 0) + pack;
  return true;
}
