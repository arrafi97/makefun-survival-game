// Creatures and the player, one job: bodies, movement and fights.
// Player: WASD + mouse aim, gathers with E/click, swings a spear or fists.
// Gloomfang wolves hunt at night and fear firelight. Thorn boars charge
// by day when cornered. Both drop things worth crafting with.
import { PLAYER_SPEED, PLAYER_RADIUS, daylight } from './config.js';
import { clamp, dist } from './random.js';
import { collideCircle, nearestFire, inPond } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, radius: PLAYER_RADIUS, facing: 1, // 1 right, -1 left
    aimX: 1, aimY: 0, walkPhase: 0, moving: false,
    health: 100, hunger: 100, warmth: 100,
    attackCd: 0, swing: 0, swingId: 0, hurtFlash: 0, iframes: 0,
    torchLit: false, hasSpear: false, hasCloak: false,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, herb: 0, meat: 0, pelt: 0, torch: 0, spear: 0, bandage: 0, campfire: 0, wall: 0, tent: 0, cloak: 0 },
    selected: 0, // hotbar slot
  };
}

export function createWolf(x, y, day) {
  return {
    kind: 'wolf', x, y, radius: 15,
    hp: 40 + day * 4, maxHp: 40 + day * 4,
    speed: 148 + day * 3, state: 'stalk', // stalk | lunge | flee | dead
    stateT: 0, attackCd: 0, lungeX: 0, lungeY: 0,
    facing: -1, walkPhase: Math.random() * 6, hurtFlash: 0, growled: false,
  };
}

export function createBoar(x, y) {
  return {
    kind: 'boar', x, y, radius: 16,
    hp: 30, maxHp: 30, speed: 118, state: 'graze', stateT: 0,
    attackCd: 0, chargeX: 0, chargeY: 0,
    facing: 1, walkPhase: Math.random() * 6, hurtFlash: 0,
  };
}

export function createParticles() { return []; }
export function createFloaters() { return []; }

export function burst(particles, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 2 + Math.random() * 3 });
  }
}
export function floater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color: color || '#ffffff', life: 1.1 });
}

export function updatePlayer(game, dt) {
  const { player, input, world, audio } = game;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.iframes > 0) player.iframes -= dt;
  if (player.attackCd > 0) player.attackCd -= dt;
  if (player.swing > 0) player.swing -= dt;
  // Aim at the mouse (world coordinates).
  const dx = input.mouse.wx - player.x, dy = input.mouse.wy - player.y;
  if (Math.hypot(dx, dy) > 4) {
    player.aimX = dx / Math.hypot(dx, dy);
    player.aimY = dy / Math.hypot(dx, dy);
    player.facing = dx >= 0 ? 1 : -1;
  }
  // Move.
  const mv = game.moveVector();
  player.moving = mv.x !== 0 || mv.y !== 0;
  if (player.moving) {
    player.walkPhase += dt * 11;
    const sp = PLAYER_SPEED * (inPond(world, player.x, player.y) ? 0.6 : 1);
    player.x += mv.x * sp * dt;
    player.y += mv.y * sp * dt;
    const fixed = collideCircle(world, player.x, player.y, player.radius);
    player.x = fixed.x; player.y = fixed.y;
  }
  // Torch: carried light while it is dark.
  player.torchLit = player.inv.torch > 0 && daylight(game.timeOfDay) < 0.6;
}

// A spear/fist swing: returns true while the arc is out.
export function playerAttack(game) {
  const { player, audio } = game;
  if (player.attackCd > 0) return;
  player.attackCd = player.hasSpear ? 0.45 : 0.38;
  player.swing = 0.22;
  player.swingId += 1;
  audio.swing();
  const reach = player.hasSpear ? 78 : 52;
  const dmg = player.hasSpear ? 26 : 10;
  let hitAny = false;
  for (const e of game.enemies) {
    if (e.state === 'dead') continue;
    const ex = e.x - player.x, ey = e.y - player.y;
    const d = Math.hypot(ex, ey);
    if (d < reach + e.radius) {
      const dot = (ex * player.aimX + ey * player.aimY) / Math.max(1, d);
      if (dot > -0.1) {
        e.hp -= dmg;
        e.hurtFlash = 0.25;
        e.x += player.aimX * 14; e.y += player.aimY * 14;
        floater(game.floaters, e.x, e.y - 22, `-${dmg}`, '#ffd34d');
        burst(game.particles, e.x, e.y, '#e8e0d0', 6, 90);
        hitAny = true;
        if (e.hp <= 0) killEnemy(game, e);
      }
    }
  }
  if (hitAny) audio.hit();
}

export function hurtPlayer(game, dmg, fromX, fromY) {
  const { player, audio } = game;
  if (player.iframes > 0 || game.screen !== 'play') return;
  player.health -= dmg;
  player.hurtFlash = 0.5;
  player.iframes = 0.8;
  const d = Math.max(1, Math.hypot(player.x - fromX, player.y - fromY));
  player.x += (player.x - fromX) / d * 18;
  player.y += (player.y - fromY) / d * 18;
  const fixed = collideCircle(game.world, player.x, player.y, player.radius);
  player.x = fixed.x; player.y = fixed.y;
  floater(game.floaters, player.x, player.y - 30, `-${dmg}`, '#ff6b5e');
  burst(game.particles, player.x, player.y, '#ff6b5e', 8, 110);
  audio.hurt();
  game.shake = 0.35;
  if (player.health <= 0) {
    player.health = 0;
    game.screen = 'dead';
    game.stats.deaths += 1;
  }
}

