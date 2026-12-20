const CATS = ['😺', '😸', '😻', '😼', '🙀', '😽'];
const LEVELS = { easy: 22, medium: 17, hard: 13 };

const $ = id => document.getElementById(id);
const board = $('board');

Shop.init({ key: 'catsudoku', icon: '🐾', title: 'Paw shop', upgrades: [
  { id: 'hints', icon: '💡', name: 'Extra hints', about: 'Start each game with more hints', prices: [25, 70, 150] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more paws for solving puzzles', prices: [35, 100] },
] });

let level = 'easy';
let puzzle, solution, grid, picked, over, seconds, hints, used;

function newGame(next = level) {
  level = next;
  ({ puzzle, solution } = makePuzzle(LEVELS[level]));
  grid = puzzle.slice();
  picked = grid.findIndex(v => !v);
  over = false;
  seconds = 0;
  hints = 2 + Shop.level('hints') * 2;
  used = 0;

  board.textContent = '';
  board.className = '';
  for (let i = 0; i < CELLS; i++) {
    const b = document.createElement('button');
    b.dataset.i = i;
    b.setAttribute('role', 'gridcell');
    // Skip the thin spacer tracks that separate the boxes.
    b.style.gridColumn = colOf(i) + 1 + Math.floor(colOf(i) / BOX_W);
    b.style.gridRow = rowOf(i) + 1 + Math.floor(rowOf(i) / BOX_H);
    board.append(b);
  }
  if (!$('pad').children.length) {
    CATS.forEach((face, n) => {
      const b = document.createElement('button');
      b.textContent = face;
      b.dataset.n = n + 1;
      b.setAttribute('aria-label', 'Cat ' + (n + 1));
      $('pad').append(b);
    });
  }
  for (const b of $('levels').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', b.dataset.level === level);
  }
  $('message').textContent = 'Tap a square, then pick a cat.';
  buddy('🐱');
  draw();
}

function draw() {
  const bad = clashes(grid);
  const current = picked >= 0 ? grid[picked] : 0;
  [...board.children].forEach((b, i) => {
    const kinds = [];
    if (puzzle[i]) kinds.push('given');
    if (bad.has(i)) kinds.push('clash');
    if (i === picked && !over) kinds.push('picked');
    if (current && grid[i] === current && i !== picked) kinds.push('same');
    b.className = kinds.join(' ');
    b.textContent = grid[i] ? CATS[grid[i] - 1] : '';
    b.setAttribute('aria-label', `Row ${rowOf(i) + 1}, column ${colOf(i) + 1}: ` +
      (grid[i] ? `cat ${grid[i]}${puzzle[i] ? ', given' : ''}` : 'empty'));
  });
  for (const b of $('pad').children) {
    b.classList.toggle('done', grid.filter(v => v === +b.dataset.n).length === SIZE);
    b.disabled = over;
  }
  $('left').textContent = `🔲 ${grid.filter(v => !v).length}`;
  $('hints').textContent = '💡'.repeat(hints) || '💡 0';
  $('timer').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  $('hint').disabled = over || hints === 0;
  $('erase').disabled = over;
}

function checkWin() {
  if (over || !isComplete(grid)) return;
  over = true;
  board.classList.add('solved');
  confetti();
  const base = { easy: 6, medium: 10, hard: 16 }[level];
  const bonus = Math.max(0, 3 - used);
  const prize = Shop.earn((base + bonus * 2) * (1 + .5 * Shop.level('purse')));
  buddy('😻');
  $('message').textContent = `🎉 Purr-fect! Every cat has its spot! 🌟 +${prize} paws`;
}

function place(n) {
  if (over || picked < 0 || puzzle[picked]) {
    if (picked >= 0 && puzzle[picked]) $('message').textContent = 'That cat was already there. Pick an empty square.';
    return;
  }
  grid[picked] = n;
  if (n) sound('pop');
  if (n && PEERS[picked].some(j => grid[j] === n)) {
    $('message').textContent = 'Hmm, that cat is already in this row, column or box.';
    buddy('🙀');
  } else {
    $('message').textContent = '';
    buddy('😺');
  }
  draw();
  checkWin();
}

function hint() {
  if (over || hints === 0) return;
  // Prefer the chosen square if it is empty or wrong; otherwise the first empty square.
  let i = picked;
  if (i < 0 || puzzle[i] || grid[i] === solution[i]) i = grid.findIndex((v, k) => v !== solution[k]);
  if (i < 0) return;
  grid[i] = solution[i];
  puzzle[i] = solution[i];
  picked = i;
  hints--;
  used++;
  sound('chime');
  draw();
  sparkle(board.children[i], 14, 45);
  $('message').textContent = '💡 Here is one cat for you!';
  checkWin();
}

board.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || over) return;
  picked = +b.dataset.i;
  draw();
});
$('pad').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) place(+b.dataset.n);
});
$('erase').addEventListener('click', () => place(0));
$('hint').addEventListener('click', hint);
$('restart').addEventListener('click', () => newGame());
$('levels').addEventListener('click', e => {
  if (e.target.dataset.level) newGame(e.target.dataset.level);
});

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || over) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE }[e.key];
  if (step) {
    e.preventDefault();
    const next = (picked < 0 ? 0 : picked) + step;
    if (next >= 0 && next < CELLS && !(Math.abs(step) === 1 && rowOf(next) !== rowOf(picked))) picked = next;
    draw();
    if (board.children[picked]) board.children[picked].focus();
  } else if (/^[1-6]$/.test(e.key)) {
    place(+e.key);
  } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
    place(0);
  }
});

setInterval(() => {
  if (over || document.hidden) return;
  seconds++;
  draw();
}, 1000);

newGame();
