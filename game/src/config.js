// FERNHOLLOW — tuning, recipes and constants. One job: the numbers.
// The game: survive 5 days and nights in Fernhollow Vale. Gather by day,
// craft and build before dusk, keep the fire lit, drive off the Gloomfangs.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

// One full day (dawn -> noon -> dusk -> night -> dawn) in seconds.
export const DAY_SECONDS = 240;
export const DAYS_TO_WIN = 5;

// Light: t is the fraction of the current day, 0 = dawn.
export function daylight(t) {
  if (t < 0.42) return 1; // morning + noon
  if (t < 0.52) return 1 - (t - 0.42) / 0.1 * 0.72; // dusk
  if (t < 0.92) return 0.28; // night
  return 0.28 + (t - 0.92) / 0.08 * 0.72; // dawn
}
export function phaseName(t) {
  if (t < 0.08) return 'Dawn';
  if (t < 0.42) return 'Day';
  if (t < 0.52) return 'Dusk';
  if (t < 0.92) return 'Night';
  return 'Dawn';
}

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 16;

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, key: 'Fire', desc: 'Wolves keep away' },
  { id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, key: 'Fire', desc: 'Carried light' },
  { id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, key: 'Weapon', desc: '26 damage, long reach' },
  { id: 'wall', name: 'Log Wall', cost: { wood: 4 }, key: 'Build', desc: 'Blocks wolves' },
  { id: 'tent', name: 'Tent', cost: { wood: 8, fiber: 4 }, key: 'Build', desc: 'Sleep till dawn' },
  { id: 'bandage', name: 'Bandage', cost: { fiber: 2, herb: 1 }, key: 'Heal', desc: '+30 health' },
  { id: 'cloak', name: 'Warm Cloak', cost: { pelt: 3, fiber: 2 }, key: 'Gear', desc: 'Half cold drain' },
  { id: 'meal', name: 'Cooked Meal', cost: { berry: 2 }, key: 'Food', desc: '+45 hunger' },
  { id: 'cookedmeat', name: 'Roast Meat', cost: { meat: 1 }, key: 'Food', desc: '+55 hunger' },
];

export const ITEM_INFO = {
  wood: { name: 'Wood', color: '#b07a3f' },
  stone: { name: 'Stone', color: '#9aa0a8' },
  fiber: { name: 'Fiber', color: '#c9b458' },
  berry: { name: 'Berries', color: '#e14b6a' },
  mushroom: { name: 'Mushroom', color: '#d8c9a3' },
  herb: { name: 'Herb', color: '#7dc383' },
  meat: { name: 'Raw Meat', color: '#c96a5a' },
  pelt: { name: 'Pelt', color: '#8a6f55' },
  torch: { name: 'Torch', color: '#f2a541' },
  spear: { name: 'Spear', color: '#cfd6dd' },
  bandage: { name: 'Bandage', color: '#f2ead8' },
  campfire: { name: 'Campfire', color: '#ff8c3a' },
  wall: { name: 'Log Wall', color: '#a97c50' },
  tent: { name: 'Tent', color: '#7a9e7e' },
  cloak: { name: 'Warm Cloak', color: '#7d6a9e' },
};

// Hotbar order (keys 1-8). Crafted gear lands here when first made.
export const HOTBAR = ['wood', 'stone', 'fiber', 'berry', 'torch', 'spear', 'bandage', 'campfire'];
