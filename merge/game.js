const $ = id => document.getElementById(id);
const SAVE_KEY = 'bobabloom.save';
const CAT_NAMES = VISITORS.map(id => id[0].toUpperCase() + id.slice(1));

let state;
let selected = null;
try { state = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch {}
if (!state || !state.board || !state.orders || state.board.length > CELLS) state = newGame();
addShop(state);
state.board = state.board.map(item => (item && CHAINS[item.chain] ? item : null));
state.orders = state.orders.map(o => (CHAINS[o.chain] ? o : Object.assign({ cat: o.cat }, makeOrder(state.served))));
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} };

const say = text => { $('message').textContent = text; };

// ---- pictures of the six stages ----
const pearls = (dots, colour) => dots.map(([x, y]) => oval(x, y, 4, 4, colour, 'stroke="none"')).join('');
const glass = (liquid, inside = '') =>
  path('M27 30 H73 L68 86 Q67 90 62 90 H38 Q33 90 32 86Z', '#ffffff') +
  path('M30 42 H70 L66 84 Q65 87 61 87 H39 Q35 87 34 84Z', liquid, 'stroke="none"') + inside;
const straw = stroke('M54 44 L66 8', '#5ab4ff', 6);
const BOBA = [[42, 80], [51, 81], [60, 79], [46, 72], [56, 72]];

function picture(item) {
  const { liquid } = CHAINS[item.chain];
  const { pearl: dark, leaf } = CHAINS[item.chain];
  return svg('0 0 100 100', [
    // 0: the ingredient the flavour starts from
    () => item.chain === 'mango'
      ? path('M30 34 Q62 12 80 38 Q94 70 60 86 Q26 96 18 68 Q14 46 30 34Z', leaf) + stroke('M32 34 L26 20', '#2f7a3f', 5) +
        path('M28 22 Q44 6 56 18 Q44 32 28 22Z', '#6fce6a')
      : item.chain === 'berry'
      ? path('M50 88 Q20 62 24 42 Q32 28 50 38 Q68 28 76 42 Q80 62 50 88Z', leaf) +
        path('M34 34 L50 40 L66 34 L58 26 L50 32 L42 26Z', '#4ca85a') +
        pearls([[40, 52], [56, 50], [48, 66], [62, 62]], '#ffe680')
      : path('M18 78 Q16 24 82 18 Q84 72 34 80Z', leaf) + stroke('M20 84 Q40 56 66 34', '#2f7a3f', 4),
    // 1: a teapot
    () => stroke('M70 46 Q92 46 84 66 Q80 74 70 70', LINE, 6) + path('M28 52 Q8 46 12 30 Q22 30 32 46Z', liquid) +
      oval(50, 60, 27, 24, liquid) + box(36, 30, 28, 9, '#fff3df', 4) + oval(50, 27, 6, 5, '#fff3df'),
    // 2: a cup of milk tea
    () => glass(liquid),
    // 3: with pearls and a straw
    () => straw + glass(liquid, pearls(BOBA, dark)),
    // 4: topped with cream and a cherry
    () => straw + glass(liquid, pearls(BOBA, dark)) +
      path('M26 34 Q22 20 38 22 Q42 8 56 16 Q74 12 74 34Z', '#fff8ee') + oval(40, 14, 7, 7, '#e8356f'),
    // 5: royal, in a golden cup with a crown
    () => stroke('M62 40 L76 10', '#ff6bcb', 6) +
      path('M22 38 H78 L68 84 Q66 92 58 92 H42 Q34 92 32 84Z', '#ffd93d') +
      pearls(BOBA.map(([x, y]) => [x, y - 3]), dark) +
      path('M28 38 L24 10 L38 24 L50 6 L62 24 L76 10 L72 38Z', '#ffd93d') +
      oval(50, 30, 4, 4, '#e8356f') + star(16, 56, 9, '#fff') + star(86, 62, 7, '#fff'),
  ][item.level]());
}

