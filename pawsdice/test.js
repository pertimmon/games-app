(function () {
  let failures = 0;
  const check_ = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  // A "random" that gives fixed numbers in turn, so we can force a roll.
  const fixed = (...values) => { let i = 0; return () => values[i++ % values.length]; };
  const seeded = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let i = 0; i < 400; i++) { const r = rollDie(20, seeded(i + 1)); check_(r >= 1 && r <= 20, 'd20 range'); }
  check_(rollDie(20, () => 0) === 1 && rollDie(20, () => 0.999) === 20, 'd20 ends');

  const quest = makeQuest(seeded(5));
  check_(quest.length === 9 && quest[8].kind === 'boss' && quest[3].kind === 'rest', 'quest shape');
  check_(new Set(quest.filter(r => r.kind === 'check').map(r => r.id)).size === 2, 'two different puzzles');

  // A critical hit (roll 20) beats a monster and doubles the damage.
  let s = newGame('knight', {}, seeded(2));
  check_(s.monster && s.phase === 'room' && s.hp === 18, 'start');
  s.monster.hp = 100;
  let out = attack(s, 'fight', fixed(.999, 0));
  check_(out.crit && out.hit && out.damage === (1 + 1) * 2 || out.damage === (rollDie(8, fixed(0)) + 1) * 2, 'crit doubles damage');
  // A 1 always misses and the monster always hits back.
  s = newGame('knight', {}, seeded(2));
  out = attack(s, 'fight', fixed(0, .5));
  check_(out.fumble && !out.hit && out.monsterHit && s.hp < 18, 'fumble');
  // Magic never fumbles.
  s = newGame('mage', {}, seeded(2));
  out = attack(s, 'magic', fixed(0, 0));
  check_(!out.fumble, 'magic is steady');
  // Winning a fight
  s = newGame('rogue', {}, seeded(3));
  s.monster.hp = 1;
  out = attack(s, 'sneak', fixed(.999, 0));
  check_(out.won && s.phase === 'cleared' && s.gold === s.monster.gold, 'win fight');
  check_(next(s).phase === 'room' && s.room === 1 && !s.monster, 'on to the puzzle');
  // Puzzle
  out = check(s, 'sneak', fixed(.999));
  check_(out.success && s.gold > 0 && s.phase === 'cleared', 'puzzle win');
  // Gear
  let g = newGame('knight', { claws: 2, armor: 1, hearts: 2, potions: 1, luck: 1 }, seeded(4));
  check_(g.maxHp === 24 && g.ac === 15 && g.potions === 2, 'gear');
  g.monster.hp = 100;
  out = attack(g, 'fight', fixed(0, .999, .5, .5));
  check_(out.rerolled === 1 && out.roll === 20, 'lucky whisker rerolls a 1');
  // Potion
  g.hp = 5;
  out = drink(g, fixed(.999, .5));
  check_(out.healed === 9 && g.potions === 1, 'potion heals');
  g.hp = g.maxHp;
  check_(drink(g) === null, 'no potion when healthy');
  // Resting
  const rr = newGame('mage', {}, seeded(6));
  rr.room = 3; rr.phase = 'room'; rr.monster = null; rr.hp = 4;
  check_(rest(rr, fixed(.5)).healed > 0 && rr.phase === 'cleared', 'rest heals');
  // Dying
  const d = newGame('mage', {}, seeded(7));
  d.hp = 1;
  attack(d, 'sneak', fixed(0, .999, .999));
  check_(d.phase === 'over' && prize(d) === 0, 'game over');

  // A cat that always swings eventually finishes (win or lose) and never gets stuck.
  for (const hero of ['knight', 'mage', 'rogue']) {
    let wins = 0;
    for (let t = 0; t < 60; t++) {
      const r = seeded(t + 11), st = newGame(hero, {}, r);
      let steps = 0;
      while (st.phase !== 'over' && st.phase !== 'won' && steps++ < 400) {
        if (st.phase === 'cleared') { next(st); continue; }
        const room = st.rooms[st.room];
        const best = hero === 'mage' ? 'magic' : hero === 'rogue' ? 'sneak' : 'fight';
        if (room.kind === 'rest') rest(st, r);
        else if (room.kind === 'check') check(st, room.easy, r);
        else if (st.hp <= 5 && st.potions > 0) drink(st, r);
        else attack(st, hero === 'rogue' ? 'fight' : best, r);
      }
      check_(steps < 400, hero + ' run ends');
      if (st.phase === 'won') wins++;
    }
    check_(wins > 3 && wins < 60, hero + ' can win but it is not guaranteed (' + wins + '/60)');
  }
  print(failures ? failures + ' failure(s)' : 'all tests passed');
})();
