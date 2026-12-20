const $ = id => document.getElementById(id);
const KEY = 'treattycoon.save.v1';

let state = newState();
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
state.owned = state.owned || {};
state.bought = state.bought || {};

function save() {
  state.saved = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

function say(text) { $('message').textContent = text; }

function drawLists() {
  const ups = available(state);
  $('upgrades').innerHTML = ups.length ? '' : '<p class="empty">New upgrades appear as you bake more.</p>';
  for (const u of ups) {
    const b = document.createElement('button');
    b.className = 'item';
    b.dataset.upgrade = u.id;
    b.innerHTML = `<span class="row"><span class="icon">${u.icon}</span><span><b>${u.name}</b><small>${u.about}</small></span><span class="price">🍪 ${format(u.cost)}</span></span>`;
    $('upgrades').append(b);
  }
  $('buildings').innerHTML = '';
  for (const bd of BUILDINGS) {
    const b = document.createElement('button');
    b.className = 'item';
    b.dataset.building = bd.id;
    b.innerHTML = `<span class="row"><span class="icon">${bd.icon}</span><span><b>${bd.name}</b><small>makes ${format(bd.rate * multiplier(state, u => u.kind === 'building' && u.target === bd.id) * multiplier(state, u => u.kind === 'all'))} per second</small></span>` +
      `<span><span class="owned">${count(state, bd.id)}</span><span class="price"> · 🍪 ${format(nextCost(state, bd.id))}</span></span></span>`;
    $('buildings').append(b);
  }
  drawAfford();
}

// Cheap to run often: only the numbers and the greyed-out look change.
function drawAfford() {
  $('treats').textContent = format(state.treats);
  $('rate').textContent = perSecond(state) ? `🍪 ${format(perSecond(state))} per second` : 'Tap the treat to start baking!';
  for (const b of document.querySelectorAll('[data-building]')) {
    b.classList.toggle('cant', state.treats < nextCost(state, b.dataset.building));
  }
  for (const b of document.querySelectorAll('[data-upgrade]')) {
    b.classList.toggle('cant', state.treats < UPGRADES.find(u => u.id === b.dataset.upgrade).cost);
  }
}

$('bake').addEventListener('click', e => {
  const n = tap(state);
  sound('pop');
  sparkle($('bake'), 3, 60);
  say(n >= 2 ? `+${format(n)} treats!` : '');
  // New upgrades can appear when the number of taps goes up.
  if (available(state).length !== document.querySelectorAll('[data-upgrade]').length) drawLists();
  else drawAfford();
});

$('buildings').addEventListener('click', e => {
  const b = e.target.closest('[data-building]');
  if (!b) return;
  if (buy(state, b.dataset.building)) {
    sound('coins');
    sparkle(b, 10, 50);
    say('');
    drawLists();
    save();
  } else {
    sound('thud');
    say('Not enough treats yet.');
  }
});

$('upgrades').addEventListener('click', e => {
  const b = e.target.closest('[data-upgrade]');
  if (!b) return;
  if (buyUpgrade(state, b.dataset.upgrade)) {
    sound('chime');
    sparkle(b, 14, 60);
    say('✨ Upgrade bought!');
    drawLists();
    save();
  } else {
    sound('thud');
    say('Not enough treats yet.');
  }
});

// A golden treat drifts in every so often. Tap it fast!
let goldenTimer = 0;
function maybeGolden() {
  if (document.hidden || !$('golden').hidden) return;
  if (Math.random() < .35) {
    const g = $('golden');
    g.style.left = (5 + Math.random() * 65) + '%';
    g.style.top = (10 + Math.random() * 90) + 'px';
    g.hidden = false;
    sound('chime');
    clearTimeout(goldenTimer);
    goldenTimer = setTimeout(() => { g.hidden = true; }, 9000);
  }
}
$('golden').addEventListener('click', () => {
  const n = goldenTreat(state);
  $('golden').hidden = true;
  clearTimeout(goldenTimer);
  sound('win');
  confetti(60);
  say(`🌟 Golden treat! +${format(n)} treats!`);
  drawLists();
  save();
});
setInterval(maybeGolden, 40000);

$('reset').addEventListener('click', () => {
  if (!confirm('Start over from the very beginning? Your treats and helpers will be gone.')) return;
  state = newState();
  save();
  drawLists();
  say('A fresh new bakery!');
});

// The main clock: bakers work once a tenth of a second.
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now();
  // If the tab was asleep for a while, count it as time away, not full-speed baking.
  const gap = (now - lastTick) / 1000;
  lastTick = now;
  if (gap > 2) {
    const r = offline({ ...state, saved: now - gap * 1000 }, now);
    earn(state, r.treats);
    if (r.treats >= 1) say(`🌙 While you were away your bakers made ${format(r.treats)} treats.`);
  } else {
    tick(state, gap);
  }
  drawAfford();
}, 100);
setInterval(save, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);

// Welcome back.
const away = offline(state, Date.now());
if (away.treats >= 1) say(`🌙 Welcome back! While you were away your bakers made ${format(away.treats)} treats.`);
drawLists();
save();
