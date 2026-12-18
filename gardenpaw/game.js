const $ = id => document.getElementById(id);
const SAVE_KEY = 'dreamgarden.save';
let state = null;
try { state = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch {}
if (!state || !state.plots) state = newGarden();
let chosen = 'daisy', shopOpen = false;
const say = text => { $('message').textContent = text; };
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} };

// ---- pictures: seed, sprout, growing, and ripe ----
const SOIL = path('M10 98 Q14 74 50 72 Q86 74 90 98Z', '#7a4a28');
const happy = (x, y) => [-5, 5].map(d => oval(x + d, y, 1.8, 2.4, '#2b1a45', 'stroke="none"')).join('') +
  stroke(`M${x - 3} ${y + 4} Q${x} ${y + 7} ${x + 3} ${y + 4}`, '#2b1a45', 1.4);
const leafPair = y => oval(40, y, 9, 5, '#6fce6a', 'transform="rotate(-25 40 ' + y + ')"') + oval(60, y, 9, 5, '#6fce6a', 'transform="rotate(25 60 ' + y + ')"');
const flower = (cx, cy, count, r, petal, middle) => Array.from({ length: count }, (_, i) => {
  const a = i * 2 * Math.PI / count;
  return oval(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), r * .62, r * .62, Array.isArray(petal) ? petal[i % petal.length] : petal);
}).join('') + oval(cx, cy, r * .75, r * .75, middle);

