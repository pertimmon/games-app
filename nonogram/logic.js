// Pure puzzle logic: no DOM access, so it can be tested on its own.
const UNKNOWN = 0;
const FILLED = 1;
const EMPTY = 2;

// Run lengths of filled cells in a line.
function cluesFor(line) {
  const runs = [];
  let n = 0;
  for (const cell of line) {
    if (cell === FILLED) n++;
    else if (n) { runs.push(n); n = 0; }
  }
  if (n) runs.push(n);
  return runs;
}

// Everything that can be deduced about one line from its clues and known cells.
// Returns a new line, or null if no placement of the clues fits.
function solveLine(line, clues) {
  const len = line.length;
  const memo = new Map();
  const canBeFilled = new Array(len).fill(false);
  const canBeEmpty = new Array(len).fill(false);

  // Can clues[k..] be placed within cells[i..]?
  function fits(i, k) {
    if (i >= len) return k === clues.length;
    const key = i * (clues.length + 1) + k;
    if (memo.has(key)) return memo.get(key);
    let ok = false;

    // Option 1: cell i is empty.
    if (line[i] !== FILLED && fits(i + 1, k)) {
      canBeEmpty[i] = true;
      ok = true;
    }

    // Option 2: run k starts at cell i.
    if (k < clues.length) {
      const end = i + clues[k];
      let room = end <= len;
      for (let j = i; room && j < end; j++) if (line[j] === EMPTY) room = false;
      if (room && end < len && line[end] === FILLED) room = false;
      if (room && fits(end + 1, k + 1)) {
        for (let j = i; j < end; j++) canBeFilled[j] = true;
        if (end < len) canBeEmpty[end] = true;
        ok = true;
      }
    }

    memo.set(key, ok);
    return ok;
  }

  if (!fits(0, 0)) return null;
  return line.map((_, i) =>
    canBeFilled[i] && canBeEmpty[i] ? UNKNOWN : canBeFilled[i] ? FILLED : EMPTY);
}

// Solve using line-by-line deduction only (no guessing).
// A fully solved result therefore also proves the solution is unique.
function solvePuzzle(rowClues, colClues) {
  const h = rowClues.length;
  const w = colClues.length;
  const grid = Array.from({ length: h }, () => new Array(w).fill(UNKNOWN));
  let changed = true;
  let passes = 0;

  while (changed) {
    changed = false;
    passes++;
    for (let r = 0; r < h; r++) {
      const next = solveLine(grid[r], rowClues[r]);
      if (!next) return { solved: false, grid, passes };
      next.forEach((v, c) => {
        if (v !== grid[r][c]) { grid[r][c] = v; changed = true; }
      });
    }
    for (let c = 0; c < w; c++) {
      const next = solveLine(grid.map(row => row[c]), colClues[c]);
      if (!next) return { solved: false, grid, passes };
      next.forEach((v, r) => {
        if (v !== grid[r][c]) { grid[r][c] = v; changed = true; }
      });
    }
  }

  const solved = grid.every(row => row.every(v => v !== UNKNOWN));
  return { solved, grid, passes };
}

// Convert picture rows ("#" filled, "." empty) to a grid.
function parsePicture(rows) {
  return rows.map(row => [...row].map(ch => (ch === '#' ? FILLED : EMPTY)));
}

function cluesForGrid(grid) {
  return {
    rows: grid.map(cluesFor),
    cols: grid[0].map((_, c) => cluesFor(grid.map(row => row[c]))),
  };
}

function isLineSolvable(grid) {
  const { rows, cols } = cluesForGrid(grid);
  return solvePuzzle(rows, cols).solved;
}

// Random picture that is guaranteed solvable without guessing.
// Small ones are mirrored left to right so they look more like pictures.
function randomPuzzle(size, random = Math.random) {
  const mirrored = size <= 5;
  for (;;) {
    const grid = Array.from({ length: size }, () => {
      const row = Array.from({ length: size }, () => (random() < 0.58 ? FILLED : EMPTY));
      return mirrored ? row.map((_, c) => row[Math.min(c, size - 1 - c)]) : row;
    });
    // Skip nearly blank or nearly full grids, which are too easy to be fun.
    const filled = grid.flat().filter(v => v === FILLED).length / (size * size);
    if (filled >= 0.4 && filled <= 0.8 && isLineSolvable(grid)) return grid;
  }
}
