// Pure game logic: no DOM access. Levels are 12 tiles tall; y grows downwards.
const TILE = 8;
const ROWS = 12;
const FLOOR = 10;            // the row where the ground starts
const RUN = 48, GRAVITY = 300, JUMP = 134, BOING = 195;
const HEARTS = 3;

// holes: [column, width]. blocks: [column, top row, width], solid down to the ground.
// shelves: [column, row, width], which you can jump up through. Everything else is [column, row].
// walkers: [column, row, from, to].
const LEVELS = [
  { name: 'Sunny Garden', width: 56, sky: '#8fd6ff', hill: '#9fe08a', soil: '#9a6434', top: '#5cc45a',
    holes: [[16, 2], [34, 2]], blocks: [[24, 8, 3]], shelves: [[10, 7, 4], [41, 7, 4]],
    fish: [[7, 9], [11, 6], [12, 6], [17, 7], [25, 6], [35, 7], [42, 6], [43, 6], [48, 9]],
    cukes: [[30, 9]], walkers: [], springs: [], flag: [37, 9], tuna: [52, 9] },
  { name: 'Rooftops', width: 64, sky: '#ffb3a7', hill: '#d98a9a', soil: '#7a4a6a', top: '#e8705c',
    holes: [[10, 3], [22, 3], [38, 3], [50, 2]], blocks: [[15, 9, 2], [17, 8, 3], [28, 8, 3], [44, 9, 2], [46, 7, 3]], shelves: [],
    fish: [[11, 7], [18, 6], [23, 7], [29, 6], [33, 7], [39, 7], [47, 5], [51, 7], [55, 9]],
    cukes: [[26, 9], [57, 9]], walkers: [[34, 9, 32, 37]], springs: [], flag: [42, 9], tuna: [61, 9] },
  { name: 'Kitchen Shelves', width: 64, sky: '#ffe3b0', hill: '#f2c27a', soil: '#8a5530', top: '#d99a62',
    holes: [[20, 4], [40, 5]], blocks: [], shelves: [[8, 8, 3], [12, 6, 4], [21, 8, 2], [32, 4, 5], [41, 8, 3]],
    fish: [[9, 7], [13, 5], [14, 5], [22, 6], [33, 3], [34, 3], [35, 3], [42, 7], [57, 9]],
    cukes: [[27, 9]], walkers: [[15, 9, 11, 18], [51, 9, 47, 56]], springs: [[30, 9]], flag: [37, 9], tuna: [61, 9] },
  { name: 'Fishing Pier', width: 70, sky: '#5ab4ff', hill: '#3f7fd0', soil: '#6b4a2b', top: '#c99a62',
    holes: [[8, 10], [26, 12], [48, 14]], blocks: [],
    shelves: [[10, 9, 2], [14, 8, 2], [28, 8, 2], [32, 7, 2], [35, 8, 2], [50, 9, 2], [54, 8, 2], [58, 7, 2]],
    fish: [[10, 7], [15, 6], [29, 6], [33, 5], [36, 6], [51, 7], [55, 6], [59, 5], [64, 9]],
    cukes: [[21, 9]], walkers: [[44, 9, 41, 47]], springs: [], flag: [39, 9], tuna: [66, 9] },
  { name: 'Moonlit Tower', width: 64, sky: '#1d1a4d', hill: '#3d3470', soil: '#4a3f7a', top: '#8f7fe0',
    holes: [[9, 3], [28, 4]], blocks: [[23, 8, 2], [57, 3, 4]], shelves: [[40, 4, 4], [47, 5, 3], [52, 4, 3]],
    fish: [[10, 7], [24, 6], [29, 7], [30, 7], [41, 3], [42, 3], [48, 4], [53, 3], [62, 9]],
    cukes: [[14, 9], [45, 9]], walkers: [[19, 9, 17, 22]], springs: [[38, 9]], flag: [34, 9], tuna: [59, 2] },
];

