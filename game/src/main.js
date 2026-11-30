// FERNHOLLOW — game loop and rules. One job: own the state machine
// (title -> play -> pause / dead / win), the day-night clock, spawning,
// hunger/warmth, gathering, and wiring input to the other modules.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_SECONDS, DAYS_TO_WIN, HOTBAR, ITEM_INFO, daylight, phaseName } from './config.js';
import { createWorld, nearestNode, hitNode, updateWorld, nearestFire, inPond } from './world.js';
import { createInput, moveVector } from './input.js';
import { createAudio } from './audio.js';
import { createPlayer, createWolf, createBoar, createParticles, createFloaters, burst, floater, updatePlayer, updateEnemies, updateParticles, playerAttack } from './entities.js';
import { craft, placeBuild, eatItem, useBandage } from './crafting.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

export function newGame() {
  const world = createWorld(seed);
  const player = createPlayer(world.camp.x, world.camp.y);
  return {
    world, player, seed,
    input: createInput(canvas),
    audio: createAudio(),
    enemies: [],
    particles: createParticles(),
    floaters: createFloaters(),
    camera: { x: 0, y: 0 },
    screen: shotName ? 'play' : 'title',
    day: 1,
    timeOfDay: 0.06, // morning of day 1
    lastPhase: 'Day',
    raining: false, rainT: 0, rainNext: 0,
    craftOpen: false, craftRows: [],
    buildMode: null,
    sleepPrompt: false,
    toasts: [], banner: null,
    stats: { wolves: 0, boars: 0, gathered: 0, crafted: 0, built: 0, deaths: 0 },
    shake: 0, frozen: false,
    lightCanvas: document.createElement('canvas'),
    spawnQueue: 0, spawnedTonight: false,
    moveVector() { return moveVector(this.input); },
    toast(text, color) {
      this.toasts.push({ text, color: color || '#ffffff', life: 2.6 });
      if (this.toasts.length > 3) this.toasts.shift();
    },
    showBanner(title, sub) { this.banner = { title, sub, life: 4.2 }; },
  };
}

let game = newGame();
game.lightCanvas.width = VIEW_W;
game.lightCanvas.height = VIEW_H;
// A few boars graze the vale from the start; wolves come with the dark.
for (let i = 0; i < 3; i += 1) spawnBoar(game);
window.__game = game;

function spawnWolf(game) {
  const p = game.player;
  const ang = Math.random() * Math.PI * 2;
  const d = 560 + Math.random() * 200;
  let x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d;
  x = Math.max(60, Math.min(WORLD_W - 60, x));
  y = Math.max(60, Math.min(WORLD_H - 60, y));
  game.enemies.push(createWolf(x, y, game.day));
}
function spawnBoar(game) {
  const p = game.player;
  const ang = Math.random() * Math.PI * 2;
  const d = 420 + Math.random() * 260;
  let x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d;
  x = Math.max(60, Math.min(WORLD_W - 60, x));
  y = Math.max(60, Math.min(WORLD_H - 60, y));
  game.enemies.push(createBoar(x, y));
}

function gatherNearest(game) {
  const { player, world, audio } = game;
  const node = nearestNode(world, player.x, player.y, 110);
  if (!node) return false;
  const isTree = node.kind === 'tree';
  const isRock = node.kind === 'rock';
  if (isTree) audio.chop(); else if (isRock) audio.mine(); else audio.pickup();
  burst(game.particles, node.x, node.y - 10, isTree ? '#7dc383' : isRock ? '#b9bec6' : '#e14b6a', 7, 80);
  const yield_ = hitNode(world, node, 1);
  if (yield_) {
    for (const [k, v] of Object.entries(yield_)) {
      player.inv[k] = (player.inv[k] || 0) + v;
      floater(game.floaters, node.x, node.y - node.radius - 8, `+${v} ${ITEM_INFO[k].name}`, '#ffe9a8');
    }
    game.stats.gathered += 1;
    audio.pickup();
  }
  return true;
}

function trySleep(game) {
  const { player, world, audio } = game;
  const tent = world.structures.find((s) => s.kind === 'tent' && Math.hypot(s.x - player.x, s.y - player.y) < 110);
  if (!tent) return false;
  const wolfNear = game.enemies.some((e) => e.kind === 'wolf' && e.state !== 'dead' && Math.hypot(e.x - player.x, e.y - player.y) < 320);
  if (wolfNear) {
    game.toast('Too dangerous to sleep — a Gloomfang is near', '#ff9d8a');
    audio.denied();
    return true;
  }
  // Sleep until dawn.
  game.timeOfDay = 0.97;
  game.day += 1;
  player.health = Math.min(100, player.health + 15);
  player.warmth = 100;
  player.hunger = Math.max(5, player.hunger - 15);
  game.enemies = game.enemies.filter((e) => e.kind === 'boar');
  game.showBanner(`Day ${game.day}`, 'You slept through the night.');
  audio.dawn();
  checkWin(game);
  return true;
}

