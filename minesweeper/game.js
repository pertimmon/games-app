const LEVELS = {
  easy: { size: 6, cats: 5 },
  medium: { size: 9, cats: 10 },
  hard: { size: 12, cats: 24 },
};

const $ = id => document.getElementById(id);
const grid = $('field');

let level = 'easy';
let field;      // null until the first tap
Shop.init({ key: 'minesweeper', icon: '🐾', title: 'Paw shop', upgrades: [
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start each game with another heart', prices: [30, 90] },
  { id: 'lucky', icon: '🍀', name: 'Lucky paw', about: 'Sometimes a woken cat goes straight back to sleep (no heart lost)', prices: [40, 120] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more coins for winning', prices: [35, 100] },
] });
const LUCK = [0, .25, .45];
let opened, flags, woken, hearts, over, seconds;
let flagging = false;

const size = () => LEVELS[level].size;

function newGame(next = level) {
  level = next;
  field = null;
  opened = new Set();
  flags = new Set();
  woken = new Set();
  hearts = 3 + Shop.level('heart');
  over = false;
  seconds = 0;

  grid.style.setProperty('--cols', size());
  grid.textContent = '';
  for (let i = 0; i < size() * size(); i++) {
    const b = document.createElement('button');
    b.dataset.i = i;
    b.style.setProperty('--hue', 200 + (i % size() + Math.floor(i / size())) * 75 / size());
    grid.append(b);
  }
  for (const b of $('levels').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', b.dataset.level === level);
  }
  $('message').textContent = 'Shh! Tap any square to start.';
  buddy('🐱');
  draw();
}

function draw() {
  [...grid.children].forEach((b, i) => {
    let text = '';
    let kind = '';
    let label = 'hidden';
    if (opened.has(i)) {
      const n = countNear(field, i);
      text = n || '';
      kind = `open n${n}`;
      label = `${n} cats nearby`;
    } else if (woken.has(i)) {
      text = '🙀'; kind = 'woken'; label = 'woken cat';
    } else if (over && field.cats.has(i)) {
      text = '😴'; kind = 'found'; label = 'sleeping cat';
    } else if (flags.has(i)) {
      text = '🐾'; label = 'paw marker';
    }
    b.textContent = text;
    b.className = kind;
    b.setAttribute('aria-label',
      `Row ${Math.floor(i / size()) + 1}, column ${i % size() + 1}: ${label}`);
  });
  $('left').textContent = `😴 ${LEVELS[level].cats - flags.size - woken.size}`;
  $('hearts').textContent = '💖'.repeat(hearts) + '🖤'.repeat(Math.max(0, 3 + Shop.level('heart') - hearts));
  $('timer').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  $('hint').disabled = over || !field;
}

// Open one hidden square. Returns false if a cat woke up.
function reveal(i) {
  if (over || opened.has(i) || flags.has(i) || woken.has(i)) return true;
  if (field.cats.has(i)) {
    woken.add(i);
    if (Math.random() < LUCK[Shop.level('lucky')]) { sound('chime'); $('message').textContent = '🍀 Lucky! The cat purred back to sleep.'; }
    else hearts--;
    sound('meow');
    return false;
  }
  const before = new Set(opened);
  openFrom(field, i, opened);
  sound('pop');
  for (const j of opened) {
    flags.delete(j);
    if (!before.has(j)) sparkle(grid.children[j], 2, 20);
  }
  return true;
}

function finish(awake) {
  if (over) return;
  if (hearts === 0) {
    over = true;
    buddy('🙀');
    sound('lose');
    Shop.earn(opened.size / 6);
    $('message').textContent = 'The cats are all awake! Want to try again?';
  } else if (opened.size === size() * size() - field.cats.size) {
    over = true;
    confetti();
    const prize = Shop.earn(LEVELS[level].cats * 2 * (1 + .5 * Shop.level('purse')));
    buddy('😻');
    $('message').textContent = `🎉 Purr-fect! You let the cats sleep! 🌟 +${prize} paws`;
  } else if (awake) {
    buddy('🙀');
    $('message').textContent = 'Meow! You woke a cat. Be careful!';
  } else {
    buddy('😺');
    $('message').textContent = '';
  }
}

function toggleFlag(i) {
  if (over || !field || opened.has(i) || woken.has(i)) return;
  if (!flags.delete(i)) flags.add(i);
  sound('clink');
  draw();
}

function press(i) {
  if (over) return;
  if (!field) field = makeField(size(), size(), LEVELS[level].cats, i);

  let targets = [i];
  if (opened.has(i)) {
    // Tapping a number whose cats are all marked opens the squares around it.
    const near = neighbours(i, size(), size());
    const marked = near.filter(j => flags.has(j) || woken.has(j)).length;
    if (marked !== countNear(field, i)) return;
    targets = near;
  } else if (flagging) {
    return toggleFlag(i);
  } else if (flags.has(i) || woken.has(i)) {
    return;
  }

  let awake = false;
  for (const j of targets) if (hearts > 0 && !reveal(j)) awake = true;
  finish(awake);
  draw();
}

// Open one square that can be proved safe.
function hint() {
  if (over || !field) return;
  const wrong = [...flags].find(i => !field.cats.has(i));
  if (wrong !== undefined) {
    flags.delete(wrong);
    $('message').textContent = 'That paw was in the wrong spot, so I took it away.';
    sparkle(grid.children[wrong], 10);
    sound('chime');
    return draw();
  }
  const known = new Set(woken);
  for (;;) {
    const { safe, cats } = deduce(field, opened, known);
    const next = [...safe][0];
    if (next !== undefined) {
      flags.delete(next);
      reveal(next);
      finish(false);
      draw();
      sparkle(grid.children[next], 14, 45);
      return;
    }
    if (!cats.size) return;
    cats.forEach(i => known.add(i));
  }
}

grid.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) press(+b.dataset.i);
});
grid.addEventListener('contextmenu', e => {
  e.preventDefault();
  const b = e.target.closest('button');
  if (b) toggleFlag(+b.dataset.i);
});
document.addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('#field button');
  if (!b || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = +b.dataset.i;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size(), ArrowDown: size() }[e.key];
  if (step) {
    e.preventDefault();
    const next = grid.children[i + step];
    if (next) next.focus();
  } else if (e.key.toLowerCase() === 'f') {
    toggleFlag(i);
  }
});

$('levels').addEventListener('click', e => {
  if (e.target.dataset.level) newGame(e.target.dataset.level);
});
$('paw').addEventListener('click', () => {
  flagging = !flagging;
  $('paw').setAttribute('aria-pressed', flagging);
});
$('hint').addEventListener('click', hint);
$('restart').addEventListener('click', () => newGame());

setInterval(() => {
  if (!field || over || document.hidden) return;
  seconds++;
  draw();
}, 1000);

newGame();
