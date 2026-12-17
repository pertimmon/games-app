const $ = id => document.getElementById(id);
const say = text => { $('message').textContent = text; };

Shop.init({ key: 'pawsdice', icon: '💰', title: 'Adventure shop', upgrades: [
  { id: 'claws', icon: '🗡️', name: 'Sharp claws', about: 'Every hit does +1 damage', prices: [40, 110, 240] },
  { id: 'armor', icon: '🛡️', name: 'Fluffy armour', about: 'Monsters hit you less often', prices: [40, 110, 240] },
  { id: 'hearts', icon: '💖', name: 'Big heart', about: '+3 health at the start', prices: [35, 90, 200] },
  { id: 'luck', icon: '🍀', name: 'Lucky whiskers', about: 'Roll again if the die is very low', prices: [60, 160] },
  { id: 'potions', icon: '🧪', name: 'Potion pouch', about: 'Start with an extra healing potion', prices: [30, 80] },
] });
const gear = () => ({ claws: Shop.level('claws'), armor: Shop.level('armor'), hearts: Shop.level('hearts'), luck: Shop.level('luck'), potions: Shop.level('potions') });

let game = null, busy = false, heroId = 'knight';
const ROLL_LOOKS = calm.matches ? 1 : 9;

// Tumble the die through some random faces, then land on the real number.
function tumble(value, then) {
  const die = $('die');
  let n = 0;
  die.classList.add('rolling');
  sound('tap');
  (function spin() {
    if (n++ < ROLL_LOOKS) {
      $('face').textContent = 1 + Math.floor(Math.random() * 20);
      return setTimeout(spin, 60 + n * 9);
    }
    die.classList.remove('rolling');
    $('face').textContent = value;
    then();
  })();
}

const signed = n => (n < 0 ? '' : '+') + n;
const bar = (now, max, mine) => `<div class="bar-hp ${mine ? 'mine' : ''}"><i style="width:${Math.max(0, now) / max * 100}%"></i></div>`;

function scene() {
  const g = game, m = g.monster, room = g.rooms[g.room];
  const me = `<div class="fighter" id="me"><div class="pic">🐱</div><b>${g.hero.icon} ${g.hero.name}</b>${bar(g.hp, g.maxHp, true)}</div>`;
  if (m) return me + `<div class="fighter" id="foe"><div class="pic">${m.icon}</div><b>${m.name}</b>${bar(m.hp, room.hp, false)}</div>`;
  if (room) return `<div class="fighter"><div class="bigpic">${room.icon}</div><b>${room.name}</b></div>` + me;
  return me;
}

function hud() {
  $('hp').textContent = `❤️ ${game.hp}/${game.maxHp}`;
  $('bag').textContent = `🧪 ${game.potions}   💰 ${game.gold}`;
  $('where').textContent = game.phase === 'won' ? '🏆 Done!' : `Room ${Math.min(game.room + 1, game.rooms.length)} of ${game.rooms.length}`;
}

function button(act, label, small, extra) {
  return `<button class="act ${extra || ''}" data-act="${act}">${label}<small>${small || ''}</small></button>`;
}

function chooseHero() {
  game = null;
  $('scene').innerHTML = `<div class="heroes">${HEROES.map(h => `<button data-hero="${h.id}"><span>${h.icon}</span>${h.name}<small>${h.job}</small><small>${h.about}</small>
    <small>❤️ ${h.hp} &nbsp;⚔️ +${h.stats.fight} &nbsp;✨ +${h.stats.magic} &nbsp;🌙 +${h.stats.sneak}</small></button>`).join('')}</div>`;
  $('actions').innerHTML = '';
  $('hp').textContent = ''; $('bag').textContent = ''; $('where').textContent = 'Pick your cat!';
  $('face').textContent = '20';
  say('Who will go on the adventure?');
}

function start(id) {
  heroId = id;
  game = newGame(id, gear());
  sound('chime');
  show();
}

function intro() {
  const room = game.rooms[game.room];
  if (game.monster) return room.kind === 'boss' ? `🔥 ${room.name} blocks the way! Be brave!` : `A ${room.name.toLowerCase()} jumps out! Choose how to act.`;
  if (room.kind === 'check') return `${room.text} Choose how to try. The ⭐ way is easier.`;
  return room.text;
}

