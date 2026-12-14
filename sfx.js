// Cartoon sound effects, made on the spot with no sound files. Games call sound('pop') and so on.
// Loaded after fx.js. Written to work back to about iOS 12.
(function () {
  var MUTE_KEY = 'catgames.muted';
  var Sound = window.AudioContext || window.webkitAudioContext;
  var audio = null, hiss = null, muted = false, lastAny = 0, lastOf = {};
  try { muted = localStorage.getItem(MUTE_KEY) === 'yes'; } catch (e) {}

  // Browsers only allow sound once the player has touched or typed something.
  function wake() {
    if (!Sound) return null;
    if (!audio) {
      audio = new Sound();
      var silent = audio.createBufferSource();
      silent.buffer = audio.createBuffer(1, 1, 22050);
      silent.connect(audio.destination);
      silent.start(0);
      hiss = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
      var data = hiss.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  ['touchstart', 'touchend', 'mousedown', 'keydown'].forEach(function (type) {
    document.addEventListener(type, wake, true);
  });

  function fade(at, length, loud) {
    var gain = audio.createGain();
    gain.gain.setValueAtTime(.001, at);
    gain.gain.linearRampToValueAtTime(loud, at + .01);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    gain.connect(audio.destination);
    return gain;
  }
  // A note that slides from one pitch to another.
  function tone(from, to, length, loud, type, wait) {
    var at = audio.currentTime + (wait || 0);
    var voice = audio.createOscillator();
    voice.type = type || 'sine';
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + length);
    voice.connect(fade(at, length, loud));
    voice.start(at);
    voice.stop(at + length + .05);
  }
  // A puff of noise, for water and whooshes.
  function puff(pitch, length, loud) {
    var at = audio.currentTime;
    var noise = audio.createBufferSource(), filter = audio.createBiquadFilter();
    noise.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    noise.connect(filter);
    filter.connect(fade(at, length, loud));
    noise.start(at);
    noise.stop(at + length + .05);
  }
  function tune(notes, gap, length, loud, type) {
    notes.forEach(function (n, i) { tone(n, n, length, loud, type, i * gap); });
  }

  var SOUNDS = {
    tap: function () { tone(520, 660, .06, .08, 'triangle'); },
    pop: function () { tone(300, 900, .09, .22); },
    chime: function () { tune([880, 1175, 1568], .07, .22, .13, 'triangle'); },
    coins: function () { tune([988, 1319], .08, .2, .1, 'square'); },
    win: function () { tune([523, 659, 784, 1047, 784, 1047], .11, .24, .16, 'triangle'); },
    lose: function () { tune([392, 330, 262], .17, .3, .16, 'triangle'); },
    hurt: function () { tone(440, 130, .28, .14, 'sawtooth'); },
    jump: function () { tone(280, 760, .16, .14, 'square'); },
    bounce: function () { tone(200, 640, .18, .2); },
    thud: function () { tone(160, 60, .13, .3); },
    squish: function () { tone(520, 140, .13, .18, 'triangle'); },
    whoosh: function () { puff(900, .18, .25); },
    splash: function () { puff(1600, .35, .35); tone(500, 160, .2, .08); },
    slice: function () { puff(3500, .09, .3); tone(1200, 600, .07, .08, 'triangle'); },
    pour: function () { puff(700 + Math.random() * 500, .12, .12); },
    clink: function () { tune([2093, 2637], .05, .12, .09); },
    meow: function () { tone(520, 920, .14, .12, 'triangle'); tone(920, 480, .24, .12, 'triangle', .13); }
  };

  window.sound = function (name) {
    var now = Date.now();
    if (muted || !SOUNDS[name] || now - (lastOf[name] || 0) < 50 || !wake()) return false;
    lastOf[name] = lastAny = now;
    SOUNDS[name]();
    return true;
  };

  // Celebrations always get a fanfare.
  var party = window.confetti;
  if (party) window.confetti = function (count) { window.sound('win'); return party(count); };

  // Any other button gets a little tap, unless it has just made its own noise.
  document.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('button');
    if (!button || button.className.indexOf('pad') >= 0 || button.id === 'mute') return;
    if (Date.now() - lastAny > 120) window.sound('tap');
  });

  var mute = document.createElement('button');
  mute.id = 'mute';
  mute.style.cssText = 'position:fixed;top:8px;right:8px;z-index:60;width:44px;height:44px;padding:0;font-size:22px';
  function show() {
    mute.textContent = muted ? '🔇' : '🔊';
    mute.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  }
  mute.addEventListener('click', function () {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? 'yes' : 'no'); } catch (e) {}
    show();
    mute.blur();
    window.sound('chime');
  });
  show();
  document.body.appendChild(mute);
})();
