// Pure game logic: no DOM access, and nothing here depends on time.
const CELLS = 48;          // 8 across on wide screens, 6 across on phones
const COUNTER = 6;          // cats waiting at once
const LEVELS = ['Tea leaf', 'Pot of tea', 'Milk tea', 'Boba tea', 'Fancy boba', 'Royal boba'];
// Every flavour is on the menu from the start. The colours are for the pictures.
const CHAINS = {
  classic: { name: '', liquid: '#d9a066', leaf: '#6fce6a', pearl: '#3b2012' },
  berry: { name: 'Strawberry', liquid: '#ff8fb8', leaf: '#ff6b8f', pearl: '#b81f5c' },
  mango: { name: 'Mango', liquid: '#ffc04d', leaf: '#ffa81f', pearl: '#e0660a' },
};
const TOP = LEVELS.length - 1;

// Things to spend coins on. Upgrades have one price per step.
const UPGRADES = {
  basket: { icon: '🧺', name: 'Bigger basket', about: 'One extra ingredient each press', prices: [60, 250] },
  leaves: { icon: '🌱', name: 'Tea garden', about: 'More ready-made pots of tea', prices: [40, 120, 300] },
  tips: { icon: '💝', name: 'Tip jar', about: 'Cats pay a quarter more', prices: [50, 150, 400] },
  lucky: { icon: '🍀', name: 'Lucky paw', about: 'Some merges jump up two steps', prices: [80, 200, 450] },
  haggle: { icon: '🏷️', name: 'Cheap wishes', about: 'Cats change their minds for less', prices: [30, 90, 200] },
  polish: { icon: '🔮', name: 'Wand polish', about: 'The magic wand costs less', prices: [60, 180] },
  golden: { icon: '🌟', name: 'Golden tea', about: 'Some drinks pay double', prices: [100, 250, 500] },
  surprise: { icon: '🎁', name: 'Surprise basket', about: 'Sometimes a fancier extra falls out', prices: [90, 220, 500] },
  echo: { icon: '🔁', name: 'Echo merge', about: 'Merges sometimes make a free ingredient', prices: [120, 300, 600] },
  cheer: { icon: '🎉', name: 'Happy cats', about: 'Serve drinks back to back for a bonus', prices: [150, 350, 700] },
};
const GOLDEN = [0, .1, .2, .3];
const SURPRISE = [0, .15, .3, .45];
const ECHO = [0, .1, .2, .3];
const WAND_COSTS = [40, 30, 20];
const SWAP_COSTS = [10, 6, 3, 0];
const STREAK_BONUS = [0, 1, 2, 3];   // extra coins per drink in a streak (reset when you press the basket)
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
const WAND_PRICE = WAND_COSTS[0];
const SWAP_PRICE = SWAP_COSTS[0];
const DUPE_PRICE = 30;     // twin maker: copy an item
const DYE_PRICE = 15;      // flavour swirl: change an item's flavour
const MIX_PRICE = 80;      // mega mix: merge every spare pair
const TREAT_PRICE = 40;    // cat treat: the next few drinks pay double
const TREAT_SERVES = 3;
const CHARM_PRICE = 35;    // lucky charm: your next merge jumps two steps
const wandPrice = state => WAND_COSTS[state.upgrades.polish];
const swapPrice = state => SWAP_COSTS[state.upgrades.haggle];

// Fill in anything an older save doesn't have yet.
function addShop(state) {
  state.upgrades = Object.assign({ basket: 0, leaves: 0, tips: 0, lucky: 0, haggle: 0, polish: 0, golden: 0, surprise: 0, echo: 0, cheer: 0 }, state.upgrades);
  state.treats = state.treats || 0;
  state.charm = !!state.charm;
  state.streak = state.streak || 0;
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
  if (!item || item.level >= TOP || !pay(state, wandPrice(state))) return false;
  state.board[at] = { chain: item.chain, level: item.level + 1 };
  return true;
}

// Twin maker: copy an item into a random empty square. Returns that square, or -1.
function useTwin(state, at, random = Math.random) {
  const item = state.board[at];
  const empty = state.board.flatMap((x, i) => (x ? [] : [i]));
  if (!item || !empty.length || !pay(state, DUPE_PRICE)) return -1;
  const to = any(empty, random);
  state.board[to] = { chain: item.chain, level: item.level };
  return to;
}

// Flavour swirl: the item turns into the next flavour on the menu, at the same step.
function useDye(state, at) {
  const item = state.board[at];
  if (!item || !pay(state, DYE_PRICE)) return false;
  item.chain = FLAVOURS[(FLAVOURS.indexOf(item.chain) + 1) % FLAVOURS.length];
  return true;
}

