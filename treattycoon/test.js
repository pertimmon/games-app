// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const near = (a, b) => Math.abs(a - b) < 1e-6;

  let s = newState();
  check(perSecond(s) === 0, 'nothing baking at the start');
  check(near(perTap(s), 1), 'one treat per tap at the start');
  tap(s);
  check(s.treats === 1 && s.total === 1 && s.taps === 1, 'tap makes a treat');

  // Costs grow by 15% each time.
  check(cost('oven', 0) === 15 && cost('oven', 1) === Math.ceil(15 * 1.15) && cost('oven', 10) === Math.ceil(15 * Math.pow(1.15, 10)), 'cost growth');
  check(BUILDINGS.every((b, i) => !i || (b.base > BUILDINGS[i - 1].base && b.rate > BUILDINGS[i - 1].rate)), 'buildings get better');
  check(BUILDINGS.every(b => b.base / b.rate > 0) && BUILDINGS.every((b, i) => !i || b.rate / b.base <= BUILDINGS[i - 1].rate / BUILDINGS[i - 1].base * 1.01), 'later buildings are not cheaper per treat');

  // Buying
  s = newState();
  check(!buy(s, 'oven'), 'cannot afford oven');
  s.treats = 15;
  check(buy(s, 'oven') && s.treats === 0 && count(s, 'oven') === 1, 'buy oven');
  check(near(perSecond(s), .2), 'oven makes .2 per second');
  tick(s, 10);
  check(near(s.treats, 2) && near(s.total, 2), 'ticking earns');
  s.treats = 100;
  check(buy(s, 'oven') && s.treats === 100 - cost('oven', 1), 'second oven costs more');

  // Upgrades
  s = newState();
  s.owned.oven = 5;
  s.treats = 1000;
  check(available(s).some(u => u.id === 'oven1'), 'oven upgrade appears at five ovens');
  check(!available(s).some(u => u.id === 'tap1'), 'tap upgrade hidden until twenty taps');
  const before = perSecond(s);
  check(buyUpgrade(s, 'oven1') && near(perSecond(s), before * 2) && s.treats === 800, 'oven upgrade doubles ovens');
  check(!buyUpgrade(s, 'oven1'), 'cannot buy twice');
  check(!buyUpgrade(s, 'tap1'), 'cannot buy hidden upgrade');
  s.taps = 20; s.treats = 100;
  check(buyUpgrade(s, 'tap1') && near(multiplier(s, u => u.kind === 'tap'), 2), 'tap upgrade');
  s.total = 2000; s.treats = 5000;
  const pre = perSecond(s);
  check(buyUpgrade(s, 'all1') && near(perSecond(s), pre * 1.25), 'everything upgrade');

  // Golden treats and time away
  s = newState();
  check(goldenTreat(s) === 20 && s.golden === 1, 'golden treat minimum');
  s.owned.helper = 10;
  check(near(goldenTreat(s), 10 * 120), 'golden treat scales');
  s = newState();
  s.owned.helper = 10;
  s.saved = 1000;
  const r = offline(s, 1000 + 60 * 1000);
  check(near(r.seconds, 60) && near(r.treats, 10 * 60 * .5), 'offline earnings');
  s.saved = 1;
  check(near(offline(s, 1e12).seconds, OFFLINE_CAP), 'offline capped');
  check(offline(newState(), Date.now()).treats === 0, 'no offline treats with no bakers');

  // Formatting
  check(format(0) === '0' && format(7) === '7' && format(.5) === '0.5' && format(999) === '999', 'small numbers');
  check(format(1000) === '1.00K' && format(15300) === '15.3K' && format(2500000) === '2.50M' && format(123456) === '123K', 'big numbers');

  // A simple player who always buys the cheapest thing should be able to reach every building in a reasonable time.
  s = newState();
  let seconds = 0;
  const reached = {};
  while (seconds < 3 * 3600 && Object.keys(reached).length < BUILDINGS.length) {
    for (let k = 0; k < 4; k++) tap(s);           // four taps a second early on
    tick(s, 1);
    seconds++;
    for (const b of BUILDINGS) {
      if (!reached[b.id] && s.treats >= nextCost(s, b.id)) {
        // buy the best thing affordable
        const afford = BUILDINGS.filter(x => s.treats >= nextCost(s, x.id)).pop();
        buy(s, afford.id);
        reached[afford.id] = seconds;
      }
    }
    for (const u of available(s)) buyUpgrade(s, u.id);
  }
  print('time to first of each building: ' + BUILDINGS.map(b => b.id + ' ' + (reached[b.id] || '-') + 's').join(', '));
  check(Object.keys(reached).length === BUILDINGS.length, 'a careful player reaches every building within 3 hours');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
