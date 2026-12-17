// Pure game logic: no DOM access. y grows downwards; the view is 100 tall.
const HALF = 9;              // centre of the claw to either end
const GRAVITY = 150;
const SPIN = 7.6;            // radians a second
const HEARTS = 4;
const WATER = 93;            // the surface of the water down in the chasms
// Everything there is to slice. The last two are rare and worth more.
const TREATS = ['🍓', '🍊', '🍉', '🍇', '🍋', '🥝', '🍑', '🍍', '🍌', '🍎', '🍒', '🥕',
  '🍫', '🥖', '🥐', '🍩', '🍪', '🧁', '🍰', '🧀', '🍣', '🍭', '🥤', '🐟'];
const BOBA = TREATS.length - 2;
const FISH = TREATS.length - 1;
const worth = kind => (kind === FISH ? 5 : kind === BOBA ? 3 : 1);

// Each level has its own look and its own trick. Ranges are [smallest, extra].
// `every`: each nth gap is a chasm. `cukes`: chance of a cucumber on the wood. `air`: floating cucumbers.
const LEVELS = [
  { name: 'Kitchen Counter', width: [45, 35], gap: [5, 6], chasm: [26, 6], every: 3, heights: [82, 76], cukes: .3,
    sky: '#2d2166', wood: '#a86f42', top: '#d99a62' },
  { name: 'Cucumber Patch', width: [56, 24], gap: [5, 8], chasm: [26, 8], every: 3, heights: [82, 78], cukes: 1,
    sky: '#1f4a3d', wood: '#6b4a2b', top: '#6fce6a' },
  { name: 'Stepping Stones', width: [24, 10], gap: [16, 10], chasm: [30, 6], every: 4, heights: [82, 78], cukes: 0,
    sky: '#173a5e', wood: '#6d7590', top: '#c3cbe0' },
  { name: 'Tall Shelves', width: [34, 20], gap: [8, 10], chasm: [30, 8], every: 3, heights: [84, 68, 56], cukes: .35,
    sky: '#4a2150', wood: '#7a3f6a', top: '#ff9ccf' },
  { name: 'Bobbing Boats', width: [34, 14], gap: [14, 10], chasm: [28, 8], every: 3, heights: [78], cukes: 0, bob: 7,
    sky: '#0f4c5c', wood: '#9a5b2e', top: '#ffd27a' },
  { name: 'Midnight Rooftops', width: [40, 24], gap: [10, 8], chasm: [34, 8], every: 3, heights: [82, 74, 68], cukes: .25,
    air: 110, sky: '#0d0b2b', wood: '#3d3470', top: '#8f7fe0' },
];
const themeOf = level => LEVELS[(level - 1) % LEVELS.length];
const FLIPS = 3;             // flips before the claw has to land again

// The same level number always builds the same course, so it can be learned.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Claws to collect with sliced fruit.
const CLAWS = [
  { id: 'ginger', name: 'Ginger', price: 0, fur: '#f7a440', toe: '#ffbe66', blade: '#f4f6ff' },
  { id: 'snowy', name: 'Snowy', price: 30, fur: '#f4f1ff', toe: '#ffffff', blade: '#8fd6ff' },
  { id: 'midnight', name: 'Midnight', price: 80, fur: '#3b3360', toe: '#5a4f8a', blade: '#c9a8ff' },
  { id: 'candy', name: 'Candy', price: 160, fur: '#ff8fc8', toe: '#ffc1e0', blade: '#8ff0c8' },
  { id: 'golden', name: 'Golden', price: 300, fur: '#ffcc33', toe: '#ffe27a', blade: '#fff3a0' },
];

// Buy a claw (once), or switch to one you already have.
function chooseClaw(purse, id) {
  const claw = CLAWS.find(c => c.id === id);
  if (!purse.owned.includes(id)) {
    if (purse.fruit < claw.price) return false;
    purse.fruit -= claw.price;
    purse.owned.push(id);
  }
  purse.using = id;
  return true;
}

function randomKind(random) {
  const luck = random();
  return luck < .04 ? FISH : luck < .12 ? BOBA : Math.floor(random() * BOBA);
}

