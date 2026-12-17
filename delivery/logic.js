// Pure game logic: no DOM. Distances are in road units; the scooter goes from 0 to `length`.
const TOP_SPEED = 110;
const SAFE = 45;                      // bumps spill nothing at this speed or below
const HOP_TIME = .55;
const FRIENDS = ['Mochi', 'Biscuit', 'Pepper', 'Princess'];

function seeded(seed) {
  seed = seed * 104729 % 2147483647 || 1;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// The same delivery number always has the same road.
function makeRoad(number) {
  const random = seeded(number);
  const length = 900 + Math.min(number, 10) * 180;
  const kinds = number === 1 ? ['bump'] : number === 2 ? ['bump', 'cucumber'] : ['bump', 'cucumber', 'puddle'];
  const things = [];
  for (let x = 130; x < length - 130; x += 85 + Math.floor(random() * 65)) {
    things.push({ x, kind: kinds[Math.floor(random() * kinds.length)], passed: false });
  }
  return { length, things };
}

function newRide(number, gear = {}) {
  const road = makeRoad(number);
  return { number, length: road.length, things: road.things, x: 0, speed: 0, air: 0, boba: 100, phase: 'ride', lid: gear.lid || 0, safe: SAFE + (gear.bumpers || 0), grip: gear.grip || 0,
    friend: FRIENDS[(number - 1) % FRIENDS.length] };
}

function hop(ride) {
  if (ride.phase !== 'ride' || ride.air > 0) return false;
  ride.air = HOP_TIME;
  return true;
}

function spill(ride, amount, events, why) {
  if (amount <= 0) return;
  ride.boba = Math.max(0, ride.boba - amount * (1 - (ride.lid || 0)));
  events.push(why);
  if (!ride.boba) ride.phase = 'spilled';
}

// `keys` = { go, brake }.
function ride_on(ride, dt, keys) {
  const events = [];
  if (ride.phase !== 'ride') return events;
  if (keys.brake) {
    // Stamping on the brake at full speed makes the drink slosh.
    if (ride.speed > 75) spill(ride, 8 * dt, events, 'slosh');
    ride.speed = Math.max(0, ride.speed - (140 + (ride.grip || 0)) * dt);
  } else if (keys.go) ride.speed = Math.min(TOP_SPEED, ride.speed + 65 * dt);
  else ride.speed = Math.max(0, ride.speed - 22 * dt);
  ride.x += ride.speed * dt;
  if (ride.air > 0) {
    ride.air = Math.max(0, ride.air - dt);
    if (!ride.air) spill(ride, (ride.speed - 75) * .14, events, 'thud');
  }
  for (const thing of ride.things) {
    if (thing.passed || ride.x < thing.x) continue;
    thing.passed = true;
    if (ride.air > 0) continue;
    if (thing.kind === 'bump') spill(ride, (ride.speed - (ride.safe === undefined ? SAFE : ride.safe)) * .4, events, 'bump');
    if (thing.kind === 'cucumber') spill(ride, 25, events, 'cucumber');
    if (thing.kind === 'puddle') spill(ride, (ride.speed - 55) * .4, events, 'puddle');
  }
  if (ride.phase === 'ride' && ride.x >= ride.length) {
    ride.phase = 'done';
    events.push('arrive');
  }
  return events;
}

const starsFor = boba => (boba >= 90 ? 3 : boba >= 60 ? 2 : 1);