function render() {
  $('coins').textContent = `💰 ${state.coins}`;
  $('served').textContent = `😺 ${state.served} served`;

  const hat = HATS[state.hat].icon;
  $('orders').innerHTML = state.orders.map((o, slot) => {
    const ready = state.board.some(item => same(item, o));
    return `<div class="order">
      <div class="cat">${sittingCat(VISITORS[o.cat])}<span class="hat">${hat}</span></div>
      <div class="want">${picture(o)}</div>
      <small>${CAT_NAMES[o.cat]} wants<br><b>${nameOf(o)}</b></small>
      <button data-serve="${slot}" ${ready ? '' : 'disabled'}>Serve 💰${reward(o, state.upgrades.tips)}</button>
      <button class="swap" data-swap="${slot}" ${state.coins < swapPrice(state) ? 'disabled' : ''}>New wish ${swapPrice(state) ? '💰' + swapPrice(state) : 'free!'}</button>
    </div>`;
  }).join('');

  const wanted = item => state.orders.some(o => same(item, o));
  [...$('board').children].forEach((cell, i) => {
    const item = state.board[i];
    cell.innerHTML = item ? `${picture(item)}<span>${item.level + 1}</span>` : '';
    cell.className = [selected === i && 'selected', item && wanted(item) && 'wanted',
      selected !== null && selected !== i && same(item, state.board[selected]) && item.level < TOP && 'match']
      .filter(Boolean).join(' ');
    cell.setAttribute('aria-label',
      `Square ${i + 1}: ${item ? nameOf(item) : 'empty'}`);
  });

  $('board').className = `theme-${state.theme}`;
  const picked = state.board[selected];
  const wp = wandPrice(state);
  $('wand').textContent = `🔮 Magic wand 💰${wp}`;
  $('wand').disabled = !picked || picked.level >= TOP || state.coins < wp;
  $('twin').disabled = !picked || state.coins < DUPE_PRICE || state.board.every(Boolean);
  $('dye').disabled = !picked || state.coins < DYE_PRICE;
  $('mix').disabled = state.coins < MIX_PRICE;
  $('treat').textContent = state.treats ? `🐟 Cat treat 💰${TREAT_PRICE} (${state.treats} left)` : `🐟 Cat treat 💰${TREAT_PRICE}`;
  $('treat').disabled = state.coins < TREAT_PRICE;
  $('charm').textContent = state.charm ? '🍀 Charm ready!' : `🍀 Lucky charm 💰${CHARM_PRICE}`;
  $('charm').disabled = state.charm || state.coins < CHARM_PRICE;
  $('bin').disabled = !picked;
  renderShop();

  $('ladder').innerHTML = FLAVOURS.map(chain => '<div>' +
    LEVELS.map((_, level) => `<figure>${picture({ chain, level })}<figcaption>${level + 1}</figcaption></figure>`)
      .join('<i>➜</i>') + '</div>').join('');
  persist();
}

// One shop row: a picture, what it is, and a button to get it.
const row = (icon, name, about, label, data, off) => `<div class="item">
  <span class="icon">${icon}</span><span><b>${name}</b><small>${about}</small></span>
  <button ${data} ${off ? 'disabled' : ''}>${label}</button></div>`;

function renderShop() {
  const upgrades = Object.keys(UPGRADES).map(id => {
    const u = UPGRADES[id];
    const have = state.upgrades[id];
    const price = u.prices[have];
    const stars = u.prices.map((_, i) => (i < have ? '★' : '☆')).join('');
    return row(u.icon, `${u.name} ${stars}`, u.about, price ? `💰${price}` : 'All done!',
      `data-upgrade="${id}"`, !price || state.coins < price);
  }).join('');

  const extras = (kind, list, icon) => Object.keys(list).map(id => {
    const item = list[id];
    const owned = state.owned.includes(id);
    const using = state[kind] === id;
    return row(icon(id, item), item.name, owned ? 'Yours' : 'New', using ? 'In use' : owned ? 'Use' : `💰${item.price}`,
      `data-kind="${kind}" data-id="${id}"`, using || (!owned && state.coins < item.price));
  }).join('');

  $('shop').innerHTML = `<h2>Upgrades</h2>${upgrades}
    <h2>Table colours</h2>${extras('theme', THEMES, id => `<i class="swatch theme-${id}"></i>`)}
    <h2>Hats for the cats</h2>${extras('hat', HATS, (id, item) => item.icon || '🐱')}`;
}

function move(from, to) {
  const before = state.board.filter(Boolean).length;
  const luck = state.charm ? 1 : LUCK[state.upgrades.lucky];
  const result = moveItem(state.board, from, to, luck, Math.random, ECHO[state.upgrades.echo]);
  const echoed = result !== 'move' && state.board.filter(Boolean).length === before;
  if (state.charm && (result === 'lucky' || result === 'merge')) state.charm = false;
  selected = null;
  render();
  if (echoed) say('🔁 Echo! A free ingredient appeared.');
  if (result === 'merge' || result === 'lucky') {
    const item = state.board[to];
    sound(item.level > 2 ? 'chime' : 'pop');
    sparkle($('board').children[to], 4 + item.level * 3, 30 + item.level * 8);
    say((result === 'lucky' ? `🍀 Lucky! You made ${nameOf(item)}!` : `You made ${nameOf(item)}!`) + (echoed ? ' 🔁 Echo! A free ingredient appeared.' : ''));
    if (item.level === TOP) confetti(60);
  }
}

function tap(i) {
  if (selected !== null && selected !== i) return move(selected, i);
  selected = selected === i || !state.board[i] ? null : i;
  if (selected !== null) say(`${nameOf(state.board[i])}. Tap its twin to merge them.`);
  render();
}

// ---- tapping and dragging ----
for (let i = 0; i < CELLS; i++) $('board').append(document.createElement('button'));
const indexOf = el => [...$('board').children].indexOf(el && el.closest('#board button'));

