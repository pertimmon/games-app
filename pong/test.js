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
  s.opening = false;                     // pretend the serve has already been touched
  event = null;
  for (let i = 0; i < 200 && !event; i++) event = update(s, 1 / 60, [0, 0]);
  check(event === 'point' && s.score[1] === 1 && s.ball.x === 50, 'missing gives a point');

  // Missing a serve is a let: no point, and the same serve comes again.
  s = newMatch(() => .2, 0);
  s.paddles = [PADDLE.h / 2, 30];
  check(s.opening === true, 'a new match starts on a serve nobody has touched');
  event = null;
  for (let i = 0; i < 200 && !event; i++) event = update(s, 1 / 60, [0, 0]);
  check(event === 'let' && s.score[0] === 0 && s.score[1] === 0 && s.winner === null, 'a missed first serve scores nothing');
  check(s.ball.x === 50 && s.ball.vx < 0 && s.opening === true, 'a missed serve is served again, the same way');
  // Once a paw touches it, the next miss counts. (A straight serve, so the paddle in the middle is sure to meet it.)
  const straight = () => .5;
  serveBall(s, 0, straight);
  s.paddles = [30, 30];
  event = null;
  for (let i = 0; i < 200 && event !== 'hit'; i++) event = update(s, 1 / 60, [0, 0], straight);
  check(event === 'hit' && s.opening === false, 'a return ends the untouched serve');
  s.paddles = [PADDLE.h / 2, PADDLE.h / 2];
  event = null;
  for (let i = 0; i < 20000 && event !== 'point'; i++) event = update(s, 1 / 60, [0, 0]);
  check(event === 'point' && s.score[0] + s.score[1] === 1, 'a miss after a touched serve counts');
  // The serve after a point has to be touched too, not just the first one of the match.
  check(s.opening === true && s.ball.x === 50, 'the serve after a point is a fresh serve that must be touched');
  serveBall(s, 1, straight);                                  // a straight serve to the right-hand player...
  s.paddles = [30, PADDLE.h / 2];                             // ...who is stuck at the top of the court
  const before = s.score.slice();
  event = null;
  for (let i = 0; i < 200 && !event; i++) event = update(s, 1 / 60, [0, 0], straight);
  check(event === 'let' && s.score.join() === before.join(), 'a missed serve after a point scores nothing either');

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
  const quick = newMatch(() => .2);
  hit = null;
  for (let i = 0; i < 100 && !hit; i++) hit = update(quick, .05, [0, 0], Math.random, 4);
  check(hit === 'hit', 'fastest yarn does not pass through a paw');
  check(clampPaddle(-10) === PADDLE.h / 2, 'paddle stays on court');

  // How often each computer cat gets the yarn back, over many shots at it.
  const rate = level => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let back = 0;
    for (let shot = 0; shot < 600; shot++) {
      const m = newMatch(random, 1);
      m.ball.x = PADDLE.inset + BALL.r;
      m.ball.y = 5 + random() * 50;
      const angle = (random() - .5) * 1.6;
      m.ball.vx = Math.cos(angle) * 40; m.ball.vy = Math.sin(angle) * 40; m.speed = 40;
      m.paddles[1] = 10 + random() * 40;
      let e = null;
      for (let i = 0; i < 600 && !e; i++) e = update(m, 1 / 60, [0, computerMove(m, level, 1 / 60, 1, random)], random);
      if (e === 'hit') back++;
    }
    return back / 600;
  };
  const rates = ['easy', 'medium', 'hard'].map(rate);
  print('computer returns: ' + rates.map(r => Math.round(r * 100) + '%').join(' '));
  check(rates[0] < rates[1] && rates[1] < rates[2], 'harder computers return more');
  check(rates[0] > .25 && rates[0] < .65 && rates[2] > .75 && rates[2] < .98, 'every level can be beaten');
  check(Math.abs(landing({ x: 0, y: 30, vx: 1, vy: 1 }, 40) - 45.2) < 1e-9, 'landing spot allows for a bounce');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
