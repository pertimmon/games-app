const SAVE_KEY = 'inkgrid.save';
const DONE_KEY = 'inkgrid.done';

const $ = id => document.getElementById(id);
const board = $('board');

let puzzle;          // { id, name, solution, clues }
let marks;           // player's grid
let history;         // stack of strokes, each a list of [r, c, previous]
let elapsed = 0;
let started = false;
Shop.init({ key: 'nonogram', icon: '⭐', title: 'Sparkle shop', upgrades: [
  { id: 'start', icon: '🌟', name: 'Head start', about: 'A new picture begins with some squares already worked out', prices: [40, 100, 200] },
  { id: 'check', icon: '🔍', name: 'Mistake finder', about: 'Wrong squares glow red', prices: [60] },
  { id: 'purse', icon: '👛', name: 'Star purse', about: 'Earn more stars for every picture', prices: [35, 100] },
] });
let solved = false;
let tool = FILLED;
let stroke = null;   // drag in progress
let cursor = [0, 0];

// Storage can be unavailable (private windows), so it is always optional.
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const completed = new Set(load(DONE_KEY) || []);

function toRows(grid) {
  return grid.map(row => row.map(v => (v === FILLED ? '#' : '.')).join(''));
}

function fillPicker() {
  const picker = $('picker');
  picker.textContent = '';
  PICTURES.forEach((p, i) => {
    const size = `${p.rows[0].length}×${p.rows.length}`;
    // Names stay hidden until solved so they don't give the picture away.
    const label = completed.has(p.id) ? `✓ ${p.name} (${size})` : `#${i + 1} (${size})`;
    picker.add(new Option(label, p.id));
  });
  picker.add(new Option('Random', 'random'));
  if (puzzle) picker.value = puzzle.id;
}

function start(id, rows, saved) {
  const index = PICTURES.findIndex(p => p.id === id);
  const solution = parsePicture(rows);
  puzzle = {
    id,
    name: index >= 0 ? PICTURES[index].name : 'Random puzzle',
    number: index + 1,
    solution,
    clues: cluesForGrid(solution),
  };
  marks = saved ? saved.marks : solution.map(row => row.map(() => UNKNOWN));
  elapsed = saved ? saved.elapsed : 0;
  started = elapsed > 0;
  history = [];
  stroke = null;
  solved = false;
  cursor = [0, 0];

  build();
  $('next').hidden = true;
  buddy('🐱');
  $('message').textContent = '';
  $('picker').value = id;
  refresh();
  // The head start fills in the easiest lines of a brand new picture.
  if (!saved) {
    for (let i = 0; i < Shop.level('start'); i++) {
      const best = nextStep();
      if (!best) break;
      const changes = [];
      for (const [r, c, v] of best.found) paint(r, c, v, changes);
    }
    refresh();
  }
}

function startPicture(id) {
  const p = PICTURES.find(p => p.id === id) || PICTURES[0];
  start(p.id, p.rows);
}

function startRandom(size) {
  start('random', toRows(randomPuzzle(size)));
}

function build() {
  const { rows, cols } = puzzle.clues;
  const h = rows.length;
  const w = cols.length;
  const spans = clue => (clue.length ? clue : [0]).map(n => `<span>${n}</span>`).join('');

  let html = '<thead><tr><th></th>';
  html += cols.map((clue, c) => `<th data-col="${c}">${spans(clue)}</th>`).join('');
  html += '</tr></thead><tbody>';
  for (let r = 0; r < h; r++) {
    html += `<tr><th data-row="${r}">${spans(rows[r])}</th>`;
    for (let c = 0; c < w; c++) {
      const edges = [
        c % 5 === 0 && 'left', r % 5 === 0 && 'top',
        c === w - 1 && 'right', r === h - 1 && 'bottom',
      ].filter(Boolean).join(' ');
      html += `<td style="--hue:${(200 + (r + c) * 150 / (w + h)) % 360}" class="${edges}" data-r="${r}" data-c="${c}"></td>`;
    }
    html += '</tr>';
  }
  board.innerHTML = html + '</tbody>';
  board.classList.toggle('big', w > 10);
  board.classList.remove('solved');
}

const cellAt = (r, c) => board.tBodies[0].rows[r].cells[c + 1];
const sameRuns = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);

function refresh() {
  marks.forEach((row, r) => row.forEach((v, c) => {
    const td = cellAt(r, c);
    td.classList.toggle('filled', v === FILLED);
    td.classList.toggle('crossed', v === EMPTY);
    td.classList.toggle('oops', Shop.level('check') > 0 && v !== UNKNOWN && v !== puzzle.solution[r][c]);
  }));

  const now = cluesForGrid(marks);
  let all = true;
  for (const [kind, attr] of [['rows', 'row'], ['cols', 'col']]) {
    puzzle.clues[kind].forEach((clue, i) => {
      const done = sameRuns(clue, now[kind][i]);
      const th = board.querySelector(`th[data-${attr}="${i}"]`);
      // Celebrate a line the moment the player completes it.
      if (done && history.length && !th.classList.contains('done')) { sparkle(th, 14, 45); buddy('😸'); sound('chime'); }
      th.classList.toggle('done', done);
      all = all && done;
    });
  }

  if (all && !solved) win();
  $('undo').disabled = solved || !history.length;
  $('hint').disabled = solved;
  showStatus();
  save();
}

