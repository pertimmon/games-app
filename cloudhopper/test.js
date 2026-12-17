(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // A small jump never reaches higher than the biggest gap, and a spring goes much further.
  check(JUMP * JUMP / (2 * GRAVITY) > MAX_GAP + 20 && SPRING * SPRING / (2 * GRAVITY) > 250, 'jumps are big enough');

  // Climb a long way with a simple bot, without ever falling.
  for (let run = 0; run < 6; run++) {
    const w = makeWorld(random);
    let minGap = 999, maxGap = 0;
    for (let i = 0; i < 60 * 240 && !w.over; i++) step(w, 1 / 60, botSteer(w));
    check(w.hearts === 3 && !w.fell && w.high > 3000, `run ${run} climbed ${w.high} and lost ${3 - w.hearts} hearts`);
    check(w.got > 5, 'stars get collected');
    // Every cloud has a way up to the next, so the climb is always possible.
    const sorted = w.platforms.slice().sort((a, b) => b.y - a.y);
    sorted.forEach((c, i) => { if (i) maxGap = Math.max(maxGap, sorted[i - 1].y - c.y); });
    check(maxGap <= MAX_GAP + 10, 'no gap is too tall: ' + maxGap);
  }

  // Falling costs a heart and puts the cat back on a cloud.
  const w = makeWorld(random);
  w.p.y = w.cam + H + 100; fall(w);
  check(w.hearts === 2 && !w.over && w.p.vy < 0 && w.platforms.some(c => c.x === w.p.x && c.y === w.p.y), 'balloon rescue');
  fall(w); fall(w);
  check(w.over, 'game over after three');

  // Springs bounce higher, puffs vanish, and clouds wrap around.
  const s = makeWorld(random);
  s.platforms = [{ x: 100, y: 0, kind: 'spring', base: 100, alive: true }, { x: 200, y: 50, kind: 'puff', base: 200, alive: true }];
  Object.assign(s.p, { x: 100, y: -1, vy: 100 }); step(s, 1 / 60, 0);
  check(s.p.vy === -SPRING, 'spring');
  Object.assign(s.p, { x: 200, y: 48, vy: 200 }); step(s, 1 / 60, 0);
  check(s.p.vy === -JUMP && !s.platforms[1].alive, 'puff cloud pops after one jump');
  check(Math.abs(sideways(5, 355)) === 10 && wrap(-10) === 350, 'the sky wraps');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
