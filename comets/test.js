// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const still = { move: 0, target: null, fire: false };
  const idle = [still, still];
  const never = () => .99;         // no drops, no treats

  let s = newGame();
  s.veg = [{ col: 4, row: 0 }, { col: 0, row: 0 }];
  s.cats[0].x = placeOf(s, s.veg[0]).x;
  update(s, .02, [{ ...still, fire: true }], never);
  for (let i = 0; i < 100 && s.veg.length === 2; i++) {
    s.hairballs.forEach(y => { y.x = placeOf(s, s.veg[0]).x; });
    update(s, .02, idle, never);
  }
  check(s.veg.length === 1 && s.score === 10, 'hairball bops a cucumber');
  s.veg = [];
  update(s, .02, idle, never);
  check(s.wave === 2 && s.veg.length > 0, 'next wave arrives');

  s = newGame();
  s.drops = [{ x: s.cats[0].x, y: CAT_Y - 1 }, { x: s.cats[0].x, y: CAT_Y - 2 }];
  update(s, .02, idle, never);
  check(s.hearts === 2, 'one splash at a time');

  s = newGame(2);
  s.drops = s.cats.map(c => ({ x: c.x, y: CAT_Y - 1 }));
  update(s, .02, idle, never);
  check(s.hearts === 1, 'two cats share hearts');
  update(s, .02, [still, { ...still, move: 1, fire: true }], never);
  check(s.cats[0].x === 30 && s.cats[1].x > 70 && s.hairballs.length === 1, 'cats move and hack separately');

  s = newGame();
  for (let i = 0; i < 20000 && !s.over; i++) update(s, .05, idle, never);
  check(s.over && s.hearts === 0, 'an idle cat eventually loses');

  for (let wave = 1; wave <= SHAPES_OF_WAVES.length; wave++) {
    s = newGame();
    s.wave = wave;
    spawnWave(s);
    for (s.t = 0; s.t < 12; s.t += .1) {
      check(s.veg.every(v => { const p = placeOf(s, v); return p.x > 2 && p.x < 98 && p.y < FLOOR; }),
        'swarm stays on screen, wave ' + wave);
    }
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