// Cats to play as, bought with fish snacks.
const CATS = [
  { id: 'ginger', name: 'Ginger', price: 0, fur: '#f7a440', face: '#ffb85c', leg: '#d9822b' },
  { id: 'snowy', name: 'Snowy', price: 10, fur: '#e9e6f7', face: '#ffffff', leg: '#c3bfdc' },
  { id: 'midnight', name: 'Midnight', price: 25, fur: '#4b4462', face: '#5d5578', leg: '#332e45', eyes: '#ffd93d' },
  { id: 'domino', name: 'Domino', price: 40, fur: '#35303f', face: '#ffffff', leg: '#ffffff', patch: '#35303f' },
  { id: 'nimbus', name: 'Nimbus', price: 60, fur: '#8397c9', face: '#b9c8ea', leg: '#66789f', patch: '#8397c9' },
  { id: 'princess', name: 'Princess', price: 90, fur: '#ffc1e0', face: '#ffffff', leg: '#f29cca', crown: true },
];
const WIN_BONUS = 5;         // extra snacks for reaching the tuna

const newSave = () => ({ unlocked: 0, fish: 0, owned: ['ginger'], using: 'ginger' });

// Buy a cat (once), or switch to one you already have.
function chooseCat(save, id) {
  const cat = CATS.find(c => c.id === id);
  if (!save.owned.includes(id)) {
    if (save.fish < cat.price) return false;
    save.fish -= cat.price;
    save.owned.push(id);
  }
  save.using = id;
  return true;
}

// ---- the later levels, put together from pieces that are each known to be passable ----
// A piece starts at column x on open ground, adds its bits to the level and returns its width.
const PIECES = {
  // water to leap
  gap(level, x, pick, hard) {
    const wide = pick(2, hard > .5 ? 4 : 3);
    level.holes.push([x, wide]);
    level.fish.push([x + Math.floor(wide / 2), pick(6, 7)]);
    return wide;
  },
  cucumber(level, x, pick, hard) {
    level.cukes.push([x + 2, 9]);
    if (hard > .6) level.cukes.push([x + 8, 9]);
    level.fish.push([x + 2, 6]);
    return hard > .6 ? 10 : 5;
  },
  roller(level, x) {
    level.walkers.push([x + 5, 9, x + 2, x + 8]);
    level.fish.push([x + 5, 6]);
    return 10;
  },
  // up two walls and down again
  stairs(level, x, pick) {
    level.blocks.push([x, 8, 2], [x + 2, 6, pick(2, 3)]);
    level.fish.push([x + 3, 4]);
    return 6;
  },
  // stepping shelves over a long stretch of water
  pier(level, x, pick, hard) {
    const steps = pick(2, hard > .5 ? 4 : 3);
    level.holes.push([x, steps * 4 + 2]);
    for (let i = 0; i < steps; i++) {
      const row = pick(7, 9);
      level.shelves.push([x + 2 + i * 4, row, 2]);
      level.fish.push([x + 2 + i * 4, row - 2]);
    }
    return steps * 4 + 2;
  },
  // a yarn ball up to a high shelf of snacks
  spring(level, x) {
    level.springs.push([x + 1, 9]);
    level.shelves.push([x + 3, 4, 4]);
    level.fish.push([x + 3, 3], [x + 4, 3], [x + 5, 3]);
    return 8;
  },
  climb(level, x) {
    level.shelves.push([x, 8, 3], [x + 4, 6, 3], [x + 8, 4, 3]);
    level.fish.push([x + 5, 5], [x + 9, 3]);
    return 11;
  },
};

// The same number always gives the same level.
function buildLevel(seed, hard, look) {
  const pick = (low, high) => {
    seed = (seed * 16807) % 2147483647;
    return low + seed % (high - low + 1);
  };
  const [name, sky, hill, soil, top] = look;
  const level = { name, sky, hill, soil, top,
    holes: [], blocks: [], shelves: [], fish: [], cukes: [], walkers: [], springs: [] };
  const kinds = Object.keys(PIECES);
  const count = 4 + Math.round(hard * 4);
  let x = 6, previous;
  for (let i = 0; i < count; i++) {
    let kind;
    do kind = kinds[pick(0, kinds.length - 1)]; while (kind === previous);
    previous = kind;
    if (i === Math.floor(count / 2)) level.flag = [x - 3, 9];
    x += PIECES[kind](level, x, pick, hard) + 4;
  }
  level.tuna = [x + 1, 9];
  level.width = x + 5;
  return level;
}

