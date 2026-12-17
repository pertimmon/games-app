const $ = id => document.getElementById(id);
const SAVE_KEY = 'recipelab.found';
let found = [];
try { found = JSON.parse(localStorage.getItem(SAVE_KEY)) || []; } catch {}
Shop.init({ key: 'recipelab', icon: '🔬', title: 'Lab shop', upgrades: [
  { id: 'clue', icon: '📖', name: 'Clue book', about: 'Hints give you more ingredients of a secret drink', prices: [30, 80] },
  { id: 'lucky', icon: '🍀', name: 'Lucky mixing', about: 'Sometimes a mystery mix whispers a clue', prices: [40, 110] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more coins for every discovery', prices: [35, 100] },
] });
let chosen = [], hints = {};
const say = text => { $('message').textContent = text; };
const INK = '#2b1a3d';

// Liquids fill the cup in stripes; pearls, jelly and cream are drawn as themselves.
function cup(list) {
  const extra = ['pearls', 'jelly', 'cream'];
  const wet = list.filter(i => !extra.includes(i));
  const stripes = wet.map((id, i) => `<rect x="40" y="${60 + i * 160 / wet.length}" width="120" height="${160 / wet.length + 1}" fill="${INGREDIENTS[id][1]}"/>`).join('');
  const bits = (list.includes('pearls') ? [70, 92, 114, 134].map((x, i) => `<circle cx="${x}" cy="${204 - i % 2 * 10}" r="10" fill="#3b2012"/>`).join('') : '') +
    (list.includes('jelly') ? [66, 96, 122].map((x, i) => `<rect x="${x}" y="${170 - i % 2 * 12}" width="18" height="18" rx="4" fill="#5ae0c0" stroke="${INK}" stroke-width="2"/>`).join('') : '');
  const top = list.includes('cream') ? `<path d="M46 60 Q38 30 70 36 Q80 6 104 26 Q132 8 136 38 Q166 34 154 60Z" fill="#fffdf6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` : '';
  const eyes = [80, 120].map(x => `<circle cx="${x}" cy="126" r="7" fill="${INK}"/><circle cx="${x + 2.5}" cy="123" r="2.5" fill="#fff"/>`).join('');
  return `<svg viewBox="0 0 200 230"><defs><clipPath id="c"><path d="M46 60 H154 L142 220 H58Z"/></clipPath></defs>
    <path d="M46 60 H154 L142 220 H58Z" fill="#ffffff55"/><g clip-path="url(#c)">${stripes}${bits}</g>
    <path d="M46 60 H154 L142 220 H58Z" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    ${eyes}<path d="M90 138 Q100 ${list.length ? 152 : 145} 110 138" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${top}</svg>`;
}

function render() {
  $('found').textContent = `📖 ${found.length} of ${RECIPES.length} discovered`;
  $('cup').innerHTML = cup(chosen);
  $('shelf').innerHTML = Object.keys(INGREDIENTS).map(id => `<button data-add="${id}" aria-pressed="${chosen.includes(id)}">
    <i style="background:${INGREDIENTS[id][1]}"></i>${INGREDIENTS[id][0]}</button>`).join('');
  $('mix').disabled = chosen.length < 2;
  $('book').innerHTML = RECIPES.map(r => {
    const names = r.mix.split(' ').map(i => INGREDIENTS[i][0]);
    if (found.includes(r.name)) return `<div><b>${r.name}</b>${names.join(' + ')}</div>`;
    const clue = hints[r.name] ? `has ${hints[r.name].map(i => INGREDIENTS[i][0].toLowerCase()).join(' and ')}` : `${names.length} ingredients`;
    return `<div class="unknown"><b>???</b>${clue}</div>`;
  }).join('');
}

$('shelf').addEventListener('click', e => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  const before = chosen.length;
  chosen = toggle(chosen, b.dataset.add);
  if (chosen.length === before) say('The cup only holds three things.');
  else { say(''); sound(chosen.length > before ? 'pour' : 'tap'); }
  render();
});
$('mix').addEventListener('click', e => {
  e.target.blur();
  if (chosen.length < 2) return;
  const recipe = match(chosen);
  if (!recipe) {
    sound('squish');
    say(`You made a ${mysteryName(chosen)}. Not in the book. Try something else!`);
    if (Math.random() < [0, .2, .4][Shop.level('lucky')] && giveHint()) say(`You made a ${mysteryName(chosen)}. Lucky! A clue floated up out of the cup. 🍀`);
  }
  else if (found.includes(recipe.name)) { sound('pop'); say(`${recipe.name}, yum! You know that one.`); }
  else {
    found.push(recipe.name);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(found)); } catch {}
    confetti();
    const prize = Shop.earn(8 * (1 + .5 * Shop.level('purse')));
    say(`✨ New discovery: ${recipe.name}! +${prize} 🔬`);
  }
  render();
});
$('empty').addEventListener('click', () => { chosen = []; say(''); render(); });
// Reveal an ingredient of a drink not yet found (more with the clue book). Returns false if all are found.
function giveHint() {
  const hint = hintFor(found);
  if (!hint) return false;
  const parts = hint.recipe.mix.split(' ');
  const known = hints[hint.recipe.name] || [hint.first];
  const more = parts.filter(p => !known.includes(p)).slice(0, Shop.level('clue'));
  hints[hint.recipe.name] = known.concat(more);
  sound('chime');
  return hints[hint.recipe.name];
}
$('hint').addEventListener('click', () => {
  const list = giveHint();
  if (!list) return say('You have found them all!');
  say(`Psst... one secret drink uses ${list.map(i => INGREDIENTS[i][0].toLowerCase()).join(' and ')}.`);
  render();
});

render();
say('Pick some ingredients!');
