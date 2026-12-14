// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const reel = (cast, x = 50) => { for (let i = 0; i < 2000 && cast.phase !== 'done'; i++) update(cast, .05, x); };

  const save = newSave();
  let cast = newCast(save);
  cast.junk = []; cast.fish = [];
  reel(cast);
  check(cast.phase === 'done' && !cast.snagged, 'line goes down and comes back');

  cast = newCast(save);
  cast.fish = [];
  cast.junk = [{ x: 50, d: 40 }];
  let deepest = 0;
  while (cast.phase === 'down') { update(cast, .05, 50); deepest = Math.max(deepest, cast.depth); }
  check(cast.snagged && deepest < 40, 'boot snags the line');

  cast = newCast(save);
  cast.junk = [];
  cast.fish = [20, 30, 40, 50, 60].map(d => ({ kind: FISH[0], x: 50, d, vx: 0 }));
  cast.wish = FISH[0];
  reel(cast);
  check(cast.catch.length === 3, 'basket limits the catch');
  check(sell(save, cast) === 18 && save.caught.join() === 'sprat', 'wish pays double');

  check(!buy(save, 'line') && save.line === 0, 'cannot overspend');
  save.coins = 100000;
  while (buy(save, 'line')) {}
  check(save.line === MAX_LEVEL && lineLength(save) === 330, 'upgrades stop');
  check(newCast(save).fish.some(f => f.kind.id === 'koi'), 'deep water has koi');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