// name, sky, hills, ground, ground's top
[
  ['Strawberry Fields', '#ffd0de', '#9fd98a', '#8a4a3a', '#ff6b81'],
  ['Snowy Peaks', '#bfe3ff', '#ffffff', '#6d7fa8', '#f4f8ff'],
  ['Candy Lane', '#ffd6f5', '#c9a8ff', '#c85a9a', '#8ff0c8'],
  ['Bamboo Grove', '#d8f5c8', '#6fae5a', '#6b5a2b', '#a8d65a'],
  ['Sandy Beach', '#8fe3ff', '#ffe29a', '#d9a866', '#ffefb8'],
  ['Autumn Woods', '#ffd9a0', '#d97b3a', '#5a3a24', '#e8a024'],
  ['Lantern Street', '#3b2a5e', '#6b3a6e', '#8a3a4a', '#ff8c5a'],
  ['Crystal Cave', '#17233f', '#2a4a6e', '#3a5a7a', '#7ff0ff'],
  ['Cloud Kingdom', '#a9d4ff', '#e8f4ff', '#b9a8e8', '#ffffff'],
  ['Jelly Swamp', '#c8f0d8', '#5aae8a', '#4a5a3a', '#b86fd9'],
  ['Cosy Library', '#f2dcb0', '#c99a62', '#6b3a2a', '#b8452f'],
  ['Toy Room', '#fff0a8', '#8fd6ff', '#4a6fe0', '#ff6b6b'],
  ['Northern Lights', '#10234a', '#1f7a6e', '#35406e', '#7fffc0'],
  ['Space Station', '#0b0b22', '#2a2a55', '#6d7590', '#c3cbe0'],
  ['Tuna Palace', '#4a1f66', '#8a4aa8', '#b8860b', '#ffd93d'],
].forEach((look, i) => LEVELS.push(buildLevel(1234 + i * 977, i / 14, look)));

const centre = ([col, row]) => ({ x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 });
const newCat = spot => ({ x: spot[0] * TILE, y: (spot[1] + 1) * TILE - 8, w: 9, h: 8,
  vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, held: false, sprung: false, face: 1 });