const RIPE = {
  daisy: () => stroke('M50 76 V46', '#3f9a4a', 4) + leafPair(64) + flower(50, 36, 8, 10, '#ffffff', '#ffd93d') + happy(50, 36),
  strawberry: () => oval(50, 60, 26, 16, '#5cc45a') + [[34, 62], [50, 54], [66, 62]].map(([x, y]) =>
    path(`M${x} ${y + 14} Q${x - 12} ${y + 2} ${x - 9} ${y - 5} Q${x} ${y - 9} ${x + 9} ${y - 5} Q${x + 12} ${y + 2} ${x} ${y + 14}Z`, '#ff4d6d') +
    path(`M${x - 6} ${y - 6} L${x} ${y - 11} L${x + 6} ${y - 6}Z`, '#3f9a4a')).join('') + happy(50, 58),
  tulip: () => stroke('M50 78 V46', '#3f9a4a', 4) + leafPair(66) +
    path('M34 24 Q50 56 66 24 L58 34 L50 20 L42 34Z', '#ff6bb5') + oval(50, 38, 15, 12, '#ff6bb5') + happy(50, 38),
  sunflower: () => stroke('M50 78 V44', '#3f9a4a', 5) + leafPair(64) + flower(50, 32, 12, 14, '#ffd93d', '#8a5530') + happy(50, 32),
  pumpkin: () => oval(50, 54, 28, 22, '#ff9f43') + oval(36, 54, 12, 22, '#ff8a1f', 'stroke="none" opacity=".7"') + oval(64, 54, 12, 22, '#ff8a1f', 'stroke="none" opacity=".7"') +
    box(46, 26, 8, 10, '#5a8a3a', 2) + stroke('M54 30 Q64 22 62 34', '#3f9a4a', 2.5) + happy(50, 52),
  rose: () => stroke('M50 78 V50', '#3f9a4a', 4) + leafPair(66) +
    flower(50, 38, 7, 11, ['#ff5d73', '#ffa24d', '#ffd93d', '#6fe08a', '#5ab4ff', '#a77bff', '#ff6bcb'], '#fff') + happy(50, 38),
  mushroom: () => box(43, 50, 14, 26, '#fff3e0', 4) + path('M22 54 Q50 14 78 54Z', '#ff5d73') +
    [[38, 40], [56, 34], [64, 46]].map(([x, y]) => oval(x, y, 4, 3.5, '#ffffff', 'stroke="none"')).join('') + happy(50, 64),
  clover: () => stroke('M50 78 V58', '#3f9a4a', 4) + [[38, 50], [62, 50], [50, 36], [50, 62]].map(([x, y]) => oval(x, y, 13, 13, '#4cc468')).join('') + happy(50, 50),
  carrot: () => path('M32 42 Q50 92 68 42 Q50 34 32 42Z', '#ff8a1f') + stroke('M50 40 V22', '#3f9a4a', 4) +
    oval(40, 26, 5, 10, '#4cc468', 'transform="rotate(-20 40 26)"') + oval(60, 26, 5, 10, '#4cc468', 'transform="rotate(20 60 26)"') + happy(50, 50),
  lavender: () => stroke('M50 78 V30', '#3f9a4a', 4) + leafPair(66) +
    [22, 30, 38, 46].map(y => oval(43, y, 5, 4, '#a77bff') + oval(57, y, 5, 4, '#a77bff')).join('') + oval(50, 16, 5, 5, '#a77bff') + happy(50, 34),
  blueberry: () => [[36, 58], [64, 58], [50, 42]].map(([x, y]) => oval(x, y, 15, 15, '#5a7bff') + star(x, y - 11, 4, '#3a4fb0')).join('') + happy(50, 52),
  tomato: () => oval(50, 56, 27, 22, '#ff4d4d') + path('M36 38 L50 30 L64 38 L50 44Z', '#3f9a4a') + stroke('M50 34 V24', '#3f9a4a', 3) + happy(50, 58),
  cactus: () => box(37, 26, 26, 50, '#4cb86a', 12) + box(18, 40, 12, 24, '#4cb86a', 6) + box(70, 34, 12, 24, '#4cb86a', 6) +
    box(18, 52, 30, 10, '#4cb86a', 5) + oval(50, 24, 6, 5, '#ff6bb5') + happy(50, 50),
  watermelon: () => path('M18 44 Q50 100 82 44Z', '#ff5d73') + stroke('M18 44 Q50 100 82 44', '#2f9e55', 6) +
    [[40, 56], [60, 56], [50, 68]].map(([x, y]) => oval(x, y, 2, 3, '#2b1a45', 'stroke="none"')).join('') + happy(50, 50),
  moonflower: () => stroke('M50 78 V48', '#3f9a4a', 4) + leafPair(66) + flower(50, 36, 8, 12, '#e6e0ff', '#ffe58a') + happy(50, 36) + star(24, 28, 6, '#c9b8ff'),
  blossom: () => stroke('M18 76 Q46 66 78 28', '#8a5530', 5) + flower(34, 58, 5, 10, '#ffc0d9', '#ff6b9d') +
    flower(62, 40, 5, 10, '#ffc0d9', '#ff6b9d') + flower(76, 22, 5, 7, '#ffc0d9', '#ff6b9d') + happy(34, 58),
  crystal: () => stroke('M50 78 V46', '#3f9a4a', 4) + leafPair(66) + path('M34 24 Q50 56 66 24 L58 34 L50 20 L42 34Z', '#6fe0ff') +
    oval(50, 38, 15, 12, '#6fe0ff') + path('M44 30 L50 24 L50 46Z', '#d8f8ff', 'stroke="none" opacity=".8"') + happy(50, 40) + star(78, 40, 6, '#d8f8ff'),
  cloud: () => [[34, 52, 16], [50, 42, 19], [66, 52, 16]].map(([x, y, r]) => oval(x, y, r, r - 2, '#ffffff')).join('') + oval(50, 56, 30, 12, '#ffffff') +
    happy(50, 52) + star(20, 26, 6, '#ffd93d') + star(80, 30, 5, '#ff6bcb') + star(70, 74, 5, '#a77bff'),
};

function plantArt(id, stage) {
  const bits = [
    () => oval(50, 76, 4, 3, '#4a2a14'),
    () => stroke('M50 78 V62', '#3f9a4a', 3) + leafPair(62),
    () => stroke('M50 78 V48', '#3f9a4a', 4) + leafPair(64) + leafPair(54) + oval(50, 44, 6, 8, '#9ad46a'),
    RIPE[id],
  ];
  return svg('0 0 100 100', SOIL + bits[stage]() + (stage === 3 ? star(80, 24, 9, '#ffd93d') : ''));
}
const stageOf = (plot) => (ripe(state, plot) ? 3 : plot.grown === 0 ? 0 : plot.grown / daysFor(state, plot.plant) < .5 ? 1 : 2);

