// Pure game logic: no DOM access. A 6x6 sudoku with boxes 3 wide and 2 tall.
// Squares are numbered 0..35, and a grid is an array of 36 numbers (0 = empty, 1..6 = a cat).
const SIZE = 6;
const BOX_W = 3;
const BOX_H = 2;
const CELLS = SIZE * SIZE;

const rowOf = i => Math.floor(i / SIZE);
const colOf = i => i % SIZE;
const boxOf = i => Math.floor(rowOf(i) / BOX_H) * (SIZE / BOX_W) + Math.floor(colOf(i) / BOX_W);

// Every square that shares a row, column or box with square i.
const PEERS = [];
for (let i = 0; i < CELLS; i++) {
  PEERS.push([]);
  for (let j = 0; j < CELLS; j++) {
    if (j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))) PEERS[i].push(j);
  }
}

function shuffled(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

// Which cats could go in square i without clashing with a neighbour?
function candidates(grid, i) {
  const used = {};
  for (const j of PEERS[i]) used[grid[j]] = true;
  const out = [];
  for (let n = 1; n <= SIZE; n++) if (!used[n]) out.push(n);
  return out;
}

// Count solutions, stopping once `limit` have been found. Always fills the most constrained square first.
function countSolutions(grid, limit = 2) {
  let best = -1;
  let options = null;
  for (let i = 0; i < CELLS; i++) {
    if (grid[i]) continue;
    const c = candidates(grid, i);
    if (!c.length) return 0;
    if (!options || c.length < options.length) { best = i; options = c; }
  }
  if (best < 0) return 1;
  let total = 0;
  for (const n of options) {
    grid[best] = n;
    total += countSolutions(grid, limit - total);
    grid[best] = 0;
    if (total >= limit) break;
  }
  return total;
}

function makeSolved() {
  const grid = new Array(CELLS).fill(0);
  const fill = i => {
    if (i === CELLS) return true;
    for (const n of shuffled(candidates(grid, i))) {
      grid[i] = n;
      if (fill(i + 1)) return true;
    }
    grid[i] = 0;
    return false;
  };
  fill(0);
  return grid;
}

// Take cats away one at a time, keeping the puzzle to exactly one answer, until `clues` are left.
function makePuzzle(clues) {
  const solution = makeSolved();
  const puzzle = solution.slice();
  let left = CELLS;
  for (const i of shuffled([...Array(CELLS).keys()])) {
    if (left <= clues) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle.slice(), 2) === 1) left--;
    else puzzle[i] = keep;
  }
  return { puzzle, solution };
}

// Squares holding a cat that also appears in a row, column or box with it.
function clashes(grid) {
  const bad = new Set();
  for (let i = 0; i < CELLS; i++) {
    if (grid[i] && PEERS[i].some(j => grid[j] === grid[i])) bad.add(i);
  }
  return bad;
}

const isComplete = grid => grid.every(Boolean) && clashes(grid).size === 0;
