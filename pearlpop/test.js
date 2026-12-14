// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blank = grid => ({ level: 1, grid, parity: 0, misses: 0, score: 0, phase: 'play', current: 0, next: 0 });

  for (const parity of [0, 1]) {
    const s = blank([]); s.parity = parity;
    for (let row = 0; row < 6; row++) for (let col = 0; col < widthOf(s, row); col++) {
      for (const [r, c] of neighbours(s, row, col)) {
        const a = spot(s, row, col), b = spot(s, r, c);
        check(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 2 * R) < 1e-9, 'neighbours touch');
        check(neighbours(s, r, c).some(n => n[0] === row && n[1] === col), 'neighbours both ways');
      }
    }
  }
  let s = blank([[0, 0, 1, 1, 1, 1, 1, 1, 1], [2, null, null, null, null, null, null, null]]);
  let result = land(s, 1, 2, random);
  check(result.popped.length === 0, 'two of a colour stay');
  s = blank([[0, 0, 1, 1, 1, 1, 1, 1, 1]]);
  s.grid.push([null, 2, null, null, null, null, null, null]);
  result = land(s, 1, 0, random);
  check(result.popped.length === 3 && result.dropped.length === 0, 'three pop, the rest still hang');
  s = blank([[0, 0, null, null, null, null, null, null, null], [null, null, null, null, null, null, null, null]]);
  s.grid[1][1] = 2; s.grid.push([null, null, 2, null, null, null, null, null, null]);
  result = land(s, 1, 0, random);
  check(result.popped.length === 3 && result.dropped.length === 2 && s.phase === 'won', 'hanging pearls fall');
  s = newGame(1, random);
  const rows = s.grid.length;
  s.misses = patience(1) - 1; s.current = 5;
  const t = trace(s, -Math.PI / 2);
  check(at(s, t.row, t.col) === null && t.way.length > 10, 'a shot lands in a space');
  check(land(s, t.row, t.col, random).pushed && s.grid.length === rows + 2 && s.parity === 1, 'a new row arrives');
  check(s.grid.every((line, r) => line.length === widthOf(s, r)), 'rows stay the right width after a push');

  // A player who tries every angle and takes the best one should clear the early jars.
  const clears = level => {
    let won = 0;
    for (let game = 0; game < 5; game++) {
      const g = newGame(level, random);
      for (let shot = 0; shot < 250 && g.phase === 'play'; shot++) {
        let best = null;
        for (let angle = -Math.PI + .2; angle < -.2; angle += .06) {
          const aim = trace(g, angle);
          const trial = JSON.parse(JSON.stringify(g));
          const out = land(trial, aim.row, aim.col, () => .5);
          const value = (out.popped.length + out.dropped.length * 2) * 100 - aim.row * 3 +
            neighbours(g, aim.row, aim.col).filter(([r, c]) => at(g, r, c) === g.current).length * 20;
          if (!best || value > best.value) best = { aim, value };
        }
        land(g, best.aim.row, best.aim.col, random);
      }
      won += g.phase === 'won';
    }
    print(`level ${level}: a careful player clears ${won}/5`);
    return won;
  };
  check(clears(1) >= 3, 'level 1 is winnable');
  clears(3);
  clears(6);

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
