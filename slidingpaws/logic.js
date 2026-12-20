// Pure game logic: no DOM access. A sliding-tile puzzle on an n x n board.
// Tiles are numbered 1..n*n-1 and 0 is the gap. The solved board is 1, 2, 3, ... then the gap last.
const solvedBoard = n => [...Array(n * n - 1).keys()].map(k => k + 1).concat(0);
const isSolved = tiles => tiles.every((v, i) => v === (i === tiles.length - 1 ? 0 : i + 1));

// If square i is in the same row or column as the gap, slide everything between them one step towards the gap.
// Returns the new board, or null when nothing can move.
function slide(tiles, n, i) {
  const gap = tiles.indexOf(0);
  if (i === gap) return null;
  const sameRow = Math.floor(i / n) === Math.floor(gap / n);
  const sameCol = i % n === gap % n;
  if (!sameRow && !sameCol) return null;
  const step = sameRow ? (i < gap ? 1 : -1) : (i < gap ? n : -n);
  const out = tiles.slice();
  for (let at = gap; at !== i; at -= step) out[at] = out[at - step];
  out[i] = 0;
  return out;
}

// Mix the board up by making random single moves from the solved board, so it can always be solved.
function shuffle(n, rand = Math.random, moves = n * n * 12) {
  let tiles = solvedBoard(n);
  let before = -1;
  for (let k = 0; k < moves || isSolved(tiles); k++) {
    const gap = tiles.indexOf(0);
    const next = [];
    if (gap % n > 0) next.push(gap - 1);
    if (gap % n < n - 1) next.push(gap + 1);
    if (gap >= n) next.push(gap - n);
    if (gap < n * (n - 1)) next.push(gap + n);
    const options = next.filter(j => j !== before);   // do not just undo the last move
    const pick = options[Math.floor(rand() * options.length)];
    before = gap;
    tiles = slide(tiles, n, pick);
  }
  return tiles;
}

// A board can be solved when the count of out-of-order pairs and the gap's row line up (the classic rule).
function isSolvable(tiles, n) {
  const list = tiles.filter(Boolean);
  let swaps = 0;
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) if (list[a] > list[b]) swaps++;
  if (n % 2) return swaps % 2 === 0;
  const rowFromBottom = n - Math.floor(tiles.indexOf(0) / n);
  return (swaps + rowFromBottom) % 2 === 1;
}

// How many tiles are in the right place (not counting the gap).
const tilesHome = tiles => tiles.filter((v, i) => v && v === i + 1).length;
