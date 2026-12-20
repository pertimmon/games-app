const $ = id => document.getElementById(id);
const SAVE_KEY = 'catcoffee.save';
let save = { level: 1, stars: 0 };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch {}
Shop.init({ key: 'catcoffee', icon: '☕', title: 'Coffee shop', upgrades: [
  { id: 'patience', icon: '🧘', name: 'Calm cats', about: 'Cats forgive one more mistake', prices: [30, 90, 180] },
  { id: 'steady', icon: '🎯', name: 'Wide zone', about: 'The green pouring zone is bigger', prices: [30, 90, 180] },
  { id: 'tips', icon: '💝', name: 'Tip jar', about: 'Earn more coins for every coffee', prices: [35, 100] },
] });
const CATS = ['😺', '😸', '😻', '😼', '🙀', '😽', '🐱'];
const POUR_SPEED = 48; // percent of the mug per second
let recipe, pos, mistakes, lives, over, cat, zone, pouring = null, fill = 0, raf = 0, lastTime = 0;
const say = text => { $('message').textContent = text; };

function start() {
  recipe = recipeFor(save.level);
  pos = { step: 0, taps: 0 };
  mistakes = 0;
  lives = 3 + Shop.level('patience');
  over = false;
  cat = CATS[(save.level - 1) % CATS.length];
  pouring = null;
  fill = 0;
  $('next').hidden = true;
  $('pad').hidden = false;
  say('');
  // Only the buttons for this drink, in a fixed order, so you must pick the right one.
  $('pad').innerHTML = Object.keys(STEPS).filter(id => recipe.steps.includes(id)).map(id =>
    `<button data-id="${id}"><span>${STEPS[id][0]}</span>${STEPS[id][1]}</button>`).join('');
  newStep();
  draw();
}

// Each pour step gets a fresh mug and a fresh green zone.
function newStep() {
  fill = 0;
  const id = recipe.steps[pos.step];
  if (id && isPour(id)) zone = pourZone(save.level, Math.random(), Shop.level('steady'));
  else zone = null;
  drawMug();
}

function drawMug() {
  const id = recipe.steps[pos.step];
  const z = document.querySelector('#mug .zone'), liquid = document.querySelector('#mug .liquid');
  z.style.display = zone ? 'block' : 'none';
  if (zone) { z.style.bottom = zone.from + '%'; z.style.height = (zone.to - zone.from) + '%'; }
  liquid.style.height = fill + '%';
  liquid.className = 'liquid' + (id === 'milk' ? ' milk' : '');
  $('mug').classList.toggle('pouring', !!pouring);
  $('hint').textContent = over ? '' : zone ? '👆 HOLD the button, let go in the green zone!' :
    id === 'serve' ? '' : `Tap ${STEPS[id][1].toLowerCase()}!`;
}

function draw() {
  $('level').textContent = `Order ${save.level}`;
  $('stars').textContent = `⭐ ${save.stars}`;
  $('cat').textContent = over && lives <= 0 ? '😾' : cat;
  $('ask').textContent = `${recipe.name} (${recipe.steps.length} steps)`;
  $('hearts').textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 + Shop.level('patience') - lives));
  $('recipe').innerHTML = recipe.steps.map((id, i) => {
    const more = i === pos.step && !isPour(id) && tapsNeeded(id) > 1 ? ` ${pos.taps}/${tapsNeeded(id)}` : '';
    return `<li class="${i < pos.step ? 'done' : i === pos.step ? 'now' : ''}">${STEPS[id][0]} ${STEPS[id][1]}${more}</li>`;
  }).join('');
  drawMug();
}

function mistake(button, text) {
  mistakes++;
  lives--;
  sound('hurt');
  if (button) { button.classList.add('wrong'); setTimeout(() => button.classList.remove('wrong'), 300); }
  if (lives <= 0) {
    over = true;
    say('The cat stomped off! Try that order again.');
    $('next').textContent = '↻ Try again';
    $('next').hidden = false;
    $('pad').hidden = true;
  } else say(`${text} ${lives} ${lives === 1 ? 'life' : 'lives'} left.`);
  draw();
}

function advance(next) {
  sound(next.step > pos.step ? 'pop' : 'tap');
  const stepped = next.step > pos.step;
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
  } else if (stepped) { say(''); newStep(); }
  draw();
}

function frame(time) {
  if (!pouring) return;
  fill = Math.min(100, fill + (time - lastTime) / 1000 * POUR_SPEED);
  lastTime = time;
  if (fill >= 100) { release(); return; }
  drawMug();
  raf = requestAnimationFrame(frame);
}

function release() {
  if (!pouring) return;
  const button = pouring;
  pouring = null;
  cancelAnimationFrame(raf);
  if (fill < 3) { fill = 0; drawMug(); return; }          // a tiny tap is not a pour
  if (pourHit(fill, zone)) { advance(tap(recipe.steps, pos, recipe.steps[pos.step])); return; }
  const text = fill < zone.from ? 'Too little!' : 'Too much! It spilled.';
  fill = 0;
  mistake(button, text);
}

$('pad').addEventListener('pointerdown', e => {
  const button = e.target.closest('button');
  if (!button || over) return;
  e.preventDefault();
  const id = button.dataset.id;
  if (id !== recipe.steps[pos.step]) { mistake(button, 'Hiss! That is not the next step.'); return; }
  if (isPour(id)) {
    pouring = button;
    fill = 0;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
    drawMug();
  } else advance(tap(recipe.steps, pos, id));
});
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);
$('pad').addEventListener('contextmenu', e => e.preventDefault());
$('next').addEventListener('click', e => { e.target.blur(); start(); });
start();
