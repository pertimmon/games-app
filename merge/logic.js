// Pure game logic: no DOM access, and nothing here depends on time.
const COLS = 6;
const CELLS = 30;
const LEVELS = ['Tea leaf', 'Pot of tea', 'Milk tea', 'Boba tea', 'Fancy boba', 'Royal boba'];
const CHAINS = {
  classic: { name: '', liquid: '#d9a066', unlock: 0 },
  berry: { name: 'Strawberry', liquid: '#ff8fb8', unlock: 6 },     // orders served to unlock
};
const TOP = LEVELS.length - 1;

// Things to spend coins on. Upgrades have one price per step.
const UPGRADES = {
  basket: { icon: '🧺', name: 'Bigger basket', about: 'One more ingredient each press', prices: [60, 250] },
  leaves: { icon: '🌱', name: 'Tea garden', about: 'More ready-made pots of tea', prices: [40, 120, 300] },
  tips: { icon: '💝', name: 'Tip jar', about: 'Cats pay a quarter more', prices: [50, 150, 400] },
};
const LEAF_CHANCE = [.1, .25, .4, .55];
const THEMES = {
  wood: { name: 'Wooden table', price: 0 },
  sakura: { name: 'Cherry blossom', price: 80 },
  mint: { name: 'Mint garden', price: 150 },
  night: { name: 'Starry night', price: 300 },
};
const HATS = {
  none: { icon: '', name: 'No hats', price: 0 },
  bow: { icon: '🎀', name: 'Ribbons', price: 50 },
  flower: { icon: '🌸', name: 'Blossoms', price: 100 },
  tophat: { icon: '🎩', name: 'Top hats', price: 200 },
  crown: { icon: '👑', name: 'Crowns', price: 500 },
};
const WAND_PRICE = 40;
const SWAP_PRICE = 10;

// Fill in anything an older save doesn't have yet.
function addShop(state) {
  state.upgrades = Object.assign({ basket: 0, leaves: 0, tips: 0 }, state.upgrades);
  state.owned = state.owned || ['wood', 'none'];
  state.theme = state.theme || 'wood';
  state.hat = state.hat || 'none';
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

// Ask a cat to pick a different drink.
function swapOrder(state, slot, random = Math.random) {
  const old = state.orders[slot];
  if (!pay(state, SWAP_PRICE)) return false;
  let next = makeOrder(state.served, random);
  while (same(old, next)) next = makeOrder(state.served);
  state.orders[slot] = Object.assign({ cat: old.cat }, next);
  return true;
}

const nameOf = item => `${CHAINS[item.chain].name} ${LEVELS[item.level]}`.trim();
const same = (a, b) => !!a && !!b && a.chain === b.chain && a.level === b.level;
const unlocked = served => Object.keys(CHAINS).filter(c => served >= CHAINS[c].unlock);
const any = (list, random) => list[Math.floor(random() * list.length)];

// Put a fresh ingredient in a random empty square. Returns its square, or -1 if full.
function deliver(board, served, random = Math.random, garden = 0) {
  const empty = board.flatMap((item, i) => (item ? [] : [i]));
  if (!empty.length) return -1;
  const at = any(empty, random);
  board[at] = { chain: any(unlocked(served), random), level: random() < LEAF_CHANCE[garden] ? 1 : 0 };
  return at;
}

// Drag one square onto another. There are far fewer kinds of item than squares,
// so a full board always holds a matching pair and can't get stuck.
function moveItem(board, from, to) {
  const item = board[from];
  if (!item || from === to) return null;
  if (same(item, board[to]) && item.level < TOP) {
    board[to] = { chain: item.chain, level: item.level + 1 };
    board[from] = null;
    return 'merge';
  }
  [board[from], board[to]] = [board[to], item];
  return 'move';
}

// Cats ask for fancier drinks as the café becomes better known.
function makeOrder(served, random = Math.random) {
  const highest = Math.min(TOP, 2 + Math.floor(served / 5));
  const low = Math.max(1, highest - 2);
  return { chain: any(unlocked(served), random), level: low + Math.floor(random() * (highest - low + 1)) };
}
const reward = (order, tips = 0) => Math.round(2 ** order.level * 2 * (1 + tips / 4));

function newGame(random = Math.random) {
  const state = { board: Array(CELLS).fill(null), coins: 0, served: 0, orders: [] };
  for (let i = 0; i < 6; i++) deliver(state.board, 0, random);
  state.orders = [0, 1, 2].map(i => ({ cat: i, ...(i ? makeOrder(0, random) : { chain: 'classic', level: 1 }) }));
  return addShop(state);
}

// Hand a cat its drink, if it is on the board.
function serve(state, slot, random = Math.random) {
  const order = state.orders[slot];
  const at = state.board.findIndex(item => same(item, order));
  if (at < 0) return 0;
  state.board[at] = null;
  state.served++;
  const coins = reward(order, state.upgrades.tips);
  state.coins += coins;
  state.orders[slot] = { cat: order.cat, ...makeOrder(state.served, random) };
  return coins;
}