// Mega mix: every pair of twins merges, again and again, until none are left.
// Anything a cat is waiting for is left alone. Returns how many merges happened.
function useMix(state) {
  const wanted = item => state.orders.some(o => same(o, item));
  const plan = () => {
    for (let i = 0; i < state.board.length; i++) {
      const a = state.board[i];
      if (!a || a.level >= TOP || wanted(a)) continue;
      const j = state.board.findIndex((b, k) => k > i && same(a, b));
      if (j >= 0) return [i, j];
    }
    return null;
  };
  if (!plan() || !pay(state, MIX_PRICE)) return 0;
  let merges = 0;
  for (let pair = plan(); pair; pair = plan()) {
    moveItem(state.board, pair[0], pair[1]);
    merges++;
  }
  return merges;
}

// Tidy up: put the table in order, best things first, grouped by flavour. Free.
function tidy(board) {
  const items = board.filter(Boolean).sort((a, b) =>
    b.level - a.level || FLAVOURS.indexOf(a.chain) - FLAVOURS.indexOf(b.chain));
  board.fill(null);
  items.forEach((item, i) => { board[i] = item; });
}

function buyTreat(state) {
  if (!pay(state, TREAT_PRICE)) return false;
  state.treats += TREAT_SERVES;
  return true;
}

function buyCharm(state) {
  if (state.charm || !pay(state, CHARM_PRICE)) return false;
  state.charm = true;
  return true;
}

// Ask a cat to pick a different drink.
function swapOrder(state, slot, random = Math.random) {
  const old = state.orders[slot];
  if (!pay(state, swapPrice(state))) return false;
  let next = makeOrder(state.served, random);
  while (same(old, next)) next = makeOrder(state.served);
  state.orders[slot] = Object.assign({ cat: old.cat }, next);
  return true;
}

const nameOf = item => `${CHAINS[item.chain].name} ${LEVELS[item.level]}`.trim();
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
function moveItem(board, from, to, luck = 0, random = Math.random, echo = 0) {
  const item = board[from];
  if (!item || from === to) return null;
  if (same(item, board[to]) && item.level < TOP) {
    const jump = item.level + 2 <= TOP && random() < luck;
    board[to] = { chain: item.chain, level: item.level + (jump ? 2 : 1) };
    board[from] = null;
    // Echo merge: now and then the merge leaves a free ingredient behind.
    if (echo && random() < echo) deliver(board, random);
    return jump ? 'lucky' : 'merge';
  }
  [board[from], board[to]] = [board[to], item];
  return 'move';
}

// One press of the basket: one of every flavour at once, plus one more for each basket upgrade.
// Returns the squares that were filled.
function deliverAll(state, random = Math.random) {
  makeRoom(state.board);
  state.streak = 0;
  // Shuffled, so that a nearly full table doesn't always favour the same flavours.
  const order = FLAVOURS.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (let i = 0; i < state.upgrades.basket; i++) order.push(any(FLAVOURS, random));
  const places = order.map(flavour => deliver(state.board, random, state.upgrades.leaves, flavour)).filter(at => at >= 0);
  // Surprise basket: sometimes a fancier extra falls out.
  if (random() < SURPRISE[state.upgrades.surprise]) {
    const at = deliver(state.board, random);
    if (at >= 0) { state.board[at].level = 2; places.push(at); }
  }
  return places;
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

// Cats ask for fancier drinks as the café becomes better known.
function makeOrder(served, random = Math.random) {
  const highest = Math.min(TOP, 2 + Math.floor(served / 5));
  const low = Math.max(1, highest - 2);
  return { chain: any(FLAVOURS, random), level: low + Math.floor(random() * (highest - low + 1)) };
}
const reward = (order, tips = 0) => Math.round(2 ** order.level * 2 * (1 + tips / 4));

function newGame(random = Math.random) {
  const state = { board: Array(CELLS).fill(null), coins: 0, served: 0, orders: [] };
  FLAVOURS.forEach(flavour => deliver(state.board, random, 0, flavour));
  state.orders = Array.from({ length: COUNTER }, (_, i) => i).map(i => ({ cat: i, ...(i ? makeOrder(0, random) : { chain: 'classic', level: 1 }) }));
  return addShop(state);
}

// The cats who come to visit.
const VISITORS = ['mochi', 'biscuit', 'pepper', 'princess', 'domino', 'nimbus', 'clover'];
// Someone who isn't already waiting at the counter.
const nextCat = (orders, random = Math.random) =>
  any(VISITORS.map((_, i) => i).filter(i => !orders.some(o => o.cat === i)), random);

// Hand a cat its drink, if it is on the board.
function serve(state, slot, random = Math.random) {
  const order = state.orders[slot];
  const at = state.board.findIndex(item => same(item, order));
  if (at < 0) return 0;
  state.board[at] = null;
  state.served++;
  let coins = reward(order, state.upgrades.tips);
  // Happy cats: each drink in a quick streak pays a little more.
  coins += STREAK_BONUS[state.upgrades.cheer] * Math.min(state.streak, 5);
  state.streak = state.upgrades.cheer ? state.streak + 1 : 0;
  if (random() < GOLDEN[state.upgrades.golden]) coins *= 2;
  if (state.treats > 0) { coins *= 2; state.treats--; }
  state.coins += coins;
  state.orders[slot] = { cat: nextCat(state.orders, random), ...makeOrder(state.served, random) };
  return coins;
}
