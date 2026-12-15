const $ = id => document.getElementById(id);
const say = text => { $('message').textContent = text; };

Shop.init({ key: 'pawsdice', icon: '🪙', title: 'Adventurer shop', upgrades: [
  { id: 'claws', icon: '🗡️', name: 'Sharp claws', about: '+1 damage on every hit', prices: [20, 60, 140] },
  { id: 'armor', icon: '🛡️', name: 'Fluffy armor', about: 'Monsters are harder to hit you', prices: [25, 75, 160] },
  { id: 'luck', icon: '🍀', name: 'Lucky whiskers', about: 'Re-roll a very low d20', prices: [30, 90] },
  { id: 'hearts', icon: '💖', name: 'Big heart', about: '+3 max health', prices: [20, 60, 140] },
  { id: 'potions', icon: '🧪', name: 'Extra potion', about: 'Start with another potion', prices: [15, 45, 100] },
] });
const gear = () => ({ claws: Shop.level('claws'), armor: Shop.level('armor'), luck: Shop.level('luck'), hearts: Shop.level('hearts'), potions: Shop.level('potions') });

let game = null, busy = false;
const roomsIcons = r => ({ monster: r.icon, boss: r.icon, check: r.icon, rest: r.icon }[r.kind]);

function showHeroes() {
  $('heroes').innerHTML = HEROES.map(h => `<button class="hero" data-hero="${h.id}"><span>${h.icon}</span><b>${h.name}</b>
    ${h.job}<small>❤️ ${h.hp + 3 * Shop.level('hearts')} · 🛡️ ${h.ac + Shop.level('armor')}</small><small>${h.about}</small></button>`).join('');
}

function start(id) {
  game = newGame(id, gear());
  busy = false;
  $('pick').hidden = true; $('end').hidden = true; $('play').hidden = false;
  say(`${game.hero.name} enters the dungeon!`);
  $('log').textContent = '';
  $('die').textContent = 'd20'; $('die').className = '';
  draw();
}

function draw() {
  const s = game, room = s.rooms[s.room];
  $('dungeon').innerHTML = s.rooms.map((r, i) => `<span class="${i === s.room ? 'now' : i < s.room ? 'past' : ''}">${r.icon}</span>`).join('');
  $('hp').textContent = `❤️ ${s.hp}/${s.maxHp}`;
  $('gold').textContent = `🪙 ${s.gold}`;
  $('potions').textContent = `🧪 ${s.potions}`;
  $('hpBar').style.width = (100 * s.hp / s.maxHp) + '%';
  if (!room) return;
  $('roomIcon').textContent = room.icon;
  $('roomName').textContent = room.name;
  $('roomText').textContent = room.text || (s.monster ? `A ${room.name} blocks the way! Beat AC ${room.ac}.` : '');
  $('foeBar').hidden = !s.monster;
  if (s.monster) $('foeBar').firstElementChild.style.width = (100 * s.monster.hp / room.hp) + '%';
  actions();
}

function actions() {
  const s = game, room = s.rooms[s.room], box = $('actions');
  const btn = (act, key, icon, name, hint, extra = '', off = false) =>
    `<button data-act="${act}" data-key="${key}" class="${extra}" ${off || busy ? 'disabled' : ''}>${icon} ${name}<small>${hint}</small></button>`;
  let html = '';
  if (s.phase === 'room' && s.monster) {
    html = Object.keys(APPROACHES).map(k => { const a = APPROACHES[k];
      return btn('attack', k, a.icon, a.name, `${a.hint} (${bonusText(s.hero.stats[k] + a.aim)})`); }).join('')
      + btn('drink', '', '🧪', 'Potion', 'Heal, but monster swings', '', s.potions <= 0 || s.hp >= s.maxHp);
  } else if (s.phase === 'room' && room.kind === 'check') {
    html = Object.keys(APPROACHES).map(k => { const a = APPROACHES[k];
      return btn('check', k, a.icon, a.name.split(' ')[0], `DC ${room.dc} (${bonusText(s.hero.stats[k] + (room.easy === k ? 2 : 0))})${room.easy === k ? ' ⭐ easier' : ''}`, room.easy === k ? 'easy' : ''); }).join('');
  } else if (s.phase === 'room' && room.kind === 'rest') {
    html = btn('rest', '', room.icon, 'Rest here', room.id === 'fountain' ? 'Heal and grab a potion' : 'Heal up');
  } else if (s.phase === 'cleared') {
    html = `<button id="go" data-act="go">${s.room === s.rooms.length - 1 ? '🏆 Finish' : '➡️ Next room'}</button>`;
  }
  box.innerHTML = html;
}
const bonusText = n => (n >= 0 ? '+' : '') + n + ' to roll';

