// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  const lanes = makeLanes(1);
  check(lanes.length === RIVER.length + ROAD.length, 'a lane for every river and road row');
  check(lanes.every(l => (l.kind === 'log') === (RIVER.indexOf(l.row) >= 0)), 'logs on the river, cars on the road');
  check(new Set(lanes.map(l => l.row)).size === lanes.length, 'one lane per row');

  // Items wrap round: after one full period everything is back where it started.
  for (const lane of lanes) {
    const t = PERIOD / lane.speed;
    const a = itemsAt(lane, 0).map(i => i.x.toFixed(6)).sort().join();
    const b = itemsAt(lane, t).map(i => i.x.toFixed(6)).sort().join();
    check(a === b, 'wraps after a period, row ' + lane.row);
    check(itemsAt(lane, 3.3).every(i => i.x >= -lane.width && i.x < PERIOD - lane.width), 'stays in range');
    // Items never overlap each other.
    const xs = itemsAt(lane, 1.7).map(i => i.x).sort((p, q) => p - q);
    for (let k = 1; k < xs.length; k++) check(xs[k] - xs[k - 1] >= lane.width + .5, 'gap between items, row ' + lane.row);
  }

  // Moving the right way.
  const fixed = [
    makeLane(6, 'car', 1, 1, 1, 1, 0),      // car starts with its left edge at -1 and moves right
    makeLane(1, 'log', -1, 1, 3, 1, 3),     // log starts at 0..3 and moves left
  ];
  check(Math.abs(itemsAt(fixed[0], 0)[0].x - -1) < 1e-9, 'car starts at -1');
  check(Math.abs(itemsAt(fixed[0], 2)[0].x - 1) < 1e-9, 'car moves right');
  check(Math.abs(itemsAt(fixed[1], 0)[0].x - 0) < 1e-9, 'log starts at 0');
  check(Math.abs(itemsAt(fixed[1], 1)[0].x - -1) < 1e-9, 'log moves left');

  // Cars: squares well away from the car are safe, the car's own square is not.
  check(hitByCar(fixed, 6, 1, 2), 'run over by the car');
  check(!hitByCar(fixed, 6, 5, 2), 'far from the car is safe');
  check(!hitByCar(fixed, 7, 1, 2), 'a row with no lane is safe');

  // Logs: ride one, fall off the end of it.
  check(!!logUnder(fixed, 1, 1, 0), 'standing on the log');
  check(!logUnder(fixed, 1, 5, 0), 'not on the log');
  check(drift(fixed, 1, 2) === -2 && drift(fixed, 6, 2) === 0, 'logs carry the cat, roads do not');

  check(fate(fixed, 1, 1, 0) === 'ok', 'fate ok on log');
  check(fate(fixed, 1, 6, 0) === 'water', 'fate water');
  check(fate(fixed, 6, 1, 2) === 'car', 'fate car');
  check(fate(fixed, 1, -1, 0) === 'edge' && fate(fixed, 1, COLS, 0) === 'edge', 'fate edge');
  check(fate(fixed, ISLAND, 4, 0) === 'ok' && fate(fixed, START, 4, 0) === 'ok' && fate(fixed, GOAL, 4, 0) === 'ok', 'grass is safe');

  // Later levels are faster; the slow upgrade calms them down.
  const sum = ls => ls.reduce((n, l) => n + l.speed, 0);
  check(sum(makeLanes(5)) > sum(makeLanes(1)), 'level 5 faster than level 1');
  check(sum(makeLanes(1, 2)) < sum(makeLanes(1, 0)), 'slow upgrade works');

  // Every level is passable: roads have wide gaps between cars, rivers have narrow gaps between logs.
  for (let level = 1; level <= 12; level++) {
    for (const lane of makeLanes(level)) {
      const gap = PERIOD / lane.count - lane.width;
      if (lane.kind === 'car') check(gap >= 2, `gap between cars big enough in row ${lane.row} (level ${level})`);
      else check(gap > 0 && gap <= 1.5, `gap between logs small enough in row ${lane.row} (level ${level})`);
    }
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
