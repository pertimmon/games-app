// A tiny upgrade shop that any game can use. Coins and upgrades are saved for each game.
//
//   Shop.init({ key: 'snake', icon: '🐟', title: 'Snack shop', upgrades: [
//     { id: 'speed', icon: '⚡', name: 'Fast paws', about: 'Move quicker', prices: [20, 60] } ] });
//   Shop.earn(5);            // give coins
//   Shop.level('speed');     // 0 before buying, then 1, 2, ...
//   Shop.onChange = () => {};   // called after buying, so the game can use the new level
window.Shop = (function () {
  const shop = { onChange: null, config: null, state: { coins: 0, levels: {}, earned: 0 } };
  let root = null;

  function save() { try { localStorage.setItem('catgames.shop.' + shop.config.key, JSON.stringify(shop.state)); } catch (e) {} }

  // Some games already keep their own coins: they pass wallet { get, set } and the shop uses those.
  const bank = () => (shop.config.wallet ? shop.config.wallet.get() : shop.state.coins);
  const setBank = n => { if (shop.config.wallet) shop.config.wallet.set(n); else shop.state.coins = n; };
  shop.level = id => shop.state.levels[id] || 0;
  shop.coins = bank;
  const priceOf = u => u.prices[shop.level(u.id)];

  shop.earn = n => {
    n = Math.round(n);
    if (!shop.config || n <= 0) return 0;
    setBank(bank() + n);
    shop.state.earned += n;
    save();
    refresh();
    return n;
  };

  shop.buy = id => {
    const u = shop.config.upgrades.find(x => x.id === id);
    const price = u && priceOf(u);
    if (price === undefined || bank() < price) return false;
    setBank(bank() - price);
    shop.state.levels[id] = shop.level(id) + 1;
    save();
    refresh();
    if (shop.onChange) shop.onChange(id);
    return true;
  };

  // The panel is built once, then its contents are redrawn whenever something changes.
  function refresh() {
    if (!root) return;
    const { icon, upgrades } = shop.config;
    root.button.textContent = `🛍️ ${shop.config.title || 'Upgrade shop'}  ${icon} ${bank()}`;
    if (root.panel.hidden) return;
    root.panel.innerHTML = `<p class="shop-wallet">${icon} ${bank()} to spend</p>` + upgrades.map(u => {
      const have = shop.level(u.id), price = priceOf(u);
      const stars = u.prices.map((_, i) => (i < have ? '★' : '☆')).join('');
      return `<div class="shop-item"><span class="shop-icon">${u.icon}</span>
        <span><b>${u.name} ${stars}</b><small>${u.about}</small></span>
        <button data-buy="${u.id}" ${price === undefined || bank() < price ? 'disabled' : ''}>${price === undefined ? 'All done!' : icon + ' ' + price}</button></div>`;
    }).join('');
  }

  shop.init = config => {
    shop.config = config;
    try { Object.assign(shop.state, JSON.parse(localStorage.getItem('catgames.shop.' + config.key))); } catch (e) {}
    shop.state.levels = shop.state.levels || {};
    const style = document.createElement('style');
    style.textContent = `.shop-open { margin: 10px 3px; color: #fff; }
      .shop-panel { max-width: 460px; margin: 8px auto; padding: 4px 12px 12px; color: #2b1a55; background: #fff8e8; border-radius: 16px; text-align: left; }
      .shop-panel[hidden] { display: none; }
      .shop-wallet { margin: 8px 0; font-weight: bold; text-align: center; }
      .shop-item { display: grid; grid-template-columns: 34px 1fr auto; grid-gap: 8px; align-items: center; margin: 8px 0; }
      .shop-icon { font-size: 24px; text-align: center; }
      .shop-item small { display: block; }
      .shop-item button { min-width: 78px; padding: 6px 10px; color: #fff; }`;
    document.head.appendChild(style);
    const button = document.createElement('button');
    button.className = 'shop-open';
    button.id = 'shop-open';
    const panel = document.createElement('div');
    panel.className = 'shop-panel';
    panel.hidden = true;
    root = { button, panel };
    const main = document.querySelector('main') || document.body;
    const help = main.querySelector('.help');
    const wrap = document.createElement('div');
    wrap.style.textAlign = 'center';
    wrap.append(button, panel);
    if (help) main.insertBefore(wrap, help); else main.appendChild(wrap);
    button.addEventListener('click', () => { panel.hidden = !panel.hidden; refresh(); if (!panel.hidden && panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest' }); });
    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-buy]');
      if (!b || !shop.buy(b.dataset.buy)) return;
      if (window.sound) window.sound('coins');
      if (window.sparkle) window.sparkle(b, 18, 70);
    });
    refresh();
  };
  return shop;
})();
