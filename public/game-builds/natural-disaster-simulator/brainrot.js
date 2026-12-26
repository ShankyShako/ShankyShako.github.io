/* The pop-ups of the Brain Rot round. The game says when (BrainRotRound.cs -> Plugins/Mango.jslib): begin, pop, click, won, full, dark, clear. This page says which, where and how.
   They lie on a grid of 16 x 9: at least OPEN of it always stays free, and the clock at the top middle is never covered. */
(function () {
  var W = 16, H = 9, OPEN = .2, FLIPS = ['July 4th', 'Minisode 5', 'Alex & Friend: Minisode 1', 'Re-animating my miiverse posts', 'Minisode 4: the test', 'Alex & Friends: Minisode 2', 'Alex & Friends: Minisode 3', 'Steve VS Chicken', "I'm sorry to interrupt but you need to know news"];
  var box = document.getElementById('rot'), pops = [], on = false, born = 0, count = 0, timers = [], loop = 0, films = [], deck = [], last = 0, arrow = null, ax = .5, ay = .5;

  // ---- what is on them: [width, height] in 1/9 of the window's height, bar text, bar colour, inside ----
  var ADS = [
    [4.4, 2.7, 'RAM Wizard', '#6a1fd0', '<h2>Download more RAM</h2><p>Your computer has only some RAM.</p><u class="b">GET 64 GB</u>'],
    [4.2, 2.9, 'Robots nearby', '#c4123f', '<div class="row"><svg viewBox="0 0 40 44" width="4.2em"><path d="M20 2v6M10 8h20v15H10zM13 26h14v12H13zM6 27h7M27 27h7M16 38v5M24 38v5" fill="#cfd6dd" stroke="#26323d" stroke-width="2"/><circle cx="16" cy="15" r="2.4" fill="#e01b4c"/><circle cx="24" cy="15" r="2.4" fill="#e01b4c"/><path d="M15 20h10" stroke="#26323d" stroke-width="2"/></svg><h2>Hot robots in your area</h2></div><p>UNIT-7 is 2 km away and runs at 94&deg;C</p>'],
    [4.5, 2.4, 'gmango.dev', '#0b6b45', '<h2>gmango.dev</h2><p>By the person who made this pop-up. Sorry.</p>'],
    [4.1, 2.6, 'Update', '#1d4fd7', '<h2>Your dumpling is out of date</h2><div class="row"><u>Later</u><u>Also later</u></div>'],
    [4.4, 2.5, 'Local news', '#b84300', '<h2>Man finds exit. Doors hate him.</h2><p>One weird trick: it is green.</p>'],
    [3.9, 2.4, 'Still there?', '#222', '<h2>Are you still watching?</h2><div class="row"><u>Yes</u><u>Yes, louder</u></div>'],
    [4.6, 2.5, 'We value your cookies', '#7a4a12', '<p>We and our 1,482 partners would like a cookie.</p><div class="row"><u>Accept all</u><u>Accept more</u></div><s>There is no third button.</s>'],
    [4.3, 2.5, 'Congratulations', '#c99700', '<h2>You are visitor number 7!</h2><p>Seventh prize is this window.</p>', '#1c1400', '#fff6c9'],
    [3.8, 2.6, 'Weather', '#0a6f9c', '<h2>Tsunami in 12 seconds</h2><p>Rate this tsunami: &#9733;&#9733;&#9733;&#9733;&#9734;</p>', '#fff', '#dff4ff'],
    [4.2, 2.4, 'Speed test', '#0c7a2c', '<h2>Your island is running slow</h2><u class="b">CLEAN ISLAND</u>'],
    [4.0, 2.5, 'Quiz', '#a3138f', '<h2>Which disaster are you?</h2><p>97% get &ldquo;flood&rdquo;</p>', '#fff', '#ffe9fb']
  ];
  var DRAWN = [['runner', 'Mango Runner, part 47', '#d6006c'], ['slice', 'So satisfying (do not blink)', '#00786f'], ['balls', 'Watch until the end', '#4a2bd1'], ['runner', 'He was NOT ready', '#b02a00'], ['balls', 'Your brain needs this', '#a00d5e'], ['slice', 'Cutting things, 10 hours', '#1f5fb0']];

  // ---- three endless loops, drawn once and copied into every pop-up that shows them ----
  var S = 288, T = 216, art = {};
  function sheet(k) { var c = document.createElement('canvas'); c.width = S; c.height = T; return art[k] = { c: c, x: c.getContext('2d') }; }
  function runner(x, t) {                                       // three lanes, a mango that always changes lane just in time
    x.fillStyle = '#7fd3ff'; x.fillRect(0, 0, S, 78); x.fillStyle = '#ffd76a'; x.beginPath(); x.arc(230, 34, 15, 0, 7); x.fill(); x.fillStyle = '#3aa655'; x.fillRect(0, 78, S, T);
    var at = function (lane, z) { var k = 1 / (1 + z * 3.6); return [S / 2 + lane * 74 * k, 78 + 126 * k, k]; }, quad = function (a, b, c, d) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]); x.fill(); };
    x.fillStyle = '#57606b'; quad(at(-1.6, 4), at(1.6, 4), at(1.6, -.12), at(-1.6, -.12));
    x.fillStyle = '#f3f3f3'; for (var i = 0; i < 9; i++) { var z = (i / 9 * 3 - t * 1.1 % (1 / 3) + 3) % 3; [-.5, .5].forEach(function (l) { quad(at(l - .02, z + .12), at(l + .02, z + .12), at(l + .02, z), at(l - .02, z)); }); }
    var path = [0, 1, -1, 0, -1, 1], blocks = [], v = t * 1.25, n = Math.floor(v); for (var j = 5; j >= 0; j--) { var q = n + j, d = q + .5 - v; if (d > -.1) blocks.push([q, d * .85]); }
    var lane = function (q) { return path[(q % 6 + 6) % 6]; }, f = v - n, ease = Math.min(1, Math.max(0, (f - .55) / .3)); ease = ease * ease * (3 - 2 * ease); var me = lane(n) + (lane(n + 1) - lane(n)) * ease;
    blocks.forEach(function (b) { [-1, 0, 1].forEach(function (l) { if (l === lane(b[0])) return; var p = at(l, b[1]), s = 52 * p[2]; x.fillStyle = (b[0] + l) % 2 ? '#e23b3b' : '#7a4cff'; x.fillRect(p[0] - s / 2, p[1] - s, s, s); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(p[0] - s / 2, p[1] - s, s, s * .22); }); });
    var m = at(me, .06), hop = Math.abs(Math.sin(t * 11)) * 7; x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(m[0], m[1], 20, 5, 0, 0, 7); x.fill();
    x.save(); x.translate(m[0], m[1] - 24 - hop); x.rotate((lane(n + 1) - lane(n)) * .25 * Math.sin(ease * Math.PI)); x.fillStyle = '#ffa41c'; x.beginPath(); x.ellipse(0, 0, 18, 23, .25, 0, 7); x.fill(); x.fillStyle = '#ff6a3d'; x.beginPath(); x.ellipse(7, 6, 9, 13, .3, 0, 7); x.fill(); x.fillStyle = '#2f8f3e'; x.beginPath(); x.ellipse(8, -24, 10, 4, -.5, 0, 7); x.fill(); x.restore();
    x.fillStyle = '#fff'; x.font = '900 22px Verdana, sans-serif'; x.strokeStyle = '#1b1b1b'; x.lineWidth = 5; var score = String(Math.floor(t * 137) % 100000).padStart(5, '0'); x.strokeText(score, 12, 28); x.fillText(score, 12, 28);
  }
  function slice(x, t) {                                        // a striped bar moves under a knife; the slices tip over
    x.fillStyle = '#f7e8d4'; x.fillRect(0, 0, S, T); x.fillStyle = '#d9b98c'; x.fillRect(0, 168, S, T); var hue = ['#ff5d8f', '#ffd23f', '#3bceac', '#5b8cff', '#b06bff'], w = 26, v = t * 1.9, n = Math.floor(v), f = v - n, cut = 176;
    for (var i = 0; i < 9; i++) { x.fillStyle = hue[((n + i) % 5 + 5) % 5]; var a = cut - (i + f) * w + (f < .5 ? 0 : 0); x.fillRect(a - w + w, 92, w + .5, 76); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a, 92, w + .5, 10); }
    for (var j = 0; j < 4; j++) { var g = j + f, fall = Math.min(1, g * 1.1); x.save(); x.translate(cut + 6 + j * 24 + f * 24, 168); x.rotate(fall * fall * 1.32); x.fillStyle = hue[((n - 1 - j) % 5 + 5) % 5]; x.fillRect(0, -76, 20, 76); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(14, -76, 6, 76); x.restore(); }
    var y = f < .22 ? 168 : 168 - 120 * Math.sin((f - .22) / .78 * Math.PI); x.fillStyle = '#c7d0d8'; x.fillRect(cut + 25, y - 150, 5, 150); x.fillStyle = '#7d8a96'; x.fillRect(cut + 28, y - 150, 2, 150); x.fillStyle = '#3a2a1c'; x.fillRect(cut + 20, y - 176, 15, 34);
  }
  function balls(x, t) {                                        // a pendulum wave seen from above
    x.fillStyle = '#140f2e'; x.fillRect(0, 0, S, T); for (var i = 0; i < 15; i++) { var y = 16 + i * 13.2, p = Math.sin(t * (1.6 + i * .13)); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(34, y); x.lineTo(S - 34, y); x.stroke(); x.fillStyle = 'hsl(' + (i * 24 + t * 40) % 360 + ',95%,62%)'; x.beginPath(); x.arc(S / 2 + p * 108, y, 8, 0, 7); x.fill(); }
  }
  var DRAW = { runner: runner, slice: slice, balls: balls };
  function frame(now) {
    if (!on) return; loop = requestAnimationFrame(frame); if (now - last < 48) return; last = now; var t = (now - born) / 1000 + 3, fresh = {};
    pops.forEach(function (p) {
      if (!p.view) return; if (typeof p.show === 'string') { var a = art[p.show] || sheet(p.show); if (!fresh[p.show]) { fresh[p.show] = 1; DRAW[p.show](a.x, t); } p.view.drawImage(a.c, 0, 0); }
      else { var f = films[p.show]; if (f && f.readyState > 1) p.view.drawImage(f, 0, 0, S, T); }
    });
  }

  // ---- where ----
  function covers(p, i, j) { var x = (i + .5) / W, y = (j + .5) / H; return x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h; }
  function clock(i, j) { return j === 0 && Math.abs((i + .5) / W - .5) < .1; }
  function free(extra) { var n = 0; for (var i = 0; i < W; i++) for (var j = 0; j < H; j++) if (!clock(i, j) && !pops.some(function (p) { return covers(p, i, j); }) && !(extra && covers(extra, i, j))) n++; return n / (W * H - 4); }
  function place(w, h) {
    var a = box.clientWidth / Math.max(1, box.clientHeight), title = performance.now() - born < 2300 ? .34 : .1, best = null, score = -1, now = free(); w = Math.min(.6, w / 9 / a); h = Math.min(.6, h / 9);
    for (var k = 0; k < 16; k++) {
      var p = { x: -.04 + Math.random() * (1.08 - w), y: -.03 + Math.random() * (1.05 - h), w: w, h: h }; if (p.y < title && p.x < .5 + (title > .2 ? .27 : .1) && p.x + w > .5 - (title > .2 ? .27 : .1)) continue;
      var f = free(p); if (f < OPEN) continue; var s = now - f + Math.random() * .025; if (s > score) { score = s; best = p; }
    }
    return best;
  }

  // ---- the pointer: the browser hides its own while the mouse is caught, so this page draws one that moves with the same hand that turns the view ----
  function point() { if (arrow) { arrow.style.left = ax * 100 + '%'; arrow.style.top = ay * 100 + '%'; arrow.hidden = !document.pointerLockElement; } }
  document.addEventListener('mousemove', function (e) {
    var r = box.getBoundingClientRect(); if (!r.width) return;
    if (document.pointerLockElement) { ax += e.movementX / r.width; ay += e.movementY / r.height; } else { ax = (e.clientX - r.left) / r.width; ay = (e.clientY - r.top) / r.height; }
    ax = Math.min(.995, Math.max(0, ax)); ay = Math.min(.99, Math.max(0, ay)); point();
  }, true);
  document.addEventListener('pointerlockchange', point);
  function hand() { arrow = document.createElement('div'); arrow.className = 'arrow'; arrow.innerHTML = '<svg viewBox="0 0 24 34"><path d="M2 2v25l6-5.5 4.4 10.3 4.6-2-4.4-10H21z" fill="#fff" stroke="#000" stroke-width="2.2" stroke-linejoin="round"/></svg>'; box.append(arrow); point(); }

  // ---- one pop-up ----
  function next() { if (!deck.length) { deck = ADS.map(function (a) { return a; }).concat(DRAWN, FLIPS.map(function (f, i) { return [i, f, ['#1c1c1c', '#1d4fd7', '#0b6b45'][i % 3]]; })); for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; } } return deck.pop(); }
  function open(at) {
    var a = next(), ad = a.length > 3, w = ad ? a[0] : 3.7, h = ad ? a[1] : 3.2, p = at;
    if (!p) for (var tries = 0; !(p = place(w, h)) && pops.length && tries < 6; tries++) shut(pops[0]);      // full: the oldest goes
    if (!p) return; var e = document.createElement('div'), unit = box.clientHeight / 9; e.className = 'pop'; e.style.cssText = 'left:' + p.x * 100 + '%;top:' + p.y * 100 + '%;width:' + p.w * 100 + '%;height:' + p.h * 100 + '%;font-size:' + (unit * .235).toFixed(1) + 'px;--c:' + (ad ? a[3] : a[2]) + (a[5] ? ';--k:' + a[5] : '') + (a[6] ? ';--b:' + a[6] : '');
    var bar = document.createElement('div'), name = document.createElement('b'), x = document.createElement('i'); bar.className = 'bar'; name.textContent = ad ? a[2] : a[1]; x.textContent = '\u00d7'; bar.append(name, x); e.append(bar);
    if (ad) { var n = document.createElement('div'); n.className = 'in'; n.innerHTML = a[4]; e.append(n); } else { var c = document.createElement('canvas'); c.width = S; c.height = T; e.append(c); p.view = c.getContext('2d'); p.show = a[0]; }
    p.e = e; pops.push(p); box.append(e); count++; last = 0;
  }
  function shut(p) { pops = pops.filter(function (q) { return q !== p; }); p.e.className += ' out'; setTimeout(function () { p.e.remove(); }, 150); }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }

  window.Rot = {
    // the Flipnotes, once the game itself is there
    load: function (v) { FLIPS.forEach(function (_, i) { var f = document.createElement('video'); f.muted = f.loop = f.playsInline = true; f.preload = 'auto'; f.src = 'clips/flip' + (i + 1) + '.mp4' + v; films[i] = f; }); },
    begin: function () { this.clear(); on = true; ax = ay = .5; hand(); born = performance.now(); films.forEach(function (f) { var p = f.play(); if (p) p.catch(function () {}); }); loop = requestAnimationFrame(frame); },
    pop: function () { if (on) open(); },
    // at a share of the window from the top left (x under 0: where the drawn pointer is): 0 nothing there, 1 its X jumped to the other side, 2 it is shut
    click: function (x, y) {
      if (x < 0) { x = ax; y = ay; } if (arrow) { arrow.classList.remove('press'); void arrow.offsetWidth; arrow.classList.add('press'); }
      for (var i = pops.length - 1; on && i >= 0; i--) { var p = pops[i]; if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h) continue; if (p.shy) { shut(p); return 2; } p.shy = 1; p.e.classList.toggle('left'); p.e.classList.remove('shy'); void p.e.offsetWidth; p.e.classList.add('shy'); return 1; }
      return 0;
    },
    won: function () { if (arrow) arrow.remove(); arrow = null; var all = pops.slice().reverse(), step = Math.min(90, 1100 / Math.max(1, all.length)); all.forEach(function (p, i) { later(function () { shut(p); }, 120 + i * step); }); },
    // the clock is out: the whole window fills up
    full: function () {
      if (arrow) arrow.remove(); arrow = null;
      var a = box.clientWidth / Math.max(1, box.clientHeight), spots = []; for (var y = 0; y < 5; y++) for (var x = 0; x < 6; x++) spots.push({ x: x / 6 - .02 + (y % 2) * .015, y: y / 5 - .015, w: Math.max(1 / 6 + .05, 3.6 / 9 / a), h: .235 });
      spots.sort(function () { return Math.random() - .5; }).forEach(function (s, i) { later(function () { open(s); }, i * 28); });
    },
    dark: function () { box.className = 'dark'; later(function () { Rot.clear(); }, 1100); },
    clear: function () { on = false; cancelAnimationFrame(loop); timers.forEach(clearTimeout); timers = []; pops = []; arrow = null; box.textContent = ''; box.className = ''; films.forEach(function (f) { f.pause(); }); },
    state: function () { return { on: on, open: +free().toFixed(3), now: pops.length, count: count, at: [+ax.toFixed(3), +ay.toFixed(3)], arrow: !!arrow && !arrow.hidden }; }
  };
})();
