// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const drive = (number, choose) => {
    const ride = newRide(number);
    for (let i = 0; i < 20000 && ride.phase === 'ride'; i++) ride_on(ride, 1 / 60, choose(ride));
    return ride;
  };
  // Slows for bumps and puddles and hops over cucumbers.
  const careful = ride => {
    const next = ride.things.find(t => !t.passed);
    const near = next ? next.x - ride.x : 999;
    if (next && next.kind === 'cucumber') {
      if (near < ride.speed * .35) hop(ride);
      return { go: ride.speed < 70, brake: ride.speed > 74 };
    }
    const limit = near < 55 ? 44 : 74;
    return { go: ride.speed < limit, brake: ride.speed > limit + 1 };
  };
  for (let n = 1; n <= 20; n++) {
    const good = drive(n, careful);
    check(good.phase === 'done' && starsFor(good.boba) === 3, `delivery ${n} can earn three stars (${Math.round(good.boba)})`);
    const wild = drive(n, () => ({ go: true }));
    check(wild.boba < 60, `delivery ${n} spills if you only hold GO (${Math.round(wild.boba)})`);
  }
  const ride = newRide(1);
  check(hop(ride) && !hop(ride), 'one hop at a time');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
