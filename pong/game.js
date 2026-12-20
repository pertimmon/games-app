const $ = id => document.getElementById(id);
const canvas = $('court');
const ctx = canvas.getContext('2d');
const PLAYERS = [{ face: '😺', colour: '#f7a440' }, { face: '😸', colour: '#8fd6ff' }];
const NAMES_KEY = 'yarnrally.names';
try {
  (JSON.parse(localStorage.getItem(NAMES_KEY)) || []).forEach((name, i) => { $(`name${i}`).value = name; });
} catch {}
const MODE_KEY = 'yarnrally.mode';
let mode = 'two';     // or the computer's level: easy, medium, hard
try { const saved = localStorage.getItem(MODE_KEY); if (ROBOTS[saved]) mode = saved; } catch {}
const solo = () => mode !== 'two';
const nameOf = side => (side === 1 && solo() ? 'Robo Cat' : $(`name${side}`).value.trim() || ['Ginger', 'Snowy'][side]);

function showMode() {
  $('mode').value = mode;
  $('right-name').hidden = solo();
  $('left-label').textContent = solo() ? 'Your name' : 'Left player';
  $('keys').innerHTML = solo()
    ? 'Move with <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>, or put a finger on the court and drag.'
    : 'Left player: <kbd>W</kbd> and <kbd>S</kbd>. Right player: <kbd>↑</kbd> and <kbd>↓</kbd>.<br>On a touch screen, each player puts a finger on their own half and drags: the paw follows.';
}