export function killEnemy(game, e) {
  e.state = 'dead';
  e.deadT = 0;
  const { audio } = game;
  if (e.kind === 'wolf') {
    audio.wolfDie();
    game.player.inv.pelt += 1 + (Math.random() < 0.5 ? 1 : 0);
    floater(game.floaters, e.x, e.y - 26, '+Pelt', '#c9a06a');
    game.stats.wolves += 1;
  } else {
    game.player.inv.meat += 2;
    floater(game.floaters, e.x, e.y - 26, '+2 Meat', '#e8a08a');
    game.stats.boars += 1;
  }
  burst(game.particles, e.x, e.y, '#d8d2c4', 14, 130);
}

export function updateEnemies(game, dt) {
  const { player, world, audio } = game;
  const night = daylight(game.timeOfDay) < 0.6;
  const fire = nearestFire(world, player.x, player.y, 220);
  for (const e of game.enemies) {
    if (e.state === 'dead') { e.deadT = (e.deadT || 0) + dt; continue; }
    if (e.hurtFlash > 0) e.hurtFlash -= dt;
    if (e.attackCd > 0) e.attackCd -= dt;
    e.stateT += dt;
    const d = dist(e.x, e.y, player.x, player.y);
    const toPlayer = { x: (player.x - e.x) / Math.max(1, d), y: (player.y - e.y) / Math.max(1, d) };
    if (e.kind === 'wolf') {
      // Wolves fear firelight: they circle outside it unless it is late
      // in the run (day 3+), when hunger beats fear.
      const afraid = fire && game.day < 3;
      if (e.state === 'lunge') {
        e.x += e.lungeX * 320 * dt;
        e.y += e.lungeY * 320 * dt;
        if (e.stateT > 0.35) { e.state = 'stalk'; e.stateT = 0; }
        if (d < e.radius + player.radius + 6 && e.attackCd <= 0) {
          hurtPlayer(game, 12, e.x, e.y);
          e.attackCd = 1.3;
        }
      } else if (afraid && d < 230) {
        // Circle the fire's edge, waiting.
        const ang = Math.atan2(e.y - player.y, e.x - player.x) + dt * 0.9;
        const tx = player.x + Math.cos(ang) * 240, ty = player.y + Math.sin(ang) * 240;
        e.x += (tx - e.x) * dt * 1.4; e.y += (ty - e.y) * dt * 1.4;
        e.facing = tx >= e.x ? 1 : -1;
        e.walkPhase += dt * 8;
      } else if (d > 420 && !night) {
        // Daytime: wolves keep away, drifting to the treeline.
        e.x += -toPlayer.x * e.speed * 0.5 * dt;
        e.y += -toPlayer.y * e.speed * 0.5 * dt;
      } else {
        // Stalk: close in, then lunge.
        e.x += toPlayer.x * e.speed * dt;
        e.y += toPlayer.y * e.speed * dt;
        e.facing = toPlayer.x >= 0 ? 1 : -1;
        e.walkPhase += dt * 9;
        if (d < 95 && e.attackCd <= 0) {
          e.state = 'lunge'; e.stateT = 0;
          e.lungeX = toPlayer.x; e.lungeY = toPlayer.y;
          if (!e.growled) { audio.growl(); e.growled = true; }
        }
      }
      const fixed = collideCircle(world, e.x, e.y, e.radius);
      e.x = fixed.x; e.y = fixed.y;
    } else {
      // Boar: grazes by day, charges when the player gets close.
      if (e.state === 'graze') {
        e.walkPhase += dt * 3;
        if (Math.random() < dt * 0.2) { e.grazeX = (Math.random() - 0.5) * 60; e.grazeY = (Math.random() - 0.5) * 60; }
        if (e.grazeX) { e.x += e.grazeX * dt; e.y += e.grazeY * dt; }
        if (d < 95 && daylight(game.timeOfDay) > 0.6) { e.state = 'charge'; e.stateT = 0; e.chargeX = toPlayer.x; e.chargeY = toPlayer.y; audio.growl(); }
      } else if (e.state === 'charge') {
        e.x += e.chargeX * 265 * dt;
        e.y += e.chargeY * 265 * dt;
        e.walkPhase += dt * 14;
        if (d < e.radius + player.radius + 4 && e.attackCd <= 0) {
          hurtPlayer(game, 10, e.x, e.y);
          e.attackCd = 1.4;
          e.state = 'graze'; e.stateT = 0;
        }
        if (e.stateT > 0.8) { e.state = 'graze'; e.stateT = 0; }
      }
      const fixed = collideCircle(world, e.x, e.y, e.radius);
      e.x = fixed.x; e.y = fixed.y;
    }
  }
  // Remove corpses after a moment.
  game.enemies = game.enemies.filter((e) => e.state !== 'dead' || (e.deadT || 0) < 1.2);
}

export function updateParticles(particles, floaters, dt) {
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  for (const f of floaters) { f.life -= dt; f.y -= 34 * dt; }
}
