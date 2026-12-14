// Pure game logic: no DOM access. y grows downwards; the view is 100 tall.
const HALF = 9;              // centre of the claw to either end
const GRAVITY = 150;
const SPIN = 7.6;            // radians a second
const HEARTS = 3;

function makeLevel(level, random = Math.random) {
  const platforms = [{ x1: -40, x2: 70, y: 82 }];
  const fruit = [], cucumbers = [];
  const end = 380 + level * 90;
  let x = 70;
  while (x < end) {
    const gap = 6 + random() * Math.min(12, 5 + level * 2);
    const width = 45 + random() * 45;
    const y = [82, 76, 70][Math.floor(random() * 3)];
    platforms.push({ x1: x + gap, x2: x + gap + width, y });
    if (random() < Math.min(.7, .25 + level * .12) && width > 55) {
      cucumbers.push({ x: x + gap + width * .6, y: y - 4 });
    }
    x += gap + width;
  }
  platforms.push({ x1: x + 6, x2: x + 90, y: 82 });
  for (let fx = 45; fx < x; fx += 15 + random() * 10) {
    fruit.push({ x: fx, y: 36 + random() * 30, kind: Math.floor(random() * 4), cut: false });
  }
  return { platforms, fruit, cucumbers, finish: x + 40 };
}

// Stuck in the wood, point down.
const standingAt = (x, y) =>
  ({ x, y: y - HALF + 1, a: Math.PI / 2, vx: 0, vy: 0, spin: 0, stuck: true, air: 0 });

function newGame(level = 1, random = Math.random) {
  const course = makeLevel(level, random);
  return { ...course, level, claw: standingAt(20, 82), safeSpot: { x: 20, y: 82 },
    hearts: HEARTS, score: 0, phase: 'play', multiplier: 1 };
}

function flip(state) {
  if (state.phase !== 'play') return;
  Object.assign(state.claw, { vx: 29, vy: -72, spin: SPIN, stuck: false, air: 0 });
}

const tip = c => ({ x: c.x + Math.cos(c.a) * HALF, y: c.y + Math.sin(c.a) * HALF });
const paw = c => ({ x: c.x - Math.cos(c.a) * HALF, y: c.y - Math.sin(c.a) * HALF });
const under = (state, p) =>
  state.platforms.find(q => p.x >= q.x1 && p.x <= q.x2 && p.y >= q.y && p.y <= q.y + 12);

// Distance from a point to the blade, which runs from the centre to the tip.
function toBlade(c, p) {
  const end = tip(c);
  const dx = end.x - c.x, dy = end.y - c.y;
  const part = Math.max(0, Math.min(1, ((p.x - c.x) * dx + (p.y - c.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - c.x - dx * part, p.y - c.y - dy * part);
}

function fail(state, events) {
  state.hearts--;
  events.push('ouch');
  if (state.hearts <= 0) state.phase = 'over';
  else state.claw = standingAt(state.safeSpot.x, state.safeSpot.y);
}

function update(state, dt) {
  const events = [];
  const c = state.claw;
  if (state.phase !== 'play' || c.stuck) return events;
  c.air += dt;
  c.vy += GRAVITY * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  // A little help: the spin slows as the point swings down on the way back to earth.
  const slow = c.vy > 0 && Math.sin(c.a) > .7;
  c.a = (c.a + c.spin * (slow ? .35 : 1) * dt) % (Math.PI * 2);

  for (const f of state.fruit) {
    if (!f.cut && toBlade(c, f) < 6) {
      f.cut = true;
      state.score += 10;
      events.push({ fruit: f });
    }
  }
  if (state.cucumbers.some(k => [tip(c), paw(c), c].some(p => Math.hypot(p.x - k.x, p.y - k.y) < 5))) {
    fail(state, events);
    return events;
  }
  if (c.x >= state.finish) {
    // The higher you cross the finish, the bigger the bonus.
    state.multiplier = c.y < 35 ? 5 : c.y < 58 ? 3 : 2;
    state.score *= state.multiplier;
    state.phase = 'won';
    events.push('finish');
    return events;
  }

  if (c.air > .2) {
    const point = tip(c);
    const wood = under(state, point);
    if (wood && Math.sin(c.a) > .5 && c.vy > 0) {
      Object.assign(c, { y: wood.y + 1 - Math.sin(c.a) * HALF, vx: 0, vy: 0, spin: 0, stuck: true });
      state.safeSpot = { x: Math.max(wood.x1 + 4, Math.min(wood.x2 - 4, c.x)), y: wood.y };
      events.push('stick');
      return events;
    }
    // Landing any other way just bounces.
    const hit = under(state, paw(c)) || wood || under(state, c);
    if (hit && c.vy > 0) {
      Object.assign(c, { y: c.y - 2, vy: -42, vx: 4, spin: SPIN * .8, air: .1 });
      events.push('bounce');
    }
  }
  if (c.y > 125) fail(state, events);
  return events;
}
