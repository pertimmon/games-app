// Pure game logic: no DOM access, and nothing here depends on time.
const COLS = 6;
const CELLS = 30;
const LEVELS = ['Tea leaf', 'Pot of tea', 'Milk tea', 'Boba tea', 'Fancy boba', 'Royal boba'];
const CHAINS = {
  classic: { name: '', liquid: '#d9a066', unlock: 0 },
  berry: { name: 'Strawberry', liquid: '#ff8fb8', unlock: 6 },     // orders served to unlock
};
const TOP = LEVELS.length - 1;

const nameOf = item => `${CHAINS[item.chain].name} ${LEVELS[item.level]}`.trim();
const same = (a, b) => !!a && !!b && a.chain === b.chain && a.level === b.level;
const unlocked = served => Object.keys(CHAINS).filter(c => served >= CHAINS[c].unlock);
const any = (list, random) => list[Math.floor(random() * list.length)];

// Put a fresh ingredient in a random empty square. Returns its square, or -1 if full.
function deliver(board, served, random = Math.random) {
  const empty = board.flatMap((item, i) => (item ? [] : [i]));
  if (!empty.length) return -1;
  const at = any(empty, random);
  board[at] = { chain: any(unlocked(served), random), level: random() < .1 ? 1 : 0 };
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
const reward = order => 2 ** order.level * 2;

function newGame(random = Math.random) {
  const state = { board: Array(CELLS).fill(null), coins: 0, served: 0, orders: [] };
  for (let i = 0; i < 6; i++) deliver(state.board, 0, random);
  state.orders = [0, 1, 2].map(i => ({ cat: i, ...(i ? makeOrder(0, random) : { chain: 'classic', level: 1 }) }));
  return state;
}

// Hand a cat its drink, if it is on the board.
function serve(state, slot, random = Math.random) {
  const order = state.orders[slot];
  const at = state.board.findIndex(item => same(item, order));
  if (at < 0) return 0;
  state.board[at] = null;
  state.served++;
  const coins = reward(order);
  state.coins += coins;
  state.orders[slot] = { cat: order.cat, ...makeOrder(state.served, random) };
  return coins;
}
