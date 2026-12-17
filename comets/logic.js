// Pure game logic: no DOM access. The sky is 100 wide and 120 tall.
const SKY = { w: 100, h: 120 };
const CAT_Y = 108;
const FLOOR = 98;            // cucumbers this low have reached the cat
const HEARTS = 3;

// Each wave makes a picture. They repeat, a bit faster each time round.
const SHAPES_OF_WAVES = [
  ['..#####..', '.#######.', '..#####..'],                          // cloud
  ['.##...##.', '####.####', '.#######.', '...###...', '....#....'],  // heart
  ['#...#...#', '##..#..##', '.##.#.##.', '..#####..'],              // fan
  ['.##...##.', '.##...##.', '.........', '..#####..', '.#######.'],  // paw
];

function spawnWave(state) {
  const shape = SHAPES_OF_WAVES[(state.wave - 1) % SHAPES_OF_WAVES.length];
  state.veg = shape.flatMap((line, row) =>
    [...line].flatMap((ch, col) => (ch === '#' ? [{ col, row }] : [])));
  state.t = 0;
  state.drops = [];
}

// Where a cucumber is right now: the whole swarm sways and slowly sinks.
function placeOf(state, v) {
  return {
    x: SKY.w / 2 + (v.col - 4) * 9 + Math.sin(state.t * (1 + state.wave * .1) + v.row * .5) * 11,
    y: 14 + v.row * 9 + state.t * (1.5 + state.wave * .3),
  };
}

// One cat, or two playing as a team with shared hearts and score.
function newGame(players = 1, gear = {}) {
  const starts = players === 2 ? [30, 70] : [SKY.w / 2];
  const state = { cats: starts.map(x => ({ x, cool: 0, safe: 0, triple: 0 })),
    hairballs: [], drops: [], treats: [], wave: 1, hearts: HEARTS + (gear.hearts || 0), maxHearts: HEARTS + (gear.hearts || 0),
    gap: gear.gap || .4, reach: gear.reach || 0, score: 0, over: false };
  spawnWave(state);
  return state;
}

const near = (a, b, dx, dy) => Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;

function hurt(state, cat, events) {
  if (cat.safe > 0 || state.over) return;
  state.hearts--;
  cat.safe = 2;
  state.over = state.hearts <= 0;
  events.push('ouch');
}

// inputs has one { move: -1|0|1, target: x or null, fire: bool } per cat. Returns what happened.
function update(state, dt, inputs, random = Math.random) {
  const events = [];
  if (state.over) return events;
  state.t += dt;

  state.cats.forEach((cat, i) => {
    const input = inputs[i];
    cat.cool -= dt;
    cat.safe -= dt;
    let step = input.move * 55 * dt;
    if (!input.move && input.target != null) {
      step = Math.max(-70 * dt, Math.min(70 * dt, input.target - cat.x));
    }
    cat.x = Math.min(SKY.w - 6, Math.max(6, cat.x + step));

    if (input.fire && cat.cool <= 0) {
      const spread = cat.triple > 0 ? [-16, 0, 16] : [0];
      spread.forEach(vx => state.hairballs.push({ x: cat.x, y: CAT_Y - 8, vx }));
      if (cat.triple > 0) cat.triple--;
      cat.cool = state.gap;
      events.push('throw');
    }
  });

  for (const y of state.hairballs) { y.y -= 85 * dt; y.x += y.vx * dt; }
  state.hairballs = state.hairballs.filter(y => {
    if (y.y < -3) return false;
    const i = state.veg.findIndex(v => near(placeOf(state, v), y, 4.5 + state.reach, 4.5 + state.reach));
    if (i < 0) return true;
    const at = placeOf(state, state.veg[i]);
    state.veg.splice(i, 1);
    state.score += 10;
    if (random() < .06) state.treats.push({ x: at.x, y: at.y });
    events.push({ pop: at });
    return false;
  });

  // Water drops fall from the cucumbers.
  if (state.veg.length && random() < Math.min(1.8, .55 + state.wave * .15) * (state.cats.length > 1 ? 1.4 : 1) * dt) {
    const places = state.veg.map(v => placeOf(state, v));
    let from = places[Math.floor(random() * places.length)];
    // Some drops come from whichever cucumber is most nearly over a cat.
    if (random() < .4) {
      const { x } = state.cats[Math.floor(random() * state.cats.length)];
      from = places.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    }
    state.drops.push({ x: from.x, y: from.y + 4 });
  }
  const catAt = item => state.cats.find(c => near(item, { x: c.x, y: CAT_Y }, 5.5, 6));
  for (const d of state.drops) d.y += Math.min(62, 34 + state.wave * 3) * dt;
  state.drops = state.drops.filter(d => {
    const cat = catAt(d);
    if (cat) { hurt(state, cat, events); return false; }
    return d.y < SKY.h;
  });

  for (const f of state.treats) f.y += 20 * dt;
  state.treats = state.treats.filter(f => {
    const cat = catAt(f);
    if (cat) { cat.triple = 10; events.push('treat'); return false; }
    return f.y < SKY.h;
  });

  if (state.veg.some(v => placeOf(state, v).y >= FLOOR)) {
    // Lose a heart, and the swarm goes back up to try again.
    state.cats[0].safe = 0;
    hurt(state, state.cats[0], events);
    state.t = 0;
    state.drops = [];
  }

  if (!state.veg.length && !state.over) {
    state.wave++;
    spawnWave(state);
    events.push('wave');
  }
  return events;
}
