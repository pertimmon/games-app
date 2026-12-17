const $ = id => document.getElementById(id);
const SAVE_KEY = 'pearlkitchen.save';
let save = { jar: 0, batches: 0 };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch {}
Shop.init({ key: 'pearlkitchen', icon: '⚫', title: 'Kitchen shop', upgrades: [
  { id: 'pot', icon: '🍲', name: 'Big pot', about: 'Every batch makes more pearls', prices: [40, 110] },
  { id: 'stove', icon: '🔥', name: 'Speedy stove', about: 'Pearls boil faster', prices: [35, 90] },
  { id: 'spoon', icon: '🥄', name: 'Magic spoon', about: 'Fewer stirs needed', prices: [30, 80] },
] });
const gear = () => ({ pearls: 2 * Shop.level('pot'), boil: Shop.level('stove') * 1.5, stirs: Shop.level('spoon') * 2 });
let batch = newBatch(gear()), holding = false, last = null;
const say = text => { $('message').textContent = text; };
const INK = '#2b1a3d';

const disc = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3" ${extra}/>`;
const face = (x, y) => [-10, 10].map(d => `<circle cx="${x + d}" cy="${y}" r="4" fill="${INK}"/><circle cx="${x + d + 1.5}" cy="${y - 1.5}" r="1.4" fill="#fff"/>`).join('') +
  `<path d="M${x - 5} ${y + 7} Q${x} ${y + 13} ${x + 5} ${y + 7}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const bowl = inside => `${inside}<path d="M30 90 H270 Q260 180 150 184 Q40 180 30 90Z" fill="#ff9fd0" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${face(150, 130)}`;

function scene() {
  const c = batch.flavour ? FLAVOURS[batch.flavour].colour : '#ccc';
  if (batch.step === 'flavour') return Object.keys(FLAVOURS).map((f, i) => disc(70 + i * 80, 100, 30, FLAVOURS[f].colour) + face(70 + i * 80, 96)).join('');
  if (batch.step === 'add') {
    const has = what => batch.added.includes(what);
    return bowl((has('flour') ? '<path d="M70 92 Q150 30 230 92Z" fill="#fff8ee" stroke="#2b1a3d" stroke-width="3"/>' : '') +
      (has('water') ? '<path d="M50 92 Q100 74 150 92 Q200 110 250 92Z" fill="#8fd6ff"/>' : '') +
      (has('sugar') ? [90, 125, 160, 195].map((x, i) => `<rect x="${x}" y="${66 + i % 2 * 10}" width="12" height="12" rx="2" fill="#fff" stroke="#2b1a3d" stroke-width="2"/>`).join('') : ''));
  }
  if (batch.step === 'stir') {
    const a = batch.stirs * Math.PI / 4;
    const x = 150 + Math.cos(a) * 60, y = 75 + Math.sin(a) * 14;
    return bowl(`<ellipse cx="150" cy="82" rx="${110 - batch.stirs * 5}" ry="22" fill="${c}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M${x} ${y} L${x + 40} ${y - 60}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M${x} ${y} L${x + 40} ${y - 60}" stroke="#e8a54b" stroke-width="8" stroke-linecap="round"/>`);
  }
  if (batch.step === 'roll') {
    const done = batch.sizes.map((s, i) => disc(30 + i * 48, 165, s * .8, c)).join('');
    return `<circle cx="150" cy="72" r="${GOOD_SIZE * 2.5}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="8 8"/>` +
      (batch.rolling ? disc(150, 72, batch.rolling * 2.5, c) + face(150, 68) : '') + done;
  }
  const pot = (inside, ready) => `${inside}<path d="M50 70 H250 V150 Q250 184 216 184 H84 Q50 184 50 150Z" fill="#8a93b8" stroke="${INK}" stroke-width="5"/>${face(150, 130)}` +
    (ready ? '<text x="150" y="36" text-anchor="middle" font-size="30">✨</text>' : '');
  if (batch.step === 'boil') {
    const t = batch.boiled * 5;
    return pot(`<rect x="56" y="54" width="188" height="24" fill="#8fd6ff"/>` + batch.sizes.map((s, i) =>
      disc(75 + i * 30, 62 + Math.sin(t + i * 2) * 10, s * .6, c)).join(''), batch.boiled >= batch.boilTime);
  }
  const pearls = batch.sizes.map((s, i) => disc(85 + i * 26, 86 - (i % 2) * 14, s * .75, c)).join('');
  if (batch.step === 'syrup') return bowl(pearls);
  return bowl(pearls + '<path d="M80 60 Q120 96 150 70 Q190 40 220 80" fill="none" stroke="#b86a1e" stroke-width="10" stroke-linecap="round" opacity=".85"/>');
}

