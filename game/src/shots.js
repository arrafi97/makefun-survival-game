// Deterministic screenshot staging, one job: put the real game in a
// fixed, readable state for each screenshot — same seed, same frame.
// No screenshot is edited or composited; each is the game itself.
import { WORLD_W, WORLD_H } from './config.js';
import { floater, burst, createWolf, createBoar } from './entities.js';

function placeCamp(game, withTent) {
  placeCampAt(game, game.world.camp.x, game.world.camp.y, withTent);
}

function placeCampAt(game, cx, cy, withTent) {
  const { world, player } = game;
  player.x = cx; player.y = cy;
  world.structures.push({ kind: 'campfire', x: cx + 90, y: cy + 40, lit: true, born: 0 });
  world.structures.push({ kind: 'wall', x: cx - 90, y: cy - 60, born: 0 });
  world.structures.push({ kind: 'wall', x: cx - 90, y: cy + 90, born: 0 });
  if (withTent) world.structures.push({ kind: 'tent', x: cx - 170, y: cy + 30, born: 0 });
}

function centerCamera(game) {
  const { player } = game;
  game.camera.x = Math.max(0, Math.min(WORLD_W - 1280, player.x - 640));
  game.camera.y = Math.max(0, Math.min(WORLD_H - 720, player.y - 360));
}

function clearField(game) {
  game.enemies = [];
  game.particles = [];
  game.floaters = [];
  game.toasts = [];
  game.banner = null;
  game.craftOpen = false;
  game.buildMode = null;
  game.world.time = 12.5; // flame, ripples and sway caught mid-motion
}

