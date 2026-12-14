// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const flat = () => Object.assign(newGame(), { platforms: [{ x1: -40, x2: 2000, y: 82 }], fruit: [], cucumbers: [], finish: 1500 });
  const land = s => { for (let i = 0; i < 600 && !s.claw.stuck && s.phase === 'play'; i++) update(s, 1 / 60); };

  let s = flat();
  flip(s);
  land(s);
  check(s.claw.stuck && s.claw.x > 35, 'one tap flips forward and sticks');

  s = flat();
  s.fruit = [{ x: 30, y: 58, kind: 0, cut: false }];
  flip(s);
  land(s);
  check(s.fruit[0].cut && s.score === 10, 'slices fruit');

  s = flat();
  s.cucumbers = [{ x: 33, y: 62 }];
  flip(s);
  land(s);
  check(s.hearts === HEARTS - 1 && s.claw.x === 20, 'cucumber costs a heart and goes back');

  const purse = { fruit: 40, owned: ['ginger'], using: 'ginger' };
  check(!chooseClaw(purse, 'golden') && purse.fruit === 40, 'cannot afford yet');
  check(chooseClaw(purse, 'snowy') && purse.fruit === 10 && purse.using === 'snowy', 'buy a claw');
  check(chooseClaw(purse, 'ginger') && chooseClaw(purse, 'snowy') && purse.fruit === 10, 'only pay once');
  s = flat();
  s.fruit = [{ x: 30, y: 58, kind: FISH, cut: false }];
  flip(s);
  land(s);
  check(s.score === 50, 'treats are worth more');

  s = flat();
  s.platforms = [{ x1: -40, x2: 24, y: 82 }];
  flip(s);
  let events = [];
  for (let i = 0; i < 600 && !s.claw.stuck; i++) events = events.concat(update(s, 1 / 60));
  check(events.includes('splash') && s.hearts === HEARTS - 1 && s.claw.x === 20, 'falling in a chasm costs a heart');

  s = flat();
  for (let i = 0; i < 10; i++) { flip(s); update(s, 1 / 60); }
  check(s.flips === 0 && FLIPS === 3, 'only three flips in the air');
  land(s);
  check(s.flips === FLIPS, 'landing refills the flips');
  check(JSON.stringify(newGame(4)) === JSON.stringify(newGame(4)), 'a level is the same every time');
  check(JSON.stringify(newGame(1).platforms) !== JSON.stringify(newGame(7).platforms), 'later laps differ');

  // From each landing, try waiting a moment and flipping with different timings,
  // and search for a way to the finish that never loses a heart.
  const FRAME = 1 / 30;
  const attempt = (from, wait, again) => {
    const g = JSON.parse(JSON.stringify(from));
    for (let i = 0; i < wait; i++) update(g, FRAME);
    flip(g);
    let since = 0;
    for (let i = 0; i < 300 && g.phase === 'play' && !g.claw.stuck; i++) {
      if (++since === again && g.flips) { flip(g); since = 0; }
      update(g, FRAME);
    }
    return g.hearts === from.hearts && (g.claw.stuck || g.phase === 'won') ? g : null;
  };
  const solvable = level => {
    const seen = new Set();
    const queue = [newGame(level)];
    let tries = 0;
    while (queue.length && tries < 40000) {
      const from = queue.pop();
      const found = [];
      for (let wait = 0; wait <= 60; wait += from.platforms.some(q => q.bob) ? 10 : 61) {
        for (const again of [0, 8, 12, 16, 20, 24, 28, 34]) {
          tries++;
          const g = attempt(from, wait, again);
          if (!g) continue;
          if (g.phase === 'won') return true;
          const key = `${Math.round(g.claw.x / 3)}:${g.safeSpot.on}`;
          if (g.claw.x > from.claw.x + 2 && !seen.has(key)) { seen.add(key); found.push(g); }
        }
      }
      queue.push(...found.sort((a, b) => a.claw.x - b.claw.x));
    }
    return false;
  };
  for (let level = 1; level <= 12; level++) {
    check(solvable(level), `level ${level} (${themeOf(level).name}) can be finished without losing a heart`);
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