function win() {
  solved = true;
  stroke = null;
  board.classList.add('solved');
  board.querySelectorAll('.cursor').forEach(td => td.classList.remove('cursor'));
  if (puzzle.id !== 'random') {
    completed.add(puzzle.id);
    store(DONE_KEY, [...completed]);
    fillPicker();
  }
  confetti();
  const size = puzzle.clues.rows.length;
  const prize = Shop.earn(size * (1 + .5 * Shop.level('purse')));
  $('next').hidden = false;
  buddy('😻');
  const what = puzzle.id === 'random' ? 'Purr-fect!' : `Purr-fect! You found the ${puzzle.name.toLowerCase()}!`;
  $('message').textContent = `🎉 ${what} 🌟 Time: ${formatTime(elapsed)}  +${prize} ⭐`;
}

function formatTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function showStatus() {
  const { rows, cols } = puzzle.clues;
  const known = puzzle.id === 'random' || solved || completed.has(puzzle.id);
  const name = known ? puzzle.name : `Puzzle #${puzzle.number}`;
  $('title').textContent = `${name} · ${cols.length}×${rows.length}`;
  $('timer').textContent = formatTime(elapsed);
}

function save() {
  store(SAVE_KEY, solved
    ? null
    : { id: puzzle.id, rows: toRows(puzzle.solution), marks, elapsed });
}

// Set one cell as part of the current stroke, remembering it for undo.
function paint(r, c, value, changes) {
  if (marks[r][c] === value) return;
  changes.push([r, c, marks[r][c]]);
  marks[r][c] = value;
  started = true;
  if (value === FILLED) { sparkle(cellAt(r, c)); sound('pop'); }
  else sound('tap');
}

function beginStroke(r, c, wanted) {
  if (solved) return;
  // Clicking a cell that already has this mark erases instead.
  const value = marks[r][c] === wanted ? UNKNOWN : wanted;
  stroke = { r, c, from: marks[r][c], value, axis: null, changes: [] };
  history.push(stroke.changes);
  $('message').textContent = '';
  paint(r, c, value, stroke.changes);
  refresh();
}

function extendStroke(r, c) {
  if (!stroke) return;
  if (!stroke.axis) {
    if (r === stroke.r && c === stroke.c) return;
    stroke.axis = Math.abs(c - stroke.c) >= Math.abs(r - stroke.r) ? 'row' : 'col';
  }
  // Lock to one line so a wobbly drag doesn't spill into neighbours.
  if (stroke.axis === 'row') r = stroke.r; else c = stroke.c;

  const steps = Math.max(Math.abs(r - stroke.r), Math.abs(c - stroke.c));
  for (let i = 1; i <= steps; i++) {
    const rr = stroke.r + Math.sign(r - stroke.r) * i;
    const cc = stroke.c + Math.sign(c - stroke.c) * i;
    // Only overwrite cells matching the starting one, to protect other marks.
    if (marks[rr][cc] === stroke.from) paint(rr, cc, stroke.value, stroke.changes);
  }
  refresh();
}

function endStroke() {
  if (stroke && !stroke.changes.length) history.pop();
  stroke = null;
}

function undo() {
  if (solved) return;
  endStroke();
  const changes = history.pop();
  if (!changes) return;
  for (const [r, c, previous] of changes) marks[r][c] = previous;
  $('message').textContent = '';
  refresh();
}

function flash(cells) {
  for (const [r, c] of cells) {
    const td = cellAt(r, c);
    td.classList.remove('flash');
    void td.offsetWidth; // restart the animation
    td.classList.add('flash');
  }
}

// Choose the line that reveals the most squares. Returns null if nothing can be worked out.
function nextStep() {
  // Choose the line that reveals the most squares.
  const { rows, cols } = puzzle.clues;
  let best = null;
  const consider = (label, line, clue, coords) => {
    const next = solveLine(line, clue);
    const found = next
      .map((v, i) => [...coords(i), v])
      .filter((_, i) => line[i] === UNKNOWN && next[i] !== UNKNOWN);
    if (found.length && (!best || found.length > best.found.length)) best = { label, found };
  };
  rows.forEach((clue, r) => consider(`row ${r + 1}`, marks[r], clue, i => [r, i]));
  cols.forEach((clue, c) => consider(`column ${c + 1}`, marks.map(row => row[c]), clue, i => [i, c]));
  return best;

}

