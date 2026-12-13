// Sparkles and confetti. Purely decorative: the game works without them.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#ffd93d', '#ff6bcb', '#5ce1ff', '#7dffa0', '#c89bff', '#ffffff'];
const SHAPES = ['✦', '★', '✧', '✦', '★', '🐾', '🐱'];
const pick = list => list[Math.floor(Math.random() * list.length)];

function particle(x, y, size, frames, options) {
  const el = document.createElement('span');
  el.className = 'spark';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = pick(SHAPES);
  el.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px;color:${pick(COLORS)}`;
  document.body.append(el);
  el.animate(frames, { fill: 'both', ...options }).onfinish = () => el.remove();
}

// The kitty under the board changes face and hops.
function buddy(face) {
  const el = document.getElementById('buddy');
  el.textContent = face;
  if (!calm.matches) {
    el.animate(
      [{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-10deg)' }, { transform: 'none' }],
      { duration: 450, easing: 'ease-out' });
  }
}

// A little burst from the middle of an element.
function sparkle(target, count = 6, reach = 34) {
  if (calm.matches) return;
  const box = target.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = reach * (.5 + Math.random());
    particle(box.left + box.width / 2, box.top + box.height / 2, 9 + Math.random() * 11, [
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * distance}px), calc(-50% + ${Math.sin(angle) * distance}px)) scale(1.1) rotate(180deg)`, opacity: 0 },
    ], { duration: 500 + Math.random() * 300, easing: 'ease-out' });
  }
}

function confetti(count = 160) {
  if (calm.matches) return;
  for (let i = 0; i < count; i++) {
    const drift = Math.random() * 160 - 80;
    particle(Math.random() * innerWidth, -30, 12 + Math.random() * 18, [
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${drift}px, ${innerHeight + 60}px) rotate(${Math.random() * 720 - 360}deg)` },
    ], { duration: 1800 + Math.random() * 1800, delay: Math.random() * 900, easing: 'ease-in' });
  }
}