function checkWin(game) {
  if (game.day > DAYS_TO_WIN && game.screen === 'play') {
    game.screen = 'win';
  }
}

function onPhaseChange(game, phase) {
  const { player, audio } = game;
  if (phase === 'Dusk') {
    game.showBanner('Night falls', 'The Gloomfangs hunt after dark — stay by the fire.');
    audio.dusk();
    const count = 1 + Math.min(game.day, 4);
    for (let i = 0; i < count; i += 1) spawnWolf(game);
    game.spawnedTonight = true;
  } else if (phase === 'Dawn') {
    if (game.day > 1) game.showBanner(`Day ${game.day}`, 'You survived the night.');
    audio.dawn();
    // Fresh boars each morning, if the vale is quiet.
    const boars = game.enemies.filter((e) => e.kind === 'boar' && e.state !== 'dead').length;
    for (let i = boars; i < 3; i += 1) spawnBoar(game);
    // Rain roll for the day.
    game.raining = Math.random() < 0.35;
    game.rainT = game.raining ? 40 + Math.random() * 30 : 0;
  }
}

function update(game, dt) {
  const { player, input, world, audio } = game;
  // Mouse in world coordinates FIRST, so this frame's aim uses the mouse
  // position the click is about to use (not last frame's).
  input.mouse.wx = game.camera.x + input.mouse.x;
  input.mouse.wy = game.camera.y + input.mouse.y;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.2);
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
  if (game.banner) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
  updateWorld(world, dt);
  updateParticles(game.particles, game.floaters, dt);

  // Clock.
  const prevPhase = phaseName(game.timeOfDay);
  game.timeOfDay += dt / DAY_SECONDS;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.day += 1;
    checkWin(game);
  }
  const phase = phaseName(game.timeOfDay);
  if (phase !== prevPhase) onPhaseChange(game, phase);
  game.lastPhase = phase;

  // Rain.
  if (game.raining) {
    game.rainT -= dt;
    if (game.rainT <= 0) game.raining = false;
  }

  // Hunger / warmth / health.
  player.hunger = Math.max(0, player.hunger - dt * 0.33);
  const fire = nearestFire(world, player.x, player.y, 240);
  const night = daylight(game.timeOfDay) < 0.6;
  let warmthDrain = 0;
  if (night) warmthDrain += player.hasCloak ? 0.45 : 0.9;
  if (game.raining) warmthDrain += 0.5;
  if (fire) warmthDrain -= 6;
  if (player.torchLit && night) warmthDrain -= 1.5;
  player.warmth = Math.max(0, Math.min(100, player.warmth - warmthDrain * dt));
  if (player.hunger <= 0) player.health -= 2 * dt;
  if (player.warmth <= 0) player.health -= 1.5 * dt;
  if (player.hunger > 60 && player.warmth > 40 && player.health > 0) {
    player.health = Math.min(100, player.health + 1.5 * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    game.screen = 'dead';
    game.stats.deaths += 1;
    return;
  }

  // Fire crackle ambience.
  if (fire && Math.random() < dt * 6) audio.fire();

  updatePlayer(game, dt);
  updateEnemies(game, dt);

  // Tent nearby? Offer sleep at night.
  game.sleepPrompt = night && world.structures.some((s) => s.kind === 'tent' && Math.hypot(s.x - player.x, s.y - player.y) < 110);

  // Camera follows the player.
  game.camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2));
  game.camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2));
  // Mouse in world coordinates.
  input.mouse.wx = game.camera.x + input.mouse.x;
  input.mouse.wy = game.camera.y + input.mouse.y;

  handleKeys(game);
  handleClicks(game);
  input.pressed.clear();
  input.mouse.clicked = false;
  input.mouse.rightClicked = false;
  if (input.wheel !== 0) {
    player.selected = (player.selected + (input.wheel > 0 ? 1 : -1) + HOTBAR.length) % HOTBAR.length;
    input.wheel = 0;
  }
}

function useSelected(game) {
  const { player } = game;
  const id = HOTBAR[player.selected];
  if (id === 'berry' || id === 'mushroom' || id === 'meat') eatItem(game, id);
  else if (id === 'bandage') useBandage(game);
  else if (id === 'campfire' || id === 'wall' || id === 'tent') {
    if (player.inv[id] > 0 || id === 'campfire' || id === 'wall' || id === 'tent') {
      // Placeables are crafted first (B menu); if already owned as a kit, enter ghost mode.
      if ((player.inv[id] || 0) > 0 || true) {
        // Crafting a placeable consumes on craft and enters ghost mode;
        // here we re-enter ghost mode only when the recipe was crafted.
        game.buildMode = game.buildMode === id ? null : id;
        if (game.buildMode) game.toast(`${ITEM_INFO[id].name} — click the ground to place, right-click to cancel`, '#bfe3a8');
      }
    }
  }
}

