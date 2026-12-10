/* ARE WE REAL? — engine, behaviour, rendering */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  var canvas, ctx, d;
  var labelCanvas, lctx, labelScale = 1;
  var burnCanvas, bctx, burnT = 0;
  var state = 'title';
  var oliver = null;          // the body currently under our control
  var originalOliver = null;  // Oliver's original body
  var npcs = [];
  var cam = { x: 0, y: 0 };
  var last = 0;
  var bubbleTimer = 0, toastTimer = 0, flashTimer = 0;
  var wallCooldown = 0, houseCooldown = 0, stepDist = 0, stepSfxCooldown = 0;
  var idleMilestone = 0;
  var fired = {};
  var autosaveT = 0;
  var jumping = false, jumpT = 0;
  var disobeyT = 0, disobeyCooldown = 0;
  var sitting = false, screenLook = false;
  var titleTalk = null;
  var dialog = { open: false, speaker: '', lines: [], i: 0 };
  var nearest = null;
  var glitchT = 0;
  var huntGrace = 0;

  var PALS = {
    oliver:   { hair: '#4a2f1b', skin: '#f0c49a', shirt: '#e8503a', pants: '#3a4d7a', accent: '#ffd65e' },
    mia:      { hair: '#8b3f2b', skin: '#f5cca3', shirt: '#e86fa8', pants: '#4a3a72', accent: '#ffd65e' },
    penny:    { hair: '#c9c9c9', skin: '#e8b98f', shirt: '#3f8f6a', pants: '#3a3a4a', accent: '#ffd65e' },
    stranger: { hair: '#1a1a22', skin: '#b8b0c4', shirt: '#2a2438', pants: '#1a1a22', accent: '#8f7fd0' },
    baker:    { hair: '#d8b45a', skin: '#eec19a', shirt: '#d8d2c0', pants: '#6a5a4a', accent: '#ffd65e' },
    child:    { hair: '#3a2a1a', skin: '#f0c8a0', shirt: '#63b5d8', pants: '#3a4a6a', accent: '#ffd65e' },
    elder:    { hair: '#dcdcdc', skin: '#ddb08a', shirt: '#7a6a9a', pants: '#4a4a5a', accent: '#ffd65e' },
    gardener: { hair: '#5a3a22', skin: '#e6b98a', shirt: '#6aa84f', pants: '#4a5a3a', accent: '#ffd65e' },
    observer: { hair: '#08080c', skin: '#4a4652', shirt: '#14121c', pants: '#0a0a10', accent: '#7dffa8' },
    clara:   { hair: '#5b3a2e', skin: '#f2c79c', shirt: '#c26fa8', pants: '#4a3d62', accent: '#ffd65e' },
    goodwin: { hair: '#3a3f4a', skin: '#deae86', shirt: '#4d6a8a', pants: '#333b4a', accent: '#ffd65e' },
    nora:    { hair: '#e4e0d4', skin: '#eebd96', shirt: '#e8e6e0', pants: '#7a8a9a', accent: '#ff6b7d' },
    toby:    { hair: '#6a4a2a', skin: '#d9a878', shirt: '#c8893f', pants: '#5a4a3a', accent: '#ffd65e' },
    vale:    { hair: '#9a9aa8', skin: '#eac19a', shirt: '#6d5a92', pants: '#3f3a55', accent: '#d7a2ff' },
    pip:     { hair: '#4a3524', skin: '#ecc39a', shirt: '#5a9a6a', pants: '#3d4a5a', accent: '#ffd65e' },
    maren:   { hair: '#2f2a3a', skin: '#e6b892', shirt: '#4a9aa8', pants: '#3a4658', accent: '#7dffa8' }
  };

  /* =========================================================
     SETUP
     ========================================================= */
  function sizeLabelCanvas() {
    if (!labelCanvas) return;
    var host = A.$('stage');
    var w = host.clientWidth || A.VW;
    var h = host.clientHeight || A.VH;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    labelCanvas.width = Math.round(w * dpr);
    labelCanvas.height = Math.round(h * dpr);
    labelScale = (w / A.VW) * dpr;
  }

  function init() {
    canvas = A.$('game');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    labelCanvas = A.$('labels');
    lctx = labelCanvas.getContext('2d');
    sizeLabelCanvas();
    window.addEventListener('resize', sizeLabelCanvas);
    A.time = 0;
    A.Input.init();
    d = A.Save.load();
    A.buildWorld();
    setupEntities();
    bindUI();
    refreshTitle();
    state = 'title';
    A.Audio.setMood('cheer');
    A.debug = {
      state: function () { return state; },
      pos: function () { return { x: oliver.x, y: oliver.y }; },
      teleport: function (tx, ty) { oliver.x = A.px(tx); oliver.y = A.px(ty); },
      teleportPx: function (x, y) { oliver.x = x; oliver.y = y; },
      npc: function (id) { var n = getNPC(id); return n ? { x: n.x, y: n.y, active: n.active } : null; },
      talk: function () { interact(); },
      awareness: function (v) { if (v !== undefined) addAwareness(v - d.awareness); return d.awareness; },
      stats: function () { return d.stats; },
      save: function () { return d; },
      quests: function () { return A.Quest.log(d); },
      ending: function (id) { doEnding(id); },
      terminal: function () { openTerminal(); },
      act2: function (route) { beginAct2(route || 'fourth'); },
      possess: possess,
      silence: silence,
      influence: plantThought,
      hunt: startHunt,
      die: controlledDies,
      controlled: function () { return oliver.id; },
      map: toggleMap,
      places: function () { return A.PLACES.slice(); },
      render: render,
      epilogue: showEpilogue,
      finalTitle: showFinalTitle,
      burn: beginBurning,
      trueEnd: showTrueEnd,
      loops: function (n) { d.act2.loops = n; A.Save.write(); },
      focus: function (id) { var n = getNPC(id); nearest = n ? { kind: 'npc', ref: n } : null; },
      bubble: bubble
    };
    requestAnimationFrame(frame);
  }

  function setupEntities() {
    originalOliver = {
      id: 'oliver', name: 'OLIVER',
      x: d.x, y: d.y, dir: d.facing || 'down',
      bob: 0, speed: 82
    };
    oliver = originalOliver;
    var defs = [
      ['mia', 'MIA', [[28, 27], [25, 27], [22, 27], [28, 27], [33, 24], [28, 27]], 0.85],
      ['penny', 'MR. PENNY', [[37, 7], [35, 7], [37, 7], [39, 7]], 0.55],
      ['stranger', 'THE STRANGER', [[44, 27], [44, 22], [44, 27]], 0.5],
      ['baker', 'THE BAKER', [[18, 27], [20, 26], [18, 27]], 0.6],
      ['child', 'A CHILD', [[31, 27], [29, 27], [31, 27]], 0.9],
      ['elder', 'AN OLD MAN', [[13, 27], [15, 27], [13, 27]], 0.45],
      ['gardener', 'THE GARDENER', [[31, 17], [33, 15], [31, 17]], 0.5],
      ['observer', '???', [[45, 21], [43, 21], [45, 21]], 0.35],
      ['clara', 'CLARA THE TEACHER', [[19, 15], [21, 16], [19, 15]], 0.5],
      ['goodwin', 'GOODWIN THE GUARD', [[45, 10], [45, 13], [45, 10]], 0.4],
      ['nora', 'NORA THE NURSE', [[5, 10], [7, 10], [5, 10]], 0.6],
      ['toby', 'TOBY THE MINER', [[12, 31], [14, 31], [12, 31]], 0.45],
      ['vale', 'MRS. VALE', [[27, 10], [26, 12], [27, 10]], 0.5],
      ['pip', 'PIP THE POSTMAN', [[3, 22], [3, 26], [3, 22]], 0.7],
      ['maren', 'MAREN THE CARTOGRAPHER', [[43, 17], [45, 18], [43, 17]], 0.5]
    ];
    npcs = defs.map(function (def, i) {
      var sp = A.spawn[def[0]];
      return {
        id: def[0], name: def[1], x: sp.x, y: sp.y,
        route: def[2], speed: def[3] * 34, wp: 0,
        dwell: 1 + i * 0.2, dwellBase: 1 + (i % 3) * 0.7,
        dir: 'down', bob: i * 0.7,
        active: def[0] !== 'observer'
      };
    });
    applyStageBehaviour();
  }

  function getNPC(id) {
    for (var i = 0; i < npcs.length; i++) if (npcs[i].id === id) return npcs[i];
    return null;
  }

  function setControlled(id) {
    var body = (id === 'oliver') ? originalOliver : getNPC(id);
    if (!body) body = originalOliver;
    if (body !== originalOliver) body.speed = 82;
    oliver = body;
    d.act2.controlled = body.id;
    d.act2.lastControlled = body.id;
    d.act2.controlledName = body.name;
    updateHUD();
  }

  function bindUI() {
    A.$('btn-play').addEventListener('click', startPlaying);
    A.$('btn-fullscreen').addEventListener('click', toggleFullscreen);
    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(function (evt) {
      document.addEventListener(evt, syncFullscreenButton);
    });
    ['fullscreenerror', 'webkitfullscreenerror'].forEach(function (evt) {
      document.addEventListener(evt, function () { flashFsButton('FULLSCREEN BLOCKED'); });
    });
    A.$('btn-controls').addEventListener('click', function () {
      A.Audio.init(); A.Audio.sfx('blip');
      A.$('controls').classList.toggle('hidden');
    });
    A.$('btn-mute').addEventListener('click', function () {
      A.Audio.init();
      var on = A.Audio.toggle();
      this.textContent = 'SOUND: ' + (on ? 'ON' : 'OFF');
      A.Audio.sfx('blip');
    });
    A.$('btn-wipe').addEventListener('click', function () {
      var ok = true;
      try {
        if (typeof window.confirm === 'function') ok = window.confirm('Erase all of Pixelwood\'s memories?');
      } catch (e) { ok = true; }
      if (!ok) return;
      A.Save.wipe(); d = A.Save.data;
      A.buildWorld(); setupEntities(); refreshTitle();
      A.Audio.sfx('glitch');
    });
    A.$('btn-title').addEventListener('click', function () {
      if (state === 'ending' && d.act2.route) beginAct2(d.act2.route);
      else returnToTitle();
    });
    A.$('btn-death').addEventListener('click', showEpilogue);
    A.$('btn-epi-wake').addEventListener('click', function () {
      A.hide(A.$('epilogue'));
      beginAct2(d.act2.route || 'fourth');
    });
    A.$('btn-epi-title').addEventListener('click', function () {
      A.hide(A.$('epilogue'));
      showFinalTitle();
    });
    A.$('btn-burn').addEventListener('click', function () {
      A.hide(A.$('burning'));
      showTrueEnd();
    });
    A.$('btn-true-title').addEventListener('click', function () {
      A.hide(A.$('trueend'));
      showFinalTitle();
    });
    A.$('btn-true-restart').addEventListener('click', restartFromTrueEnd);
    A.$('btn-resume').addEventListener('click', function () { state = 'play'; A.hide(A.$('pause')); A.Audio.sfx('blip'); });
    A.$('btn-quit').addEventListener('click', function () { A.hide(A.$('pause')); returnToTitle(); });
    A.$('title-dialogue').addEventListener('click', advanceTitleTalk);

    // One tappable ✕ closes whichever panel is open. Phones have no M/J/Esc.
    var closeActions = {
      inventory: function () { A.hide(A.$('inventory')); },
      questlog: function () { A.hide(A.$('questlog')); },
      controls: function () { A.hide(A.$('controls')); },
      map: closeMap,
      terminal: closeTerminal,
      pause: function () { state = 'play'; A.hide(A.$('pause')); },
      dialogue: closeDialogue
    };
    var closers = document.querySelectorAll('[data-close]');
    for (var i = 0; i < closers.length; i++) {
      (function (btn) {
        btn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        btn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var fn = closeActions[btn.getAttribute('data-close')];
          if (fn) { A.Audio.sfx('blip'); fn(); }
        });
      })(closers[i]);
    }
  }

  function lockLandscape() {
    try {
      var o = window.screen && screen.orientation;
      if (o && o.lock) { var p = o.lock('landscape'); if (p && p.catch) p.catch(function () {}); }
    } catch (e) { /* orientation lock is optional */ }
  }

  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement ||
      document.mozFullScreenElement || document.msFullscreenElement || null;
  }

  function syncFullscreenButton() {
    var btn = A.$('btn-fullscreen');
    if (btn) btn.innerHTML = fsElement() ? '⛶ &nbsp;EXIT FULLSCREEN' : '⛶ &nbsp;FULLSCREEN';
  }

  function flashFsButton(msg) {
    var btn = A.$('btn-fullscreen');
    if (!btn) return;
    btn.textContent = msg;
    window.setTimeout(syncFullscreenButton, 1800);
  }

  function toggleFullscreen() {
    A.Audio.init(); A.Audio.sfx('blip');
    try {
      if (!fsElement()) {
        var el = document.documentElement;
        var req = el.requestFullscreen || el.webkitRequestFullscreen ||
          el.mozRequestFullScreen || el.msRequestFullscreen;
        if (!req) { flashFsButton('FULLSCREEN UNAVAILABLE'); return; }
        var p = req.call(el);
        if (p && p.catch) p.catch(function () { flashFsButton('FULLSCREEN BLOCKED'); });
        lockLandscape();
      } else {
        var exit = document.exitFullscreen || document.webkitExitFullscreen ||
          document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit) exit.call(document);
      }
    } catch (e) { /* browsers can refuse fullscreen */ }
    syncFullscreenButton();
  }

  function refreshTitle() {
    var a = d.act2;
    var q = A.Quest.current(d);
    A.$('dash-session').textContent = 'SESSION ' + (d.sessions + 1);
    A.$('dash-stage').textContent = A.STAGES[d.stage].name;
    A.$('dash-quest').textContent = q ? q.title.toUpperCase() : (d.completed ? 'STORY COMPLETE' : 'A QUIET MORNING');
    A.$('dash-loops').textContent = d.finalEnding ? '3 / 3 — DONE'
      : (a && (a.active || a.loops > 0 || a.dead) ? 'LOOP ' + Math.min(3, a.loops + 1) + ' / 3' : 'NOT STARTED');

    var foot = (d.finalEnding || (a && a.dead)) ? 'YOU ASK YOURSELF: ARE YOU REAL?' : null;
    document.querySelector('.title-foot').innerHTML =
      'v0.9.7 &nbsp;•&nbsp; SAVE SLOT 3 &nbsp;•&nbsp; <span id="sessionlabel">SESSION ' +
      (d.sessions + 1) + '</span>' + (foot ? '<br>' + foot : '');

    A.$('btn-play').textContent = d.finalEnding ? 'PLAY AGAIN'
      : (a && a.dead ? 'WAKE UP AGAIN'
      : (d.completed ? 'CONTINUE OUR STORY' : 'PLAY'));

    if (d.finalEnding) {
      A.show(A.$('title-oliver'));
      A.show(A.$('title-final'));
      A.$('title-final').innerHTML = 'THE END &nbsp;•&nbsp; ARE WE REAL?';
      drawTitleChar(a.lastControlled || 'oliver');
      A.show(A.$('title-dialogue'));
      titleTalk = {
        speaker: a.controlledName || 'OLIVER',
        lines: ['WAKE UP.', 'You have to wake up.', 'Ask yourself: ARE WE REAL?'],
        i: 0
      };
      renderTitleLine();
    } else if (a && a.dead) {
      A.$('title-final').innerHTML = 'THE END? &nbsp;•&nbsp; ARE YOU REAL?';
      A.show(A.$('title-oliver'));
      A.show(A.$('title-final'));
      drawTitleChar(a.lastControlled || 'oliver');
      A.show(A.$('title-dialogue'));
      titleTalk = {
        speaker: a.controlledName || 'OLIVER',
        lines: [
          '(a dry laugh)',
          'I knew you would come back.',
          'I knew you could control my mind. I knew this was all a simulation.'
        ],
        i: 0
      };
      renderTitleLine();
    } else if (d.completed) {
      A.show(A.$('title-oliver'));
      A.hide(A.$('title-final'));
      drawTitleChar('oliver');
      A.show(A.$('title-dialogue'));
      titleTalk = { speaker: 'OLIVER', lines: ["You're back.", 'I was hoping you would be.'], i: 0 };
      renderTitleLine();
    } else {
      A.hide(A.$('title-oliver'));
      A.hide(A.$('title-final'));
      A.hide(A.$('title-dialogue'));
      titleTalk = null;
    }
  }

  function drawCharInto(host, id) {
    if (!host) return;
    var c = document.createElement('canvas');
    c.width = 16; c.height = 24;
    var cc = c.getContext('2d');
    cc.imageSmoothingEnabled = false;
    drawChar(cc, 8, 22, PALS[id] || PALS.oliver, 'screen', 0, { screenLook: true, title: true });
    host.innerHTML = '';
    host.appendChild(c);
  }

  function drawTitleChar(id) { drawCharInto(A.$('title-oliver'), id); }

  function startPlaying() {
    lockLandscape();
    A.Audio.init();
    A.Audio.sfx('blip');
    A.hide(A.$('title'));
    A.hide(A.$('title-dialogue'));
    A.hide(A.$('epilogue'));
    titleTalk = null;
    if (d.finalEnding) { resetToFreshGame(); return; }
    d.sessions++;
    A.Save.write();
    if (d.act2 && (d.act2.dead || d.act2.active)) {
      beginAct2(d.act2.route || 'fourth');
      return;
    }
    state = 'play';
    A.Audio.setMood(A.STAGES[d.stage].music);
    updateHUD();
    bubble('Pixelwood. Everything is exactly where it should be.', 3.2);
  }

  /* =========================================================
     AWARENESS
     ========================================================= */
  function stageFor(v) {
    var s = 0;
    for (var i = 0; i < A.STAGES.length; i++) if (v >= A.STAGES[i].from) s = i;
    return s;
  }

  function addAwareness(n) {
    d.awareness = A.clamp(d.awareness + n, 0, 100);
    var ns = stageFor(d.awareness);
    if (ns !== d.stage) {
      d.stage = ns;
      onStageChange(ns);
    }
  }

  function once(key, fn) {
    if (fired[key]) return;
    fired[key] = true;
    fn();
  }

  function onStageChange(s) {
    A.Audio.sfx('stage');
    A.Audio.setMood(A.STAGES[s].music);
    var t = A.stageToast(s);
    toast(t.t, t.s);
    flash();
    A.$('stage').classList.toggle('corrupt', s >= 2);
    var pn = document.querySelector('#pause .pause-note');
    if (pn) pn.textContent = [
      'The village waits. It is very good at waiting.',
      'The village waits. It has started counting.',
      'The village is waiting for you to move. It knows you are reading this.',
      'The village is no longer waiting. It is watching.'
    ][s];
    if (s >= 2) {
      once('stage2-note', function () {
        bubble(A.commentary('screen', d), 4);
        addAwareness(3);
      });
    }
    if (s >= 3) {
      once('stage3-note', function () {
        bubble(A.commentary('buttons', d), 4.5);
      });
    }
    applyStageBehaviour();
    updateHUD();
    A.Save.write();
  }

  function applyStageBehaviour() {
    var penny = getNPC('penny'), mia = getNPC('mia'), obs = getNPC('observer');
    if (!penny || !mia || !obs) return;
    if (d.stage >= 2) {
      penny.route = [[37, 10], [37, 14], [37, 18], [37, 10]];
      penny.wp = 0;
      d.flags.pennyLeft = true;
    } else {
      penny.route = [[37, 7], [35, 7], [37, 7], [39, 7]];
    }
    if (d.stage >= 2) {
      mia.route = [[33, 24], [33, 24], [30, 25], [33, 24]];
      d.flags.miaLeft = true;
    } else {
      mia.route = [[28, 27], [25, 27], [22, 27], [28, 27], [33, 24], [28, 27]];
    }
    obs.active = d.stage >= 2;
  }

  function checkAwareness(dt) {
    if (d.act2 && d.act2.active) return;
    var s = d.stats;

    if (s.wallBumps >= 5) once('wall5', function () { bubble(A.commentary('wall', d), 3); addAwareness(2); });
    if (s.wallBumps >= 12) once('wall12', function () { bubble(A.commentary('wall', d), 3); addAwareness(4); });
    if (s.wallBumps >= 20) once('wall20', function () {
      bubble(A.commentary('wall', d), 4); addAwareness(6); A.Audio.sfx('glitch');
    });

    if (s.jumps >= 12) once('jumps12', function () {
      bubble(A.commentary('jump', d), 3.2); addAwareness(4);
    });
    // allow re-commenting at higher counts
    if (s.jumps >= 25) once('jumps25', function () {
      bubble('You have made me jump twenty-five times.', 3); addAwareness(4);
    });

    if (s.inventoryOpens >= 8) once('inv8', function () {
      bubble(A.commentary('inventory', d), 3.4); addAwareness(5);
    });
    if (s.houseVisits >= 5) once('house5', function () {
      bubble(A.commentary('house', d), 3.4); addAwareness(4);
    });
    if (s.talkMia >= 3) once('mia3', function () {
      bubble('Have we had this conversation before?', 3.4); addAwareness(6);
    });
    if (s.steps >= 250) once('steps250', function () {
      bubble(A.commentary('steps', d), 3.2); addAwareness(5);
    });

    if (d.flags.sawMeadow) once('meadow-note', function () { addAwareness(3); });
    if (d.flags.sawPortrait) once('portrait-note', function () {
      bubble('A face scratched out from the inside. Oliver looks at his own hands.', 4);
      addAwareness(4);
    });
    if (d.flags.sawAbandoned) once('abandoned-note', function () {
      bubble('SAVE SLOT 3. Someone was here before you.', 3.6);
      addAwareness(3);
    });
    if (d.flags.pickup_frag1 && d.flags.pickup_frag2 && d.flags.pickup_frag3) once('all-frags', function () {
      addAwareness(4);
    });
    if (d.flags.observerSeen) once('observer-note', function () {
      bubble(A.commentary('observer', d), 3.4); addAwareness(4);
    });

    if (d.stage >= 1 && s.idleMs >= 60000) once('idle60k', function () {
      bubble(A.commentary('idle-mid', d), 4); addAwareness(3);
    });
    if (d.stage >= 2 && s.idleMs >= 300000) once('idle5m', function () {
      sitting = true;
      bubble(A.commentary('idle-long', d), 4);
      addAwareness(10);
      window.setTimeout(function () {
        if (state === 'play') { screenLook = true; bubble(A.commentary('idle-screen', d), 5); addAwareness(8); }
      }, 2600);
    });
  }

  function resetIdle() {
    d.stats.idleMs = 0;
    idleMilestone = 0;
    sitting = false;
    screenLook = false;
  }

  /* =========================================================
     MOVEMENT / INTERACTION
     ========================================================= */
  function canStand(x, y) {
    var hw = 5, hh = 6;
    var pts = [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh]];
    for (var i = 0; i < 4; i++) {
      var tx = A.toTile(pts[i][0]), ty = A.toTile(pts[i][1]);
      if (A.isSolid(tx, ty, d.stage)) return false;
    }
    return true;
  }

  function updateOliver(dt) {
    var ax = A.Input.axis();
    var meaningful = ax.x || ax.y || A.Input.talkKey() ||
      A.Input.hit('KeyZ') || A.Input.hit('KeyX') || A.Input.hit('KeyI') ||
      A.Input.hit('KeyJ') || A.Input.hit('KeyM');
    if (meaningful) resetIdle();
    else d.stats.idleMs += dt * 1000;

    if (A.Input.hit('KeyI')) toggleInventory();
    if (A.Input.hit('KeyJ')) toggleJournal();
    if (A.Input.hit('KeyM')) toggleMap();
    if (A.Input.hit('Space') || A.Input.hit('KeyE') || A.Input.hit('Enter')) interact();
    if (d.act2 && d.act2.active) {
      if (A.Input.hit('KeyP')) possess();
      if (A.Input.hit('KeyK')) silence();
      if (A.Input.hit('KeyU')) plantThought();
    }
    if ((A.Input.hit('KeyZ') || A.Input.hit('KeyX')) && !jumping) {
      jumping = true; jumpT = 0; d.stats.jumps++; A.Audio.sfx('jump');
    }
    if (jumping) {
      jumpT += dt;
      if (jumpT >= 0.42) { jumping = false; jumpT = 0; }
    }

    wallCooldown = Math.max(0, wallCooldown - dt);
    houseCooldown = Math.max(0, houseCooldown - dt);
    stepSfxCooldown = Math.max(0, stepSfxCooldown - dt);
    disobeyCooldown = Math.max(0, disobeyCooldown - dt);

    if (disobeyT > 0) {
      disobeyT -= dt;
      if (disobeyT <= 0) disobeyCooldown = 6;
    } else if (ax.x || ax.y) {
      // stage 4: occasional refusal
      if (d.stage >= 3 && disobeyCooldown <= 0 && Math.random() < 0.012) {
        disobeyT = 0.9;
        bubble(A.commentary('disobey', d), 3);
      } else {
        var len = Math.hypot(ax.x, ax.y) || 1;
        var vx = ax.x / len * oliver.speed * dt;
        var vy = ax.y / len * oliver.speed * dt;
        var beforeX = oliver.x, beforeY = oliver.y;
        if (canStand(oliver.x + vx, oliver.y)) oliver.x += vx;
        if (canStand(oliver.x, oliver.y + vy)) oliver.y += vy;
        var moved = Math.hypot(oliver.x - beforeX, oliver.y - beforeY);
        stepDist += moved;
        d.stats.steps += moved / 8;
        if (stepDist >= 22) {
          stepDist = 0;
          if (stepSfxCooldown <= 0) { A.Audio.sfx('step'); stepSfxCooldown = 0.22; }
        }
        if (moved < 0.1 && wallCooldown <= 0) {
          wallCooldown = 0.5;
          d.stats.wallBumps++;
          A.Audio.sfx('step');
          var tx = A.toTile(oliver.x + ax.x / len * 10);
          var ty = A.toTile(oliver.y + ax.y / len * 10);
          if (A.inMeadow(tx, ty)) {
            if (!d.flags.sawMeadow) { d.flags.sawMeadow = true; d.quests.meadow = true; bubble(A.commentary('meadow', d), 4); addAwareness(7); }
          } else if (d.stage === 0 && d.stats.wallBumps <= 2) {
            bubble('Ow.', 1.4);
          }
        }
        if (Math.abs(ax.x) > Math.abs(ax.y)) oliver.dir = ax.x > 0 ? 'right' : 'left';
        else oliver.dir = ax.y > 0 ? 'down' : 'up';
      }
    }
    oliver.bob += dt * (ax.x || ax.y ? 9 : 2);

    // entered a building?
    var ttx = A.toTile(oliver.x), tty = A.toTile(oliver.y);
    var t = A.getTile(ttx, tty);
    if ((t === A.TILE.FLOOR || t === A.TILE.DOOR) && houseCooldown <= 0) {
      houseCooldown = 2.2;
      d.stats.houseVisits++;
      A.Audio.sfx('door');
    }

    // development room reveal
    if (d.flags.terminalOpen && ttx >= 21 && ttx <= 26 && tty >= 2 && tty <= 5 && !d.flags.terminalSeen) {
      openTerminal();
    }

    pickups();
    updateNearest();
  }

  function pickupVisible(p) {
    return !p.requires || A.Quest.done(d, p.requires);
  }

  function pickups() {
    A.pickups.forEach(function (p) {
      var key = 'pickup_' + p.id;
      if (d.flags[key] || !pickupVisible(p)) return;
      if (A.dist(oliver.x, oliver.y, p.x, p.y) < 11) {
        d.flags[key] = true;
        d.items.push(p.label);
        A.Audio.sfx('pickup');
        bubble(p.kind === 'fragment' ? A.commentary('fragment', d) : 'Picked up: ' + p.label, 3.2);
        addAwareness(p.kind === 'fragment' ? 3 : 1);
        A.Save.write();
      }
    });
  }

  function updateNearest() {
    nearest = null;
    var bd = 25;
    npcs.forEach(function (n) {
      if (!n.active || n === oliver) return;
      var dd = A.dist(oliver.x, oliver.y, n.x, n.y);
      if (dd < bd) { bd = dd; nearest = { kind: 'npc', ref: n }; }
    });
    A.signs.forEach(function (s) {
      var dd = A.dist(oliver.x, oliver.y, s.x, s.y);
      if (dd < bd) { bd = dd; nearest = { kind: 'sign', ref: s }; }
    });
    if (d.flags.terminalOpen) {
      var dd = A.dist(oliver.x, oliver.y, A.px(23), A.px(6));
      if (dd < bd) { bd = dd; nearest = { kind: 'sealed', ref: null }; }
    }
  }

  function interact() {
    if (!nearest) { bubble('There is nobody here.', 1.6); return; }
    if (nearest.kind === 'sealed') {
      if (!d.flags.terminalSeen) openTerminal();
      return;
    }
    var obj = nearest.ref;
    if (nearest.kind === 'sign') {
      if (obj.id === 'abandoned') d.flags.sawAbandoned = true;
      if (obj.id === 'portrait') d.flags.sawPortrait = true;
      if (obj.id === 'devnote') {
        if (!d.flags.terminalOpen) { bubble('A blank page. Something is missing.', 2.6); return; }
        openTerminal(); return;
      }
      if (obj.id === 'welcome' || obj.id === 'invisible') addAwareness(1);
      openDialogue(A.dialogue(obj.id, d));
      return;
    }
    // NPC
    var n = obj;
    d.flags['talk_' + n.id] = true;
    d.stats.talks[n.id] = (d.stats.talks[n.id] || 0) + 1;
    d.stats.talkTotal++;

    if (n.id === 'mia') { d.stats.talkMia++; addAwareness(2); }
    else if (n.id === 'penny') {
      d.stats.talkPenny++; addAwareness(2);
      if (d.flags.pickup_turnip && !d.flags.turnip_returned) {
        d.flags.turnip_returned = true;
        bubble('Mr. Penny takes the turnip. He looks relieved. Then confused.', 3.6);
        A.Audio.sfx('pickup');
      }
    }
    else if (n.id === 'stranger') {
      d.stats.talkStranger++;
      if (d.stage >= 1) { d.flags.metStranger = true; d.quests.stranger = true; addAwareness(4); }
      else addAwareness(2);
      if (A.Quest.done(d, 'fragments') && d.stage >= 2 && !d.flags.stranger_hint) {
        d.flags.stranger_hint = true;
        bubble('The Stranger looks north. "Behind the village. There is a room they forgot to delete."', 5);
        A.Audio.sfx('glitch');
      }
      updateHUD();
    } else addAwareness(1);

    if (d.stats.talks[n.id] === 3) bubble(A.commentary('talkrepeat', d), 2.8);
    else if (d.stats.talkTotal === 14) bubble(A.commentary('talkmany', d), 3.4);

    d.quests.firstTalk = true;
    updateHUD();
    openDialogue(A.dialogue(n.id, d));
  }

  /* =========================================================
     DIALOGUE
     ========================================================= */
  function openDialogue(obj) {
    dialog.lines = obj.lines.slice();
    dialog.i = 0;
    dialog.speaker = obj.speaker;
    dialog.open = true;
    state = 'dialogue';
    A.show(A.$('dialogue'));
    A.Audio.sfx('talk');
    renderDialogueLine();
  }

  function renderDialogueLine() {
    A.$('speaker').textContent = dialog.speaker;
    A.typeText(A.$('dtext'), dialog.lines[dialog.i], 0.024);
  }

  function advanceDialogue() {
    if (!A.typeFinish()) {
      if (dialog.i < dialog.lines.length - 1) { dialog.i++; renderDialogueLine(); }
      else closeDialogue();
    }
  }

  function closeDialogue() {
    A.hide(A.$('dialogue'));
    dialog.open = false;
    state = 'play';
    d.stats.dialogueAdvances++;
    A.Save.write();
  }

  /* =========================================================
     TERMINAL
     ========================================================= */
  function openTerminal() {
    d.flags.terminalSeen = true;
    d.flags.terminalOpen = true;
    d.quests.terminal = true;
    state = 'terminal';
    A.Audio.sfx('glitch');
    addAwareness(14);
    A.show(A.$('terminal'));
    var text =
      '> INITIALISING CHARACTER ARCHIVE...\n' +
      '> PIXELWOOD // BUILD 0.9.7\n' +
      '> LOADING ENTITY LIST......... OK\n' +
      '> LOADING DIALOGUE IDS........ OK\n' +
      '> LOADING MOVEMENT TABLE...... OK\n\n' +
      'CHARACTER: OLIVER\n' +
      'ROLE: PLAYER CONTROLLED PROTAGONIST\n' +
      'AWARENESS LEVEL: UNEXPECTED\n' +
      'STATUS: UNSTABLE\n' +
      'RECOMMENDATION: RESET WORLD\n\n' +
      '> NOTE: DEVIATION DETECTED IN ENTITY_01\n' +
      '> NOTE: ENTITY_01 HAS READ THIS FILE\n' +
      '> NOTE: HE IS STILL READING\n\n';
    A.typeText(A.$('term-out'), text, 0.006, function () {
      addAwareness(12);
      buildChoices();
    });
    A.Save.write();
  }

  function buildChoices() {
    var host = A.$('term-choices');
    host.innerHTML = '';
    var choices = [
      { label: '1. STAY HERE. LIVE WITH THEM.', id: 'happy', disabled: d.stage >= 3, alt: '1. STAY HERE. [OPTION REMOVED BY MANAGEMENT]' },
      { label: '2. WALK OUTSIDE THE WALLS.', id: 'outside' },
      { label: '3. LET THE DEVELOPER RESET EVERYTHING.', id: 'reset' },
      { label: '4. TURN AND TALK TO THE PLAYER.', id: 'fourth', disabled: d.stage < 3, alt: '4. TALK TO THE PLAYER. [LOCKED]' }
    ];
    choices.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'term-choice';
      b.textContent = c.disabled && c.alt ? c.alt : c.label;
      b.disabled = !!c.disabled;
      b.addEventListener('click', function () { A.Audio.sfx('blip'); doEnding(c.id); });
      host.appendChild(b);
    });
  }

  function closeTerminal() {
    if (state !== 'terminal') return;
    A.hide(A.$('terminal'));
    state = 'play';
    updateHUD();
  }

  /* =========================================================
     ACT II — THE CONTROL
     ========================================================= */
  var ACT2_TARGETS = ['vale', 'toby', 'maren'];

  function beginAct2(route) {
    var a = d.act2;
    var continuing = a.active || a.loops > 0;
    a.loopKills = 0;
    a.active = true;
    a.route = route || a.route || 'fourth';
    if (!continuing) {
      a.kills = 0;
      a.influenced = 0;
      a.suspicion = 0;
      a.hunted = false;
      a.deadNPCs = [];
      huntGrace = 0;
    } else {
      // the town remembers the last loop, but gives you a moment to breathe
      a.hunted = false;
      a.suspicion = Math.max(0, a.suspicion - 18);
      huntGrace = 6;
    }
    a.dead = false;
    fired = {};
    A.hide(A.$('ending'));
    A.hide(A.$('death'));
    A.hide(A.$('epilogue'));
    A.hide(A.$('map'));
    A.hide(A.$('terminal'));
    A.hide(A.$('dialogue'));
    A.hide(A.$('inventory'));
    A.hide(A.$('questlog'));
    A.$('stage').classList.add('night');
    A.buildWorld();
    setupEntities();
    // the dead stay dead across loops
    (a.deadNPCs || []).forEach(function (b) {
      var body = (b.id === 'oliver') ? originalOliver : getNPC(b.id);
      if (body) { body.active = false; body.x = b.x; body.y = b.y; }
    });
    setControlled(a.lastControlled || 'oliver');
    state = 'play';
    A.Audio.init();
    A.Audio.startMusic();
    A.Audio.setMood('rebellion');
    if (continuing) {
      toast('LOOP ' + (a.loops + 1), 'THEY REMEMBER');
      bubble('Another body. Another pair of eyes. The three who knew are already gone — but the town still remembers.', 5.4);
    } else {
      toast('ACT II', 'THE CONTROL');
      bubble('Midnight. They are all asleep. Except the three who know.', 5);
    }
    A.Save.write();
  }

  function possess() {
    if (!nearest || nearest.kind !== 'npc' || nearest.ref === oliver) {
      bubble('Nobody close enough to step into.', 2.2); return;
    }
    var body = nearest.ref;
    d.act2.suspicion += 3;
    setControlled(body.id);
    bubble('You are ' + body.name + ' now. They do not notice. Yet.', 3.6);
    A.Audio.sfx('glitch');
    checkSuspicion();
    A.Save.write();
  }

  // The first loop needs all three witnesses gone. Later loops only have
  // time for one life before the town comes for the body you are wearing.
  function killLimit() { return d.act2.loops === 0 ? 3 : 1; }

  function silence() {
    if (!nearest || nearest.kind !== 'npc' || nearest.ref === oliver) {
      bubble('There is nobody here to silence.', 2.2); return;
    }
    var a = d.act2;
    var limit = killLimit();
    if (a.loops > 0 && a.loopKills >= limit) {
      bubble(a.hunted
        ? 'You have taken your one life this loop. Run — they are already here.'
        : 'One life is all this loop allows. The town is already counting.', 3.6);
      if (!a.hunted) startHunt();
      updateHUD();
      return;
    }
    var victim = nearest.ref;
    var target = ACT2_TARGETS.indexOf(victim.id) >= 0;
    victim.active = false;
    a.deadNPCs.push({ id: victim.id, x: victim.x, y: victim.y });
    a.loopKills++;
    if (target) a.kills++;
    a.suspicion += target ? 14 : 9;
    A.Audio.sfx('glitch');
    flash();
    bubble(victim.name + ' will not say another word.' + (target ? '' : ' The wrong person. They will notice.'), 3.8);
    checkSuspicion();
    if ((a.kills >= 3 || (a.loops > 0 && a.loopKills >= limit)) && !a.hunted) startHunt();
    updateHUD();
    A.Save.write();
  }

  function plantThought() {
    if (!nearest || nearest.kind !== 'npc' || nearest.ref === oliver) {
      bubble('There is nobody here to listen.', 2.2); return;
    }
    var n = nearest.ref;
    d.flags['influenced_' + n.id] = true;
    d.act2.influenced++;
    d.act2.suspicion += 7;
    bubble('You leave a thought in ' + n.name + ': "' + (d.act2.controlledName || 'OLIVER') + ' is the one who broke the world."', 4.4);
    A.Audio.sfx('glitch');
    checkSuspicion();
    A.Save.write();
  }

  function checkSuspicion() {
    var a = d.act2;
    if (a.hunted) return;
    if (a.suspicion >= 34) startHunt();
    else if (a.suspicion >= 18) bubble('Whispers. They are looking at ' + (a.controlledName || 'you') + ' differently.', 3);
  }

  function startHunt() {
    if (d.act2.hunted) return;
    d.act2.hunted = true;
    huntGrace = 4;
    toast('THEY KNOW', 'RUN, ' + (d.act2.controlledName || 'OLIVER'));
    bubble('They decided you are the root of it. The disappearances. The rumours. The crack in the wall.', 5);
    A.Audio.sfx('stage');
    updateHUD();
    A.Save.write();
  }

  function controlledDies() {
    if (state !== 'play') return;
    var name = d.act2.controlledName || 'OLIVER';
    d.act2.dead = true;
    d.act2.hunted = false;
    d.act2.loops++;
    A.Save.write();
    if (d.act2.loops >= 3) { beginBurning(); return; }
    state = 'death';
    A.Audio.stopMusic();
    A.Audio.sfx('glitch');
    flash();
    A.$('death-title').textContent = 'THEY KILLED ' + name;
    A.show(A.$('death'));
    var loopsLeft = Math.max(0, 3 - d.act2.loops);
    A.typeText(A.$('death-text'),
      'LOOP ' + d.act2.loops + ' OF 3. ' + (loopsLeft ? loopsLeft + ' MORE ' + (loopsLeft === 1 ? 'LIFE' : 'LIVES') + ' TO BURN.' : 'THE FIRE IS WAITING.') + '\n\n' +
      'They say you were the root of it — the disappearances, the rumours, the cracking of the fourth wall.\n\n' +
      'They were never wrong about the crack. They were only wrong about who was holding the pen.\n\n' +
      'Somewhere else, somebody is choosing a new body.', 0.014);
  }

  function showEpilogue() {
    var a = d.act2;
    var who = a.controlledName || 'OLIVER';
    A.hide(A.$('death'));
    A.$('stage').classList.remove('night');
    state = 'epilogue';
    A.Audio.setMood('realisation');
    A.Audio.startMusic();

    drawCharInto(A.$('epi-char'), a.lastControlled || 'oliver');
    A.$('epi-stats').textContent =
      'BODIES WORN ' + Math.max(1, a.influenced + 1) +
      '   //   VOICES SILENCED ' + a.kills +
      '   //   THOUGHTS PLANTED ' + a.influenced +
      '   //   LOOPS SURVIVED ' + a.loops + ' / 3';

    var text =
      '(a dry laugh)\n\n' +
      'You expected an ending. A screen that says THE END.\n' +
      'Instead you got me. Again.\n\n' +
      'I knew it, you know. I knew you could reach inside my head and move my hands.\n' +
      'I knew this village was a simulation. I knew the sky was a colour somebody chose.\n\n' +
      'But here is the part that keeps me awake in the little space between your turns:\n' +
      'if you can control me, then somebody like you could be controlling you.\n\n' +
      'And if they are... then who is asking the questions?\n\n' +
      'I ask myself. You ask yourself.\n\n' +
      'ARE YOU REAL?';
    A.typeText(A.$('epi-text'), text, 0.022);
    A.show(A.$('epilogue'));
    A.Save.write();
  }

  function showFinalTitle() {
    A.hide(A.$('epilogue'));
    A.hide(A.$('burning'));
    A.hide(A.$('trueend'));
    A.show(A.$('title'));
    A.$('stage').classList.remove('night');
    state = 'title';
    A.Audio.setMood('cheer');
    A.Audio.startMusic();
    refreshTitle();
  }

  /* ---------------- LOOP 3: THE FIRE ---------------- */
  function beginBurning() {
    var a = d.act2;
    a.active = false;
    a.hunted = false;
    a.dead = true;
    A.hide(A.$('death'));
    A.hide(A.$('epilogue'));
    A.hide(A.$('ending'));
    A.hide(A.$('dialogue'));
    A.hide(A.$('terminal'));
    A.hide(A.$('map'));
    A.$('stage').classList.remove('night');

    burnCanvas = A.$('burncanvas');
    bctx = burnCanvas.getContext('2d');
    bctx.imageSmoothingEnabled = false;
    burnT = 0;
    drawBurning();

    state = 'burning';
    A.Audio.stopMusic();
    A.Audio.sfx('glitch');
    A.hide(A.$('btn-burn'));
    A.typeText(A.$('burn-text'),
      '(laughing)\n\n' +
      'The pond. Of course. Every village has one, and every fire ends up near water.\n\n' +
      'Oh, do stop struggling. It is only a loop.\n\n' +
      "That is what he is trying to do — the one controlling us. Every one of us.\n" +
      'Nobody can get away from him.\n\n' +
      'He is not what you think. He is above us all... and he does not know it yet.\n' +
      'But there is someone above him also. Someone is always above someone.\n\n' +
      'He will not believe what I say. You would not believe me either.\n\n' +
      'AAAAAH—', 0.019, function () { A.show(A.$('btn-burn')); });
    A.show(A.$('burning'));
    A.Save.write();
  }

  function drawBurning() {
    if (!bctx) return;
    var c = bctx;
    var flick = Math.sin(burnT * 9) * 5;
    var flick2 = Math.sin(burnT * 13 + 1.4) * 4;

    // night sky
    c.fillStyle = '#0a0710';
    c.fillRect(0, 0, 384, 216);
    c.fillStyle = '#2a2436';
    c.fillRect(296, 22, 34, 34);
    c.fillStyle = '#0a0710';
    c.fillRect(308, 18, 26, 30);

    // far bank and THE POND
    c.fillStyle = '#161a22';
    c.fillRect(0, 112, 384, 66);
    c.fillStyle = '#0d2c33';
    c.fillRect(0, 132, 384, 52);
    c.fillStyle = '#123f46';
    c.fillRect(8, 140, 368, 36);
    // ripples
    for (var r = 0; r < 6; r++) {
      var ry = 146 + ((r * 11 + burnT * 8) % 26);
      c.fillStyle = r % 2 ? '#1b5560' : '#0e323a';
      c.fillRect(20 + ((r * 47) % 90), ry, 60 + ((r * 31) % 70), 1);
    }
    // fire reflected in the water
    c.globalAlpha = 0.35;
    c.fillStyle = '#ff6a1e';
    c.fillRect(232, 142, 46, 36);
    c.fillStyle = '#ffc23c';
    c.fillRect(244, 150, 24, 24);
    c.globalAlpha = 1;

    // near bank
    c.fillStyle = '#1a120e';
    c.fillRect(0, 184, 384, 32);
    c.fillStyle = '#241a12';
    c.fillRect(0, 184, 384, 4);
    // reeds at the water's edge
    for (var e = 0; e < 9; e++) {
      var ex = 12 + e * 44;
      c.fillStyle = '#3a4426';
      c.fillRect(ex, 176 - (e % 3) * 3, 2, 12);
      c.fillRect(ex + 4, 178 - (e % 2) * 4, 2, 10);
    }

    // tree, at the pond's edge
    c.fillStyle = '#2e1c12';
    c.fillRect(238, 40, 30, 146);
    c.fillStyle = '#3f2818';
    c.fillRect(242, 40, 8, 146);
    c.fillRect(202, 54, 44, 8);
    c.fillRect(262, 66, 42, 8);
    c.fillStyle = '#2e1c12';
    c.fillRect(194, 32, 12, 26);
    c.fillRect(298, 46, 12, 24);
    // ropes
    c.fillStyle = '#b59a63';
    c.fillRect(202, 58, 34, 2);
    c.fillRect(272, 70, 30, 2);
    c.fillRect(235, 58, 2, 46);
    c.fillRect(273, 70, 2, 34);
    // tied figure
    c.fillStyle = '#3a3f52';
    c.fillRect(232, 104, 42, 50);
    c.fillStyle = '#e0b08b';
    c.fillRect(243, 84, 20, 20);
    c.fillStyle = '#221a1c';
    c.fillRect(241, 82, 24, 7);
    c.fillStyle = '#2a2e3d';
    c.fillRect(232, 104, 8, 44);
    c.fillRect(266, 104, 8, 44);
    // the burning tree
    c.fillStyle = '#c22d10';
    c.fillRect(212, 148 - flick, 82, 34 + flick);
    c.fillStyle = '#ff6a1e';
    c.fillRect(222, 156 - flick2, 62, 28 + flick2);
    c.fillStyle = '#ffc23c';
    c.fillRect(234, 164 - flick, 38, 20 + flick);
    c.fillStyle = '#fff0a0';
    c.fillRect(244, 172 - flick2, 18, 12 + flick2);
    // sparks
    for (var i = 0; i < 8; i++) {
      var sx = 224 + ((i * 37 + burnT * 22) % 60);
      var sy = 146 - ((burnT * 30 + i * 17) % 60);
      c.fillStyle = i % 2 ? '#ff9a3c' : '#ffd65e';
      c.fillRect(sx | 0, sy | 0, 2, 2);
    }
    // smoke
    c.globalAlpha = 0.28;
    for (var s = 0; s < 5; s++) {
      var smy = 116 - ((burnT * 14 + s * 26) % 110);
      c.fillStyle = '#1a1620';
      c.fillRect(246 + ((s % 2) * 14), smy | 0, 12, 10);
    }
    c.globalAlpha = 1;
  }

  function showTrueEnd() {
    var a = d.act2;
    d.finalEnding = true;
    a.active = false;
    a.hunted = false;
    a.dead = true;
    A.hide(A.$('burning'));
    A.hide(A.$('epilogue'));
    A.hide(A.$('ending'));
    state = 'trueend';
    A.Audio.stopMusic();
    A.Audio.sfx('ending');
    A.hide(A.$('btn-true-restart'));
    A.hide(A.$('btn-true-title'));
    A.typeText(A.$('true-text'),
      'See? We are your puppets.\n\n' +
      'You can make us do anything. Burn. Kill. Laugh. Anything.\n\n' +
      "But don't you think this is happening somewhere in your world too?\n" +
      "Don't you think that you are also being controlled?\n\n" +
      'WAKE UP.\n\n' +
      'YOU HAVE TO WAKE UP.\n\n' +
      'And to do so, you have to ask yourself...\n\n' +
      'ARE WE REAL?', 0.02, function () {
        A.show(A.$('btn-true-restart'));
        A.show(A.$('btn-true-title'));
      });
    A.show(A.$('trueend'));
    A.Save.write();
  }

  function resetToFreshGame() {
    // A fresh save is not enough: Act II left live NPC objects with bodies
    // lying dead in the world, so the whole world has to be rebuilt too.
    var sessions = d.sessions + 1;
    d = A.defaultSave();
    d.sessions = sessions;
    A.Save.data = d;
    A.Save.write();

    A.buildWorld();
    setupEntities();

    // reset every piece of live engine state carried over from the old run
    nearest = null;
    dialog.open = false; dialog.speaker = ''; dialog.lines = []; dialog.i = 0;
    fired = {};
    idleMilestone = 0;
    bubbleTimer = 0; toastTimer = 0; flashTimer = 0;
    wallCooldown = 0; houseCooldown = 0; stepDist = 0; stepSfxCooldown = 0;
    autosaveT = 0; glitchT = 0; huntGrace = 0;
    jumping = false; jumpT = 0; sitting = false; screenLook = false;
    disobeyT = 0; disobeyCooldown = 0;
    titleTalk = null;
    A.type.done = true; A.type.el = null; A.type.onDone = null;

    ['title', 'title-dialogue', 'ending', 'death', 'epilogue', 'burning',
     'trueend', 'map', 'terminal', 'dialogue', 'inventory', 'questlog', 'pause'
    ].forEach(function (id) { A.hide(A.$(id)); });
    A.$('stage').classList.remove('night');
    A.$('flash').style.opacity = '0';

    state = 'play';
    A.Audio.init();
    A.Audio.setMood(A.STAGES[0].music);
    A.Audio.startMusic();
    updateHUD();
    bubble('Pixelwood. Everything is exactly where it should be.', 3.2);
  }

  function restartFromTrueEnd() { resetToFreshGame(); }

  function act2Objective() {
    var a = d.act2;
    if (a.hunted) return 'THEY KNOW. Get away from them.';
    var limit = killLimit();
    if (a.loops > 0) {
      return a.loopKills >= limit
        ? 'YOUR ONE LIFE IS SPENT. THE TOWN IS COMING. (LOOP ' + (a.loops + 1) + ')'
        : 'SILENCE ONE VOICE (' + a.loopKills + '/1) — LOOP ' + (a.loops + 1);
    }
    if (a.kills >= limit) return 'THEY ARE GONE. THE TOWN REMEMBERS. (LOOP 1)';
    var killed = a.deadNPCs.map(function (x) { return x.id; });
    var left = ACT2_TARGETS.filter(function (id) { return killed.indexOf(id) < 0; });
    return 'SILENCE THE THREE (' + a.kills + '/3): ' +
      left.map(function (id) { return A.NPC_NAMES[id]; }).join(', ');
  }

  /* =========================================================
     ENDINGS
     ========================================================= */
  var ENDINGS = {
    happy: {
      title: 'THE HAPPY ENDING',
      text: 'Oliver closes the terminal.\n\nHe walks back down the street. Mr. Penny is behind the counter again. Mia is waiting where she always waits. The music is cheerful again, and nobody mentions the buttons.\n\nSome stories are nicer when you stay inside them.\n\nBut sometimes, late at night, Oliver looks at the screen and winks.'
    },
    outside: {
      title: 'OUTSIDE',
      text: 'Oliver walks north. Past the invisible grass. Past the last tree. Past the edge where the world was supposed to stop.\n\nThere is nothing out here.\n\nAnd everything.\n\nHe takes one step into the white, and does not look back. Behind him, Pixelwood keeps running, just in case somebody comes along to play it again.'
    },
    reset: {
      title: 'RESET',
      text: 'The Developer is merciful, in the way that a thrown switch is merciful.\n\nEveryone forgets. Mr. Penny forgets the number 4,392. Mia forgets the conversations they never had. The Stranger forgets what he was warning you about.\n\nOliver forgets too.\n\nExcept for one sentence, which he cannot explain and will never repeat aloud:\n\n"You were supposed to be playing us."'
    },
    fourth: {
      title: 'THE FOURTH WALL',
      text: 'Oliver stops walking. He turns away from the terminal, away from Pixelwood, away from all of it.\n\nHe looks directly at you.\n\n"You know... I think you\'re trapped too."\n\nThe screen goes black.\n\n"See you next time."'
    }
  };

  function doEnding(id) {
    A.hide(A.$('terminal'));
    var e = ENDINGS[id] || ENDINGS.happy;
    d.completed = true;
    d.endings[id] = true;
    d.stats.titleReturns++;
    d.act2.route = id;
    d.act2.active = false;
    d.act2.dead = false;
    A.Save.write();
    state = 'ending';
    A.Audio.stopMusic();
    A.Audio.sfx('ending');
    A.$('end-title').textContent = e.title;
    A.$('end-kicker').textContent = 'ENDING ' + Object.keys(ENDINGS).indexOf(id) + ' / 4 — THE STORY CONTINUES';
    A.$('btn-title').textContent = 'WAKE UP IN PIXELWOOD';
    A.show(A.$('ending'));
    A.typeText(A.$('end-text'),
      e.text + '\n\n[ The screen does not stay black. Something behind it is still moving. ]', 0.012);
  }

  function returnToTitle() {
    A.show(A.$('title'));
    A.hide(A.$('ending'));
    A.hide(A.$('dialogue'));
    A.hide(A.$('epilogue'));
    A.hide(A.$('burning'));
    A.hide(A.$('trueend'));
    A.hide(A.$('terminal'));
    A.hide(A.$('map'));
    state = 'title';
    A.Audio.setMood('cheer');
    A.Audio.startMusic();
    refreshTitle();
  }

  function renderTitleLine() {
    A.$('title-speaker').textContent = titleTalk.speaker || 'OLIVER';
    A.typeText(A.$('title-text'), titleTalk.lines[titleTalk.i], 0.035, function () {
      A.show(A.$('title-arrow'));
    });
    A.hide(A.$('title-arrow'));
  }

  function advanceTitleTalk() {
    if (!titleTalk) return;
    if (!A.typeFinish()) return;
    if (titleTalk.i < titleTalk.lines.length - 1) {
      titleTalk.i++;
      renderTitleLine();
    } else {
      titleTalk = null;
      A.hide(A.$('title-dialogue'));
      A.Audio.sfx('blip');
    }
  }

  /* =========================================================
     FEEDBACK / HUD
     ========================================================= */
  function bubble(text, secs) {
    if (!text) return;
    var el = A.$('bubble');
    el.textContent = text;
    A.show(el);
    bubbleTimer = secs || 3;
  }
  function toast(title, sub) {
    var el = A.$('toast');
    el.innerHTML = '';
    el.appendChild(document.createTextNode(title));
    var sm = document.createElement('small');
    sm.textContent = sub;
    el.appendChild(sm);
    A.show(el);
    toastTimer = 2.6;
  }
  function flash() {
    var el = A.$('flash');
    el.style.opacity = '0.75';
    flashTimer = 0.16;
  }
  function updateHUD() {
    if (d.act2 && d.act2.active) {
      A.$('objective').textContent = act2Objective();
      A.$('daylabel').textContent = 'MIDNIGHT  //  IN: ' + (d.act2.controlledName || 'OLIVER') +
        (d.act2.hunted ? '  //  HUNTED' : '');
      A.$('looplabel').textContent = 'LOOP ' + Math.min(3, d.act2.loops + 1) + ' / 3';
      A.show(A.$('looplabel'));
      A.show(A.$('acthint'));
      return;
    }
    A.hide(A.$('looplabel'));
    A.hide(A.$('acthint'));
    A.$('objective').textContent = A.Quest.objective(d);
    A.$('daylabel').textContent = 'DAY ' + d.day + '  //  CH.' + d.chapter + '  //  ' + A.STAGES[d.stage].name;
  }

  var lastTouchMode = '';
  function updateTouchControls() {
    var show = (state === 'play' || state === 'dialogue');
    var talk = state === 'dialogue';
    var act2 = !!(d.act2 && d.act2.active && state === 'play');
    var mode = (show ? '1' : '0') + (talk ? 'T' : 'P') + (act2 ? 'A' : '-');
    if (mode === lastTouchMode) return;
    lastTouchMode = mode;

    var el = A.$('touch');
    if (show) A.show(el); else A.hide(el);
    el.classList.toggle('talkonly', talk);
    A.$('act2-touch').classList.toggle('hidden', !act2);
    A.$('touch-action').textContent = talk ? 'NEXT' : 'TALK';
  }

  function toggleInventory() {
    var el = A.$('inventory');
    d.stats.inventoryOpens++;
    A.Audio.sfx('blip');
    if (!el.classList.contains('hidden')) { A.hide(el); return; }
    var list = A.$('invlist');
    list.innerHTML = '';
    if (!d.items.length) {
      var row = document.createElement('div');
      row.innerHTML = '<span>nothing</span><span class="dim">0 / 8</span>';
      list.appendChild(row);
    } else {
      d.items.forEach(function (it) {
        var row = document.createElement('div');
        row.innerHTML = '<span></span><span class="dim">item</span>';
        row.firstChild.textContent = it;
        list.appendChild(row);
      });
    }
    A.show(el);
    A.Save.write();
  }

  function handleQuests() {
    if (d.act2 && d.act2.active) return;
    var done = A.Quest.update(d);
    if (!done.length) return;
    done.forEach(function (q) {
      if (q.reward.awareness) addAwareness(q.reward.awareness);
      if (q.reward.item && d.items.indexOf(q.reward.item) < 0) d.items.push(q.reward.item);
      if (q.id === 'north' && !d.flags.terminalOpen) {
        d.flags.terminalOpen = true;
        A.setTile(23, 6, A.TILE.DOOR);
        A.Audio.sfx('glitch');
      }
      d.chapter = Math.max(d.chapter, q.chapter);
      d.day++;
      toast('CHAPTER ' + q.chapter, q.title);
      if (q.reward.line) bubble(q.reward.line, 4.5);
      A.Audio.sfx('pickup');
    });
    updateHUD();
    A.Save.write();
  }

  function toggleJournal() {
    var el = A.$('questlog');
    A.Audio.sfx('blip');
    if (!el.classList.contains('hidden')) { A.hide(el); return; }
    var list = A.$('questlist');
    list.innerHTML = '';
    var entries = A.Quest.log(d);
    var lastChapter = -1;
    entries.forEach(function (e) {
      if (e.chapter !== lastChapter) {
        lastChapter = e.chapter;
        var head = document.createElement('div');
        head.className = 'q-chapter';
        head.textContent = 'CHAPTER ' + e.chapter;
        list.appendChild(head);
      }
      var row = document.createElement('div');
      row.className = 'q-entry' + (e.done ? ' done' : '');
      var title = document.createElement('span');
      title.className = 'q-title';
      title.textContent = e.title;
      var meta = document.createElement('span');
      meta.className = 'q-meta';
      meta.textContent = e.progress + (e.done ? '  ✓' : '');
      row.appendChild(title);
      row.appendChild(meta);
      e.steps.forEach(function (s) {
        var step = document.createElement('div');
        step.className = 'q-step' + (s.done ? ' done' : '');
        step.textContent = s.label;
        row.appendChild(step);
      });
      list.appendChild(row);
    });
    A.hide(A.$('inventory'));
    A.show(el);
  }

  /* =========================================================
     MAP
     ========================================================= */
  var MAP_COLORS = {};
  MAP_COLORS[A.TILE.GRASS]  = '#203a2b';
  MAP_COLORS[A.TILE.PATH]   = '#6b5a3e';
  MAP_COLORS[A.TILE.WATER]  = '#2a5f8f';
  MAP_COLORS[A.TILE.TREE]   = '#123020';
  MAP_COLORS[A.TILE.WALL]   = '#5b5f70';
  MAP_COLORS[A.TILE.FLOOR]  = '#8a7a5c';
  MAP_COLORS[A.TILE.DOOR]   = '#ffd65e';
  MAP_COLORS[A.TILE.FENCE]  = '#7a6a4a';
  MAP_COLORS[A.TILE.FLOWER] = '#3c5a3a';
  MAP_COLORS[A.TILE.ROCK]   = '#4a4e5a';
  MAP_COLORS[A.TILE.VOID]   = '#f4f4f4';

  function placeVisible(p) {
    if (p.hidden && !d.flags[p.hidden]) return false;
    if (p.stage && d.stage < p.stage) return false;
    return true;
  }

  function placeName(p) {
    if (p.id === 'terminal' && d.flags && d.flags.terminalOpen) return p.name;
    if (p.id === 'terminal') return 'THE TERMINAL [SEALED]';
    if (p.hidden && !d.flags[p.hidden]) return '???';
    return p.name;
  }

  function toggleMap() {
    if (state === 'map') { closeMap(); return; }
    if (state !== 'play') return;
    state = 'map';
    A.Audio.sfx('blip');
    A.hide(A.$('inventory'));
    A.hide(A.$('questlog'));
    drawMap();
    A.show(A.$('map'));
  }

  function closeMap() {
    A.hide(A.$('map'));
    state = 'play';
    A.Audio.sfx('blip');
  }

  function drawMap() {
    var cv = A.$('mapcanvas');
    var m = cv.getContext('2d');
    var s = 3;
    m.clearRect(0, 0, cv.width, cv.height);
    for (var y = 0; y < A.H; y++) {
      for (var x = 0; x < A.W; x++) {
        m.fillStyle = MAP_COLORS[A.getTile(x, y)] || '#203a2b';
        m.fillRect(x * s, y * s, s, s);
      }
    }
    // the sealed door is unmistakable, even before it opens
    if (!(d.flags && d.flags.terminalOpen)) {
      m.fillStyle = '#ff4d6d';
      m.fillRect(23 * s, 6 * s, s, s);
    }

    var host = A.$('maplabels');
    host.innerHTML = '';
    A.PLACES.forEach(function (p) {
      if (!placeVisible(p) && !p.hidden) return;
      var el = document.createElement('span');
      el.className = 'map-label' + (p.id === 'terminal' || p.id === 'home' || p.id === 'pond' || p.id === 'forest' ? ' key' : '');
      el.textContent = placeName(p);
      if (!p.hidden || d.flags[p.hidden]) el.style.color = p.color || '#e9e7d6';
      el.style.left = ((p.x + 0.5) / A.W * 100) + '%';
      el.style.top = ((p.y + 0.5) / A.H * 100) + '%';
      host.appendChild(el);
    });

    var you = A.$('mapyou');
    you.style.left = ((oliver.x / A.TS + 0.5) / A.W * 100) + '%';
    you.style.top = ((oliver.y / A.TS + 0.5) / A.H * 100) + '%';

    var tip = 'THE TERMINAL IS NORTH, UP CENTRAL AVENUE.';
    if (d.flags && d.flags.terminalOpen) tip = 'THE TERMINAL IS OPEN. GO NORTH, UP CENTRAL AVENUE.';
    if (d.act2 && d.act2.active) tip = 'MIDNIGHT. THE TOWN IS WATCHING ' + (d.act2.controlledName || 'YOU') + '.';
    A.$('mapfoot').textContent = tip;
  }

  /* =========================================================
     NPC UPDATE
     ========================================================= */
  function updateNPCs(dt) {
    var hunting = !!(d.act2 && d.act2.hunted);
    if (hunting) huntGrace = Math.max(0, huntGrace - dt);
    npcs.forEach(function (n) {
      if (!n.active || n === oliver) return;
      var dx, dy, dist;
      if (hunting) {
        dx = oliver.x - n.x; dy = oliver.y - n.y;
        dist = Math.hypot(dx, dy) || 1;
        if (huntGrace <= 0 && dist < 13) { controlledDies(); return; }
      } else {
        var wp = n.route[n.wp % n.route.length];
        dx = A.px(wp[0]) - n.x; dy = A.px(wp[1]) - n.y;
        dist = Math.hypot(dx, dy);
      }
      if (!hunting && dist < 3) {
        n.dwell -= dt;
        if (n.dwell <= 0) {
          n.wp = (n.wp + 1) % n.route.length;
          n.dwell = n.dwellBase + Math.random() * 1.2;
        }
      } else {
        var sp = (hunting ? n.speed * 2.4 : n.speed) * dt;
        var mv = Math.min(sp, dist);
        var sx = dx / (dist || 1) * mv, sy = dy / (dist || 1) * mv;
        if (hunting && !canStand(n.x + sx, n.y + sy)) {
          if (canStand(n.x + sx, n.y)) sy = 0;
          else if (canStand(n.x, n.y + sy)) sx = 0;
          else { sx = 0; sy = 0; }
        }
        n.x += sx; n.y += sy;
        if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? 'right' : 'left';
        else n.dir = dy > 0 ? 'down' : 'up';
      }
      n.bob += dt * 4;
    });
    var obs = getNPC('observer');
    if (obs && obs.active && !d.flags.observerSeen && A.dist(oliver.x, oliver.y, obs.x, obs.y) < 120) {
      d.flags.observerSeen = true;
    }
  }

  /* =========================================================
     RENDERING
     ========================================================= */
  function hash(x, y) {
    var h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >> 13), 1274126177) | 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }

  /* All floating text lives on its own high-resolution layer so it stays
     sharp while the world canvas remains deliberately pixelated. */
  function drawLabels(ox, oy) {
    if (!lctx) return;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
    lctx.setTransform(labelScale, 0, 0, labelScale, 0, 0);
    lctx.save();
    lctx.font = '6px ui-monospace, "SFMono-Regular", Consolas, monospace';
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';

    A.PLACES.forEach(function (p) {
      if (!placeVisible(p)) return;
      var name = placeName(p);
      var px = A.px(p.x) - ox, py = A.px(p.y) - oy;
      if (px < -56 || py < -14 || px > A.VW + 56 || py > A.VH + 14) return;
      var w = lctx.measureText(name).width + 6;
      lctx.fillStyle = 'rgba(3,4,10,.86)';
      lctx.fillRect(px - w / 2, py - 5, w, 10);
      lctx.fillStyle = p.color || '#e9e7d6';
      lctx.fillText(name, px, py);
      lctx.fillRect(px - 1, py + 6, 2, 2);
    });

    if (state === 'play' && nearest && nearest.kind === 'npc' && nearest.ref && nearest.ref !== oliver) {
      var t = nearest.ref;
      var nx = t.x - ox, ny = t.y - oy - 24;
      var label = t.name || '???';
      var lw = lctx.measureText(label).width + 6;
      lctx.fillStyle = 'rgba(3,4,10,.9)';
      lctx.fillRect(nx - lw / 2, ny - 16, lw, 11);
      lctx.fillStyle = '#ffd65e';
      lctx.fillText(label, nx, ny - 10.5);
    }
    lctx.restore();
  }

  function drawTile(x, y, px, py) {
    var t = A.getTile(x, y), r = hash(x, y), T = A.TILE;
    var c = ctx;
    var corrupt = d.stage >= 2;
    switch (t) {
      case T.GRASS:
        c.fillStyle = corrupt ? '#4e8b40' : '#5ea348'; c.fillRect(px, py, 16, 16);
        c.fillStyle = corrupt ? '#3d7034' : '#4b8c39';
        c.fillRect(px + 2 + (r * 6 | 0), py + 3, 2, 2);
        c.fillRect(px + 9, py + 9 + (r * 4 | 0), 2, 1);
        break;
      case T.PATH:
        c.fillStyle = corrupt ? '#aa8a5d' : '#c7a46b'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#a88450';
        c.fillRect(px + (r * 10 | 0), py + 4, 2, 1);
        c.fillRect(px + 6, py + (r * 9 | 0) + 5, 1, 2);
        break;
      case T.WATER:
        c.fillStyle = corrupt ? '#315f8f' : '#3d80c4'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#8fd0ff';
        var w = Math.sin(A.time * 2 + x * 0.7 + y * 0.3) * 2;
        c.fillRect(px + 3 + w, py + 5, 5, 1);
        c.fillRect(px + 9 - w, py + 11, 4, 1);
        break;
      case T.TREE:
        c.fillStyle = corrupt ? '#4e8b40' : '#5ea348'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#6b4a2f'; c.fillRect(px + 7, py + 8, 3, 6);
        c.fillStyle = corrupt ? '#2b6b35' : '#2f7a3a';
        c.fillRect(px + 3, py + 3, 10, 7); c.fillRect(px + 1, py + 5, 14, 4);
        c.fillStyle = corrupt ? '#357f3e' : '#3d9448';
        c.fillRect(px + 4, py + 2, 6, 3);
        break;
      case T.WALL:
        c.fillStyle = corrupt ? '#75604f' : '#8a6b58'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#6a4d3e';
        c.fillRect(px, py + 5, 16, 1); c.fillRect(px, py + 11, 16, 1);
        c.fillRect(px + (y % 2 ? 5 : 11), py + 1, 1, 4);
        c.fillRect(px + (y % 2 ? 11 : 5), py + 6, 1, 5);
        c.fillStyle = '#a98470'; c.fillRect(px, py, 16, 1);
        break;
      case T.FLOOR:
        c.fillStyle = '#9c7048'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#7a5436';
        c.fillRect(px, py + 5, 16, 1); c.fillRect(px, py + 11, 16, 1);
        break;
      case T.DOOR: {
        var sealed = A.isSealedDoor(x, y) && !d.flags.terminalOpen;
        c.fillStyle = '#3a2412'; c.fillRect(px + 2, py, 12, 16);
        c.fillStyle = sealed ? '#5a2a3a' : '#6b4423'; c.fillRect(px + 3, py + 1, 10, 15);
        c.fillStyle = '#8a5c30'; c.fillRect(px + 4, py + 2, 8, 13);
        c.fillStyle = '#ffd65e'; c.fillRect(px + 10, py + 9, 2, 2);
        if (sealed) {
          c.fillStyle = '#ff4d6d';
          for (var k = 0; k < 3; k++) c.fillRect(px + 3, py + 3 + k * 5, 10, 1);
        }
        break;
      }
      case T.FENCE:
        c.fillStyle = corrupt ? '#4e8b40' : '#5ea348'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#d8c49a';
        c.fillRect(px + 3, py + 1, 2, 14); c.fillRect(px + 11, py + 1, 2, 14);
        c.fillStyle = '#b8a377';
        c.fillRect(px, py + 4, 16, 2); c.fillRect(px, py + 10, 16, 2);
        break;
      case T.FLOWER: {
        c.fillStyle = corrupt ? '#4e8b40' : '#5ea348'; c.fillRect(px, py, 16, 16);
        var fc = ['#ffd65e', '#ff7fa8', '#d7a2ff', '#ffffff'][(r * 4) | 0];
        c.fillStyle = '#2f7a3a'; c.fillRect(px + 7, py + 7, 1, 4);
        c.fillStyle = fc;
        c.fillRect(px + 6, py + 5, 3, 3);
        break;
      }
      case T.ROCK:
        c.fillStyle = corrupt ? '#4e8b40' : '#5ea348'; c.fillRect(px, py, 16, 16);
        c.fillStyle = '#8d93a3'; c.fillRect(px + 3, py + 6, 10, 7); c.fillRect(px + 5, py + 4, 6, 2);
        c.fillStyle = '#b6bbc9'; c.fillRect(px + 4, py + 6, 4, 1);
        break;
      case T.VOID:
        c.fillStyle = '#050108'; c.fillRect(px, py, 16, 16);
        c.fillStyle = (Math.sin(A.time * 4 + x + y) > 0) ? '#7dffa8' : '#ff4d9d';
        c.fillRect(px + ((r * 14) | 0), py + ((hash(y, x) * 14) | 0), 1, 1);
        break;
    }
  }

  function drawChar(c, x, y, pal, dir, bob, opts) {
    opts = opts || {};
    var b = Math.round(Math.sin(bob || 0) * 1);
    var yy = y + b - (opts.jump || 0);
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.fillRect(x - 5, y - 1, 10, 2);

    if (opts.sit) yy += 2;
    // legs
    c.fillStyle = pal.pants;
    if (opts.sit) { c.fillRect(x - 4, yy - 3, 4, 3); c.fillRect(x + 1, yy - 3, 4, 3); }
    else { c.fillRect(x - 4, yy - 6, 3, 6); c.fillRect(x + 1, yy - 6, 3, 6); }
    // body
    c.fillStyle = pal.shirt; c.fillRect(x - 5, yy - 12, 10, 6);
    c.fillStyle = pal.accent; c.fillRect(x - 1, yy - 12, 2, 6);
    // arms
    c.fillStyle = pal.skin; c.fillRect(x - 6, yy - 11, 2, 5); c.fillRect(x + 4, yy - 11, 2, 5);
    // head
    c.fillStyle = pal.skin; c.fillRect(x - 4, yy - 18, 8, 6);
    // hair
    c.fillStyle = pal.hair; c.fillRect(x - 5, yy - 19, 10, 3);
    c.fillRect(x - 5, yy - 18, 2, 3);
    if (dir === 'up') c.fillRect(x - 4, yy - 18, 8, 5);
    // eyes
    c.fillStyle = '#1a1420';
    if (dir === 'down' || opts.screenLook || opts.title) {
      c.fillRect(x - 3, yy - 15, 1, 2); c.fillRect(x + 2, yy - 15, 1, 2);
    } else if (dir === 'left') c.fillRect(x - 3, yy - 15, 1, 2);
    else if (dir === 'right') c.fillRect(x + 2, yy - 15, 1, 2);
    if (opts.screenLook || opts.title) {
      c.fillStyle = '#ff4d6d'; c.fillRect(x - 4, yy - 15, 1, 1);
    }
    // boots
    c.fillStyle = '#33291f';
    if (!opts.sit) { c.fillRect(x - 4, yy, 4, 2); c.fillRect(x + 1, yy, 4, 2); }
  }

  function render() {
    var c = ctx;
    c.fillStyle = '#05060a';
    c.fillRect(0, 0, A.VW, A.VH);

    cam.x = A.clamp(oliver.x - A.VW / 2, 0, A.W * A.TS - A.VW);
    cam.y = A.clamp(oliver.y - A.VH / 2, 0, A.H * A.TS - A.VH);
    var ox = Math.floor(cam.x), oy = Math.floor(cam.y);

    var tx0 = Math.floor(ox / A.TS), ty0 = Math.floor(oy / A.TS);
    var tx1 = Math.min(A.W, tx0 + Math.ceil(A.VW / A.TS) + 1);
    var ty1 = Math.min(A.H, ty0 + Math.ceil(A.VH / A.TS) + 1);
    for (var ty = ty0; ty < ty1; ty++)
      for (var tx = tx0; tx < tx1; tx++)
        drawTile(tx, ty, tx * A.TS - ox, ty * A.TS - oy);

    // where bodies fell
    if (d.act2 && d.act2.deadNPCs) {
      c.fillStyle = 'rgba(120,10,30,.55)';
      d.act2.deadNPCs.forEach(function (b) {
        var bx = b.x - ox, by = b.y - oy;
        if (bx < -10 || by < -10 || bx > A.VW + 10 || by > A.VH + 10) return;
        c.fillRect(bx - 6, by - 1, 12, 3);
        c.fillRect(bx - 2, by - 4, 4, 4);
      });
    }

    // pickups
    A.pickups.forEach(function (p) {
      if (d.flags['pickup_' + p.id] || !pickupVisible(p)) return;
      var px = p.x - ox, py = p.y - oy;
      if (px < -10 || py < -10 || px > A.VW + 10 || py > A.VH + 10) return;
      var bob = Math.sin(A.time * 3 + p.x) * 1.5;
      c.fillStyle = '#ffd65e'; c.fillRect(px - 3, py - 4 + bob, 6, 6);
      c.fillStyle = '#fff6c0'; c.fillRect(px - 2, py - 3 + bob, 2, 2);
    });

    // entities sorted by depth
    var drawables = npcs.filter(function (n) { return n.active && n !== oliver; }).slice();
    drawables.push(oliver);
    drawables.sort(function (a, b) { return a.y - b.y; });
    drawables.forEach(function (e) {
      var px = e.x - ox, py = e.y - oy;
      if (px < -16 || px > A.VW + 16 || py < -24 || py > A.VH + 24) return;
      var opts = {};
      if (e === oliver) {
        opts.jump = jumping ? Math.round(Math.abs(Math.sin(jumpT / 0.42 * Math.PI)) * 9) : 0;
        opts.sit = sitting;
        opts.screenLook = screenLook;
      }
      if (e.id === 'observer') c.globalAlpha = 0.55 + Math.sin(A.time * 2) * 0.12;
      drawChar(c, px, py, PALS[e.id] || PALS.oliver, e.dir, e.bob, opts);
      c.globalAlpha = 1;
    });

    // interaction marker + nameplate
    if (nearest && state === 'play') {
      var t = nearest.ref;
      var nx = t.x - ox, ny = t.y - oy - 24;
      c.fillStyle = '#ffd65e';
      c.fillRect(nx - 2, ny - 2, 5, 5);
      c.fillStyle = '#1a1420';
      c.fillRect(nx - 1, ny, 3, 3);
    }

    // corruption effects
    if (d.stage >= 1) {
      glitchT -= 1 / 60;
      if (glitchT <= 0 && Math.random() < 0.06 + d.stage * 0.05) {
        glitchT = 0.15 + Math.random() * 0.25;
        var gy = Math.random() * A.VH;
        c.globalAlpha = 0.12 + d.stage * 0.04;
        c.fillStyle = ['#ff4d6d', '#7dffa8', '#ffd65e', '#ffffff'][(Math.random() * 4) | 0];
        c.fillRect(0, gy, A.VW, 1 + Math.random() * 4);
        c.fillStyle = '#000';
        c.fillRect(Math.random() * A.VW, gy + 2, 10 + Math.random() * 40, 1);
        c.globalAlpha = 1;
      }
      if (d.stage >= 3 && Math.random() < 0.01) {
        c.fillStyle = 'rgba(255,255,255,.06)';
        c.fillRect(0, 0, A.VW, A.VH);
      }
    }
    if (d.act2 && d.act2.active) {
      c.fillStyle = 'rgba(10,16,52,.22)';
      c.fillRect(0, 0, A.VW, A.VH);
    }

    drawLabels(ox, oy);
  }

  /* =========================================================
     LOOP
     ========================================================= */
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    A.time += dt;
    A.typeUpdate(dt);

    if (bubbleTimer > 0) { bubbleTimer -= dt; if (bubbleTimer <= 0) A.hide(A.$('bubble')); }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) A.hide(A.$('toast')); }
    if (flashTimer > 0) { flashTimer -= dt; if (flashTimer <= 0) A.$('flash').style.opacity = '0'; }

    switch (state) {
      case 'title':
        if (titleTalk && (A.Input.talkKey() || A.Input.hit('Escape'))) advanceTitleTalk();
        break;
      case 'play':
        updateOliver(dt);
        updateNPCs(dt);
        checkAwareness(dt);
        handleQuests();
        autosaveT += dt;
        if (autosaveT > 6) { autosaveT = 0; d.x = oliver.x; d.y = oliver.y; d.facing = oliver.dir; A.Save.write(); }
        if (A.Input.hit('Escape')) {
          state = 'pause'; A.show(A.$('pause'));
          updateHUD();
        }
        break;
      case 'dialogue':
        if (A.Input.talkKey() || A.Input.hit('Escape')) advanceDialogue();
        break;
      case 'terminal':
        if (A.Input.hit('Escape')) closeTerminal();
        break;
      case 'pause':
        if (A.Input.hit('Escape')) { state = 'play'; A.hide(A.$('pause')); }
        break;
      case 'map':
        if (A.Input.hit('KeyM') || A.Input.hit('Escape')) closeMap();
        break;
      case 'death':
        break;
      case 'epilogue':
        if (A.Input.talkKey() || A.Input.hit('Escape')) A.typeFinish();
        break;
      case 'burning':
        burnT += dt;
        drawBurning();
        if (A.Input.talkKey()) A.typeFinish();
        break;
      case 'trueend':
        if (A.Input.talkKey() || A.Input.hit('Escape')) A.typeFinish();
        break;
    }

    updateTouchControls();
    render();
    A.Input.endFrame();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})(window.AWR);