Shop.init({ key: 'pong', icon: '🧶', title: 'Yarn shop', upgrades: [
  { id: 'big', icon: '🐾', name: 'Big paw', about: 'Your paw is longer (when you play Robo Cat)', prices: [30, 80, 160] },
  { id: 'head', icon: '🏁', name: 'Head start', about: 'Start every Robo Cat match 1 point ahead', prices: [120] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more yarn for every point', prices: [35, 100] },
] });
const PACE_KEY = 'yarnrally.pace';
try { $('pace').value = localStorage.getItem(PACE_KEY) || 1; } catch {}
let pace = 1;
function setPace() {
  pace = Number($('pace').value);
  const word = pace < .8 ? 'Sleepy' : pace < 1.4 ? 'Normal' : pace < 2 ? 'Fast' : pace < 3 ? 'Super fast' : 'Zoomies!';
  $('pace-label').textContent = `${word} (${pace.toFixed(1)}×)`;
  try { localStorage.setItem(PACE_KEY, pace); } catch {}
}

const KEYS = { w: [0, -1], s: [0, 1], arrowup: [1, -1], arrowdown: [1, 1] };

// Who gets the opening serve. It swaps every match, so both get a fair turn.
const OPENER_KEY = 'yarnrally.opener';
let opener = Math.random() < .5 ? 0 : 1;
try { opener = Number(localStorage.getItem(OPENER_KEY) || opener); } catch {}

let match, running, wait, last = null, spin = 0;
const held = new Set();
const fingers = new Map();      // pointer id -> { side, y }

const faceOf = side => (side === 1 && solo() ? '🤖' : PLAYERS[side].face);

function reset() {
  match = newMatch(Math.random, opener);
  if (solo()) {
    match.extra = [3 * Shop.level('big'), 0];
    if (Shop.level('head')) match.score[0] = 1;
  }
  running = false;
  wait = 0;
  $('play').textContent = 'Play';
  $('banner').hidden = true;
  $('message').textContent = `Press Play or Space when you are ${solo() ? '' : 'both '}ready!`;
  score();
}

function score() {
  PLAYERS.forEach((p, i) => { $(`score${i}`).textContent = `${faceOf(i)} ${nameOf(i)}: ${match.score[i]}`; });
}

function setRunning(on) {
  if (match.winner !== null) reset();
  running = on;
  // The turn only passes on once a match has really been started.
  if (on && !match.started) {
    match.started = true;
    try { localStorage.setItem(OPENER_KEY, 1 - opener); } catch {}
    opener = 1 - opener;
  }
  $('play').textContent = on ? 'Pause' : 'Play';
  $('message').textContent = on ? '' : 'Paused.';
}

// Keys move a paddle at its normal speed.
function moveFor(side) {
  let move = 0;
  // Playing alone, both sets of keys move your own paw.
  for (const key of held) if (solo() || KEYS[key][0] === side) move += KEYS[key][1];
  return Math.sign(move);
}

// A finger on the court drags its player's paddle along with it. The paddle sticks to the finger,
// with a very high speed limit so it never teleports. Keys held down take over from a finger.
const TOUCH_SPEED = 260;
function followFingers(dt) {
  for (let side = 0; side < 2; side++) {
    if (side === 1 && solo()) continue;
    if ([...held].some(key => solo() || KEYS[key][0] === side)) continue;
    let touch = null;
    for (const f of fingers.values()) if (f.side === side) touch = f;
    if (!touch) continue;
    const h = paddleH(match, side);
    const gap = clampPaddle(touch.y, h) - match.paddles[side];
    const step = Math.max(-TOUCH_SPEED * dt, Math.min(TOUCH_SPEED * dt, gap));
    match.paddles[side] = clampPaddle(match.paddles[side] + step, h);
  }
}

// What each paw does this step: people use moveFor, the computer decides for itself.
const moves = dt => [moveFor(0), solo() ? computerMove(match, mode, dt, pace) : moveFor(1)];

function circle(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Each paddle is a long furry arm ending in a paw, with a cat face behind it.
function drawPaddle(side) {
  const x = side ? COURT.w - PADDLE.inset : PADDLE.inset;
  const y = match.paddles[side];
  const dir = side ? -1 : 1;
  ctx.fillStyle = PLAYERS[side].colour;
  ctx.beginPath();
  const h = paddleH(match, side);
  ctx.roundRect(x - 2.6 * (side ? 0 : 1), y - h / 2, 2.6, h, 1.3);
  ctx.fill();
  for (const toe of [-.3, 0, .3]) circle(x - dir * .7, y + toe * h, 1, '#ffd0e4');
  ctx.font = '4px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(faceOf(side), x - dir * 4.2, y);
}

function drawYarn() {
  const { x, y } = match.ball;
  circle(x, y, BALL.r, '#ff6bcb');
  ctx.strokeStyle = '#ffd3ee';
  ctx.lineWidth = .35;
  for (const turn of [0, 1.1, 2.2]) {
    ctx.beginPath();
    ctx.ellipse(x, y, BALL.r * .9, BALL.r * .4, spin + turn, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * COURT.h / COURT.w);
  }
  ctx.setTransform(width / COURT.w, 0, 0, width / COURT.w, 0, 0);
  ctx.fillStyle = '#2d2166';
  ctx.fillRect(0, 0, COURT.w, COURT.h);
  ctx.strokeStyle = '#5a48a8';
  ctx.lineWidth = .7;
  ctx.setLineDash([2.5, 2.5]);
  ctx.beginPath(); ctx.moveTo(COURT.w / 2, 0); ctx.lineTo(COURT.w / 2, COURT.h); ctx.stroke();
  ctx.setLineDash([]);
  drawPaddle(0);
  drawPaddle(1);
  drawYarn();
}

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  if (running) {
    followFingers(dt);
    // A short breather after each point: paddles can move, the yarn waits.
    if (wait > 0) {
      wait -= dt;
      const paws = moves(dt);
      match.paddles = match.paddles.map((y, i) => clampPaddle(y + paws[i] * paddleSpeed(pace) * dt, paddleH(match, i)));
    } else {
      const before = match.score.slice();
      const event = update(match, dt, moves(dt), Math.random, pace);
      spin += dt * 6 * pace;
      if (event === 'hit') sound('bounce');
      if (event === 'let') {
        // Nobody touched the serve, so it doesn't count: the yarn comes again.
        wait = 1.2;
        sound('thud');
        $('message').textContent = "Nobody touched the serve, so it doesn't count. Here it comes again!";
      } else if (event === 'hit' && $('message').textContent.indexOf('touched the serve') >= 0) {
        $('message').textContent = '';
      }
      if (event === 'point') {
        // Points earn yarn; winning earns more. Beating a harder Robo Cat pays best.
        const scorer = match.score[0] > before[0] ? 0 : 1;
        const bonus = 1 + .5 * Shop.level('purse');
        if (!solo()) Shop.earn(bonus);
        else if (scorer === 0) Shop.earn(2 * bonus);
        if (match.winner !== null && (!solo() || match.winner === 0)) Shop.earn((solo() ? { easy: 8, medium: 16, hard: 30 }[mode] : 6) * bonus);
        score();
        wait = 1.2;
        sound('chime');
        sparkle(canvas, 20, 120);
        if (match.winner !== null) {
          running = false;
          const lost = solo() && match.winner === 1;
          if (!lost) confetti();
          else sound('lose');
          $('play').textContent = 'Play again';
          $('winner').textContent = lost ? `Robo Cat won this one. Try again, ${nameOf(0)}!`
            : `Congratulations, you won, ${nameOf(match.winner)}!`;
          $('banner').hidden = false;
          $('message').textContent = solo() ? 'Good game!' : 'Good game, both of you!';
        }
      }
    }
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const key = e.key.toLowerCase();
  if (KEYS[key]) { e.preventDefault(); held.add(key); }
  else if (key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setRunning(!running); }
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));

function finger(e) {
  const r = canvas.getBoundingClientRect();
  const known = fingers.get(e.pointerId);
  const side = known ? known.side : (solo() || e.clientX < r.left + r.width / 2 ? 0 : 1);
  fingers.set(e.pointerId, { side, y: (e.clientY - r.top) / r.height * COURT.h });
}
canvas.addEventListener('pointerdown', e => {
  finger(e);
  // Capturing keeps the finger ours if it slides off the court; some browsers refuse, which is fine.
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});
canvas.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) finger(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => fingers.delete(e.pointerId));

$('play').addEventListener('click', e => { setRunning(!running); e.target.blur(); });
$('mode').addEventListener('change', e => {
  mode = e.target.value;
  try { localStorage.setItem(MODE_KEY, mode); } catch {}
  fingers.clear();
  showMode();
  reset();
  e.target.blur();
});
$('pace').addEventListener('input', setPace);
// Big buttons beside the slider are easier to hit with a finger.
const nudge = by => {
  const slider = $('pace');
  slider.value = Math.min(+slider.max, Math.max(+slider.min, Math.round((+slider.value + by) * 10) / 10));
  setPace();
};
$('slower').addEventListener('click', () => nudge(-.2));
$('faster').addEventListener('click', () => nudge(.2));
$('pace').addEventListener('change', e => e.target.blur());
$('again').addEventListener('click', () => { reset(); setRunning(true); });
$('names').addEventListener('input', () => {
  score();
  try { localStorage.setItem(NAMES_KEY, JSON.stringify([$('name0').value, $('name1').value])); } catch {}
});
$('names').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('restart').addEventListener('click', e => { reset(); e.target.blur(); });
window.addEventListener('blur', () => { held.clear(); fingers.clear(); if (running) setRunning(false); });

setPace();
showMode();
reset();
requestAnimationFrame(frame);