// Point out mistakes first; otherwise make the next logical deduction.
function hint() {
  if (solved) return;
  endStroke();

  const wrong = [];
  marks.forEach((row, r) => row.forEach((v, c) => {
    if (v !== UNKNOWN && v !== puzzle.solution[r][c]) wrong.push([r, c]);
  }));
  if (wrong.length) {
    const changes = wrong.map(([r, c]) => [r, c, marks[r][c]]);
    for (const [r, c] of wrong) marks[r][c] = UNKNOWN;
    history.push(changes);
    refresh();
    flash(wrong);
    $('message').textContent =
      `Cleared ${wrong.length} mistaken square${wrong.length > 1 ? 's' : ''}.`;
    return;
  }

  const best = nextStep();
  if (!best) return;

  const changes = [];
  for (const [r, c, v] of best.found) paint(r, c, v, changes);
  history.push(changes);
  refresh();
  flash(best.found);
  if (!solved) $('message').textContent = `Look at ${best.label}.`;
}

function setTool(value) {
  tool = value;
  for (const b of $('tools').children) {
    b.setAttribute('aria-pressed', Number(b.dataset.tool) === value);
  }
}

function moveCursor(r, c) {
  const h = marks.length;
  const w = marks[0].length;
  cellAt(...cursor).classList.remove('cursor');
  cursor = [(r + h) % h, (c + w) % w];
  cellAt(...cursor).classList.add('cursor');
  highlight(...cursor);
}

function highlight(r, c) {
  board.querySelectorAll('th.active').forEach(th => th.classList.remove('active'));
  if (r === undefined) return;
  board.querySelector(`th[data-row="${r}"]`).classList.add('active');
  board.querySelector(`th[data-col="${c}"]`).classList.add('active');
}

const cellFromPoint = e => {
  const under = document.elementFromPoint(e.clientX, e.clientY);
  return under && under.closest('#board td');
};

board.addEventListener('pointerdown', e => {
  const td = e.target.closest('td');
  if (!td || (e.button !== 0 && e.button !== 2)) return;
  e.preventDefault();
  // Touch pointers are captured by default; release so we can track the finger.
  if (td.hasPointerCapture(e.pointerId)) td.releasePointerCapture(e.pointerId);
  endStroke();
  beginStroke(+td.dataset.r, +td.dataset.c, e.button === 2 ? EMPTY : tool);
});
document.addEventListener('pointermove', e => {
  const td = cellFromPoint(e);
  if (!td) return;
  highlight(+td.dataset.r, +td.dataset.c);
  if (stroke) extendStroke(+td.dataset.r, +td.dataset.c);
});
document.addEventListener('pointerup', endStroke);
document.addEventListener('pointercancel', endStroke);
board.addEventListener('pointerleave', () => highlight());
board.addEventListener('contextmenu', e => e.preventDefault());

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  const key = e.key.toLowerCase();
  const moves = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] };
  if (key === 'z') { e.preventDefault(); undo(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || solved) return;

  if (moves[key]) {
    e.preventDefault();
    const onBoard = cellAt(...cursor).classList.contains('cursor');
    const [dr, dc] = onBoard ? moves[key] : [0, 0];
    moveCursor(cursor[0] + dr, cursor[1] + dc);
  } else if ((key === ' ' && e.target.tagName !== 'BUTTON') || key === 'x') {
    e.preventDefault();
    moveCursor(...cursor);
    beginStroke(...cursor, key === 'x' ? EMPTY : FILLED);
    endStroke();
  }
});

$('tools').addEventListener('click', e => {
  if (e.target.dataset.tool) setTool(Number(e.target.dataset.tool));
});
$('picker').addEventListener('change', e => {
  if (e.target.value === 'random') startRandom(10);
  else startPicture(e.target.value);
  e.target.blur();
});
document.querySelectorAll('[data-random]').forEach(b =>
  b.addEventListener('click', () => startRandom(Number(b.dataset.random))));
// Stay on the same size: the next unsolved picture, then endless random ones.
$('next').addEventListener('click', () => {
  const size = puzzle.solution.length;
  const unsolved = puzzle.id !== 'random' &&
    PICTURES.find(p => p.rows.length === size && !completed.has(p.id));
  if (unsolved) startPicture(unsolved.id);
  else startRandom(size);
});
$('undo').addEventListener('click', undo);
$('hint').addEventListener('click', hint);
$('restart').addEventListener('click', () => start(puzzle.id, toRows(puzzle.solution)));

setInterval(() => {
  if (!started || solved || document.hidden) return;
  elapsed++;
  showStatus();
  save();
}, 1000);

fillPicker();
const saved = load(SAVE_KEY);
if (saved) start(saved.id, saved.rows, saved);
else startPicture(PICTURES[0].id);