function render() {
  $('days').textContent = `Day ${state.day}`;
  $('coins').textContent = `💰 ${state.coins}`;
  $('sky').textContent = state.weather === 'rain' ? '🌧️ Rainy day' : '☀️ Sunny day';
  $('seeds').innerHTML = Object.keys(PLANTS).map(id => `<button data-seed="${id}" aria-pressed="${chosen === id}"
    ${state.coins < PLANTS[id].cost ? 'class="dim"' : ''}>${plantArt(id, 3)}${PLANTS[id].name}<br>💰${PLANTS[id].cost} → 💰${worthOf(state, id)}<br>${daysFor(state, id)} days</button>`).join('');
  $('plots').innerHTML = state.plots.map((plot, i) => {
    if (!plot.plant) return `<button data-plot="${i}" aria-label="Empty patch ${i + 1}">${svg('0 0 100 100', SOIL)}Plant here</button>`;
    const isRipe = ripe(state, plot);
    const note = isRipe ? 'Ready! 🎉' : plot.watered ? 'Watered 💧' : 'Thirsty';
    return `<button data-plot="${i}" class="${isRipe ? 'ripe' : plot.watered ? '' : 'thirsty'}" aria-label="${PLANTS[plot.plant].name}: ${note}">
      ${plantArt(plot.plant, stageOf(plot))}${note}</button>`;
  }).join('');
  $('book').innerHTML = Object.keys(PLANTS).map(id => `<span>${state.picked[id] ? `${PLANTS[id].name} ×${state.picked[id]}` : '? ? ?'}</span>`).join('');
  $('shop').hidden = !shopOpen;
  $('open-shop').textContent = shopOpen ? 'Close the shop' : '🛍️ Garden shop';
  if (shopOpen) renderShop();
  persist();
}

function renderShop() {
  const item = (icon, name, about, label, data, off) => `<div class="item"><span class="icon">${icon}</span>
    <span><b>${name}</b><small>${about}</small></span><button ${data} ${off ? 'disabled' : ''}>${label}</button></div>`;
  const ups = Object.keys(UPGRADES).map(id => {
    const u = UPGRADES[id], have = level(state, id), price = u.prices[have];
    return item(u.icon, `${u.name} ${u.prices.map((_, i) => (i < have ? '★' : '☆')).join('')}`, u.about,
      price === undefined ? 'All done!' : `💰${price}`, `data-up="${id}"`, price === undefined || state.coins < price);
  }).join('');
  const price = plotPrice(state);
  $('shop').innerHTML = `<h3>Upgrades</h3>${ups}<h3>More room</h3>` +
    item('🌱', 'New patch of soil', `You have ${state.plots.length} patches`, price === undefined ? 'Full!' : `💰${price}`, 'data-plot-buy="1"', price === undefined || state.coins < price);
}

$('seeds').addEventListener('click', e => {
  const b = e.target.closest('[data-seed]');
  if (!b) return;
  chosen = b.dataset.seed;
  sound('tap');
  say(`${PLANTS[chosen].name} seeds. Tap an empty patch!`);
  render();
});

$('plots').addEventListener('click', e => {
  const b = e.target.closest('[data-plot]');
  if (!b) return;
  const i = Number(b.dataset.plot), plot = state.plots[i];
  if (!plot.plant) {
    if (plant(state, i, chosen)) { sound('pop'); say(`You planted a ${PLANTS[chosen].name.toLowerCase()}!`); }
    else say(`You need 💰${PLANTS[chosen].cost} for ${PLANTS[chosen].name.toLowerCase()} seeds. Try a cheaper one!`);
  } else if (ripe(state, plot)) {
    const name = PLANTS[plot.plant].name;
    const coins = harvest(state, i);
    sound('coins');
    sparkle(b, 14, 70);
    say(`${name} picked! +${coins} coins`);
  } else if (water(state, i)) {
    sound('splash');
    say('Glug glug. 💧 Thank you!');
  } else say(plot.watered ? 'It has water. It will grow tonight!' : 'Not ready yet.');
  render();
});

$('day').addEventListener('click', e => {
  e.target.blur();
  const result = nextDay(state);
  sound(result.rain ? 'splash' : 'chime');
  say(result.rain ? '🌧️ It rained in the night! Everything grew.' : '🌅 Good morning! Thirsty plants didn\'t grow.');
  if (result.gift) say(`A kind cat left ${result.gift} coins for seeds. 🐱`);
  render();
});

$('open-shop').addEventListener('click', () => { shopOpen = !shopOpen; render(); });
$('shop').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const ok = b.dataset.up ? buyUpgrade(state, b.dataset.up) : buyPlot(state);
  if (!ok) return;
  sound('coins');
  sparkle(b, 20, 80);
  say(b.dataset.up ? `${UPGRADES[b.dataset.up].name} upgraded!` : 'A new patch of soil!');
  render();
});

render();
say('Pick a seed, then tap an empty patch.');
