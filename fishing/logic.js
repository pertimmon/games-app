// Pure game logic: no DOM access. The pond is 100 wide; depth counts down from the surface.
const POND_W = 100;
const FISH = [
  { id: 'sprat', name: 'Silver sprat', colour: '#cfe3ff', size: 3.5, value: 3, from: 10, to: 110 },
  { id: 'perch', name: 'Peach perch', colour: '#ff9f6b', size: 4.5, value: 6, from: 35, to: 160 },
  { id: 'puffer', name: 'Bubble puffer', colour: '#ffe066', size: 5, value: 11, from: 80, to: 220 },
  { id: 'eel', name: 'Ribbon eel', colour: '#7dffa0', size: 6, value: 18, from: 130, to: 300 },
  { id: 'starfin', name: 'Starfin', colour: '#c89bff', size: 5.5, value: 30, from: 200, to: 330 },
  { id: 'koi', name: 'Moon koi', colour: '#ffffff', size: 6.5, value: 60, from: 260, to: 330 },
];
const MAX_LEVEL = 6;
const lineLength = save => 90 + save.line * 40;
const basketSize = save => 3 + save.basket;
const upgradeCost = (save, kind) =>
  Math.round((kind === 'line' ? 30 : 25) * 1.7 ** save[kind]);

const newSave = () => ({ coins: 0, line: 0, basket: 0, caught: [] });

function buy(save, kind) {
  const cost = upgradeCost(save, kind);
  if (save[kind] >= MAX_LEVEL || save.coins < cost) return false;
  save.coins -= cost;
  save[kind]++;
  return true;
}

// A fresh pond for one cast.
function newCast(save, random = Math.random) {
  const length = lineLength(save);
  const fish = [];
  for (const kind of FISH) {
    const top = kind.from, bottom = Math.min(kind.to, length);
    if (bottom <= top) continue;
    const count = kind.id === 'koi' ? 2 : Math.ceil((bottom - top) / 14);
    for (let i = 0; i < count; i++) {
      fish.push({ kind, x: random() * POND_W, d: top + random() * (bottom - top),
        vx: (random() < .5 ? -1 : 1) * (6 + random() * 10) });
    }
  }
  const junk = [];
  for (let d = 45; d < length - 10; d += 28) {
    junk.push({ x: 8 + random() * 84, d: d + random() * 14 });
  }
  const reachable = [...new Set(fish.map(f => f.kind))];
  return { phase: 'down', x: POND_W / 2, depth: 0, length, room: basketSize(save), fish, junk,
    catch: [], wish: reachable[Math.floor(random() * reachable.length)], snagged: false };
}

const touching = (cast, thing, reach) =>
  Math.abs(thing.x - cast.x) < reach && Math.abs(thing.d - cast.depth) < reach;

// Move on by `dt` seconds with the hook heading for `targetX`. Returns what happened.
function update(cast, dt, targetX) {
  const events = [];
  if (cast.phase === 'done') return events;
  const step = 90 * dt;
  cast.x += Math.max(-step, Math.min(step, targetX - cast.x));
  cast.x = Math.max(3, Math.min(POND_W - 3, cast.x));

  for (const f of cast.fish) f.x = (f.x + f.vx * dt + POND_W) % POND_W;

  if (cast.phase === 'down') {
    cast.depth = Math.min(cast.length, cast.depth + 55 * dt);
    // Old boots snag the line, so it has to come up early.
    cast.snagged = cast.junk.some(j => touching(cast, j, 5));
    if (cast.snagged || cast.depth >= cast.length) {
      cast.phase = 'up';
      events.push(cast.snagged ? 'snag' : 'bottom');
    }
  } else {
    cast.depth = Math.max(0, cast.depth - 45 * dt);
    cast.fish = cast.fish.filter(f => {
      if (cast.catch.length >= cast.room || !touching(cast, f, f.kind.size)) return true;
      cast.catch.push(f.kind);
      events.push('fish');
      return false;
    });
    if (cast.depth === 0) { cast.phase = 'done'; events.push('landed'); }
  }
  return events;
}

// Sell the catch. The kind the cat was wishing for is worth double.
function sell(save, cast) {
  const coins = cast.catch.reduce((sum, f) => sum + f.value * (f === cast.wish ? 2 : 1), 0);
  save.coins += coins;
  for (const f of cast.catch) if (!save.caught.includes(f.id)) save.caught.push(f.id);
  return coins;
}
