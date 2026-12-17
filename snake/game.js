const SIZE = 13;
const SPEEDS = { tiptoe: 260, trot: 180, zoomies: 115 };   // ms per square
const BEST_KEY = 'tunatiptoe.best';

// Everything she can choose for the kitty. The first of each is the default.
const FURS = {
  Ginger: ['#ffbe66', '#f7a440'],
  Smoky: ['#b9bfd0', '#8f96ad'],
  Midnight: ['#77718c', '#4d485c'],
  Snowy: ['#ffffff', '#ddd6ee'],
  Cocoa: ['#c48a62', '#9a6443'],
  Candy: ['#ffb3dc', '#ff82c3'],
  Rainbow: null,
};
const LOOKS = {
  fur: ['Fur', Object.keys(FURS)],
  pattern: ['Pattern', ['Stripes', 'Spots', 'Plain']],
  eyes: ['Eyes', ['Black', 'Blue', 'Green', 'Gold']],
  extra: ['Wearing', ['Nothing', 'Bow', 'Crown', 'Bell']],
};
const EYES = { Black: '#2b1a55', Blue: '#1877d8', Green: '#14945a', Gold: '#c98a00' };
const LOOK_KEY = 'tunatiptoe.kitty';

const $ = id => document.getElementById(id);
const canvas = $('garden');
const ctx = canvas.getContext('2d');

const look = {};
try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK_KEY))); } catch {}
for (const [part, [, options]] of Object.entries(LOOKS)) {
  if (!options.includes(look[part])) look[part] = options[0];
}

Shop.init({ key: 'snake', icon: '🐟', title: 'Snack shop', upgrades: [
  { id: 'extra', icon: '🍀', name: 'Second chance', about: 'Get out of a tangle: the kitty shrinks and carries on, once each game', prices: [40, 120] },
  { id: 'gold', icon: '✨', name: 'Golden tuna', about: 'Earn more coins for every tuna', prices: [30, 90] },
  { id: 'cozy', icon: '🐢', name: 'Cozy pace', about: 'The kitty walks a little slower', prices: [25, 70] },
] });
const pace = () => SPEEDS[speed] * (1 + .12 * Shop.level('cozy'));
let lives = 0;

let state, previous;       // previous = where each part was, for smooth walking
let speed = 'tiptoe';
let running = false;
let since = 0;             // ms since the last step
let steps = 0;
let last = null;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch {}

function reset() {
  state = newState(SIZE);
  lives = Shop.level('extra');
  previous = state.cat.map(p => [...p]);
  running = false;
  since = steps = 0;
  $('message').textContent = 'Press an arrow key or a button to start.';
  $('play').textContent = 'Play';
  buddy('🐱');
  score();
}

function score() {
  $('score').textContent = `🐟 ${state.eaten}`;
  $('best').textContent = `Best: ${best}`;
}

function setRunning(on) {
  if (state.over) return;
  running = on;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('message').textContent = on ? '' : 'Paused. The cat is having a little rest.';
}

function steer(dir) {
  if (state.over) return;
  turn(state, dir);
  if (!running) setRunning(true);
}

function tick() {
  const before = state.cat.map(p => [...p]);
  const ate = step(state);
  if (state.over && !state.won && lives > 0) {
    // Second chance: shrink back to a small cat and keep going.
    lives--;
    state.over = false;
    state.cat.splice(3);
    previous = state.cat.map(p => [...p]);
    sound('bounce');
    $('message').textContent = `Phew! The kitty wriggled free. ${lives ? `${lives} more chance` : 'No more chances'} this game.`;
    return;
  }
  if (state.over && !state.won) {
    running = false;
    buddy('🙀');
    sound('lose');
    $('message').textContent =
      `Oops, tangled! You ate ${state.eaten} tuna. Press Restart to try again.`;
    return;
  }
  // A new tail segment starts where the old tip was.
  previous = state.cat.map((_, i) => before[Math.min(i, before.length - 1)]);
  steps++;
  if (!ate) return;

  sound('chime');
  Shop.earn(1 + Shop.level('gold'));
  buddy('😻');
  if (state.eaten > best) {
    best = state.eaten;
    try { localStorage.setItem(BEST_KEY, best); } catch {}
  }
  score();
  const box = canvas.getBoundingClientRect();
  const cell = box.width / SIZE;
  const [x, y] = state.cat[0];
  sparkle({ getBoundingClientRect: () =>
    ({ left: box.left + x * cell, top: box.top + y * cell, width: cell, height: cell }) }, 14, 45);
  $('message').textContent = state.eaten % 5 === 0 ? `Yum! ${state.eaten} tuna!` : '';
  if (state.won) {
    running = false;
    confetti();
    $('message').textContent = '🎉 Purr-fect! The cat fills the whole garden!';
  }
}

