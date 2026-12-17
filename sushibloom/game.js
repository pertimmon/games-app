const $ = id => document.getElementById(id);
const SAVE_KEY = 'sushibloom.save';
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
const rice = (cx, cy, rx, ry) => oval(cx, cy, rx, ry, '#ffffff') + oval(cx - rx / 3, cy - ry / 3, rx / 4, ry / 5, '#ffffff', 'stroke="none" opacity=".7"');
const dots = (list, colour) => list.map(([x, y]) => oval(x, y, 3, 3, colour, 'stroke="none"')).join('');
const nigiri = (cx, cy, fish, dark) => rice(cx, cy + 6, 22, 11) +
  path(`M${cx - 26} ${cy - 1} Q${cx} ${cy - 22} ${cx + 26} ${cy - 1} Q${cx + 24} ${cy + 8} ${cx} ${cy + 7} Q${cx - 24} ${cy + 8} ${cx - 26} ${cy - 1}Z`, fish) +
  stroke(`M${cx - 12} ${cy - 8} Q${cx - 7} ${cy - 1} ${cx - 9} ${cy + 3} M${cx + 2} ${cy - 11} Q${cx + 7} ${cy - 3} ${cx + 4} ${cy + 3}`, dark, 2);
const slice = (cx, cy, r, fish) => oval(cx, cy, r, r, '#2f5a3a') + oval(cx, cy, r * .76, r * .76, '#ffffff', 'stroke="none"') + oval(cx, cy, r * .4, r * .4, fish, 'stroke="none"');

function picture(item) {
  const { fish, dark } = CHAINS[item.chain];
  return svg('0 0 100 100', [
    // 0: the fresh ingredient
    () => item.chain === 'salmon'
      ? path('M12 62 Q22 28 60 30 Q92 34 88 58 Q70 76 40 74 Q20 74 12 62Z', fish) + stroke('M30 42 Q42 56 34 68 M48 36 Q60 52 52 70 M66 38 Q76 52 70 66', '#ffffffbb', 3)
      : item.chain === 'tuna'
      ? box(16, 34, 68, 40, fish, 10) + box(16, 34, 68, 12, dark, 8) + stroke('M26 58 H74', '#ffffff66', 3)
      : path('M16 40 Q50 22 84 40 L84 68 Q50 84 16 68Z', fish) + stroke('M20 50 Q50 64 80 50 M22 60 Q50 74 78 60', dark, 3),
    // 1: a rice ball with seaweed
    () => path('M50 14 Q64 36 82 76 Q84 86 74 86 H26 Q16 86 18 76 Q36 36 50 14Z', '#ffffff') +
      path('M34 62 H66 L70 86 H30Z', '#2f5a3a') + oval(50, 46, 7, 7, fish) + dots([[44, 40], [57, 52]], dark),
    // 2: nigiri
    () => nigiri(50, 54, fish, dark),
    // 3: a sliced roll
    () => slice(30, 64, 20, fish) + slice(70, 64, 20, fish) + slice(50, 30, 20, fish),
    // 4: a platter with a bit of everything
    () => box(8, 66, 84, 16, '#c98a55', 6) + box(8, 60, 84, 10, '#e8b277', 5) + nigiri(34, 50, fish, dark) + slice(72, 48, 13, fish) +
      oval(52, 30, 7, 5, '#8bd05a') + stroke('M52 30 q5 -10 10 -6', '#2f7a3f', 3),
    // 5: a royal golden boat with a crown
    () => path('M8 62 H92 Q86 90 62 90 H38 Q14 90 8 62Z', '#ffd93d') + nigiri(34, 52, fish, dark) + slice(70, 52, 13, fish) +
      path('M30 28 L26 6 L40 18 L50 2 L60 18 L74 6 L70 28Z', '#ffd93d') + oval(50, 20, 4, 4, '#e8356f') + star(12, 40, 8, '#fff') + star(90, 36, 7, '#fff'),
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
      <button class="swap" data-swap="${slot}" ${state.coins < SWAP_PRICE ? 'disabled' : ''}>New wish 💰${SWAP_PRICE}</button>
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
  $('wand').disabled = !picked || picked.level >= TOP || state.coins < WAND_PRICE;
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
  const result = moveItem(state.board, from, to, LUCK[state.upgrades.lucky]);
  selected = null;
  render();
  if (result === 'merge' || result === 'lucky') {
    const item = state.board[to];
    sound(item.level > 2 ? 'chime' : 'pop');
    sparkle($('board').children[to], 4 + item.level * 3, 30 + item.level * 8);
    say(result === 'lucky' ? `🍀 Lucky! You made ${nameOf(item)}!` : `You made ${nameOf(item)}!`);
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
  selected = null;
  say(`${cat} purrs happily! +${coins} coins`);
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
