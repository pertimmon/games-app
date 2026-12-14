// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const idle = {};
  const run = (s, frames, keys) => {
    let events = [];
    for (let i = 0; i < frames; i++) events = events.concat(update(s, 1 / 60, keys));
    return events;
  };

  let s = newGame(0);
  run(s, 30, idle);
  check(s.cat.ground && s.cat.y === FLOOR * TILE - s.cat.h, 'stands on the ground');
  run(s, 20, { jump: true });
  check(s.cat.y < FLOOR * TILE - s.cat.h - 12, 'jumps');
  s = newGame(0);
  s.cat.x = 16 * TILE + 3;
  const fell = run(s, 90, idle);
  check(fell.includes('splash') && s.hearts === HEARTS - 1 && s.cat.x === 16, 'water costs a heart');
  s = newGame(0);
  s.cat.x = 30 * TILE;
  check(run(s, 2, idle).includes('hurt'), 'cucumbers hurt');
  s = newGame(1);
  s.cat.x = s.walkers[0].x; s.cat.y = s.walkers[0].y - 12; s.cat.ground = false;
  check(run(s, 20, idle).includes('stomp') && s.walkers[0].flat && s.hearts === HEARTS, 'can stomp a rolling cucumber');

  const purse = Object.assign(newSave(), { fish: 30 });
  check(!chooseCat(purse, 'princess') && purse.fish === 30, 'cannot afford yet');
  check(chooseCat(purse, 'midnight') && purse.fish === 5 && purse.using === 'midnight', 'buy a cat');
  check(chooseCat(purse, 'ginger') && chooseCat(purse, 'midnight') && purse.fish === 5, 'only pay once');

  // Explore everywhere a cat can get without being hurt: the tuna and every fish should be in reach.
  const explore = number => {
    const start = newGame(number);
    start.walkers = [];
    const got = new Set();
    let won = false;
    const seen = new Set();
    const queue = [start];
    for (let tries = 0; queue.length && tries < 300000 && !(won && got.size === start.fish.length); tries++) {
      // Mostly push onward; now and then revisit an older place, to find the long way up.
      const from = tries % 4 ? queue.pop() : queue.shift();
      for (const way of [1, 0, -1]) {
        for (const jump of [false, true]) {
          const g = Object.assign({}, from, { cat: Object.assign({}, from.cat),
            fish: from.fish.map(f => Object.assign({}, f)) });
          run(g, 8, { right: way > 0, left: way < 0, jump });
          g.fish.forEach((f, i) => { if (f.got) got.add(i); });
          if (g.phase === 'won') won = true;
          if (g.hearts < from.hearts || g.phase !== 'play') continue;
          const c = g.cat;
          const key = [Math.round(c.x / 3), Math.round(c.y / 3), Math.round(c.vy / 40), c.ground, c.held].join();
          if (!seen.has(key)) { seen.add(key); queue.push(g); }
        }
      }
    }
    const missed = level => level.fish.filter((f, i) => !got.has(i)).join(' ');
    return { won, missed: missed(LEVELS[number]) };
  };
  check(LEVELS.length === 20, 'twenty levels');
  LEVELS.forEach((level, i) => {
    const found = explore(i);
    check(found.won, `${level.name} can be finished`);
    check(!found.missed, `${level.name} fish can all be reached (missed ${found.missed})`);
    check(level.fish.every(([c, r]) => c < level.width && r < FLOOR), `${level.name} fish are above the ground`);
    check(level.walkers.every(([, , a, b]) => level.flag[0] < a - 1 || level.flag[0] > b + 1),
      `${level.name} flag is clear of rolling cucumbers`);
    check(level.walkers.every(([, , a, b]) => level.holes.every(([c, w]) => b + 1 <= c || a >= c + w)),
      `${level.name} cucumbers roll on solid ground`);
  });

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