function makeLevel(level, random = seeded(level)) {
  const theme = themeOf(level);
  const lap = Math.floor((level - 1) / LEVELS.length);   // the second time round is harder still
  const between = ([least, extra]) => least + random() * extra;
  const platforms = [{ x1: -40, x2: 60, y: 82 }];
  const fruit = [], cucumbers = [];
  const end = 430 + Math.min(level, 8) * 50;
  let x = 60;
  while (x < end) {
    const chasm = platforms.length % theme.every === 0;
    const gap = chasm ? between(theme.chasm) + Math.min(8, lap * 4) : between(theme.gap);
    const width = Math.max(22, between(theme.width) - lap * 4);
    const y = theme.heights[Math.floor(random() * theme.heights.length)];
    const platform = { x1: x + gap, x2: x + gap + width, y };
    if (theme.bob) Object.assign(platform, { base: y, bob: theme.bob, phase: random() * 6 });
    platforms.push(platform);
    if (width > 40 && random() < theme.cukes) cucumbers.push({ x: x + gap + width * .62, y: y - 4 });
    x += gap + width;
  }
  if (theme.air) {
    for (let ax = 140; ax < x; ax += theme.air - 25 + random() * 50) cucumbers.push({ x: ax, y: 36 + random() * 14 });
  }
  platforms.push({ x1: x + 6, x2: x + 90, y: 82 });
  for (let fx = 40; fx < x; fx += 9 + random() * 6) {
    const y = 36 + random() * 30;
    fruit.push({ x: fx, y, kind: randomKind(random), cut: false });
    // Often there's a second treat stacked above or below the first.
    if (random() < .6) fruit.push({ x: fx + 3, y: y > 50 ? y - 14 : y + 13, kind: randomKind(random), cut: false });
  }
  // Don't hide a treat on top of a cucumber.
  const clear = fruit.filter(f => !cucumbers.some(k => Math.hypot(f.x - k.x, f.y - k.y) < 12));
  return { platforms, fruit: clear, cucumbers, finish: x + 40 };
}

// Stuck in the wood, point down.
const standingAt = (x, y) =>
  ({ x, y: y - HALF + 1, a: Math.PI / 2, vx: 0, vy: 0, spin: 0, stuck: true, air: 0 });

function newGame(level = 1, random = seeded(level), gear = {}) {
  const course = makeLevel(level, random);
  return { ...course, level, claw: standingAt(20, 82), safeSpot: { x: 20, on: 0 }, time: 0, flips: FLIPS + (gear.flips || 0), maxFlips: FLIPS + (gear.flips || 0),
    hearts: HEARTS + (gear.hearts || 0), maxHearts: HEARTS + (gear.hearts || 0), score: 0, phase: 'play', multiplier: 1 };
}

function flip(state) {
  if (state.phase !== 'play' || !state.flips) return;
  state.flips--;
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
  else {
    state.claw = standingAt(state.safeSpot.x, state.platforms[state.safeSpot.on].y);
    state.flips = state.maxFlips || FLIPS;
  }
}

function update(state, dt) {
  const events = [];
  const c = state.claw;
  if (state.phase !== 'play') return events;
  state.time += dt;
  for (const q of state.platforms) if (q.bob) q.y = q.base + q.bob * Math.sin(state.time * 1.6 + q.phase);
  if (c.stuck) {
    // Ride along with a bobbing boat.
    const wood = state.platforms[state.safeSpot.on];
    if (wood.bob) c.y = wood.y - HALF + 1;
    return events;
  }
  c.air += dt;
  c.vy += GRAVITY * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  // A little help: the spin slows as the point swings down on the way back to earth.
  const slow = c.vy > 0 && Math.sin(c.a) > .6;
  c.a = (c.a + c.spin * (slow ? .3 : 1) * dt) % (Math.PI * 2);

  for (const f of state.fruit) {
    if (!f.cut && toBlade(c, f) < 7.5) {
      f.cut = true;
      state.score += 10 * worth(f.kind);
      events.push({ fruit: f });
    }
  }
  if (state.cucumbers.some(k => [tip(c), paw(c), c].some(p => Math.hypot(p.x - k.x, p.y - k.y) < 4))) {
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
    if (wood && Math.sin(c.a) > .3 && c.vy > 0) {
      Object.assign(c, { y: wood.y + 1 - Math.sin(c.a) * HALF, vx: 0, vy: 0, spin: 0, stuck: true });
      state.safeSpot = { x: Math.max(wood.x1 + 4, Math.min(wood.x2 - 4, c.x)), on: state.platforms.indexOf(wood) };
      state.flips = state.maxFlips || FLIPS;
      events.push('stick');
      return events;
    }
    // Landing any other way just bounces.
    const hit = under(state, paw(c)) || wood || under(state, c);
    if (hit && c.vy > 0) {
      Object.assign(c, { y: c.y - 2, vy: -42, vx: 4, spin: SPIN * .8, air: .1 });
      state.flips = state.maxFlips || FLIPS;
      events.push('bounce');
    }
  }
  const overWood = state.platforms.some(q => c.x >= q.x1 && c.x <= q.x2);
  if ((c.y > WATER && !overWood) || c.y > 125) {
    if (!overWood) events.push('splash');
    fail(state, events);
  }
  return events;
}