const button = (act, value, label, extra = '') => `<button data-act="${act}" data-value="${value}" ${extra}>${label}</button>`;
const TITLES = { flavour: '1. Pick a flavour', add: '2. Put everything in the bowl', stir: '3. Stir it up',
  roll: '4. Roll the pearls', boil: '5. Boil them', syrup: '6. Add the syrup', done: 'Pearls ready!' };

function controls() {
  if (batch.step === 'flavour') return Object.keys(FLAVOURS).map(f => button('flavour', f, FLAVOURS[f].name)).join('');
  if (batch.step === 'add') return Object.keys(INGREDIENTS).map(i => button('add', i, INGREDIENTS[i], batch.added.includes(i) ? 'disabled' : '')).join('');
  if (batch.step === 'stir') return button('stir', 1, '🥄 Stir', 'class="main"');
  if (batch.step === 'roll') return '<button id="roll" class="pad main">✋ Hold to roll</button>';
  if (batch.step === 'boil') return button('scoop', 1, '🥄 Scoop them out', `class="main" id="scoop" ${batch.boiled >= batch.boilTime ? '' : 'disabled'}`);
  if (batch.step === 'syrup') return button('syrup', 1, '🍯 Pour syrup', 'class="main"');
  return button('again', 1, 'Make another batch', 'class="main"');
}

function render() {
  $('jar').textContent = `⚫ ${save.jar} pearls made`;
  $('batches').textContent = `🥤 ${save.batches} batches`;
  $('step').textContent = TITLES[batch.step];
  $('scene').innerHTML = `<svg viewBox="0 0 300 200">${scene()}</svg>`;
  $('controls').innerHTML = controls();
  meter();
}
function meter() {
  const part = batch.step === 'stir' ? batch.stirs / batch.stirsNeeded : batch.step === 'boil' ? batch.boiled / batch.boilTime : null;
  $('meter').hidden = part === null;
  if (part !== null) $('fill').style.width = `${part * 100}%`;
}

function release() {
  if (!holding) return;
  holding = false;
  const size = batch.rolling;
  batch.rolling = 0;
  if (roll(batch, size)) {
    sound('pop');
    say(['', 'A funny shaped one!', 'Nice pearl!', 'Perfect pearl!'][rate(size)]);
  } else say('Hold a little longer.');
  render();
}

$('controls').addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const { act, value } = b.dataset;
  say('');
  if (act === 'flavour') choose(batch, value);
  if (act === 'add') { add(batch, value); sound(value === 'water' ? 'splash' : 'whoosh'); }
  if (act === 'stir') { stir(batch); sound('squish'); }
  if (act === 'scoop' && scoop(batch)) sound('splash');
  if (act === 'syrup') {
    syrup(batch);
    const stars = starsFor(batch.sizes);
    save.jar += batch.count;
    save.batches++;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    confetti();
    const prize = Shop.earn(stars * 3 + batch.count);
    say(`${'⭐'.repeat(stars)} A batch of ${FLAVOURS[batch.flavour].name} pearls! +${prize} ⚫`);
  }
  if (act === 'again') batch = newBatch(gear());
  render();
});
$('controls').addEventListener('pointerdown', e => {
  if (e.target.id !== 'roll') return;
  e.preventDefault();
  holding = true;
  batch.rolling = 0;
});
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);
document.addEventListener('keydown', e => {
  if (e.key === ' ' && e.target.id === 'roll' && !holding) { e.preventDefault(); holding = true; batch.rolling = 0; }
});
document.addEventListener('keyup', e => { if (e.key === ' ') release(); });
window.addEventListener('blur', () => { holding = false; batch.rolling = 0; });

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  if (holding && batch.step === 'roll') {
    batch.rolling = Math.min(32, batch.rolling + 14 * dt);
    $('scene').innerHTML = `<svg viewBox="0 0 300 200">${scene()}</svg>`;
  }
  if (batch.step === 'boil' && batch.boiled < batch.boilTime) {
    boil(batch, dt);
    $('scene').innerHTML = `<svg viewBox="0 0 300 200">${scene()}</svg>`;
    meter();
    if (batch.boiled >= batch.boilTime) { sound('chime'); say('They float! Scoop them out.'); render(); }
  }
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
