/* ARE WE REAL? — procedural, original audio (no external assets) */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  var ctx = null, master = null, musicBus = null, sfxBus = null;
  var timer = null, step = 0, nextTime = 0, mood = 'cheer', enabled = true;
  var noiseBuf = null;

  function freq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // step patterns: semitone offsets from root, null = rest
  var MOODS = {
    cheer: {
      bpm: 132, root: 60, type: 'square', vol: 0.055, cutoff: 2600,
      lead: [0, 4, 7, 12, 7, 4, 0, 4, 7, 12, 16, 12, 7, 4, 2, 4],
      bass: [0, null, 0, null, -5, null, -5, null, -3, null, -3, null, -5, null, -7, null]
    },
    suspicion: {
      bpm: 94, root: 57, type: 'triangle', vol: 0.07, cutoff: 1500,
      lead: [0, null, 3, null, 7, null, 6, null, 0, null, 3, null, 10, null, 7, null],
      bass: [0, null, null, null, -2, null, null, null, -5, null, null, null, -4, null, null, null]
    },
    realisation: {
      bpm: 66, root: 53, type: 'sine', vol: 0.085, cutoff: 1100,
      lead: [0, null, null, 7, null, null, 12, null, null, 6, null, null, 11, null, null, null],
      bass: [0, null, null, null, null, null, null, null, -1, null, null, null, null, null, null, null]
    },
    rebellion: {
      bpm: 82, root: 50, type: 'sawtooth', vol: 0.05, cutoff: 700,
      lead: [0, 0, null, 6, null, 0, null, 1, 0, null, 6, null, 8, null, 0, null],
      bass: [0, null, 0, null, 1, null, 0, null, -2, null, -2, null, 0, null, 6, null]
    }
  };

  function makeNoise() {
    var len = Math.floor(ctx.sampleRate * 0.6);
    var b = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function tone(f, t, dur, type, vol, cutoff, bus) {
    if (!ctx || !enabled) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff || 4000;
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(bus || musicBus);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(t, dur, vol, cutoff) {
    if (!ctx || !enabled || !noiseBuf) return;
    var s = ctx.createBufferSource();
    var g = ctx.createGain();
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = cutoff || 1200;
    bp.Q.value = 0.8;
    s.buffer = noiseBuf;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(musicBus);
    s.start(t); s.stop(t + dur);
  }

  function scheduleStep(t) {
    var m = MOODS[mood];
    var s = step % 16;
    var sd = (60 / m.bpm) / 2;
    var lead = m.lead[s];
    var bass = m.bass[s];

    if (lead !== null && lead !== undefined) {
      var extra = (mood === 'suspicion' && s % 4 === 2) ? 0.6 : 0;
      tone(freq(m.root + lead + 12), t, sd * 0.85, m.type, m.vol + extra, m.cutoff);
      if (mood === 'realisation') tone(freq(m.root + lead + 12) * 1.004, t + 0.02, sd * 2.4, 'sine', 0.018, 900);
    }
    if (bass !== null && bass !== undefined) {
      tone(freq(m.root + bass - 12), t, sd * 1.4, mood === 'rebellion' ? 'sawtooth' : 'triangle', m.vol * 0.85, m.cutoff * 0.55);
    }
    if (mood === 'rebellion' && s % 8 === 0) noise(t, 0.18, 0.03, 300);
    if (mood === 'realisation' && s === 4) noise(t, 0.5, 0.012, 2200);
    step++;
  }

  function scheduler() {
    if (!ctx || ctx.state !== 'running') return;
    var ahead = 0.22;
    while (nextTime < ctx.currentTime + ahead) {
      scheduleStep(nextTime);
      nextTime += (60 / MOODS[mood].bpm) / 2;
    }
  }

  A.Audio = {
    init: function () {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        return;
      }
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.9; musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
        noiseBuf = makeNoise();
        nextTime = ctx.currentTime + 0.08;
        timer = setInterval(scheduler, 55);
      } catch (e) { ctx = null; }
    },
    setMood: function (name) {
      if (!MOODS[name] || mood === name) return;
      mood = name;
      step = 0;
      if (ctx) nextTime = ctx.currentTime + 0.06;
    },
    stopMusic: function () {
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    },
    startMusic: function () {
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.2);
    },
    toggle: function () {
      enabled = !enabled;
      if (master && ctx) master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.05);
      return enabled;
    },
    isEnabled: function () { return enabled; },

    sfx: function (name) {
      if (!ctx || !enabled) return;
      var t = ctx.currentTime + 0.005;
      switch (name) {
        case 'blip':
          tone(880, t, 0.07, 'square', 0.09, 4000, sfxBus); break;
        case 'talk':
          tone(620, t, 0.045, 'square', 0.05, 3000, sfxBus);
          tone(780, t + 0.05, 0.045, 'square', 0.045, 3000, sfxBus); break;
        case 'jump':
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'square'; o.frequency.setValueAtTime(300, t);
          o.frequency.exponentialRampToValueAtTime(720, t + 0.14);
          g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.18); break;
        case 'step':
          noise(t, 0.035, 0.014, 900); break;
        case 'door':
          tone(240, t, 0.1, 'triangle', 0.09, 1200, sfxBus);
          tone(180, t + 0.09, 0.14, 'triangle', 0.07, 900, sfxBus); break;
        case 'pickup':
          tone(740, t, 0.08, 'square', 0.07, 4000, sfxBus);
          tone(1100, t + 0.07, 0.12, 'square', 0.06, 4000, sfxBus); break;
        case 'glitch':
          noise(t, 0.22, 0.11, 2400);
          tone(90, t, 0.25, 'sawtooth', 0.06, 500, sfxBus); break;
        case 'stage':
          tone(220, t, 0.5, 'sine', 0.08, 1600, sfxBus);
          tone(330, t + 0.08, 0.6, 'sine', 0.06, 1600, sfxBus);
          noise(t, 0.4, 0.05, 1800); break;
        case 'ending':
          [0, 4, 7, 12].forEach(function (n, i) {
            tone(freq(60 + n), t + i * 0.12, 1.6, 'triangle', 0.07, 2200, sfxBus);
          });
          break;
        case 'error':
          tone(160, t, 0.16, 'square', 0.09, 900, sfxBus);
          tone(120, t + 0.16, 0.22, 'square', 0.08, 700, sfxBus); break;
      }
    }
  };

})(window.AWR);
