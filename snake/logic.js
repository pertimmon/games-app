// Pure game logic: no DOM access. The garden wraps round at the edges.
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const samePlace = (a, b) => a[0] === b[0] && a[1] === b[1];

function placeTuna(cat, size, random) {
  const free = [];
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      if (!cat.some(p => samePlace(p, [x, y]))) free.push([x, y]);
    }
  }
  return free.length ? free[Math.floor(random() * free.length)] : null;
}

// cat[0] is the head.
function newState(size, random = Math.random) {
  const mid = Math.floor(size / 2);
  const cat = [[mid, mid], [mid - 1, mid], [mid - 2, mid]];
  return { size, cat, dir: 'right', turns: [], tuna: placeTuna(cat, size, random),
    eaten: 0, over: false, won: false };
}

// Queue a turn, so two quick key presses both count. No doubling back.
function turn(state, dir) {
  const last = state.turns[state.turns.length - 1] || state.dir;
  const [a, b] = DIRS[last];
  const [c, d] = DIRS[dir];
  if (state.turns.length < 2 && dir !== last && (a + c || b + d)) state.turns.push(dir);
}

// Move one square. Returns true if the cat ate.
function step(state, random = Math.random) {
  if (state.over) return false;
  state.dir = state.turns.shift() || state.dir;
  const [dx, dy] = DIRS[state.dir];
  const { size, cat } = state;
  const head = [(cat[0][0] + dx + size) % size, (cat[0][1] + dy + size) % size];
  const eats = state.tuna !== null && samePlace(head, state.tuna);

  // The tail tip moves out of the way unless the cat is growing.
  const body = eats ? cat : cat.slice(0, -1);
  if (body.some(p => samePlace(p, head))) {
    state.over = true;
    return false;
  }
  cat.unshift(head);
  if (!eats) cat.pop();
  else {
    state.eaten++;
    state.tuna = placeTuna(cat, size, random);
    if (!state.tuna) state.over = state.won = true;
  }
  return eats;
}