let drag = null;
let dragged = false;
$('board').addEventListener('pointerdown', e => {
  const i = indexOf(e.target);
  dragged = false;
  if (i < 0 || !state.board[i] || e.button !== 0) return;
  drag = { from: i, x: e.clientX, y: e.clientY, ghost: null };
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'ghost';
    drag.ghost.innerHTML = picture(state.board[drag.from]);
    document.body.append(drag.ghost);
    selected = drag.from;
    render();
  }
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
});
function endDrag(e) {
  if (!drag) return;
  const { from, ghost } = drag;
  drag = null;
  if (!ghost) return;              // it was only a tap: the click handles it
  ghost.remove();
  dragged = true;
  const to = e.type === 'pointerup' ? indexOf(document.elementFromPoint(e.clientX, e.clientY)) : -1;
  if (to >= 0) move(from, to);
  else { selected = null; render(); }
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
$('board').addEventListener('click', e => {
  const i = indexOf(e.target);
  if (i >= 0 && !(dragged && e.detail)) tap(i);
  dragged = false;
});

$('supply').addEventListener('click', () => {
  const places = deliverAll(state);
  if (places.length > FLAVOURS.length + state.upgrades.basket) say('🎁 Surprise! A fancier extra fell out.');
  if (!places.length) return say('The table is full! Merge some twins, or throw something away.');
  sound('bounce');
  selected = null;
  render();
  places.forEach(at => sparkle($('board').children[at], 3, 24));
});

$('bin').addEventListener('click', () => {
  if (selected === null) return;
  state.board[selected] = null;
  selected = null;
  sound('whoosh');
  say('Thrown away!');
  render();
});

$('wand').addEventListener('click', () => {
  const at = selected;
  if (at === null || !useWand(state, at)) return;
  selected = null;
  render();
  sparkle($('board').children[at], 20, 70);
  sound('chime');
  say(`✨ Abracadabra! ${nameOf(state.board[at])}!`);
});

$('twin').addEventListener('click', () => {
  const at = selected;
  const to = at === null ? -1 : useTwin(state, at);
  if (to < 0) return;
  render();
  sparkle($('board').children[to], 15, 60);
  sound('chime');
  say(`🪞 A twin ${nameOf(state.board[to])} appeared!`);
});

$('dye').addEventListener('click', () => {
  const at = selected;
  if (at === null || !useDye(state, at)) return;
  render();
  sparkle($('board').children[at], 15, 60);
  sound('chime');
  say(`🎨 Swirl! It is now ${nameOf(state.board[at])}.`);
});

$('mix').addEventListener('click', () => {
  const merges = useMix(state);
  if (!merges) return say('No spare pairs to mix. Pairs the cats want are left alone.');
  selected = null;
  render();
  confetti(30);
  sound('chime');
  say(`🌀 Mega mix! ${merges} merges!`);
});

$('tidy').addEventListener('click', () => {
  tidy(state.board);
  selected = null;
  sound('whoosh');
  say('🧽 All tidy!');
  render();
});

$('treat').addEventListener('click', () => {
  if (!buyTreat(state)) return;
  sparkle($('treat'), 20, 60);
  sound('coins');
  say(`🐟 Yum! Your next ${state.treats} drinks pay double.`);
  render();
});

$('charm').addEventListener('click', () => {
  if (!buyCharm(state)) return;
  sparkle($('charm'), 20, 60);
  sound('chime');
  say('🍀 Your next merge will jump two steps!');
  render();
});

$('open-shop').addEventListener('click', () => {
  const opening = $('shop').hidden;
  $('shop').hidden = !opening;
  $('open-shop').textContent = opening ? 'Close the shop' : '🛍️ Shop';
  if (opening) $('shop').scrollIntoView();
});

$('shop').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { upgrade, kind, id } = b.dataset;
  if (!(upgrade ? buyUpgrade(state, upgrade) : choose(state, kind, id))) return;
  sparkle(b, 25, 80);
  sound('coins');
  say(upgrade ? `${UPGRADES[upgrade].name} upgraded!` : 'Looking lovely!');
  render();
});

$('orders').addEventListener('click', e => {
  const swap = e.target.closest('[data-swap]');
  if (swap) {
    if (swapOrder(state, Number(swap.dataset.swap))) { say('Meow! Something else, please.'); render(); }
    return;
  }
  const b = e.target.closest('[data-serve]');
  if (!b) return;
  const cat = CAT_NAMES[state.orders[b.dataset.serve].cat];
  sparkle(b, 20, 70);
  sound('coins');
  const coins = serve(state, Number(b.dataset.serve));
  if (!coins) return;
  if (state.upgrades.cheer && state.streak > 1) say(`${cat} purrs! 🎉 ${state.streak} in a row! +${coins} coins`);
  else say(`${cat} purrs happily! +${coins} coins`);
  selected = null;
  render();
});

// Starting over wipes progress, so it takes a second tap.
$('reset').addEventListener('click', () => {
  const b = $('reset');
  if (!b.dataset.sure) {
    b.dataset.sure = 'yes';
    b.textContent = 'Tap again to erase everything';
    return;
  }
  delete b.dataset.sure;
  b.textContent = 'Start over';
  state = newGame();
  selected = null;
  render();
});
$('reset').addEventListener('blur', () => { delete $('reset').dataset.sure; $('reset').textContent = 'Start over'; });

render();
say('Press the basket for ingredients, then merge twins together.');
