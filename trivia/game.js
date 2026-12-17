const $ = id => document.getElementById(id);
const SAVE_KEY = 'catquiz.stars';
let stars = 0;
try { stars = Number(localStorage.getItem(SAVE_KEY)) || 0; } catch {}
Shop.init({ key: 'trivia', icon: '⭐', title: 'Quiz shop', upgrades: [
  { id: 'whisper', icon: '🐱', name: 'Cat whisper', about: 'A wise cat crosses out wrong answers', prices: [35, 110] },
  { id: 'retry', icon: '🔁', name: 'Second tries', about: 'Wrong answers can be tried again, in every quiz', prices: [45, 130] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more stars for every right answer', prices: [30, 90] },
] });
let retries = 0;
let round = null, at = 0, score = 0, answered = false;
const say = text => { $('message').textContent = text; };

const buttons = list => list.map(([value, label]) => {
  const b = document.createElement('button');
  b.dataset.value = value;
  b.textContent = label;
  return b;
});
function show(list) {
  $('answers').textContent = '';
  buttons(list).forEach(b => $('answers').append(b));
}

function menu() {
  round = null;
  $('where').textContent = `⭐ ${stars} stars`;
  $('score').textContent = '';
  $('cat').innerHTML = sittingCat('mochi');
  $('ask').textContent = 'What would you like to be asked about?';
  show(Object.keys(TOPICS).map(t => [t, TOPICS[t]]).concat([['mix', '🎲 A mix of everything']]));
  $('next').hidden = true;
  say('');
}

function question() {
  answered = false;
  const q = round[at];
  $('where').textContent = `Question ${at + 1} of ${round.length}`;
  $('score').textContent = `✅ ${score}`;
  $('ask').textContent = q.ask;
  show(q.options.map(o => [o, o]));
  // The wise cat crosses out wrong answers.
  const wrongs = [...$('answers').children].filter(b => b.dataset.value !== q.right).sort(() => Math.random() - .5);
  wrongs.slice(0, Shop.level('whisper')).forEach(b => { b.disabled = true; b.textContent = '✖️ ' + b.textContent; });
  $('next').hidden = true;
  say('');
}

function answer(button) {
  if (!round) {
    round = makeRound(button.dataset.value);
    at = score = 0;
    retries = Shop.level('retry');
    sound('pop');
    return question();
  }
  if (answered) return;
  const q = round[at];
  const right = button.dataset.value === q.right;
  if (!right && retries > 0) {
    retries--;
    button.disabled = true;
    button.className = 'wrong';
    sound('hurt');
    return say(`Not quite! Have another go. (${retries} second ${retries === 1 ? 'try' : 'tries'} left this quiz)`);
  }
  answered = true;
  if (right) { score++; sound('chime'); sparkle(button, 18, 90); Shop.earn(2 * (1 + .5 * Shop.level('purse'))); }
  else sound('hurt');
  [...$('answers').children].forEach(b => {
    b.disabled = true;
    if (b.dataset.value === q.right) b.className = 'right';
    else if (b === button) b.className = 'wrong';
  });
  say(right ? 'Yes! Clever kitty!' : `Good try! It was “${q.right}”.`);
  $('score').textContent = `✅ ${score}`;
  $('next').textContent = at + 1 < round.length ? 'Next question ➜' : 'See my stars ➜';
  $('next').hidden = false;
}

function finish() {
  const won = starsFor(score);
  stars += won;
  try { localStorage.setItem(SAVE_KEY, stars); } catch {}
  $('where').textContent = `⭐ ${stars} stars`;
  $('ask').textContent = `You got ${score} out of ${round.length}!`;
  show([]);
  say(won ? '⭐'.repeat(won) : 'Every quiz makes you cleverer. Try again!');
  if (won) confetti(); else sound('meow');
  round = null;
  $('next').textContent = 'Play again';
}

$('answers').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) answer(b);
});
$('next').addEventListener('click', e => {
  e.target.blur();
  if (!round) return menu();
  if (++at < round.length) question();
  else finish();
});

menu();
