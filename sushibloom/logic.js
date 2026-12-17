// Pure game logic: no DOM access, and nothing here depends on time.
const CELLS = 48;          // 8 across on wide screens, 6 across on phones
const COUNTER = 6;          // cats waiting at once
const LEVELS = ['Fresh', 'rice ball', 'nigiri', 'roll', 'platter', 'royal boat'];
// Every kind of sushi is on the menu from the start. The colours are for the pictures.
const CHAINS = {
  salmon: { name: 'Salmon', base: 'Salmon fillet', fish: '#ff8a65', dark: '#e0623e' },
  tuna: { name: 'Tuna', base: 'Tuna steak', fish: '#e0405a', dark: '#b8203c' },
  egg: { name: 'Egg', base: 'Egg omelette', fish: '#ffd93d', dark: '#e0a800' },
};
const TOP = LEVELS.length - 1;

// Things to spend coins on. Upgrades have one price per step.
const UPGRADES = {
  basket: { icon: '🧺', name: 'Bigger basket', about: 'One extra ingredient each press', prices: [60, 250] },
  leaves: { icon: '🌱', name: 'Rice paddy', about: 'More ready-made rice balls', prices: [40, 120, 300] },
  tips: { icon: '💝', name: 'Tip jar', about: 'Cats pay a quarter more', prices: [50, 150, 400] },
  lucky: { icon: '🍀', name: 'Lucky paw', about: 'Some merges jump up two steps', prices: [80, 200, 450] },
};
const LUCK = [0, .08, .15, .22];
const LEAF_CHANCE = [.1, .25, .4, .55];
const THEMES = {
  wood: { name: 'Wooden table', price: 0 },
  sakura: { name: 'Cherry blossom', price: 80 },
  mint: { name: 'Mint garden', price: 150 },
  night: { name: 'Starry night', price: 300 },
  ocean: { name: 'Ocean waves', price: 120 },
  sunset: { name: 'Sunset', price: 200 },
  candy: { name: 'Candy stripes', price: 350 },
  rainbow: { name: 'Rainbow', price: 600 },
};
const HATS = {
  none: { icon: '', name: 'No hats', price: 0 },
  bow: { icon: '🎀', name: 'Ribbons', price: 50 },
  flower: { icon: '🌸', name: 'Blossoms', price: 100 },
  tophat: { icon: '🎩', name: 'Top hats', price: 200 },
  crown: { icon: '👑', name: 'Crowns', price: 500 },
  berry: { icon: '🍓', name: 'Strawberries', price: 60 },
  mushroom: { icon: '🍄', name: 'Mushrooms', price: 90 },
  phones: { icon: '🎧', name: 'Headphones', price: 150 },
  grad: { icon: '🎓', name: 'Clever caps', price: 250 },
  star: { icon: '🌟', name: 'Stars', price: 350 },
};
const WAND_PRICE = 40;
const SWAP_PRICE = 10;

// Fill in anything an older save doesn't have yet.
function addShop(state) {
  state.upgrades = Object.assign({ basket: 0, leaves: 0, tips: 0, lucky: 0 }, state.upgrades);
  state.owned = state.owned || ['wood', 'none'];
  state.theme = state.theme || 'wood';
  state.hat = state.hat || 'none';
  // Older saves had a smaller table and a shorter counter.
  while (state.board && state.board.length < CELLS) state.board.push(null);
  while (state.orders && state.orders.length && state.orders.length < COUNTER) {
    state.orders.push(Object.assign({ cat: nextCat(state.orders) }, makeOrder(state.served)));
  }
  return state;
}

function pay(state, price) {
  if (state.coins < price) return false;
  state.coins -= price;
  return true;
}

function buyUpgrade(state, id) {
  const price = UPGRADES[id].prices[state.upgrades[id]];
  if (price === undefined || !pay(state, price)) return false;
  state.upgrades[id]++;
  return true;
}

// Table colours and hats: pay once, then switch whenever you like.
function choose(state, kind, id) {
  const item = (kind === 'theme' ? THEMES : HATS)[id];
  if (!state.owned.includes(id)) {
    if (!pay(state, item.price)) return false;
    state.owned.push(id);
  }
  state[kind] = id;
  return true;
}

// The sparkle wand turns one item into the next one up.
function useWand(state, at) {
  const item = state.board[at];
  if (!item || item.level >= TOP || !pay(state, WAND_PRICE)) return false;
  state.board[at] = { chain: item.chain, level: item.level + 1 };
  return true;
}

