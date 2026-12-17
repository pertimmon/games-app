const $ = id => document.getElementById(id);
const SAVE_KEY = 'perfectpour.save';
let save = { level: 1, stars: 0 };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch {}
Shop.init({ key: 'perfectpour', icon: '🥤', title: 'Pour shop', upgrades: [
  { id: 'steady', icon: '🖐️', name: 'Steady hand', about: 'Pours a little slower, so it is easier to stop', prices: [30, 80, 160] },
  { id: 'wide', icon: '🎯', name: 'Wide line', about: 'Stopping near the line counts as perfect', prices: [40, 110, 220] },
  { id: 'tips', icon: '💝', name: 'Tip jar', about: 'Earn more coins for every drink', prices: [35, 100] },
] });
let layers, at, fill, poured, marks, pouring = false, last = null, drip = 0;
const say = text => { $('message').textContent = text; };
const INK = '#2b1a3d';
const Y = level => 244 - level * 2.2;           // where a fill level sits in the picture

function start() {
  layers = order(save.level);
  at = fill = 0;
  poured = [];
  marks = [];
  pouring = false;
  $('next').hidden = true;
  $('pour').hidden = false;
  say('');
  draw();
}

function band(from, to, kind) {
  return `<rect x="40" y="${Y(to)}" width="120" height="${Math.max(0, Y(from) - Y(to))}" fill="${LIQUIDS[kind][1]}"/>`;
}

function draw() {
  $('level').textContent = `Level ${save.level}`;
  $('stars').textContent = `⭐ ${save.stars}`;
  const done = at >= layers.length;
  $('ask').textContent = done ? 'Finished!' : `Pour the ${LIQUIDS[layers[at].kind][0].toLowerCase()}`;
  const bands = poured.map((p, i) => band(i ? poured[i - 1].to : 0, p.to, p.kind)).join('') +
    (done ? '' : band(poured.length ? poured[poured.length - 1].to : 0, fill, layers[at].kind));
  const line = done ? '' : `<path d="M22 ${Y(layers[at].top)} H178" stroke="#fff" stroke-width="4" stroke-dasharray="9 7"/>`;
  const stream = pouring ? `<rect x="94" y="0" width="12" height="${Y(fill)}" fill="${LIQUIDS[layers[at].kind][1]}"/>` : '';
  const eyes = [80, 120].map(x => `<circle cx="${x}" cy="168" r="7" fill="${INK}"/><circle cx="${x + 2.5}" cy="165" r="2.5" fill="#fff"/>`).join('');
  $('glass').innerHTML = `${stream}<defs><clipPath id="inside"><path d="M44 30 H156 L146 244 H54Z"/></clipPath></defs>
    <path d="M44 30 H156 L146 244 H54Z" fill="#ffffff22"/><g clip-path="url(#inside)">${bands}</g>
    <path d="M44 30 H156 L146 244 H54Z" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="70" cy="232" r="9" fill="#3b2012"/><circle cx="92" cy="234" r="9" fill="#3b2012"/><circle cx="115" cy="233" r="9" fill="#3b2012"/>
    ${eyes}<path d="M88 182 Q100 ${done ? 200 : 192} 112 182" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${line}`;
}

function begin() { if (at < layers.length) pouring = true; }

// Letting go finishes the layer. A tiny tap does not count.
function stop() {
  if (!pouring) return;
  pouring = false;
  const from = poured.length ? poured[poured.length - 1].to : 0;
  if (fill - from < 3) { draw(); return; }
  const mark = rate(fill, layers[at].top, 1.5 * Shop.level('wide'));
  marks.push(mark);
  poured.push({ kind: layers[at].kind, to: fill });
  at++;
  say(['Whoops!', 'Close-ish!', 'Nice pour!', 'Purr-fect pour!'][mark]);
  sound(mark === 3 ? 'chime' : mark ? 'pop' : 'hurt');
  // A layer poured too high leaves the next line underneath: start the next from where we are.
  if (at < layers.length && layers[at].top < fill + 6) layers[at].top = Math.min(100, fill + 6);
  if (at === layers.length) {
    const stars = Math.round(marks.reduce((a, b) => a + b, 0) / marks.length);
    save.stars += stars;
    const passed = stars >= 2;
    const prize = passed ? Shop.earn((stars * 3 + save.level) * (1 + .4 * Shop.level('tips'))) : 0;
    say(passed ? `${'⭐'.repeat(stars)} What a lovely drink! +${prize} 🥤` : 'A bit wobbly. Try that one again!');
    $('next').textContent = passed ? 'Next drink ➜' : '↻ Try again';
    if (passed) { save.level++; confetti(); }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    $('next').hidden = false;
    $('pour').hidden = true;
  }
  draw();
}

$('pour').addEventListener('pointerdown', e => { e.preventDefault(); begin(); });
document.addEventListener('pointerup', stop);
document.addEventListener('pointercancel', stop);
document.addEventListener('keydown', e => { if (e.key === ' ' && $('next').hidden) { e.preventDefault(); if (!e.repeat) begin(); } });
document.addEventListener('keyup', e => { if (e.key === ' ') stop(); });
window.addEventListener('blur', stop);
$('next').addEventListener('click', e => { e.target.blur(); start(); });

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  if (pouring) {
    fill = Math.min(100, fill + speedFor(save.level) * (1 - .1 * Shop.level('steady')) * dt);
    drip -= dt;
    if (drip <= 0) { drip = .1; sound('pour'); }
    draw();
    if (fill >= 100) stop();
  }
  requestAnimationFrame(frame);
}

start();
requestAnimationFrame(frame);