// Show the die tumbling, then land on the real number.
function showRoll(out, done) {
  const die = $('die');
  busy = true;
  document.querySelectorAll('#actions button').forEach(b => { b.disabled = true; });
  die.className = 'rolling';
  sound('whoosh');
  let n = 0;
  const spin = setInterval(() => { die.textContent = 1 + Math.floor(Math.random() * 20); }, 70);
  setTimeout(() => {
    clearInterval(spin);
    die.textContent = out.roll;
    die.className = out.crit ? 'crit' : out.fumble ? 'miss' : '';
    busy = false;
    done();
  }, 650 + n);
}

function describe(out) {
  const lucky = out.rerolled ? ` 🍀 Re-rolled a ${out.rerolled}!` : '';
  if (out.kind === 'attack') {
    let t = out.crit ? '⭐ CRITICAL! ' : out.fumble ? '💥 Fumble! ' : '';
    t += `You rolled ${out.roll} (total ${out.total} vs ${out.need}). `;
    t += out.hit ? `Hit for ${out.damage}!` : 'Miss.';
    if (out.won) return t + ` Victory! +${out.gold} 🪙` + (out.healed ? `, +${out.healed} ❤️` : '') + lucky;
    t += out.monsterHit ? ` It bites back for ${out.hurt}.` : ' It misses you!';
    return t + lucky;
  }
  if (out.kind === 'check') {
    const t = `You rolled ${out.roll} (total ${out.total} vs ${out.need}). `;
    return t + (out.success ? `${out.crit ? 'CRITICAL! ' : ''}Success! +${out.gold} 🪙` : `Failed. -${out.hurt} ❤️`) + lucky;
  }
  if (out.kind === 'potion') return `Glug! +${out.healed} ❤️.` + (out.monsterHit ? ` It hits you for ${out.hurt}.` : out.hurt === undefined && game.monster ? ' It misses!' : '');
  if (out.kind === 'rest') return `Ahh. +${out.healed} ❤️` + (out.potion ? ' and a potion 🧪' : '');
  return '';
}

function resolve(out, text) {
  const room = game.rooms[game.room];
  $('log').textContent = text;
  if (out.hit || out.success) sound(out.crit ? 'win' : 'slice');
  if (out.hurt) sound('hurt');
  if (out.won) { sound('coins'); sparkle($('roomIcon'), 16, 70); }
  if (out.healed) sound('chime');
  if (game.phase === 'over') return finish(false);
  draw();
}

function act(button) {
  const kind = button.dataset.act, key = button.dataset.key;
  if (busy || !game) return;
  if (kind === 'go') {
    if (game.room === game.rooms.length - 1) { next(game); return finish(true); }
    next(game); $('log').textContent = ''; $('die').textContent = 'd20'; $('die').className = ''; sound('tap'); return draw();
  }
  if (kind === 'rest' || kind === 'drink') {
    const out = kind === 'rest' ? rest(game) : drink(game);
    if (out) resolve(out, describe(out));
    return;
  }
  const out = kind === 'attack' ? attack(game, key) : check(game, key);
  if (!out) return;
  showRoll(out, () => resolve(out, describe(out)));
}

function finish(won) {
  const coins = prize(game);
  Shop.earn(coins);
  $('play').hidden = true; $('end').hidden = false;
  $('endIcon').textContent = won ? '🏆' : '😿';
  $('endTitle').textContent = won ? 'Smoky is defeated!' : `${game.hero.name} needs a nap...`;
  $('endText').textContent = (won ? `You beat the dungeon in ${game.turns} fights! ` : `You made it to room ${game.room + 1} of ${game.rooms.length}. `) + `You take home 🪙 ${coins}${won ? ' (with a 15 coin bonus)' : ' (half your gold)'}. Spend it in the shop!`;
  say(won ? 'Hooray!' : 'Better luck next time!');
  sound(won ? 'win' : 'lose');
  if (won) confetti();
  showHeroes();
}

document.addEventListener('click', e => {
  const hero = e.target.closest('[data-hero]');
  if (hero) return start(hero.dataset.hero);
  const a = e.target.closest('[data-act]');
  if (a) return act(a);
  if (e.target.id === 'again') { $('end').hidden = true; $('pick').hidden = false; say('Pick a cat hero!'); }
});
Shop.onChange = showHeroes;
showHeroes();