function newGame(number, gear = {}) {
  const level = LEVELS[number];
  const solid = level.blocks.map(([c, r, w]) => ({ x: c * TILE, y: r * TILE, w: w * TILE, h: (ROWS - r) * TILE }));
  let from = 0;
  for (const [col, wide] of level.holes.concat([[level.width, 0]])) {
    solid.push({ x: from * TILE, y: FLOOR * TILE, w: (col - from) * TILE, h: (ROWS - FLOOR) * TILE });
    from = col + wide;
  }
  solid.push({ x: -TILE, y: -200, w: TILE, h: 300 }, { x: level.width * TILE, y: -200, w: TILE, h: 300 });
  return {
    number, level, solid,
    shelves: level.shelves.map(([c, r, w]) => ({ x: c * TILE, y: r * TILE, w: w * TILE, h: 3 })),
    fish: level.fish.map(f => Object.assign(centre(f), { got: false })),
    walkers: level.walkers.map(([c, r, a, b]) => ({ x: c * TILE, y: r * TILE + 1, from: a * TILE, to: b * TILE, way: -1, flat: false })),
    cat: newCat([2, 9]), checkpoint: [2, 9], flagged: false, hearts: HEARTS + (gear.hearts || 0), maxHearts: HEARTS + (gear.hearts || 0),
    jump: JUMP * (1 + (gear.boing || 0)), time: 0, phase: 'play',
  };
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function hurt(state, events) {
  state.hearts--;
  events.push('hurt');
  if (state.hearts <= 0) state.phase = 'over';
  else state.cat = newCat(state.checkpoint);
}

// Move on by `dt` seconds with the buttons in `keys` = { left, right, jump }. Returns what happened.
function update(state, dt, keys) {
  const events = [];
  if (state.phase !== 'play') return events;
  const cat = state.cat;
  state.time += dt;

  cat.vx = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * RUN;
  if (cat.vx) cat.face = Math.sign(cat.vx);
  // Forgiving jumps: a press just before landing, or just after walking off, still counts.
  if (keys.jump && !cat.held) cat.buffer = .12;
  cat.held = !!keys.jump;
  cat.coyote = cat.ground ? .1 : cat.coyote - dt;
  if (cat.buffer > 0 && cat.coyote > 0) {
    cat.vy = -(state.jump || JUMP);
    cat.buffer = cat.coyote = 0;
    cat.sprung = false;
    events.push('jump');
  }
  cat.buffer -= dt;
  // Let go early for a little hop.
  if (!keys.jump && !cat.sprung && cat.vy < -45) cat.vy = -45;
  cat.vy = Math.min(160, cat.vy + GRAVITY * dt);

  cat.x += cat.vx * dt;
  for (const s of state.solid) {
    if (overlap(cat, s)) cat.x = cat.vx > 0 ? s.x - cat.w : s.x + s.w;
  }
  const feet = cat.y + cat.h;
  cat.y += cat.vy * dt;
  cat.ground = false;
  for (const s of state.solid) {
    if (!overlap(cat, s)) continue;
    if (cat.vy > 0) { cat.y = s.y - cat.h; cat.ground = true; }
    else cat.y = s.y + s.h;
    cat.vy = 0;
  }
  for (const s of state.shelves) {
    if (cat.vy > 0 && feet <= s.y + .01 && overlap(cat, s)) {
      cat.y = s.y - cat.h;
      cat.vy = 0;
      cat.ground = true;
    }
  }

  for (const [c, r] of state.level.springs) {
    if (cat.vy >= 0 && overlap(cat, { x: c * TILE, y: r * TILE + 3, w: TILE, h: 5 })) {
      cat.vy = -BOING;
      cat.ground = false;
      cat.sprung = true;
      cat.coyote = 0;
      events.push('spring');
    }
  }
  for (const f of state.fish) {
    if (!f.got && overlap(cat, { x: f.x - 3, y: f.y - 3, w: 6, h: 6 })) {
      f.got = true;
      events.push('fish');
    }
  }
  const [fc, fr] = state.level.flag;
  if (!state.flagged && overlap(cat, { x: fc * TILE, y: (fr - 2) * TILE, w: TILE, h: 3 * TILE })) {
    state.flagged = true;
    state.checkpoint = state.level.flag;
    events.push('flag');
  }

  for (const w of state.walkers) {
    if (w.flat) continue;
    w.x += w.way * 14 * dt;
    if (w.x < w.from) w.way = 1;
    if (w.x > w.to) w.way = -1;
    if (!overlap(cat, { x: w.x + 1.5, y: w.y, w: 5, h: 7 })) continue;
    if (cat.vy > 0 && feet <= w.y + 3) {
      w.flat = true;
      cat.vy = -90;
      cat.sprung = true;
      events.push('stomp');
    } else {
      hurt(state, events);
      return events;
    }
  }
  if (state.level.cukes.some(([c, r]) => overlap(cat, { x: c * TILE + 2, y: r * TILE + 2, w: 4, h: 6 }))) {
    hurt(state, events);
    return events;
  }
  if (cat.y > ROWS * TILE - 4) {
    events.push('splash');
    hurt(state, events);
    return events;
  }
  const [tc, tr] = state.level.tuna;
  if (overlap(cat, { x: tc * TILE, y: tr * TILE, w: TILE, h: TILE })) {
    state.phase = 'won';
    events.push('win');
  }
  return events;
}
