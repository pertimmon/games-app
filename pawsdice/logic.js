// Pure rules for Paws & Dice, a cat adventure played with a twenty-sided die. No DOM in here.
const rollDie = (sides, random = Math.random) => 1 + Math.floor(random() * sides);

const HEROES = [
  { id: 'knight', name: 'Sir Whiskers', job: 'Knight', icon: '🛡️', hp: 18, ac: 14, stats: { fight: 4, magic: 0, sneak: 1 }, about: 'Tough and brave. Great at swinging.' },
  { id: 'mage', name: 'Mittens', job: 'Wizard', icon: '🔮', hp: 14, ac: 12, stats: { fight: 1, magic: 4, sneak: 2 }, about: 'Sparkly spells. Easy to hit with magic.' },
  { id: 'rogue', name: 'Shadow', job: 'Sneaky cat', icon: '🌙', hp: 15, ac: 13, stats: { fight: 2, magic: 1, sneak: 4 }, about: 'Quiet paws. Sneak attacks hurt a lot.' },
];

// Three ways to act. "aim" is added to your roll, then the damage dice are rolled on a hit.
const APPROACHES = {
  fight: { name: 'Claw swipe', icon: '⚔️', aim: 0, dice: 1, sides: 8, plus: 1, hint: 'A solid hit' },
  magic: { name: 'Sparkle spell', icon: '✨', aim: 2, dice: 1, sides: 6, plus: 1, hint: 'Easy to land, small hit' },
  sneak: { name: 'Sneak attack', icon: '🌙', aim: -3, dice: 2, sides: 6, plus: 0, hint: 'Hard to land, big hit' },
};

const MONSTERS = [
  { id: 'rat', name: 'Giant Rat', icon: '🐀', hp: 6, ac: 9, atk: 2, dmg: 3, gold: 4 },
  { id: 'bat', name: 'Grumpy Bat', icon: '🦇', hp: 7, ac: 11, atk: 2, dmg: 3, gold: 5 },
  { id: 'spider', name: 'Sock Spider', icon: '🕷️', hp: 9, ac: 11, atk: 3, dmg: 4, gold: 6 },
  { id: 'ghost', name: 'Boo Ghost', icon: '👻', hp: 10, ac: 12, atk: 3, dmg: 4, gold: 7 },
  { id: 'snake', name: 'Hissy Snake', icon: '🐍', hp: 11, ac: 12, atk: 4, dmg: 5, gold: 8 },
  { id: 'scorpion', name: 'Pinchy Scorpion', icon: '🦂', hp: 13, ac: 13, atk: 4, dmg: 5, gold: 9 },
];
const DRAGON = { id: 'dragon', name: 'Smoky the Dragon', icon: '🐉', hp: 22, ac: 13, atk: 5, dmg: 6, gold: 30 };

// Puzzle rooms: roll against a "dc" (how hard it is). `easy` is the way that gets +2.
const CHECKS = [
  { id: 'bridge', name: 'Wobbly Bridge', icon: '🌉', text: 'A rickety bridge swings over a gap.', dc: 11, easy: 'sneak', gold: 6, hurt: 3, win: 'You tiptoe across!', lose: 'Whoops, you slip and bump your nose.' },
  { id: 'darts', name: 'Dart Trap', icon: '🎯', text: 'Click! Little darts pop out of the wall.', dc: 12, easy: 'fight', gold: 7, hurt: 3, win: 'You bat the darts away!', lose: 'A dart pokes your tail. Ouch!' },
  { id: 'sphinx', name: 'Riddle Statue', icon: '🗿', text: 'A stone cat asks you a tricky riddle.', dc: 12, easy: 'magic', gold: 8, hurt: 2, win: 'The statue purrs and gives you treasure.', lose: 'The statue sneezes dust on you.' },
  { id: 'chest', name: 'Locked Chest', icon: '🧰', text: 'A big chest with a shiny lock.', dc: 11, easy: 'sneak', gold: 10, hurt: 2, win: 'Click! The chest is full of coins.', lose: 'Snap! It pinches your paw.' },
  { id: 'dog', name: 'Sleepy Guard Dog', icon: '🐕', text: 'A big dog is snoring in the doorway.', dc: 12, easy: 'sneak', gold: 6, hurt: 4, win: 'You slip past without a sound.', lose: 'Woof! The dog wakes up and chases you.' },
  { id: 'slime', name: 'Sticky Puddle', icon: '🟢', text: 'A big green puddle blocks the path.', dc: 11, easy: 'magic', gold: 6, hurt: 2, win: 'You zap it away!', lose: 'Splat! You are covered in goo.' },
];

const RESTS = [
  { kind: 'rest', id: 'camp', name: 'Cozy Campfire', icon: '🔥', text: 'A warm fire and a soft cushion. Time for a catnap.' },
  { kind: 'rest', id: 'fountain', name: 'Fish Fountain', icon: '⛲', text: 'A fountain with tasty little fish. Yum!' },
];

function shuffle(list, random = Math.random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const hold = copy[i]; copy[i] = copy[j]; copy[j] = hold;
  }
  return copy;
}

// Nine rooms: monsters and puzzles mixed, a rest or two, and the dragon at the end.
function makeQuest(random = Math.random) {
  const lanes = [[0, 1], [1, 2], [3, 4], [4, 5]];
  const checks = shuffle(CHECKS, random);
  const monsters = lanes.map(lane => MONSTERS[lane[Math.floor(random() * lane.length)]]);
  const rooms = [
    Object.assign({ kind: 'monster' }, monsters[0]),
    Object.assign({ kind: 'check' }, checks[0]),
    Object.assign({ kind: 'monster' }, monsters[1]),
    RESTS[Math.floor(random() * RESTS.length)],
    Object.assign({ kind: 'monster' }, monsters[2]),
    Object.assign({ kind: 'check' }, checks[1]),
    Object.assign({ kind: 'monster' }, monsters[3]),
    RESTS[Math.floor(random() * RESTS.length)],
    Object.assign({ kind: 'boss' }, DRAGON),
  ];
  return rooms;
}

