const $ = id => document.getElementById(id);
const SAVE_KEY = 'puzzlepaws.solved';

Shop.init({ key: 'puzzlepaws', icon: '🧩', title: 'Puzzle shop', upgrades: [
  { id: 'easy', icon: '🍬', name: 'Gentle puzzles', about: 'Puzzles are a little easier', prices: [50, 140] },
  { id: 'memory', icon: '🐘', name: 'Elephant memory', about: 'Cards in the pairs game stay turned over longer', prices: [30, 80] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more coins for every puzzle', prices: [35, 100] },
] });
let solved = 0;
try { solved = Number(localStorage.getItem(SAVE_KEY)) || 0; } catch {}
const bag = [];
let puzzle = null, done = false, turned = [], waiting = null;
const say = text => { $('message').textContent = text; };

const ASK = {
  slide: () => 'Slide the tiles into order, 1 to 8',
  odd: () => 'Find the one that is different',
  pattern: () => 'What comes next?',
  count: p => `How many ${p.find} can you see?`,
  maze: () => 'Lead the cat to the fish',
  lamps: () => 'Turn all the lamps off',
  pairs: () => 'Find all the matching pairs',
  sums: p => `What is ${p.find} worth?`,
};

const button = (data, content, extra = '') => `<button data-pick="${data}" ${extra}>${content}</button>`;
const grid = (side, size, cells) => `<div class="grid" style="grid-template-columns:repeat(${side},${size}px)">${cells}</div>`;
const answers = list => `<div class="row">${list.map(o => button(o, o, 'class="answer"')).join('')}</div>`;

const DRAW = {
  slide: p => grid(3, 92, p.tiles.map((t, i) => button(i, t || '', `class="tile ${t ? '' : 'gap'}"`)).join('')),
  odd: p => grid(p.side, 44, Array.from({ length: p.side * p.side }, (_, i) =>
    button(i, i === p.at ? p.odd : p.common, 'class="small"')).join('')),
  pattern: p => `<div class="row">${p.row.map(x => `<span>${x}</span>`).join('')}<span>❓</span></div>${answers(p.options)}`,
  count: p => `<div class="row">${p.pile.map(x => `<span>${x}</span>`).join('')}</div>${answers(p.options)}`,
  sums: p => p.lines.map(l => `<div class="sum">${l}</div>`).join('') + `<div class="sum">${p.find} = ❓</div>${answers(p.options)}`,
  lamps: p => grid(3, 92, p.lamps.map((on, i) => button(i, on ? '💡' : '🌙', `class="tile ${on ? 'lit' : ''}" aria-label="Lamp ${i + 1} ${on ? 'on' : 'off'}"`)).join('')),
  pairs: p => grid(4, 72, p.cards.map((c, i) => {
    const up = turned.includes(i) || p.found.includes(i);
    return button(i, up ? c : '🐾', `class="card" ${p.found.includes(i) ? 'disabled' : ''} aria-label="Card ${i + 1}"`);
  }).join('')),
  maze: p => {
    // A wall is drawn wherever two squares next to each other aren't connected.
    const cell = i => {
      const walls = [[-p.side, 'top'], [1, 'right'], [p.side, 'bottom'], [-1, 'left']]
        .map(([step, side]) => (p.open[i].includes(i + step) ? `border-${side}-color:transparent` : '')).join(';');
      return button(i, i === p.at ? '🐱' : i === p.goal ? '🐟' : '', `style="${walls}" aria-label="Square ${i + 1}"`);
    };
    const rows = Array.from({ length: p.side }, (_, r) =>
      `<div>${Array.from({ length: p.side }, (__, c) => cell(r * p.side + c)).join('')}</div>`).join('');
    return `<div id="maze">${rows}</div><div id="arrows">
      <button data-walk="${-p.side}" aria-label="Up">▲</button><br><button data-walk="-1" aria-label="Left">◀</button>
      <button data-walk="${p.side}" aria-label="Down">▼</button><button data-walk="1" aria-label="Right">▶</button></div>`;
  },
};

function render() {
  $('solved').textContent = `🧩 ${solved} solved`;
  $('stars').textContent = '★'.repeat(puzzle.hard) + '☆'.repeat(5 - puzzle.hard);
  $('ask').textContent = ASK[puzzle.kind](puzzle);
  $('area').innerHTML = DRAW[puzzle.kind](puzzle);
  $('next').hidden = !done;
  $('skip').hidden = done;
}

function fresh() {
  clearTimeout(waiting);
  waiting = null;
  puzzle = makePuzzle(nextKind(bag, puzzle && puzzle.kind), Math.max(1, hardness(solved) - Shop.level('easy')));
  done = false;
  turned = [];
  say('');
  render();
}

function win() {
  done = true;
  solved++;
  try { localStorage.setItem(SAVE_KEY, solved); } catch {}
  Shop.earn((2 + puzzle.hard) * (1 + .5 * Shop.level('purse')));
  render();
  if (solved % 5 === 0) { confetti(); say(`🏆 ${solved} puzzles! Purr-fect!`); }
  else { sound('chime'); sparkle($('area'), 24, 120); say(any(['You did it!', 'Clever kitty!', 'Meow-velous!'], Math.random)); }
}

function wrong() {
  sound('hurt');
  say('Not quite. Have another look!');
}

// One step through the maze, if there's no wall in the way.
function walk(step) {
  const p = puzzle;
  if (done || !p.open[p.at].includes(p.at + step)) return;
  p.at += step;
  sound('tap');
  if (p.at === p.goal) win();
  else render();
}

function choose(value) {
  const p = puzzle;
  const i = Number(value);
  if (p.kind === 'slide') {
    if (!slide(p.tiles, i)) return;
    if (slid(p.tiles)) return win();
  } else if (p.kind === 'lamps') {
    flipLamp(p.lamps, i);
    if (p.lamps.every(on => !on)) return win();
  } else if (p.kind === 'odd') {
    return i === p.at ? win() : wrong();
  } else if (p.kind === 'pattern') {
    return value === p.answer ? win() : wrong();
  } else if (p.kind === 'count' || p.kind === 'sums') {
    return i === p.answer ? win() : wrong();
  } else if (p.kind === 'maze') {
    // Tapping the square next door walks there.
    return walk(i - p.at);
  } else if (p.kind === 'pairs') {
    if (waiting || turned.includes(i) || p.found.includes(i)) return;
    turned.push(i);
    if (turned.length === 2) {
      if (p.cards[turned[0]] === p.cards[turned[1]]) {
        p.found.push(...turned);
        turned = [];
        sound('pop');
        if (p.found.length === p.cards.length) return win();
      } else {
        waiting = setTimeout(() => { waiting = null; turned = []; render(); }, 900 + 500 * Shop.level('memory'));
      }
    }
  }
  render();
}

$('area').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.walk) walk(Number(b.dataset.walk));
  else if (!done) choose(b.dataset.pick);
});
document.addEventListener('keydown', e => {
  if (puzzle.kind !== 'maze') return;
  const step = { ArrowUp: -puzzle.side, ArrowDown: puzzle.side, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  walk(step);
});
$('next').addEventListener('click', fresh);
$('skip').addEventListener('click', fresh);

fresh();