// Ask a cat to pick different sushi.
function swapOrder(state, slot, random = Math.random) {
  const old = state.orders[slot];
  if (!pay(state, SWAP_PRICE)) return false;
  let next = makeOrder(state.served, random);
  while (same(old, next)) next = makeOrder(state.served);
  state.orders[slot] = Object.assign({ cat: old.cat }, next);
  return true;
}

const nameOf = item => (item.level ? `${CHAINS[item.chain].name} ${LEVELS[item.level]}` : CHAINS[item.chain].base);
const same = (a, b) => !!a && !!b && a.chain === b.chain && a.level === b.level;
const FLAVOURS = Object.keys(CHAINS);
const any = (list, random) => list[Math.floor(random() * list.length)];

// Put a fresh ingredient in a random empty square. Returns its square, or -1 if full.
function deliver(board, random = Math.random, garden = 0, flavour) {
  const empty = board.flatMap((item, i) => (item ? [] : [i]));
  if (!empty.length) return -1;
  const at = any(empty, random);
  board[at] = { chain: flavour || any(FLAVOURS, random), level: random() < LEAF_CHANCE[garden] ? 1 : 0 };
  return at;
}

// Drag one square onto another. There are far fewer kinds of item than squares,
// so a full board always holds a matching pair and can't get stuck.
function moveItem(board, from, to, luck = 0, random = Math.random) {
  const item = board[from];
  if (!item || from === to) return null;
  if (same(item, board[to]) && item.level < TOP) {
    const jump = item.level + 2 <= TOP && random() < luck;
    board[to] = { chain: item.chain, level: item.level + (jump ? 2 : 1) };
    board[from] = null;
    return jump ? 'lucky' : 'merge';
  }
  [board[from], board[to]] = [board[to], item];
  return 'move';
}

// One press of the basket: one of every kind at once, plus one more for each basket upgrade.
// Returns the squares that were filled.
function deliverAll(state, random = Math.random) {
  makeRoom(state.board);
  // Shuffled, so that a nearly full table doesn't always favour the same kinds.
  const order = FLAVOURS.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (let i = 0; i < state.upgrades.basket; i++) order.push(any(FLAVOURS, random));
  return order.map(flavour => deliver(state.board, random, state.upgrades.leaves, flavour)).filter(at => at >= 0);
}

// A full table might, rarely, hold no twins that can merge. Then the humblest item
// makes way, so the game can never get stuck. Returns its square, or -1 if nothing was needed.
function makeRoom(board) {
  const stuck = board.every(item => item) &&
    !board.some((a, i) => a.level < TOP && board.some((b, j) => i !== j && same(a, b)));
  if (!stuck) return -1;
  const at = board.reduce((low, item, i) => (item.level < board[low].level ? i : low), 0);
  board[at] = null;
  return at;
}

// Cats ask for fancier sushi as the restaurant becomes better known.
function makeOrder(served, random = Math.random) {
  const highest = Math.min(TOP, 2 + Math.floor(served / 5));
  const low = Math.max(1, highest - 2);
  return { chain: any(FLAVOURS, random), level: low + Math.floor(random() * (highest - low + 1)) };
}
const reward = (order, tips = 0) => Math.round(2 ** order.level * 2 * (1 + tips / 4));

function newGame(random = Math.random) {
  const state = { board: Array(CELLS).fill(null), coins: 0, served: 0, orders: [] };
  FLAVOURS.forEach(flavour => deliver(state.board, random, 0, flavour));
  state.orders = Array.from({ length: COUNTER }, (_, i) => i).map(i => ({ cat: i, ...(i ? makeOrder(0, random) : { chain: 'salmon', level: 1 }) }));
  return addShop(state);
}

// The cats who come to visit.
const VISITORS = ['mochi', 'biscuit', 'pepper', 'princess', 'domino', 'nimbus', 'clover'];
// Someone who isn't already waiting at the counter.
const nextCat = (orders, random = Math.random) =>
  any(VISITORS.map((_, i) => i).filter(i => !orders.some(o => o.cat === i)), random);

// Hand a cat its sushi, if it is on the board.
function serve(state, slot, random = Math.random) {
  const order = state.orders[slot];
  const at = state.board.findIndex(item => same(item, order));
  if (at < 0) return 0;
  state.board[at] = null;
  state.served++;
  const coins = reward(order, state.upgrades.tips);
  state.coins += coins;
  state.orders[slot] = { cat: nextCat(state.orders, random), ...makeOrder(state.served, random) };
  return coins;
}
