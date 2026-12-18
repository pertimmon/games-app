const $ = id => document.getElementById(id);
const SAVE_KEY = 'catcoffee.save';
let save = { level: 1, stars: 0 };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch {}
Shop.init({ key: 'catcoffee', icon: '☕', title: 'Coffee shop', upgrades: [
  { id: 'patience', icon: '🧘', name: 'Calm cats', about: 'Cats forgive one more mistake', prices: [30, 90, 180] },
  { id: 'tips', icon: '💝', name: 'Tip jar', about: 'Earn more coins for every coffee', prices: [35, 100] },
] });
const CATS = ['😺', '😸', '😻', '😼', '🙀', '😽', '🐱'];
let recipe, pos, mistakes, lives, over, cat;
const say = text => { $('message').textContent = text; };

function start() {
  recipe = recipeFor(save.level);
  pos = { step: 0, taps: 0 };
  mistakes = 0;
  lives = 3 + Shop.level('patience');
  over = false;
  cat = CATS[(save.level - 1) % CATS.length];
  $('next').hidden = true;
  $('pad').hidden = false;
  say('');
  // The pad lists every step in the same order, so the buttons stay put between drinks.
  $('pad').innerHTML = Object.keys(STEPS).map(id =>
    `<button data-id="${id}"><span>${STEPS[id][0]}</span>${STEPS[id][1]}</button>`).join('');
  draw();
}

function draw() {
  $('level').textContent = `Order ${save.level}`;
  $('stars').textContent = `⭐ ${save.stars}`;
  $('cat').textContent = over && lives <= 0 ? '😾' : cat;
  $('ask').textContent = `${recipe.name} (${recipe.steps.length} steps!)`;
  $('hearts').textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 + Shop.level('patience') - lives));
  $('recipe').innerHTML = recipe.steps.map((id, i) => {
    const more = i === pos.step && tapsNeeded(id) > 1 ? ` (${pos.taps}/${tapsNeeded(id)})` : '';
    return `<li class="${i < pos.step ? 'done' : i === pos.step ? 'now' : ''}">${i + 1}. ${STEPS[id][0]} ${STEPS[id][1]}${more}</li>`;
  }).join('');
  const now = $('recipe').querySelector('.now');
  if (now) now.scrollIntoView({ block: 'nearest' });
  const done = recipe.steps.slice(0, pos.step).reduce((n, id) => n + tapsNeeded(id), 0) + pos.taps;
  $('cup').firstChild.style.width = `${done / totalTaps(recipe.steps) * 100}%`;
}

function press(id, button) {
  if (over) return;
  const next = tap(recipe.steps, pos, id);
  if (!next) {
    mistakes++;
    lives--;
    sound('hurt');
    button.classList.add('wrong');
    setTimeout(() => button.classList.remove('wrong'), 300);
    if (lives <= 0) {
      over = true;
      say('The cat stomped off! Try that order again.');
      $('next').textContent = '↻ Try again';
      $('next').hidden = false;
      $('pad').hidden = true;
    } else say(`Hiss! That is not the next step. ${lives} ${lives === 1 ? 'life' : 'lives'} left.`);
    draw();
    return;
  }
  sound(next.step > pos.step ? 'pop' : 'tap');
  pos = next;
  if (pos.step === recipe.steps.length) {
    over = true;
    const stars = starsFor(mistakes);
    save.stars += stars;
    const prize = Shop.earn((stars * 4 + save.level * 2) * (1 + .4 * Shop.level('tips')));
    say(`${'⭐'.repeat(stars)} Purr-fect! The cat loves it. +${prize} ☕`);
    save.level++;
    confetti();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    $('next').textContent = 'Next cat ➜';
    $('next').hidden = false;
    $('pad').hidden = true;
  }
  draw();
}

$('pad').addEventListener('click', e => {
  const button = e.target.closest('button');
  if (button) press(button.dataset.id, button);
});
$('next').addEventListener('click', e => { e.target.blur(); start(); });
start();
