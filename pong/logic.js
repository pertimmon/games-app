// Pure game logic: no DOM access. The court is 100 wide and 60 tall.
const COURT = { w: 100, h: 60 };
const PADDLE = { h: 17, inset: 6, speed: 55 };
const BALL = { r: 2.4, start: 34, faster: 2.5, max: 70 };
const WINNING = 3;

// Each paw can be a little longer than usual (state.extra = [left, right]).
const paddleH = (state, side) => PADDLE.h + ((state && state.extra && state.extra[side]) || 0);
const clampPaddle = (y, h = PADDLE.h) => Math.min(COURT.h - h / 2, Math.max(h / 2, y));

// Put the yarn in the middle, heading towards player `to` (0 left, 1 right).
function serveBall(state, to, random = Math.random) {
  const angle = (random() - .5) * .8;
  state.speed = BALL.start;
  // Every serve must be touched by a paw before a miss can score; until then a miss is a "let".
  state.opening = true;
  state.ball = { x: COURT.w / 2, y: COURT.h / 2,
    vx: (to ? 1 : -1) * Math.cos(angle) * state.speed, vy: Math.sin(angle) * state.speed };
}

// `first` is who the opening serve heads towards; picked by chance if not given.
function newMatch(random = Math.random, first = random() < .5 ? 0 : 1) {
  const state = { paddles: [COURT.h / 2, COURT.h / 2], score: [0, 0], winner: null };
  serveBall(state, first, random);
  return state;
}

// Paws speed up too on fast settings, though not as much as the yarn.
const paddleSpeed = pace => PADDLE.speed * Math.max(1, Math.sqrt(pace));

// The computer cat. `speed` is how hard it runs, `wakes` is how close the yarn must be
// before it notices, `wobble` is how far off its aim can be, `plans` means it foresees bounces.
const ROBOTS = {
  easy: { speed: .3, wakes: 35, wobble: 24, plans: false },
  medium: { speed: .55, wakes: 60, wobble: 17, plans: false },
  hard: { speed: .9, wakes: 100, wobble: 12.5, plans: true },
};

// Where the yarn will be, top to bottom, after bouncing its way across to x.
function landing(ball, x) {
  const span = COURT.h - 2 * BALL.r;
  const y = ball.y - BALL.r + ball.vy * (x - ball.x) / ball.vx;
  const folded = ((y % (2 * span)) + 2 * span) % (2 * span);
  return BALL.r + (folded > span ? 2 * span - folded : folded);
}

// The computer's move for the right-hand paw: between -1 (up) and 1 (down).
function computerMove(state, level, dt, pace = 1, random = Math.random) {
  const robot = ROBOTS[level];
  const ball = state.ball;
  let target = COURT.h / 2;
  if (ball.vx <= 0) state.aim = undefined;     // a fresh guess for every return
  else {
    if (state.aim === undefined) state.aim = (random() - .5) * 2 * robot.wobble;
    if (COURT.w - ball.x < robot.wakes) {
      target = (robot.plans ? landing(ball, COURT.w - PADDLE.inset - BALL.r) : ball.y) + state.aim;
    }
  }
  // Ease in to the target so the paw doesn't jitter.
  const step = paddleSpeed(pace) * dt;
  const move = step ? (target - state.paddles[1]) / step : 0;
  return Math.max(-robot.speed, Math.min(robot.speed, move));
}

// Move on by `dt` seconds. `pace` scales how fast the yarn travels. moves = [-1|0|1, -1|0|1] for up, still, down.
// Returns 'hit', 'point', 'let' (a serve nobody touched, so no point) or null.
function update(state, dt, moves, random = Math.random, pace = 1) {
  if (state.winner !== null) return null;
  state.paddles = state.paddles.map((y, i) => clampPaddle(y + moves[i] * paddleSpeed(pace) * dt, paddleH(state, i)));

  const b = state.ball;
  const before = b.x;
  const beforeY = b.y;
  b.x += b.vx * pace * dt;
  b.y += b.vy * pace * dt;
  if (b.y < BALL.r) { b.y = BALL.r; b.vy = Math.abs(b.vy); }
  if (b.y > COURT.h - BALL.r) { b.y = COURT.h - BALL.r; b.vy = -Math.abs(b.vy); }

  const side = b.vx < 0 ? 0 : 1;
  const dir = side ? 1 : -1;
  const face = side ? COURT.w - PADDLE.inset - BALL.r : PADDLE.inset + BALL.r;
  // Where the yarn was as it reached the paddle, not where the step ended.
  const part = b.x === before ? 1 : Math.min(1, Math.max(0, (face - before) / (b.x - before)));
  const y = beforeY + (b.y - beforeY) * part;
  const off = (y - state.paddles[side]) / (paddleH(state, side) / 2 + BALL.r);
  // Did it cross the paddle's face during this step, within reach?
  if ((before - face) * dir <= 0 && (b.x - face) * dir >= 0 && Math.abs(off) <= 1) {
    // Hitting nearer the end of a paddle sends it off at a steeper angle.
    state.opening = false;
    state.speed = Math.min(BALL.max, state.speed + BALL.faster);
    b.x = face;
    b.y = y;
    b.vx = -dir * Math.cos(off * .9) * state.speed;
    b.vy = Math.sin(off * .9) * state.speed;
    return 'hit';
  }

  if (b.x < -BALL.r || b.x > COURT.w + BALL.r) {
    // Nobody has touched this serve yet, so it does not count: serve it again, the same way.
    if (state.opening) {
      serveBall(state, b.x < 0 ? 0 : 1, random);
      return 'let';
    }
    const scorer = b.x < 0 ? 1 : 0;
    if (++state.score[scorer] >= WINNING) state.winner = scorer;
    else serveBall(state, 1 - scorer, random);
    return 'point';
  }
  return null;
}
