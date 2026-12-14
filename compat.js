// Fills the gaps in older iPad and Safari versions (back to about iOS 12).
// Loaded before every game. Written in old-fashioned JavaScript on purpose.
(function () {
  var proto = Element.prototype;

  // Older Safari has touch and mouse events but no pointer events.
  if (!window.PointerEvent) {
    var send = function (type, target, point, id) {
      var event = new Event(type, { bubbles: true, cancelable: true });
      var values = { pointerId: id, clientX: point.clientX, clientY: point.clientY, button: point.button || 0 };
      Object.keys(values).forEach(function (key) {
        Object.defineProperty(event, key, { value: values[key] });
      });
      target.dispatchEvent(event);
      return event;
    };
    var lastTouch = 0;
    var touches = function (name, type) {
      document.addEventListener(name, function (e) {
        lastTouch = Date.now();
        Array.prototype.forEach.call(e.changedTouches, function (t) {
          // A finger keeps reporting to the thing it first touched.
          send(type, t.target, t, t.identifier + 2);
        });
      }, { passive: true, capture: true });
    };
    touches('touchstart', 'pointerdown');
    touches('touchmove', 'pointermove');
    touches('touchend', 'pointerup');
    touches('touchcancel', 'pointercancel');

    ['down', 'move', 'up'].forEach(function (kind) {
      document.addEventListener('mouse' + kind, function (e) {
        // Safari imitates the mouse after a touch; ignore those copies.
        if (Date.now() - lastTouch > 800) send('pointer' + kind, e.target, e, 1);
      }, true);
    });

    // Stop the page scrolling while dragging on a game.
    document.addEventListener('touchmove', function (e) {
      if (e.target.closest && e.target.closest('canvas, #board, #pour, #stage, .pad, .decorating .item')) e.preventDefault();
    }, { passive: false });
  }

  if (!proto.setPointerCapture) {
    proto.setPointerCapture = function () {};
    proto.releasePointerCapture = function () {};
    proto.hasPointerCapture = function () { return false; };
  }

  // A small stand-in for element.animate(), enough for sparkles and confetti.
  if (!proto.animate) {
    proto.animate = function (frames, options) {
      var el = this;
      var timing = typeof options === 'number' ? { duration: options } : options;
      var delay = timing.delay || 0;
      var first = frames[0], end = frames[frames.length - 1];
      var apply = function (frame) {
        Object.keys(frame).forEach(function (key) { el.style[key] = frame[key]; });
      };
      var animation = { onfinish: null };
      apply(first);
      setTimeout(function () {
        el.style.transition = 'transform ' + timing.duration + 'ms, opacity ' + timing.duration + 'ms';
        apply(end);
      }, delay + 20);
      setTimeout(function () {
        el.style.transition = '';
        if (timing.fill !== 'both') Object.keys(end).forEach(function (key) { el.style[key] = ''; });
        if (animation.onfinish) animation.onfinish();
      }, delay + timing.duration + 40);
      return animation;
    };
  }

  var canvas = window.CanvasRenderingContext2D;
  if (canvas && !canvas.prototype.roundRect) {
    canvas.prototype.roundRect = function (x, y, w, h, r) {
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
    };
  }

  // Before iOS 14.5, "gap" did nothing in flex layouts. Flag that for the stylesheet.
  var probe = document.createElement('div');
  probe.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute';
  probe.appendChild(document.createElement('div'));
  probe.appendChild(document.createElement('div'));
  document.body.appendChild(probe);
  if (probe.scrollHeight !== 1) document.documentElement.className += ' no-flex-gap';
  document.body.removeChild(probe);
})();