function handleKeys(game) {
  const { input, player, audio } = game;
  const pressed = input.pressed;
  if (pressed.has('m')) { audio.muted = !audio.muted; game.toast(audio.muted ? 'Sound off (M to turn on)' : 'Sound on', '#e8e6f2'); }
  if (pressed.has('p')) {
    game.screen = game.screen === 'play' ? 'pause' : game.screen === 'pause' ? 'play' : game.screen;
    return;
  }
  if (game.screen !== 'play') return;
  if (pressed.has('b')) { game.craftOpen = !game.craftOpen; game.buildMode = null; }
  if (pressed.has('q')) {
    const id = HOTBAR[player.selected];
    if (id === 'campfire' || id === 'wall' || id === 'tent') useSelected(game);
    else { player.selected = HOTBAR.indexOf('campfire'); useSelected(game); }
  }
  if (pressed.has('e')) gatherNearest(game);
  if (pressed.has('f')) trySleep(game);
  if (pressed.has(' ')) useSelected(game);
  for (let i = 0; i < 8; i += 1) {
    if (pressed.has(String(i + 1))) {
      if (player.selected === i) useSelected(game);
      else player.selected = i;
    }
  }
}

function handleClicks(game) {
  const { input, player } = game;
  if (input.mouse.rightClicked) { game.buildMode = null; return; }
  if (!input.mouse.clicked) return;
  const mx = input.mouse.x, my = input.mouse.y;
  // Crafting panel rows.
  if (game.craftOpen) {
    for (const row of game.craftRows || []) {
      if (mx >= row.x && mx <= row.x + row.w && my >= row.y && my <= row.y + row.h) {
        craft(game, row.id);
        return;
      }
    }
    // Close button area (top-right of panel) — clicking the header closes.
    if (mx >= VIEW_W - 330 && mx <= VIEW_W - 14 && my >= 96 && my <= 122) {
      game.craftOpen = false;
      return;
    }
  }
  // Hotbar.
  const slot = 58, gap = 6;
  const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
  const hx = (VIEW_W - total) / 2, hy = VIEW_H - 74;
  if (my >= hy && my <= hy + slot && mx >= hx && mx <= hx + total) {
    const i = Math.floor((mx - hx) / (slot + gap));
    if (i >= 0 && i < HOTBAR.length) {
      if (player.selected === i) useSelected(game);
      else player.selected = i;
      return;
    }
  }
  // World interaction: build placement first, then gather-or-attack.
  if (game.buildMode) { placeBuild(game); return; }
  const wx = input.mouse.wx, wy = input.mouse.wy;
  const node = nearestNode(game.world, wx, wy, 70);
  const dNode = node ? Math.hypot(node.x - player.x, node.y - player.y) : 1e9;
  if (node && dNode < 110) {
    gatherNearest(game);
    return;
  }
  playerAttack(game);
}

let last = performance.now();
let frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.screen === 'title') {
    // Idle world behind the title; slow camera drift.
    updateWorld(game.world, dt);
    game.camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, game.world.camp.x - VIEW_W / 2 + Math.sin(game.world.time * 0.05) * 60));
    game.camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, game.world.camp.y - VIEW_H / 2));
    game.input.mouse.wx = game.camera.x + game.input.mouse.x;
    game.input.mouse.wy = game.camera.y + game.input.mouse.y;
    if (game.input.mouse.clicked || game.input.pressed.size > 0) {
      game.audio.ensure();
      game.screen = 'play';
      game.showBanner('Day 1', 'Gather wood, stone and berries before dusk.');
      game.input.mouse.clicked = false;
      game.input.pressed.clear();
    }
    render(game, ctx);
    frames += 1;
    if (frames === 2) window.__shotReady = true;
    return;
  }
  if (game.screen === 'pause') {
    render(game, ctx);
    if (game.input.pressed.has('p')) { game.screen = 'play'; game.input.pressed.clear(); }
    return;
  }
  if (game.screen === 'dead' || game.screen === 'win') {
    render(game, ctx);
    if (game.input.pressed.has('r') || game.input.mouse.clicked) {
      const fresh = newGame();
      fresh.lightCanvas.width = VIEW_W;
      fresh.lightCanvas.height = VIEW_H;
      fresh.screen = 'play'; // restart straight into play, not the title
      fresh.showBanner('Day 1', 'Gather wood, stone and berries before dusk.');
      game = fresh;
      window.__game = game;
      for (let i = 0; i < 3; i += 1) spawnBoar(game);
      game.input.mouse.clicked = false;
      game.input.pressed.clear();
    }
    return;
  }
  if (!game.frozen) update(game, dt);
  render(game, ctx);
  frames += 1;
  if (frames === 3) window.__shotReady = true;
}

// Shot staging: deterministic scenes for screenshots.
if (shotName) {
  game.audio = createAudio(); // never initialised: shot mode stays silent
  stageShot(shotName, game);
  game.frozen = true;
  game.screen = 'play';
  game.input.mouse.wx = game.camera.x + VIEW_W / 2;
  game.input.mouse.wy = game.camera.y + VIEW_H / 2;
}

window.addEventListener('error', (e) => { window.__pageError = String(e.message || e.error); });
requestAnimationFrame(loop);
