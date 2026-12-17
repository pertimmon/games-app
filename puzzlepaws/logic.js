// Pure puzzle makers: no DOM. `hard` goes from 1 to 5.
const KINDS = ['slide', 'odd', 'pattern', 'count', 'maze', 'lamps', 'pairs', 'sums'];
const PICTURES = ['🍓', '🐱', '⭐', '🐟', '🍪', '🎈', '🌸', '🐭', '🍰', '🧶'];
const LOOKALIKES = [['😺', '😸'], ['😿', '😹'], ['🍓', '🍒'], ['🐱', '🐯'], ['🌸', '🌺'], ['🐰', '🐭'], ['🍪', '🍩']];

const between = (low, high, random) => low + Math.floor(random() * (high - low + 1));
const any = (list, random) => list[Math.floor(random() * list.length)];
function shuffle(list, random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// The right number among three near ones.
function choices(answer, random) {
  const near = shuffle([-3, -2, -1, 1, 2, 3].map(d => answer + d).filter(n => n > 0), random);
  return shuffle([answer].concat(near.slice(0, 3)), random);
}

// ---- sliding tiles: 0 is the gap ----
const beside = (a, b, side) => Math.abs(a % side - b % side) + Math.abs(Math.floor(a / side) - Math.floor(b / side)) === 1;
function slide(tiles, i) {
  const gap = tiles.indexOf(0);
  if (!beside(i, gap, 3)) return false;
  [tiles[gap], tiles[i]] = [tiles[i], tiles[gap]];
  return true;
}
const slid = tiles => tiles.every((t, i) => t === (i + 1) % 9);

// ---- lamps: tapping one flips it and its neighbours ----
function flipLamp(lamps, i) {
  lamps.forEach((on, j) => { if (j === i || beside(i, j, 3)) lamps[j] = !lamps[j]; });
}

// ---- mazes: open[i] lists the squares reachable from square i ----
function makeMaze(side, random) {
  const open = Array.from({ length: side * side }, () => []);
  const seen = new Set([0]);
  const trail = [0];
  while (trail.length) {
    const here = trail[trail.length - 1];
    const next = shuffle([here - 1, here + 1, here - side, here + side], random)
      .find(n => n >= 0 && n < side * side && !seen.has(n) && beside(here, n, side));
    if (next === undefined) { trail.pop(); continue; }
    open[here].push(next);
    open[next].push(here);
    seen.add(next);
    trail.push(next);
  }
  return open;
}

const MAKERS = {
  slide(hard, random) {
    const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    let last = -1;
    for (let n = 0; n < 4 + hard * 5 || slid(tiles); n++) {
      const gap = tiles.indexOf(0);
      const i = any(tiles.map((_, j) => j).filter(j => j !== last && beside(j, gap, 3)), random);
      slide(tiles, i);
      last = gap;
    }
    return { tiles };
  },
  odd(hard, random) {
    const pair = shuffle(any(LOOKALIKES, random), random);
    const side = Math.min(7, 2 + hard);
    return { side, common: pair[0], odd: pair[1], at: between(0, side * side - 1, random) };
  },
  pattern(hard, random) {
    const shapes = hard < 2 ? ['AB'] : hard < 4 ? ['AAB', 'ABB', 'ABC'] : ['AABC', 'ABCB', 'ABCD', 'AABB'];
    const shape = any(shapes, random);
    const set = shuffle(PICTURES, random);
    const at = i => set['ABCD'.indexOf(shape[i % shape.length])];
    const length = shape.length * 2 + between(0, shape.length - 1, random);
    const row = Array.from({ length }, (_, i) => at(i));
    return { row, answer: at(length), options: shuffle(set.slice(0, 4), random) };
  },
  count(hard, random) {
    const set = shuffle(PICTURES, random).slice(0, 3);
    const answer = between(2 + hard, 4 + hard * 2, random);
    let pile = Array(answer).fill(set[0]);
    for (let i = 0; i < 4 + hard * 3; i++) pile.push(set[between(1, 2, random)]);
    return { pile: shuffle(pile, random), find: set[0], answer, options: choices(answer, random) };
  },
  maze(hard, random) {
    const side = Math.min(9, 3 + hard);
    return { side, open: makeMaze(side, random), at: 0, goal: side * side - 1 };
  },
  lamps(hard, random) {
    const lamps = Array(9).fill(false);
    const taps = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], random).slice(0, Math.min(5, hard));
    taps.forEach(i => flipLamp(lamps, i));
    return { lamps };
  },
  pairs(hard, random) {
    const set = shuffle(PICTURES, random).slice(0, Math.min(8, 2 + hard));
    return { cards: shuffle(set.concat(set), random), found: [] };
  },
  sums(hard, random) {
    const set = shuffle(['🍓', '🍪', '🍰', '🐟'], random);
    const a = between(1, 3 + hard, random), b = between(1, 3 + hard, random), c = between(1, 3 + hard, random);
    const lines = [`${set[0]} + ${set[0]} = ${a * 2}`, `${set[0]} + ${set[1]} = ${a + b}`];
    if (hard > 2) lines.push(`${set[1]} + ${set[2]} = ${b + c}`);
    const answer = hard > 2 ? c : b;
    return { lines, find: set[hard > 2 ? 2 : 1], answer, options: choices(answer, random) };
  },
};

const makePuzzle = (kind, hard, random = Math.random) => Object.assign({ kind, hard }, MAKERS[kind](hard, random));
const hardness = solved => Math.min(5, 1 + Math.floor(solved / 5));

// Every kind turns up once before any comes round again, and never twice running.
function nextKind(bag, last, random = Math.random) {
  if (!bag.length) {
    bag.push(...shuffle(KINDS, random));
    if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
  }
  return bag.pop();
}