// Draw the room and the buttons for what you can do in it.
function show(note) {
  const g = game;
  $('scene').innerHTML = scene();
  hud();
  const room = g.rooms[g.room];
  let html = '';
  if (g.phase === 'room') {
    if (g.monster) {
      html = Object.keys(APPROACHES).map(k => button(k, `${APPROACHES[k].icon} ${APPROACHES[k].name}`, `${APPROACHES[k].hint} (${signed(bonus(g, k) + APPROACHES[k].aim)})`)).join('');
      html += g.potions && g.hp < g.maxHp ? button('potion', '🧪 Potion', 'Heal a bit') : '';
    } else if (room.kind === 'check') {
      html = Object.keys(APPROACHES).map(k => button(k, `${APPROACHES[k].icon} ${k === 'fight' ? 'Smash it' : k === 'magic' ? 'Use magic' : 'Sneak'}${room.easy === k ? ' ⭐' : ''}`, signed(bonus(g, k) + (room.easy === k ? 2 : 0)), room.easy === k ? 'easy' : '')).join('');
    } else {
      html = button('rest', room.id === 'fountain' ? '🐟 Drink and snack' : '😽 Take a nap', room.id === 'fountain' ? 'Heal and find a potion' : 'Heal a bit', 'main');
    }
    if (!note) say(intro());
  } else if (g.phase === 'cleared') {
    html = `<button class="main" data-act="next">Next room ➜</button>`;
  } else if (g.phase === 'won') {
    html = `<button class="main" data-act="again">Play again</button>`;
  } else {
    html = `<button class="main" data-act="again">Try again</button>`;
  }
  $('actions').innerHTML = html;
}

// Turn what happened into a few simple sentences.
function describe(out) {
  const g = game, m = g.monster || g.rooms[g.room];
  const sum = `You rolled ${out.roll}${out.rerolled ? ' (lucky reroll!)' : ''} ${signed(out.total - out.roll).replace(/^([+-])/, '$1 ')} = ${out.total}.`;
  const parts = [];
  if (out.kind === 'attack') {
    parts.push(sum + ` Need ${out.need}.`);
    parts.push(out.crit ? `🌟 SUPER HIT! ${out.damage} damage!` : out.fumble ? 'Oops, you tripped over your tail!' : out.hit ? `Hit! ${out.damage} damage.` : 'Miss!');
    if (out.won) parts.push(`${m.name} is beaten! +${out.gold} 💰${out.healed ? ' and +' + out.healed + ' ❤️' : ''}`);
    else parts.push(out.monsterHit ? `${m.name} hits you for ${out.hurt}.` : `${m.name} misses you.`);
  } else if (out.kind === 'check') {
    parts.push(sum + ` Need ${out.need}.`);
    parts.push(out.success ? `${out.crit ? '🌟 ' : ''}${m.win} +${out.gold} 💰` : `${m.lose} -${out.hurt} ❤️`);
  } else if (out.kind === 'potion') {
    parts.push(`Glug glug! +${out.healed} ❤️.`);
    if (out.monsterRoll) parts.push(out.monsterHit ? `${m.name} hits you for ${out.hurt}.` : `${m.name} misses you.`);
  } else {
    parts.push(out.potion ? `Yum! +${out.healed} ❤️ and you found a potion! 🧪` : `Zzz... +${out.healed} ❤️.`);
  }
  return parts.join(' ');
}

function act(key) {
  if (busy || !game) return;
  let out = null, before = game.hp;
  const wasMonster = !!game.monster;
  busy = true;
  $('actions').innerHTML = '';
  if (key === 'potion') out = drink(game);
  else if (key === 'rest') out = rest(game);
  else if (wasMonster) out = attack(game, key);
  else out = check(game, key);
  if (!out) { busy = false; return show(); }
  const finish = () => {
    const win = out.won || out.success;
    sound(out.crit ? 'win' : win || out.healed ? 'chime' : out.hurt || out.fumble ? 'hurt' : 'whoosh');
    if (out.crit) sparkle($('die'), 24, 120);
    say(describe(out));
    show(true);
    if (game.hp < before && !calm.matches) {
      const me = $('me');
      if (me) me.classList.add('hurt');
    }
    if (game.phase === 'over') {
      const coins = Shop.earn(prize(game));
      sound('lose');
      say(`${describe(out)} Oh no! You need a rest. You take home ${coins} 💰.`);
    }
    busy = false;
  };
  if (out.roll) tumble(out.roll, finish);
  else { $('face').textContent = '😴'; finish(); }
}


$('scene').addEventListener('click', e => {
  const b = e.target.closest('[data-hero]');
  if (b) start(b.dataset.hero);
});
$('actions').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  const key = b.dataset.act;
  if (key === 'next') {
    next(game);
    sound('whoosh');
    if (game.phase === 'won') {
      const coins = Shop.earn(prize(game));
      confetti();
      show(true);
      say(`🏆 You beat the dragon and saved the kingdom! You take home ${coins} 💰.`);
    } else show();
  } else if (key === 'again') chooseHero();
  else act(key);
});

chooseHero();
