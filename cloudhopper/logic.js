// Pure Cloud Hopper rules: no DOM. y grows downward; the cat climbs towards smaller y.
const W = 360, H = 560;
const JUMP = 640, SPRING = 940, GRAVITY = 1500;      // a normal jump rises about 136, a spring one about 295
const STEER = 290;
const CLOUD_W = 76;
const MAX_GAP = 90;
const REACH = 20;                                     // how far sideways a cloud still catches the cat

const between = (low, high, random) => low + random() * (high - low);

function makeWorld(random = Math.random, gear = {}) {
  const world = { random, platforms: [], stars: [], top: 0, t: 0, cam: -300, hearts: 3 + (gear.hearts || 0), maxHearts: 3 + (gear.hearts || 0),
    boost: 1 + (gear.boost || 0), magnet: gear.magnet || 0, got: 0, high: 0,
    p: { x: W / 2, y: -30, vy: -JUMP }, fell: false, over: false };
  world.platforms.push({ x: W / 2, y: 0, kind: 'cloud', base: W / 2, alive: true });
  extend(world);
  return world;
}

// Make clouds above, until there are plenty to see.
function extend(world) {
  const { random } = world;
  while (world.top > world.cam - H) {
    const hard = Math.min(1, -world.top / 6000);
    world.top -= between(52, 62 + hard * (MAX_GAP - 62), random);
    const x = between(CLOUD_W / 2, W - CLOUD_W / 2, random);
    // The cloud that is always safe to land on.
    const roll = random();
    const kind = roll < .06 + hard * .06 ? 'spring' : roll < .2 + hard * .3 ? 'moving' : 'cloud';
    world.platforms.push({ x, y: world.top, kind, base: x, alive: true, speed: between(.8, 1.6, random) });
    // Extra clouds that can vanish, or just keep company.
    if (random() < .45) {
      const side = (x + between(110, 220, random)) % W;
      world.platforms.push({ x: side, y: world.top + between(-8, 8, random), kind: random() < hard * .6 ? 'puff' : 'cloud', base: side, alive: true, speed: 1 });
    }
    if (random() < .35) world.stars.push({ x: between(20, W - 20, random), y: world.top - between(30, 60, random), taken: false });
  }
  // Forget what is far below.
  world.platforms = world.platforms.filter(p => p.y < world.cam + H + 200);
  world.stars = world.stars.filter(s => s.y < world.cam + H + 200);
}

const wrap = x => ((x % W) + W) % W;
const sideways = (a, b) => ((b - a + W * 1.5) % W) - W / 2;     // shortest way round, since the sky wraps

// One tiny step. steer goes from -1 (left) to 1 (right).
function step(world, dt, steer) {
  if (world.over) return;
  const { p } = world;
  world.t += dt;
  world.platforms.forEach(pl => {
    if (pl.kind === 'moving') pl.x = wrap(pl.base + Math.sin(world.t * pl.speed) * 70);
  });
  const before = p.y;
  p.x = wrap(p.x + steer * STEER * dt);
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.vy > 0) {
    const pl = world.platforms.find(c => c.alive && before <= c.y && p.y >= c.y && Math.abs(sideways(p.x, c.x)) < CLOUD_W / 2 + REACH / 2);
    if (pl) {
      p.y = pl.y;
      p.vy = (pl.kind === 'spring' ? -SPRING : -JUMP) * world.boost;
      if (pl.kind === 'puff') pl.alive = false;
      world.bounce = pl.kind;
      world.bounces = (world.bounces || 0) + 1;
    }
  }
  world.stars.forEach(s => {
    if (!s.taken && Math.abs(sideways(p.x, s.x)) < 30 + world.magnet && Math.abs(p.y - 24 - s.y) < 36 + world.magnet) { s.taken = true; world.got++; world.picked = true; }
  });
  world.cam = Math.min(world.cam, p.y - 300);
  world.high = Math.max(world.high, Math.floor(-p.y / 10));
  extend(world);
  if (p.y > world.cam + H + 30) fall(world);
}

// Falling costs a heart: a friendly balloon lifts the cat back to a cloud.
function fall(world) {
  world.hearts--;
  world.fell = true;
  if (world.hearts <= 0) { world.over = true; return; }
  const low = world.platforms.filter(c => c.kind !== 'puff' && c.y < world.cam + H - 60).reduce((a, b) => (b.y > a.y ? b : a));
  Object.assign(world.p, { x: low.x, y: low.y, vy: -JUMP * world.boost });
}

// A player that tries to land on clouds. Used by the tests.
function botSteer(world) {
  const { p } = world;
  const near = c => Math.abs(sideways(p.x, c.x));
  const best = (list, score) => list.reduce((a, b) => (!a || score(b) < score(a) ? b : a), null);
  const alive = world.platforms.filter(c => c.alive);
  // Just after a bounce: pick one cloud above that can be reached, and stick with it.
  if (p.vy < 0 && world.botFor !== world.bounces) {
    const apex = p.y - p.vy * p.vy / (2 * GRAVITY);
    world.botFor = world.bounces;
    world.target = best(alive.filter(c => c.y < p.y - 8 && c.y > apex + 12), c => near(c) - (p.y - c.y) * .8);
  }
  let target = p.vy < 0 ? world.target : null;
  // Falling: aim for the nearest cloud a little way down.
  if (!target || !target.alive) target = best(alive.filter(c => c.y >= p.y && c.y < p.y + 160), c => near(c) + (c.y - p.y) * .3);
  if (!target) return 0;
  return Math.max(-1, Math.min(1, sideways(p.x, target.x) / 20));
}