function circle(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Draw at (x, y) in squares, repeating across edges while something wraps round.
function wrapped(x, y, paint) {
  for (const dx of [-SIZE, 0, SIZE]) {
    for (const dy of [-SIZE, 0, SIZE]) {
      const px = x + dx, py = y + dy;
      if (px > -1 && px < SIZE && py > -1 && py < SIZE) paint(px + .5, py + .5);
    }
  }
}

// Positions part-way between the last step and this one, plus heading.
function poses(t) {
  const short = d => (d > 1 ? d - SIZE : d < -1 ? d + SIZE : d);
  return state.cat.map((p, i) => {
    const dx = short(p[0] - previous[i][0]);
    const dy = short(p[1] - previous[i][1]);
    const ahead = state.cat[i - 1];
    let [hx, hy] = ahead ? [short(ahead[0] - p[0]), short(ahead[1] - p[1])] : DIRS[state.dir];
    if (!hx && !hy) [hx, hy] = DIRS[state.dir];
    return { x: p[0] - dx * (1 - t), y: p[1] - dy * (1 - t), hx, hy };
  });
}

function drawTuna([x, y], time) {
  const bob = calm.matches ? 0 : Math.sin(time / 250) * .05;
  wrapped(x, y + bob, (cx, cy) => {
    ctx.fillStyle = '#c9d2e0';
    ctx.beginPath(); ctx.roundRect(cx - .42, cy - .22, .84, .52, .12); ctx.fill();
    ctx.fillStyle = '#3fa9f5';
    ctx.fillRect(cx - .42, cy - .1, .84, .3);
    // A little fish on the label.
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(cx - .05, cy + .05, .19, .1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + .1, cy + .05); ctx.lineTo(cx + .28, cy - .06);
    ctx.lineTo(cx + .28, cy + .16); ctx.fill();
    circle(cx - .14, cy + .02, .025, '#23345c');
  });
}

function drawCat(t) {
  const parts = poses(t);
  // Colour of the i-th part of the cat; shade 1 is the darker one.
  const fur = (i, shade = look.pattern === 'Stripes' ? i % 2 : 0) =>
    look.fur === 'Rainbow'
      ? `hsl(${i * 35 % 360} 95% ${shade ? 60 : 72}%)`
      : FURS[look.fur][shade];
  const paw = look.fur === 'Snowy' ? '#ffd3e8' : '#fff1dc';

  // Paws peep out on alternate sides as it tiptoes.
  parts.forEach((p, i) => {
    if (i === 0 || i % 2 === 0 && i !== 1) return;
    const stride = calm.matches ? 0 : Math.sin((steps + t) * Math.PI + i) * .14;
    for (const side of [-1, 1]) {
      wrapped(p.x - p.hy * side * .36 + p.hx * stride * side,
        p.y + p.hx * side * .36 + p.hy * stride * side,
        (cx, cy) => circle(cx, cy, .14, paw));
    }
  });

  // Body, from the tail forwards, so the front sits on top.
  for (let i = parts.length - 1; i > 0; i--) {
    const p = parts[i];
    const tip = i === parts.length - 1;
    wrapped(p.x, p.y, (cx, cy) => {
      const ahead = parts[i - 1];
      if (Math.abs(ahead.x - p.x) < 1.5 && Math.abs(ahead.y - p.y) < 1.5) {
        ctx.strokeStyle = fur(i);
        ctx.lineWidth = tip ? .34 : .66;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + ahead.x - p.x, cy + ahead.y - p.y); ctx.stroke();
      }
      circle(cx, cy, tip ? .2 : .36, tip ? paw : fur(i));
      if (look.pattern === 'Spots' && !tip) {
        circle(cx - .13, cy - .09, .1, fur(i, 1));
        circle(cx + .14, cy + .12, .07, fur(i, 1));
      }
    });
  }

  // Head stays upright so the face is always easy to see.
  const head = parts[0];
  wrapped(head.x, head.y, (cx, cy) => {
    for (const side of [-1, 1]) {
      ctx.fillStyle = fur(0, 1);
      ctx.beginPath(); ctx.moveTo(cx + side * .48, cy - .55);
      ctx.lineTo(cx + side * .46, cy - .08); ctx.lineTo(cx + side * .08, cy - .38); ctx.fill();
      ctx.fillStyle = '#ff9ccf';
      ctx.beginPath(); ctx.moveTo(cx + side * .41, cy - .43);
      ctx.lineTo(cx + side * .39, cy - .2); ctx.lineTo(cx + side * .2, cy - .35); ctx.fill();
    }
    circle(cx, cy, .47, fur(0, 0));
    if (look.pattern === 'Spots') circle(cx - .22, cy - .24, .12, fur(0, 1));
    if (look.pattern === 'Stripes') {
      for (const x of [-.12, 0, .12]) circle(cx + x, cy - .33, .045, fur(0, 1));
    }
    for (const side of [-1, 1]) {
      if (state.over && !state.won) {
        circle(cx + side * .18, cy - .07, .13, '#fff');
        circle(cx + side * .18, cy - .07, .05, '#2b1a55');
      } else {
        circle(cx + side * .18, cy - .07, .11, '#fff');
        circle(cx + side * .18, cy - .07, .09, EYES[look.eyes]);
        circle(cx + side * .18, cy - .07, .045, '#1a1030');
        circle(cx + side * .15, cy - .1, .03, '#fff');
      }
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = .025;
      for (const lift of [-.04, .08]) {
        ctx.beginPath(); ctx.moveTo(cx + side * .22, cy + .14);
        ctx.lineTo(cx + side * .62, cy + .14 + lift); ctx.stroke();
      }
    }
    circle(cx, cy + .11, .06, '#ff6bab');
    drawExtra(cx, cy);
  });
}

