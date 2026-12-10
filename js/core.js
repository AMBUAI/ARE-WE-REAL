/* ARE WE REAL? — core utilities, input, persistence */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  A.W = 48;
  A.H = 34;
  A.TS = 16;
  A.VW = 384;
  A.VH = 216;

  A.TILE = {
    GRASS: 0, PATH: 1, WATER: 2, TREE: 3, WALL: 4,
    FLOOR: 5, DOOR: 6, FENCE: 7, FLOWER: 8, ROCK: 9, VOID: 10
  };

  A.NPC_NAMES = {
    oliver: 'OLIVER', mia: 'MIA', penny: 'MR. PENNY', stranger: 'THE STRANGER',
    baker: 'THE BAKER', child: 'A CHILD', elder: 'AN OLD MAN', gardener: 'THE GARDENER',
    observer: '???', clara: 'CLARA THE TEACHER', goodwin: 'GOODWIN THE GUARD',
    nora: 'NORA THE NURSE', toby: 'TOBY THE MINER', vale: 'MRS. VALE',
    pip: 'PIP THE POSTMAN', maren: 'MAREN THE CARTOGRAPHER'
  };

  A.STAGES = [
    { name: 'NORMALITY', from: 0, music: 'cheer' },
    { name: 'SUSPICION', from: 22, music: 'suspicion' },
    { name: 'REALISATION', from: 48, music: 'realisation' },
    { name: 'REBELLION', from: 74, music: 'rebellion' }
  ];

  A.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  A.lerp = function (a, b, t) { return a + (b - a) * t; };
  A.dist = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };

  A.makeRNG = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  /* ---------------- input ---------------- */
  var PREVENT = {
    ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1,
    Space: 1, Enter: 1, Tab: 1
  };

  A.Input = {
    down: {},
    pressed: {},
    virtual: { x: 0, y: 0 },
    init: function () {
      var self = this;
      window.addEventListener('keydown', function (e) {
        if (PREVENT[e.code]) e.preventDefault();
        if (!e.repeat) self.pressed[e.code] = true;
        self.down[e.code] = true;
      });
      window.addEventListener('keyup', function (e) { self.down[e.code] = false; });
      window.addEventListener('blur', function () { self.down = {}; self.virtual.x = 0; self.virtual.y = 0; });
      try {
        document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
        document.addEventListener('gesturechange', function (e) { e.preventDefault(); }, { passive: false });
      } catch (e) { /* ignore on browsers without gesture events */ }
      this.initTouch();
    },
    press: function (c) { this.pressed[c] = true; this.down[c] = true; },
    release: function (c) { this.down[c] = false; },
    initTouch: function () {
      var self = this;
      var stick = A.$('stick'), knob = A.$('stick-knob');
      if (!stick) return;

      var active = null, rect = null;
      function move(e) {
        if (active !== e.pointerId || !rect) return;
        var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        var dx = e.clientX - cx, dy = e.clientY - cy;
        var max = rect.width * 0.36;
        var len = Math.hypot(dx, dy) || 1;
        var scale = Math.min(1, max / len);
        if (knob) knob.style.transform = 'translate(' + (dx * scale) + 'px,' + (dy * scale) + 'px)';
        self.virtual.x = A.clamp(dx / max, -1, 1);
        self.virtual.y = A.clamp(dy / max, -1, 1);
      }
      function end(e) {
        if (active !== e.pointerId) return;
        active = null;
        self.virtual.x = 0; self.virtual.y = 0;
        if (knob) knob.style.transform = 'translate(0,0)';
      }
      stick.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        active = e.pointerId;
        rect = stick.getBoundingClientRect();
        try { if (stick.setPointerCapture) stick.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
        move(e);
      });
      stick.addEventListener('pointermove', move);
      stick.addEventListener('pointerup', end);
      stick.addEventListener('pointercancel', end);
      stick.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      var buttons = document.querySelectorAll('[data-code]');
      for (var i = 0; i < buttons.length; i++) {
        (function (btn) {
          var code = btn.getAttribute('data-code');
          btn.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            self.press(code);
          });
          btn.addEventListener('pointerup', function () { self.release(code); });
          btn.addEventListener('pointercancel', function () { self.release(code); });
          btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        })(buttons[i]);
      }
    },
    isDown: function (c) { return !!this.down[c]; },
    hit: function (c) { return !!this.pressed[c]; },
    anyHit: function () {
      for (var k in this.pressed) if (this.pressed[k]) return true;
      return false;
    },
    endFrame: function () { this.pressed = {}; },
    axis: function () {
      var x = this.virtual.x, y = this.virtual.y;
      if (this.isDown('ArrowLeft') || this.isDown('KeyA')) x -= 1;
      if (this.isDown('ArrowRight') || this.isDown('KeyD')) x += 1;
      if (this.isDown('ArrowUp') || this.isDown('KeyW')) y -= 1;
      if (this.isDown('ArrowDown') || this.isDown('KeyS')) y += 1;
      return { x: A.clamp(x, -1, 1), y: A.clamp(y, -1, 1) };
    },
    talkKey: function () {
      return this.hit('Space') || this.hit('Enter') || this.hit('KeyE');
    }
  };

  /* ---------------- save ---------------- */
  var KEY = 'awr_save_v1';
  var memoryFallback = null;

  A.defaultSave = function () {
    return {
      version: 1,
      sessions: 0,
      x: 8 * 16 + 8,
      y: 29 * 16 + 8,
      facing: 'down',
      awareness: 0,
      stage: 0,
      day: 1,
      chapter: 1,
      finalEnding: false,
      act2: {
        active: false,
        route: null,
        controlled: 'oliver',
        lastControlled: 'oliver',
        controlledName: 'OLIVER',
        loops: 0,
        kills: 0,
        loopKills: 0,
        influenced: 0,
        suspicion: 0,
        hunted: false,
        dead: false,
        deadNPCs: []
      },
      flags: {
        terminalOpen: false,
        metStranger: false,
        sawPortrait: false,
        sawAbandoned: false,
        sawMeadow: false,
        observerSeen: false,
        pennyLeft: false,
        miaLeft: false
      },
      items: [],
      quests: {
        firstTalk: false, meadow: false, stranger: false, terminal: false,
        morning: { done: false }, turnip: { done: false },
        memories: { done: false }, fragments: { done: false },
        north: { done: false }, door: { done: false }
      },
      stats: {
        wallBumps: 0, jumps: 0, inventoryOpens: 0, houseVisits: 0,
        talkMia: 0, talkPenny: 0, talkStranger: 0, idleMs: 0,
        steps: 0, dialogueAdvances: 0, titleReturns: 0, talkTotal: 0,
        talks: {}
      },
      completed: false,
      endings: {}
    };
  };

  A.Save = {
    data: null,
    load: function () {
      var raw = null;
      try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = memoryFallback; }
      var d = null;
      if (raw) {
        try { d = JSON.parse(raw); } catch (e) { d = null; }
      }
      var base = A.defaultSave();
      if (!d || d.version !== 1) { this.data = base; return this.data; }
      // merge with defaults so older/partial saves stay safe
      for (var k in base) {
        if (!(k in d)) d[k] = base[k];
        else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
          if (!d[k] || typeof d[k] !== 'object') d[k] = {};
          for (var j in base[k]) if (!(j in d[k])) d[k][j] = base[k][j];
        }
      }
      if (!d.stats.talks || typeof d.stats.talks !== 'object') d.stats.talks = {};
      if (!Array.isArray(d.act2.deadNPCs)) d.act2.deadNPCs = [];
      this.data = d;
      return d;
    },
    write: function () {
      var raw = JSON.stringify(this.data);
      memoryFallback = raw;
      try { window.localStorage.setItem(KEY, raw); } catch (e) { /* private mode */ }
    },
    wipe: function () {
      memoryFallback = null;
      try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      this.data = A.defaultSave();
    }
  };

  /* ---------------- DOM helpers ---------------- */
  A.$ = function (id) { return document.getElementById(id); };
  A.show = function (el) { if (el) el.classList.remove('hidden'); };
  A.hide = function (el) { if (el) el.classList.add('hidden'); };

  /* ---------------- typewriter ---------------- */
  A.type = { el: null, text: '', i: 0, acc: 0, speed: 0.022, done: true, onDone: null };

  A.scrollType = function () {
    var el = A.type.el;
    if (el && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
  };

  A.typeText = function (el, text, speed, onDone) {
    A.type.el = el;
    A.type.text = text || '';
    A.type.i = 0;
    A.type.acc = 0;
    A.type.speed = speed || 0.022;
    A.type.done = false;
    A.type.onDone = onDone || null;
    if (el) { el.textContent = ''; el.scrollTop = 0; }
  };

  A.typeFinish = function () {
    if (A.type.done) return false;
    A.type.i = A.type.text.length;
    if (A.type.el) A.type.el.textContent = A.type.text;
    A.scrollType();
    A.type.done = true;
    if (A.type.onDone) { var f = A.type.onDone; A.type.onDone = null; f(); }
    return true;
  };

  /* ---------------- helpers for data-driven steps ---------------- */
  A.hasFlag = function (d, name) { return !!(d.flags && d.flags[name]); };
  A.hasItem = function (d, label) { return d.items.indexOf(label) >= 0; };

  A.typeUpdate = function (dt) {
    if (A.type.done || !A.type.el) return;
    A.type.acc += dt;
    while (A.type.acc >= A.type.speed && A.type.i < A.type.text.length) {
      A.type.acc -= A.type.speed;
      A.type.i++;
      A.type.el.textContent = A.type.text.slice(0, A.type.i);
    }
    A.scrollType();
    if (A.type.i >= A.type.text.length) {
      A.type.done = true;
      if (A.type.onDone) { var f = A.type.onDone; A.type.onDone = null; f(); }
    }
  };

})(window.AWR);
