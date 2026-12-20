// Pure game logic: no DOM access. The world is a grid of COLS x ROWS squares; row 0 is the far bank.
//
//   row 0        the goal
//   rows 1-4     a river: ride the logs
//   row 5        a grassy island to rest on
//   rows 6-9     a road: dodge the cars
//   row 10       the start
const COLS = 9;
const ROWS = 11;
const GOAL = 0;
const RIVER = [1, 2, 3, 4];
const ISLAND = 5;
const ROAD = [6, 7, 8, 9];
const START = 10;
const PERIOD = COLS + 3;     // how far an item travels before it wraps round (longer than any item)
const CAT_WIDTH = .5;        // the cat only counts as hit in the middle of its square

const mod = (a, b) => ((a % b) + b) % b;

// One lane of traffic. `speed` is in squares per second and `dir` is 1 (right) or -1 (left).
function makeLane(row, kind, dir, speed, width, count, offset) {
  return { row, kind, dir, speed, width, count, offset };
}

// All the lanes for a level. Level 1 is slow and every level after is a little faster.
function makeLanes(level, slow = 0) {
  const pace = (1 + .12 * (level - 1)) * (1 - .1 * slow);
  const lanes = [];
  RIVER.forEach((row, n) => {
    const dir = n % 2 ? -1 : 1;
    lanes.push(makeLane(row, 'log', dir, (.9 + .35 * n) * pace, n % 2 ? 3 : 2, n % 2 ? 3 : 4, Math.random() * PERIOD));
  });
  ROAD.forEach((row, n) => {
    const dir = n % 2 ? 1 : -1;
    lanes.push(makeLane(row, 'car', dir, (1.3 + .55 * n) * pace, n === 3 ? 2 : 1, n === 3 ? 2 : 3, Math.random() * PERIOD));
  });
  return lanes;
}

// Where is each item of a lane after `t` seconds? Items wrap round the edge of the screen.
function itemsAt(lane, t) {
  const out = [];
  const gap = PERIOD / lane.count;
  for (let k = 0; k < lane.count; k++) {
    const x = mod(lane.offset + k * gap + lane.dir * lane.speed * t, PERIOD) - lane.width;
    out.push({ x, width: lane.width });
  }
  return out;
}

const laneOf = (lanes, row) => lanes.find(l => l.row === row);

// Is the cat (standing at column x, which can be a fraction on a log) run over by a car?
function hitByCar(lanes, row, x, t) {
  const lane = laneOf(lanes, row);
  if (!lane || lane.kind !== 'car') return false;
  const left = x + (1 - CAT_WIDTH) / 2;
  const right = left + CAT_WIDTH;
  return itemsAt(lane, t).some(c => c.x < right && c.x + c.width > left);
}

// The log holding the cat up, or undefined (in which case it falls in the water).
function logUnder(lanes, row, x, t) {
  const lane = laneOf(lanes, row);
  if (!lane || lane.kind !== 'log') return undefined;
  const middle = x + .5;
  return itemsAt(lane, t).find(l => middle >= l.x && middle <= l.x + l.width);
}

// How far a log carries the cat sideways in `dt` seconds.
const drift = (lanes, row, dt) => {
  const lane = laneOf(lanes, row);
  return lane && lane.kind === 'log' ? lane.dir * lane.speed * dt : 0;
};

const offScreen = x => x < -.4 || x > COLS - .6;

// Work out what happens to a cat standing on (row, x) at time t.
// Returns 'ok', 'car', 'water' or 'edge'.
function fate(lanes, row, x, t) {
  if (offScreen(x)) return 'edge';
  if (hitByCar(lanes, row, x, t)) return 'car';
  if (RIVER.indexOf(row) >= 0 && !logUnder(lanes, row, x, t)) return 'water';
  return 'ok';
}
