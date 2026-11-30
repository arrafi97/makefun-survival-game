// Fernhollow Vale — terrain generation and the things in it.
// One job: build the world (nodes to gather, water, shelter spots) and
// answer "what is here, can I walk through it, what happens when I hit it".
import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range, rangeInt, pick, clamp } from './random.js';

// Node kinds: tree, rock, bush (berries), mushroom, fern (fiber+herb).
const NODE_DEFS = {
  tree: { hp: 3, yield: { wood: 2 }, radius: 22, solid: true },
  rock: { hp: 3, yield: { stone: 2 }, radius: 20, solid: true },
  bush: { hp: 1, yield: { berry: 3 }, radius: 18, solid: false, regrow: 60 },
  mushroom: { hp: 1, yield: { mushroom: 1 }, radius: 12, solid: false, regrow: 75 },
  fern: { hp: 1, yield: { fiber: 2, herb: 1 }, radius: 14, solid: false, regrow: 50 },
};

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const nodes = [];
  const flowers = [];
  const tufts = [];
  const clouds = [];

  // A pond in the north-west, a clearing near the middle where camp starts.
  const pond = { x: 520, y: 420, rx: 230, ry: 150 };
  const camp = { x: 1300, y: 900 };

  function farFromPond(x, y, pad) {
    const dx = (x - pond.x) / (pond.rx + pad);
    const dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy > 1;
  }
  function scatter(kind, count, minR, maxR) {
    let placed = 0, guard = 0;
    while (placed < count && guard < count * 30) {
      guard += 1;
      const x = range(rng, 80, WORLD_W - 80);
      const y = range(rng, 80, WORLD_H - 80);
      if (!farFromPond(x, y, 30)) continue;
      if (Math.hypot(x - camp.x, y - camp.y) < 130) continue;
      let ok = true;
      for (const n of nodes) {
        if (Math.hypot(n.x - x, n.y - y) < 56) { ok = false; break; }
      }
      if (!ok) continue;
      const def = NODE_DEFS[kind];
      nodes.push({
        id: nodes.length, kind, x, y,
        hp: def.hp, maxHp: def.hp, radius: range(rng, minR, maxR),
        sway: rng() * Math.PI * 2, variant: rangeInt(rng, 0, 2),
        regrow: 0, alive: true,
      });
      placed += 1;
    }
  }
  scatter('tree', 150, 18, 26);
  scatter('rock', 46, 16, 24);
  scatter('bush', 42, 15, 20);
  scatter('mushroom', 30, 10, 14);
  scatter('fern', 70, 12, 16);

  for (let i = 0; i < 260; i += 1) {
    const x = range(rng, 40, WORLD_W - 40), y = range(rng, 40, WORLD_H - 40);
    if (!farFromPond(x, y, 0)) continue;
    flowers.push({ x, y, c: pick(rng, ['#e8e6f2', '#f2c94c', '#e77fa2', '#ffffff']), s: range(rng, 2, 4) });
  }
  for (let i = 0; i < 420; i += 1) {
    const x = range(rng, 40, WORLD_W - 40), y = range(rng, 40, WORLD_H - 40);
    if (!farFromPond(x, y, 0)) continue;
    tufts.push({ x, y, a: rng() * Math.PI, h: range(rng, 6, 11) });
  }
  for (let i = 0; i < 7; i += 1) {
    clouds.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H), s: range(rng, 90, 190), v: range(rng, 4, 9) });
  }

  return {
    seed, nodes, flowers, tufts, clouds, pond, camp,
    // Built things: { kind: 'campfire'|'wall'|'tent', x, y, ... }
    structures: [],
    time: 0, // seconds the world has run (drives sway, embers, ripples)
  };
}

export function nodeDef(kind) { return NODE_DEFS[kind]; }

// Nearest living node within reach of (x, y).
export function nearestNode(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const n of world.nodes) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - x, n.y - y) - n.radius;
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

// Hit a node: returns the yield on the final hit, or null.
export function hitNode(world, node, damage) {
  node.hp -= damage;
  node.shake = 1;
  if (node.hp > 0) return null;
  node.alive = false;
  node.regrow = NODE_DEFS[node.kind].regrow || 0;
  return NODE_DEFS[node.kind].yield;
}

export function updateWorld(world, dt) {
  world.time += dt;
  for (const n of world.nodes) {
    if (!n.alive && n.regrow > 0) {
      n.regrow -= dt;
      if (n.regrow <= 0) { n.alive = true; n.hp = n.maxHp; }
    }
    if (n.shake > 0) n.shake = Math.max(0, n.shake - dt * 4);
  }
  for (const c of world.clouds) {
    c.x += c.v * dt;
    if (c.x - c.s > WORLD_W) c.x = -c.s;
  }
}

// Solid things (trees, rocks, walls, tents) push a circle out.
export function collideCircle(world, x, y, r) {
  let px = x, py = y;
  const push = (cx, cy, cr) => {
    const dx = px - cx, dy = py - cy;
    const d = Math.hypot(dx, dy), min = cr + r;
    if (d > 0.001 && d < min) { px = cx + dx / d * min; py = cy + dy / d * min; }
  };
  for (const n of world.nodes) {
    if (!n.alive || !NODE_DEFS[n.kind].solid) continue;
    push(n.x, n.y, n.radius * 0.8);
  }
  for (const s of world.structures) {
    if (s.kind === 'wall') push(s.x, s.y, 26);
    if (s.kind === 'tent') push(s.x, s.y, 34);
    if (s.kind === 'campfire') push(s.x, s.y, 14);
  }
  px = clamp(px, 30, WORLD_W - 30);
  py = clamp(py, 30, WORLD_H - 30);
  return { x: px, y: py };
}

export function inPond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

// Nearest lit campfire within range (warmth + wolf fear).
export function nearestFire(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
