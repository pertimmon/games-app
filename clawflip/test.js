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

  // Every course can be finished by tapping each time the claw sticks, without cucumbers.
  for (let level = 1; level <= 6; level++) {
    let won = 0;
    for (let run = 0; run < 40; run++) {
      s = newGame(level);
      s.cucumbers = [];
      for (let i = 0; i < 20000 && s.phase === 'play'; i++) {
        if (s.claw.stuck) flip(s);
        update(s, 1 / 60);
      }
      won += s.phase === 'won';
    }
    print(`level ${level}: simple tapping wins ${won}/40`);
    check(won > 0, 'level can be won ' + level);
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
