// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  check(newMatch(Math.random, 0).ball.vx < 0 && newMatch(Math.random, 1).ball.vx > 0, 'opening serve side');
  let s = newMatch(() => .2);            // heading left, at the middle paddle
  let event = null;
  for (let i = 0; i < 200 && !event; i++) event = update(s, 1 / 60, [0, 0]);
  check(event === 'hit' && s.ball.vx > 0 && s.speed > BALL.start, 'paddle returns the ball');

  s = newMatch(() => .2);
  s.paddles = [PADDLE.h / 2, 30];
  event = null;
  for (let i = 0; i < 200 && !event; i++) event = update(s, 1 / 60, [0, 0]);
  check(event === 'point' && s.score[1] === 1 && s.ball.x === 50, 'missing gives a point');

  s = newMatch();
  for (let i = 0; i < 100000 && s.winner === null; i++) update(s, .05, [0, 0]);
  check(s.winner !== null && Math.max(...s.score) === WINNING, 'match ends at the winning score');
  const slow = newMatch(() => .2), fast = newMatch(() => .2);
  update(slow, .05, [0, 0]); update(fast, .05, [0, 0], Math.random, 3);
  check(Math.abs((50 - fast.ball.x) - 3 * (50 - slow.ball.x)) < 1e-9, 'speed setting');
  const top = newMatch(() => .2);
  let hit = null;
  for (let i = 0; i < 100 && !hit; i++) hit = update(top, .05, [0, 0], Math.random, 3);
  check(hit === 'hit', 'fast yarn does not pass through a paw');
  check(clampPaddle(-10) === PADDLE.h / 2, 'paddle stays on court');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
