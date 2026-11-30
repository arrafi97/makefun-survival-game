// Inventory, crafting and building, one job: turn gathered things into
// the things that keep Wren alive — fire, walls, a tent, a spear, a meal.
// Gathering -> crafting -> danger is the game's loop: every recipe answers
// a threat (cold, wolves, hunger, wounds), and every build spends wood
// that could have been a wall, a fire or a spear.
import { RECIPES, ITEM_INFO } from './config.js';
import { nearestFire, inPond } from './world.js';
import { floater, burst } from './entities.js';

export function canAfford(player, cost) {
  for (const [k, v] of Object.entries(cost)) {
    if ((player.inv[k] || 0) < v) return false;
  }
  return true;
}
export function payCost(player, cost) {
  for (const [k, v] of Object.entries(cost)) player.inv[k] -= v;
}

export function craft(game, recipeId) {
  const { player, audio, world } = game;
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  // Meals need a fire nearby — that is the point of building one.
  if ((recipeId === 'meal' || recipeId === 'cookedmeat') && !nearestFire(world, player.x, player.y, 260)) {
    game.toast('Need a campfire nearby to cook', '#ffb35c');
    audio.denied();
    return false;
  }
  if (!canAfford(player, recipe.cost)) {
    game.toast(`Not enough: ${Object.entries(recipe.cost).map(([k, v]) => `${v} ${ITEM_INFO[k].name}`).join(', ')}`, '#ff9d8a');
    audio.denied();
    return false;
  }
  payCost(player, recipe.cost);
  // Placeables go to the build ghost instead of the pack.
  if (recipeId === 'campfire' || recipeId === 'wall' || recipeId === 'tent') {
    game.buildMode = recipeId;
    game.toast(`${recipe.name} ready — click the ground to place it`, '#bfe3a8');
    audio.craft();
    return true;
  }
  if (recipeId === 'meal') {
    player.inv.berry += 0; // already paid
    player.hunger = Math.min(100, player.hunger + 45);
    player.health = Math.min(100, player.health + 5);
    floater(game.floaters, player.x, player.y - 30, '+45 Hunger', '#ffb35c');
  } else if (recipeId === 'cookedmeat') {
    player.hunger = Math.min(100, player.hunger + 55);
    floater(game.floaters, player.x, player.y - 30, '+55 Hunger', '#ffb35c');
  } else {
    player.inv[recipeId] = (player.inv[recipeId] || 0) + 1;
    if (recipeId === 'spear') player.hasSpear = true;
    if (recipeId === 'cloak') player.hasCloak = true;
    if (recipeId === 'torch') player.inv.torch = 1;
    floater(game.floaters, player.x, player.y - 30, `+1 ${recipe.name}`, '#bfe3a8');
  }
  game.stats.crafted += 1;
  audio.craft();
  game.toast(`${recipe.name} crafted`, '#bfe3a8');
  return true;
}

// Place the ghosted building at the mouse. Returns false when invalid.
export function placeBuild(game) {
  const { player, world, input, audio } = game;
  const kind = game.buildMode;
  if (!kind) return false;
  const x = input.mouse.wx, y = input.mouse.wy;
  if (inPond(world, x, y)) { game.toast('Too wet to build here', '#9fc4e8'); audio.denied(); return false; }
  const d = Math.hypot(x - player.x, y - player.y);
  if (d > 260) { game.toast('Too far — build closer to Wren', '#ff9d8a'); audio.denied(); return false; }
  for (const n of world.nodes) {
    if (n.alive && Math.hypot(n.x - x, n.y - y) < n.radius + 30) { game.toast('Something is in the way', '#ff9d8a'); audio.denied(); return false; }
  }
  for (const s of world.structures) {
    if (Math.hypot(s.x - x, s.y - y) < 60) { game.toast('Too close to another building', '#ff9d8a'); audio.denied(); return false; }
  }
  const cost = RECIPES.find((r) => r.id === kind).cost;
  if (!canAfford(player, cost)) { game.toast('Not enough materials', '#ff9d8a'); game.buildMode = null; audio.denied(); return false; }
  payCost(player, cost);
  world.structures.push({ kind, x, y, lit: kind === 'campfire', born: world.time });
  game.stats.built += 1;
  burst(game.particles, x, y, '#d8c9a3', 10, 100);
  audio.place();
  game.toast(`${ITEM_INFO[kind].name} built`, '#bfe3a8');
  game.buildMode = null;
  return true;
}

// Eat from the pack: berries and mushrooms (mouse click on hotbar or key).
export function eatItem(game, item) {
  const { player, audio } = game;
  if ((player.inv[item] || 0) <= 0) return false;
  if (item === 'berry') {
    player.inv.berry -= 1;
    player.hunger = Math.min(100, player.hunger + 22);
    floater(game.floaters, player.x, player.y - 30, '+22 Hunger', '#ff9d8a');
  } else if (item === 'mushroom') {
    player.inv.mushroom -= 1;
    player.hunger = Math.min(100, player.hunger + 14);
    floater(game.floaters, player.x, player.y - 30, '+14 Hunger', '#e8dcc0');
  } else if (item === 'meat') {
    player.inv.meat -= 1;
    player.hunger = Math.min(100, player.hunger + 10);
    player.health = Math.max(1, player.health - 4);
    floater(game.floaters, player.x, player.y - 30, 'Raw meat sickens… +10', '#e8a08a');
  } else {
    return false;
  }
  audio.eat();
  return true;
}

export function useBandage(game) {
  const { player, audio } = game;
  if ((player.inv.bandage || 0) <= 0) return false;
  if (player.health >= 100) { game.toast('Already at full health', '#e8e6f2'); return false; }
  player.inv.bandage -= 1;
  player.health = Math.min(100, player.health + 30);
  floater(game.floaters, player.x, player.y - 30, '+30 Health', '#bfe3a8');
  audio.eat();
  return true;
}
