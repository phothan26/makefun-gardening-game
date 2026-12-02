// THISTLEDOWN — A Year in the Walled Garden. Bootstrap and game loop.
// Own code written for this entry: canvas setup, fixed-step update, camera
// transform, shot-mode staging, and the render call each frame.
import { createGame } from './state.js';
import { createInput, updateGame } from './input.js';
import { drawWorld, drawHUD, drawOverlay } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') || '20261201', 10);
const shotParam = params.get('shot');

const audio = createAudio();
let game = createGame(Number.isFinite(seedParam) ? seedParam : 20261201);
createInput(game, audio, canvas);
// Debug handle for local play-testing only; the game never reads it.
window.__thistledown = game;

if (shotParam) {
  stageShot(game, shotParam, Number.isFinite(seedParam) ? seedParam : 1);
  // In shot mode the scene is fully staged; one rendered frame is the shot.
  game.shotMode = shotParam;
}

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function frame() {
  const cam = game.camera;
  const viewW = 1280, viewH = 720;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);
  // World transform: camera centred, scaled.
  const s = cam.scale;
  ctx.setTransform(s, 0, 0, s, viewW / 2 - cam.x * s, viewH / 2 - cam.y * s);
  drawWorld(ctx, game, cam, viewW / s, viewH / s);
  // HUD in screen space.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (game.screen !== 'title') drawHUD(ctx, game, viewW, viewH);
  drawOverlay(ctx, game, viewW, viewH);
  if (statusEl) {
    statusEl.textContent = `Day ${game.day} of 20, ${game.coins} coins, watering can ${game.canWater} of 10.`;
  }
}

let last = performance.now();
let acc = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.shotMode) {
    acc += dt;
    const step = 1 / 60;
    let n = 0;
    while (acc >= step && n < 5) {
      updateGame(game, step, audio);
      acc -= step;
      n++;
    }
  } else {
    // Shot mode: advance ambient life a touch so petals and bees settle.
    updateGame({ ...game, screen: 'title' }, 0, audio);
  }
  frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