function shape(colour, ...points) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
}

// Accessories, placed around the head at (x, y).
function drawExtra(x, y) {
  if (look.extra === 'Bow') {
    const by = y - .42, bx = x + .22;
    shape('#ff3f9e', [bx, by], [bx - .28, by - .18], [bx - .28, by + .18]);
    shape('#ff3f9e', [bx, by], [bx + .28, by - .18], [bx + .28, by + .18]);
    circle(bx, by, .08, '#ffd93d');
  } else if (look.extra === 'Crown') {
    shape('#ffd93d', [x - .28, y - .36], [x - .32, y - .74], [x - .14, y - .55],
      [x, y - .8], [x + .14, y - .55], [x + .32, y - .74], [x + .28, y - .36]);
    circle(x, y - .48, .055, '#ff3f9e');
  } else if (look.extra === 'Bell') {
    ctx.strokeStyle = '#ff3b5c';
    ctx.lineWidth = .11;
    ctx.beginPath(); ctx.arc(x, y, .45, Math.PI * .2, Math.PI * .8); ctx.stroke();
    circle(x, y + .48, .13, '#ffd93d');
    circle(x, y + .52, .035, '#7a5a00');
  }
}

function showChoices() {
  $('choices').innerHTML = Object.entries(LOOKS).map(([part, [title, options]]) =>
    `<div class="bar"><span>${title}:</span>` + options.map(o =>
      `<button data-part="${part}" data-value="${o}" aria-pressed="${look[part] === o}">${o}</button>`
    ).join('') + '</div>').join('');
}

function draw(time, t) {
  const pixels = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
  ctx.setTransform(pixels / SIZE, 0, 0, pixels / SIZE, 0, 0);
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#2d2166' : '#352774';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (state.tuna) drawTuna(state.tuna, time);
  drawCat(t);
}

function frame(time) {
  if (running) {
    since += Math.min(time - (last === null ? time : last), 100);
    if (since >= pace()) {
      since -= pace();
      tick();
    }
  }
  last = time;
  draw(time, state.over ? 1 : Math.min(since / pace(), 1));
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase().replace('arrow', '');
  const dir = { w: 'up', a: 'left', s: 'down', d: 'right' }[key] || (DIRS[key] && key);
  if (dir) {
    e.preventDefault();
    steer(dir);
  } else if (key === ' ' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    setRunning(!running);
  }
});

// Swipe on the garden.
let touch = null;
canvas.addEventListener('pointerdown', e => { touch = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => {
  if (!touch) return;
  const dx = e.clientX - touch[0], dy = e.clientY - touch[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  touch = [e.clientX, e.clientY];
});
document.addEventListener('pointerup', () => { touch = null; });
document.addEventListener('pointercancel', () => { touch = null; });

$('pad').addEventListener('pointerdown', e => {
  if (e.target.dataset.dir) steer(e.target.dataset.dir);
});
$('speeds').addEventListener('click', e => {
  if (!e.target.dataset.speed) return;
  speed = e.target.dataset.speed;
  since = 0;
  for (const b of $('speeds').children) b.setAttribute('aria-pressed', b === e.target);
  e.target.blur();
});
$('choices').addEventListener('click', e => {
  const { part, value } = e.target.dataset;
  if (!part) return;
  look[part] = value;
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch {}
  for (const b of e.target.parentElement.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', b === e.target);
  }
  e.target.blur();
});
// Opening the wardrobe pauses the game.
$('dressup').addEventListener('toggle', () => {
  if ($('dressup').open && running) setRunning(false);
});
$('play').addEventListener('click', () => setRunning(!running));
$('restart').addEventListener('click', e => { reset(); e.target.blur(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) setRunning(false);
});

showChoices();
reset();
requestAnimationFrame(frame);
