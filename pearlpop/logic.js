// Pure game logic: no DOM. The jar is 90 wide; y grows downwards.
const R = 5;
const WIDTH = 90;
const COLS = 9;
const ROW = R * Math.sqrt(3);
const LINE_ROW = 12;                 // a pearl this far down ends the game
const SHOOTER = { x: WIDTH / 2, y: 122 };
const KINDS = 6;

// Every other row is shifted over and holds one pearl fewer.
const shifted = (state, row) => (row + state.parity) % 2;
const widthOf = (state, row) => COLS - shifted(state, row);
const spot = (state, row, col) => ({ x: R + col * 2 * R + shifted(state, row) * R, y: R + row * ROW });

function neighbours(state, row, col) {
  const off = shifted(state, row);
  return [[row, col - 1], [row, col + 1], [row - 1, col - 1 + off], [row - 1, col + off],
    [row + 1, col - 1 + off], [row + 1, col + off]]
    .filter(([r, c]) => r >= 0 && c >= 0 && c < widthOf(state, r));
}
const at = (state, row, col) => (state.grid[row] && state.grid[row][col] !== undefined ? state.grid[row][col] : null);

function cells(state) {
  const found = [];
  state.grid.forEach((line, row) => line.forEach((kind, col) => { if (kind !== null) found.push([row, col, kind]); }));
  return found;
}

const colours = level => Math.min(KINDS, 3 + Math.floor((level - 1) / 2));
// Shots that pop nothing before a new row arrives.
const patience = level => Math.max(4, 7 - Math.floor((level - 1) / 3));

function randomRow(state, row, level, random) {
  const line = [];
  for (let col = 0; col < widthOf(state, row); col++) {
    // Copy a neighbour quite often, so there are clumps to aim for.
    const near = col && random() < .45 ? line[col - 1] : Math.floor(random() * Math.max(3, colours(level) - (state.calm || 0)));
    line.push(near);
  }
  return line;
}

// The next pearl is always a colour that is still in the jar.
function draw1(state, random) {
  const left = [...new Set(cells(state).map(c => c[2]))];
  return left.length ? left[Math.floor(random() * left.length)] : 0;
}

function newGame(level = 1, random = Math.random, gear = {}) {
  const state = { level, grid: [], parity: 0, misses: 0, score: 0, phase: 'play', patient: gear.patient || 0, calm: gear.calm || 0 };
  const rows = Math.min(7, 3 + Math.ceil(level / 2));
  for (let row = 0; row < rows; row++) state.grid.push(randomRow(state, row, level, random));
  state.current = draw1(state, random);
  state.next = draw1(state, random);
  return state;
}

// Follow a shot fired at `angle` (radians, pointing up is -PI/2). Returns the way it flew and where it sticks.
function trace(state, angle) {
  let { x, y } = SHOOTER;
  let dx = Math.cos(angle), dy = Math.sin(angle);
  const full = cells(state).map(([r, c]) => spot(state, r, c));
  const way = [{ x, y }];
  for (let i = 0; i < 2000 && y > R; i++) {
    x += dx; y += dy;
    if (x < R) { x = 2 * R - x; dx = -dx; }
    if (x > WIDTH - R) { x = 2 * (WIDTH - R) - x; dx = -dx; }
    way.push({ x, y });
    if (full.some(p => Math.hypot(p.x - x, p.y - y) < 2 * R * .88)) break;
  }
  // Settle into the nearest empty space that is touching something.
  let best = null;
  for (let row = 0; row <= state.grid.length; row++) {
    for (let col = 0; col < widthOf(state, row); col++) {
      if (at(state, row, col) !== null) continue;
      if (row && !neighbours(state, row, col).some(([r, c]) => at(state, r, c) !== null)) continue;
      const p = spot(state, row, col);
      const far = Math.hypot(p.x - x, p.y - y);
      if (!best || far < best.far) best = { row, col, far };
    }
  }
  return { way, row: best.row, col: best.col };
}

// Everything joined to the starting cells for which `same` holds.
function joined(state, starts, same) {
  const seen = new Set(starts.map(String));
  const list = starts.slice();
  for (let i = 0; i < list.length; i++) {
    for (const [r, c] of neighbours(state, list[i][0], list[i][1])) {
      if (!seen.has(`${r},${c}`) && at(state, r, c) !== null && same(at(state, r, c))) {
        seen.add(`${r},${c}`);
        list.push([r, c]);
      }
    }
  }
  return list;
}

// Put the current pearl at (row, col) and see what happens.
function land(state, row, col, random = Math.random) {
  const kind = state.current;
  while (state.grid.length <= row) state.grid.push(Array(widthOf(state, state.grid.length)).fill(null));
  state.grid[row][col] = kind;
  const result = { popped: [], dropped: [], pushed: false };
  const group = joined(state, [[row, col]], k => k === kind);
  const take = list => list.map(([r, c]) => {
    const pearl = Object.assign({ kind: state.grid[r][c] }, spot(state, r, c));
    state.grid[r][c] = null;
    return pearl;
  });
  if (group.length >= 3) {
    result.popped = take(group);
    // Anything no longer hanging from the top falls down.
    const top = cells(state).filter(c => c[0] === 0).map(c => [c[0], c[1]]);
    const held = new Set(joined(state, top, () => true).map(String));
    result.dropped = take(cells(state).filter(([r, c]) => !held.has(`${r},${c}`)).map(c => [c[0], c[1]]));
    state.score += result.popped.length * 10 + result.dropped.length * 20;
  } else if (++state.misses >= patience(state.level) + (state.patient || 0)) {
    state.misses = 0;
    state.parity ^= 1;
    state.grid.unshift(randomRow(state, 0, state.level, random));
    result.pushed = true;
  }
  while (state.grid.length && state.grid[state.grid.length - 1].every(k => k === null)) state.grid.pop();
  if (!state.grid.length) state.phase = 'won';
  else if (state.grid.length > LINE_ROW) state.phase = 'over';
  const left = cells(state).map(c => c[2]);
  state.current = left.includes(state.next) ? state.next : draw1(state, random);
  state.next = draw1(state, random);
  return result;
}

function swap(state) {
  [state.current, state.next] = [state.next, state.current];
}
