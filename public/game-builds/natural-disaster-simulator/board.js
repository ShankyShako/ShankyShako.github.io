/* The boards on the website (api/scores.ts there): reports a won round, and asks for three letters after a streak worth it.
   The server does the counting. Without one (this folder served on its own) all of it stays silent. */
(function () {
  var URL = '/api/scores', $ = function (id) { return document.getElementById(id); };
  var form = $('board'), say = $('board-say'), input = $('board-name'), canvas = $('unity-canvas');
  // Test addresses do not count, unless they ask to
  var off = /[?&](round|streak|bot|coins|goods|worn|health|variant)=/.test(location.search) && !/[?&]board=1/.test(location.search);
  var me = null, streak = 0, busy = false, open = false, saved = false, since = 0, locked = false;

  // A number this browser made up: it is the player's row on the boards. The website's page reads the same one.
  function id() {
    var k = 'nds-player', v = localStorage.getItem(k);
    if (!/^[0-9a-f]{32}$/.test(v || '')) { v = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return (b + 256).toString(16).slice(1); }).join(''); localStorage.setItem(k, v); }
    return v;
  }
  function send(what) {
    try { what.id = id(); } catch (e) { off = true; return Promise.reject(e); }      // no storage, no row
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) }).then(function (r) {
      if (r.status === 204 || r.status === 404 || r.status === 405) off = true;
      if (r.status === 422) return { refused: true };
      if (r.status !== 200) throw new Error('scores ' + r.status);
      return r.json();
    }).then(function (a) { if (!a.refused) { me = a; if (a.name && window.parent !== window) window.parent.postMessage({ game: 'scores' }, location.origin); } return a; });
  }
  function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }

  function ask() {
    open = true; saved = busy = false; since = performance.now(); input.value = ''; form.lastElementChild.hidden = false; form.hidden = false;
    say.textContent = 'Streak of ' + streak + (me.bestRank && me.bestRank <= 10 ? ', good for ' + nth(me.bestRank) + ' place' : '') + '. Three letters for the board?';
    try { localStorage.setItem('nds-asked', '1'); } catch (e) {}
    locked = !!document.pointerLockElement; if (locked) document.exitPointerLock();      // the pointer is needed for the buttons
    input.focus();
  }
  function close() {
    if (!open) return; open = false; form.hidden = true; canvas.focus();
    if (locked) { var p = canvas.requestPointerLock(); if (p && p.catch) p.catch(function () {}); }
  }
  function save() {
    if (busy || saved) return; var v = input.value;
    if (!v) return close();
    if (v.length < 3) { say.textContent = 'It takes three letters.'; return; }
    busy = true;
    send({ name: v }).then(function (a) {
      busy = false; if (!open) return;
      if (a.refused) { say.textContent = 'Nice try, choose another combo.'; input.value = ''; input.focus(); return; }
      saved = true; form.lastElementChild.hidden = true; say.textContent = a.name + ' is on the board' + (a.bestRank ? ', in ' + nth(a.bestRank) + ' place.' : '.'); setTimeout(close, 1800);
    }).catch(function () { busy = false; if (open) say.textContent = 'The board did not answer. Try again, or skip.'; });
  }

  // First in line on the window, so that nothing typed here reaches the game. Releases go through: it must learn that W is up.
  ['keydown', 'keypress'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (!open) return; e.stopImmediatePropagation();
      if (type === 'keydown' && saved && !e.repeat) { e.preventDefault(); return close(); }
      // the player was still running a moment ago
      if (e.repeat && e.key !== 'Backspace' || performance.now() - since < 600) return e.preventDefault();
      if (type === 'keydown' && e.key === 'Escape') { e.preventDefault(); close(); }
      if (type === 'keydown' && e.key === 'Enter' && document.activeElement !== $('board-skip')) { e.preventDefault(); save(); }
    }, true);
  });
  input.addEventListener('input', function () { input.value = input.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  form.addEventListener('submit', function (e) { e.preventDefault(); save(); });
  $('board-skip').addEventListener('click', close);

  window.Board = {
    won: function (n) { streak = n; if (!off) send({ won: n }).catch(function () {}); },
    // The page was closed with this streak and is open again: a loss may still be worth three letters
    back: function (n) { streak = n; if (!off) send({}).catch(function () {}); },
    // Asked on every frame of the end screen
    asking: function () {
      if (open) return true;
      var n = streak, asked = true; streak = 0;
      if (off || n < 2 || !me || me.name) return false;
      try { asked = !!localStorage.getItem('nds-asked'); } catch (e) {}
      if (asked && !(me.bestRank && me.bestRank <= 10 && me.best === n)) return false;
      streak = n; ask(); streak = 0; return true;
    }
  };
})();