export function stageShot(name, game) {
  const { player, world } = game;
  clearField(game);
  player.facing = 1;
  player.aimX = 1; player.aimY = 0;
  player.walkPhase = 0.6;
  player.hurtFlash = 0;
  player.iframes = 0;

  if (name === 'day') {
    // COVER: a lived-in camp on a bright morning — fire, walls, tent,
    // stocked pack, a wolf watching from the treeline, a boar grazing.
    // Staged on the pond's shore so the water reads in the cover too.
    game.day = 2;
    game.timeOfDay = 0.18;
    placeCampAt(game, 780, 640, true);
    player.inv = { wood: 14, stone: 9, fiber: 6, berry: 5, mushroom: 2, herb: 3, meat: 1, pelt: 2, torch: 1, spear: 1, bandage: 1, campfire: 0, wall: 0, tent: 0, cloak: 0 };
    player.hasSpear = true;
    player.health = 96; player.hunger = 82; player.warmth = 100;
    game.stats = { wolves: 1, boars: 0, gathered: 23, crafted: 4, built: 3, deaths: 0 };
    const wolf = createWolf(player.x + 280, player.y - 100, 2);
    wolf.state = 'stalk';
    game.enemies.push(wolf);
    const boar = createBoar(player.x - 300, player.y + 150);
    game.enemies.push(boar);
    // A berry bush and a fern right beside camp, mid-gather life.
    const bush = world.nodes.find((n) => n.kind === 'bush' && n.alive && Math.hypot(n.x - player.x, n.y - player.y) < 700);
    if (bush) { bush.x = player.x + 180; bush.y = player.y + 170; }
    const tree = world.nodes.find((n) => n.kind === 'tree' && n.alive && Math.hypot(n.x - player.x, n.y - player.y) < 700);
    if (tree) { tree.x = player.x - 210; tree.y = player.y - 160; }
    player.aimX = 0.9; player.aimY = 0.35;
  } else if (name === 'night') {
    // NIGHT: firelight in the dark, torch lit, two Gloomfangs closing in.
    game.day = 2;
    game.timeOfDay = 0.72;
    placeCamp(game, true);
    player.inv = { wood: 8, stone: 5, fiber: 4, berry: 2, mushroom: 1, herb: 1, meat: 0, pelt: 1, torch: 1, spear: 1, bandage: 1, campfire: 0, wall: 0, tent: 0, cloak: 0 };
    player.hasSpear = true;
    player.health = 68; player.hunger = 54; player.warmth = 47;
    game.stats = { wolves: 2, boars: 1, gathered: 31, crafted: 5, built: 4, deaths: 0 };
    const w1 = createWolf(player.x + 150, player.y - 90, 2);
    w1.state = 'lunge'; w1.stateT = 0.1; w1.lungeX = -0.85; w1.lungeY = 0.5; w1.facing = -1;
    const w2 = createWolf(player.x - 260, player.y + 120, 2);
    w2.state = 'stalk'; w2.facing = 1;
    game.enemies.push(w1, w2);
    player.aimX = 0.85; player.aimY = -0.5;
    player.torchLit = true;
    game.raining = false;
  } else if (name === 'gather') {
    // GATHER + CRAFT: chopping a pine, "+2 Wood" in the air, the craft
    // menu open — gathering leading to crafting, on screen together.
    game.day = 1;
    game.timeOfDay = 0.30;
    placeCamp(game, false);
    player.inv = { wood: 12, stone: 7, fiber: 8, berry: 6, mushroom: 2, herb: 3, meat: 1, pelt: 2, torch: 0, spear: 0, bandage: 0, campfire: 0, wall: 0, tent: 0, cloak: 0 };
    player.health = 100; player.hunger = 74; player.warmth = 100;
    game.stats = { wolves: 0, boars: 0, gathered: 18, crafted: 1, built: 2, deaths: 0 };
    const tree = world.nodes.find((n) => n.kind === 'tree' && n.alive && Math.hypot(n.x - player.x, n.y - player.y) < 700);
    if (tree) {
      tree.x = player.x + 95; tree.y = player.y - 40;
      tree.hp = 2; tree.shake = 0.8;
      burst(game.particles, tree.x, tree.y - 10, '#7dc383', 8, 80);
    }
    floater(game.floaters, player.x + 60, player.y - 60, '+2 Wood', '#ffe9a8');
    const bush = world.nodes.find((n) => n.kind === 'bush' && n.alive && Math.hypot(n.x - player.x, n.y - player.y) < 700);
    if (bush) { bush.x = player.x - 200; bush.y = player.y + 180; }
    const rock = world.nodes.find((n) => n.kind === 'rock' && n.alive && Math.hypot(n.x - player.x, n.y - player.y) < 700);
    if (rock) { rock.x = player.x + 260; rock.y = player.y + 190; }
    player.aimX = 0.9; player.aimY = -0.3;
    player.swing = 0.12;
    game.craftOpen = true;
  } else if (name === 'threat') {
    // THREAT: dusk, three Gloomfangs around Wren, spear mid-swing, one
    // wolf already bleeding — the danger the whole game prepares for.
    game.day = 3;
    game.timeOfDay = 0.48;
    placeCamp(game, true);
    player.inv = { wood: 6, stone: 4, fiber: 3, berry: 3, mushroom: 0, herb: 2, meat: 2, pelt: 3, torch: 1, spear: 1, bandage: 2, campfire: 0, wall: 0, tent: 0, cloak: 1 };
    player.hasSpear = true;
    player.hasCloak = true;
    player.health = 62; player.hunger = 48; player.warmth = 60;
    game.stats = { wolves: 4, boars: 1, gathered: 44, crafted: 8, built: 6, deaths: 0 };
    const w1 = createWolf(player.x + 115, player.y - 65, 3);
    w1.state = 'lunge'; w1.stateT = 0.12; w1.lungeX = -0.86; w1.lungeY = 0.45; w1.facing = -1;
    w1.hp = 14; w1.hurtFlash = 0.25;
    const w2 = createWolf(player.x - 175, player.y - 120, 3);
    w2.state = 'stalk'; w2.facing = 1;
    const w3 = createWolf(player.x + 55, player.y + 185, 3);
    w3.state = 'stalk'; w3.facing = -1;
    game.enemies.push(w1, w2, w3);
    floater(game.floaters, w1.x, w1.y - 30, '-26', '#ffd34d');
    player.swing = 0.15;
    player.aimX = 0.86; player.aimY = -0.45;
    player.torchLit = true;
    game.raining = false;
  }
  centerCamera(game);
  game.input.mouse.wx = player.x + player.aimX * 120;
  game.input.mouse.wy = player.y + player.aimY * 120;
  game.input.mouse.x = game.input.mouse.wx - game.camera.x;
  game.input.mouse.y = game.input.mouse.wy - game.camera.y;
}