// gear: { claws, armor, luck, hearts, potions }, all small numbers bought in the shop.
function newGame(heroId, gear = {}, random = Math.random) {
  const hero = HEROES.find(h => h.id === heroId) || HEROES[0];
  const g = { claws: gear.claws || 0, armor: gear.armor || 0, luck: gear.luck || 0, hearts: gear.hearts || 0, potions: gear.potions || 0 };
  const maxHp = hero.hp + 3 * g.hearts;
  const state = { hero, gear: g, hp: maxHp, maxHp, ac: hero.ac + g.armor, potions: 1 + g.potions, gold: 0,
    rooms: makeQuest(random), room: -1, monster: null, phase: 'room', turns: 0 };
  return next(state);
}

const bonus = (state, key) => state.hero.stats[key];

// Roll a d20. Lucky whiskers let you roll again if the die is very low.
function d20(state, random, out) {
  let roll = rollDie(20, random);
  if (state.gear.luck && roll <= state.gear.luck) { out.rerolled = roll; roll = rollDie(20, random); }
  return roll;
}

function sumDice(count, sides, random) {
  let total = 0;
  for (let i = 0; i < count; i++) total += rollDie(sides, random);
  return total;
}

// The monster takes a turn. Adds to `out` and may end the game.
function strike(state, random, out) {
  const m = state.monster;
  const roll = rollDie(20, random);
  const hit = roll === 20 || out.fumble || (roll !== 1 && roll + m.atk >= state.ac);
  out.monsterRoll = roll;
  out.monsterHit = hit;
  if (hit) {
    out.hurt = rollDie(m.dmg, random);
    state.hp = Math.max(0, state.hp - out.hurt);
    if (state.hp <= 0) state.phase = 'over';
  }
}

// A turn against a monster: swing, cast or sneak.
function attack(state, key, random = Math.random) {
  const m = state.monster, a = APPROACHES[key], out = { key, kind: 'attack' };
  if (state.phase !== 'room' || !m) return null;
  state.turns++;
  const roll = d20(state, random, out);
  const total = roll + bonus(state, key) + a.aim;
  out.roll = roll; out.total = total; out.need = m.ac;
  out.crit = roll === 20;
  out.fumble = roll === 1 && key !== 'magic';
  out.hit = out.crit || (!out.fumble && total >= m.ac);
  if (out.hit) {
    out.damage = (sumDice(a.dice, a.sides, random) + a.plus + state.gear.claws) * (out.crit ? 2 : 1);
    m.hp = Math.max(0, m.hp - out.damage);
  }
  if (m.hp <= 0) {
    out.won = true;
    state.gold += m.gold;
    out.gold = m.gold;
    // A little cheer after a win: you feel a bit better.
    out.healed = Math.min(state.maxHp - state.hp, 2);
    state.hp += out.healed;
    state.phase = 'cleared';
    return out;
  }
  strike(state, random, out);
  return out;
}

// Drink a potion in a fight. It costs your turn, so the monster swings back.
function drink(state, random = Math.random) {
  if (state.phase !== 'room' || state.potions <= 0 || state.hp >= state.maxHp) return null;
  const out = { kind: 'potion' };
  state.potions--;
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + rollDie(6, random) + 3);
  out.healed = state.hp - before;
  if (state.monster) strike(state, random, out);
  return out;
}

// A puzzle room: roll against how hard it is.
function check(state, key, random = Math.random) {
  const room = state.rooms[state.room], out = { key, kind: 'check' };
  if (state.phase !== 'room' || room.kind !== 'check') return null;
  const roll = d20(state, random, out);
  const total = roll + bonus(state, key) + (room.easy === key ? 2 : 0);
  out.roll = roll; out.total = total; out.need = room.dc;
  out.crit = roll === 20;
  out.fumble = roll === 1;
  out.success = out.crit || (!out.fumble && total >= room.dc);
  if (out.success) {
    out.gold = room.gold + (out.crit ? room.gold : 0);
    state.gold += out.gold;
    state.phase = 'cleared';
  } else {
    out.hurt = room.hurt;
    state.hp = Math.max(0, state.hp - room.hurt);
    state.phase = state.hp <= 0 ? 'over' : 'cleared';
  }
  return out;
}

// Rest rooms: the campfire heals you, the fountain gives you a potion.
function rest(state, random = Math.random) {
  const room = state.rooms[state.room], out = { kind: 'rest' };
  if (state.phase !== 'room' || room.kind !== 'rest') return null;
  if (room.id === 'fountain') { state.potions++; out.potion = true; }
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + rollDie(6, random) + 3);
  out.healed = state.hp - before;
  state.phase = 'cleared';
  return out;
}

// Walk to the next room, or finish the quest.
function next(state) {
  if (state.phase === 'over') return state;
  state.room++;
  if (state.room >= state.rooms.length) { state.phase = 'won'; state.monster = null; return state; }
  const room = state.rooms[state.room];
  state.monster = room.kind === 'monster' || room.kind === 'boss' ? Object.assign({}, room) : null;
  state.phase = 'room';
  return state;
}

// Coins to take home: all your gold if you win, half if you do not.
const prize = state => (state.phase === 'won' ? state.gold + 15 : Math.floor(state.gold / 2));
