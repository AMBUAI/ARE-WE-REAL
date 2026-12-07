/* ARE WE REAL? — chapter quests and the journal */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  /* Each quest unlocks when every id in `requires` is complete.
     A step is satisfied by either a flag, a saved-stat test, or both. */
  A.QUESTS = [
    {
      id: 'morning', chapter: 1, title: 'A GOOD MORNING',
      hint: 'Greet three neighbours in Pixelwood.',
      requires: [],
      steps: [
        { label: 'Say hello to Mia', flag: 'talk_mia' },
        { label: 'Visit Mr. Penny', flag: 'talk_penny' },
        { label: 'Greet the Baker', flag: 'talk_baker' }
      ],
      reward: { awareness: 4, line: 'Mia: "You were gone a while. I almost started worrying."' }
    },
    {
      id: 'turnip', chapter: 1, title: 'THE MISSING TURNIP',
      hint: 'Mr. Penny misplaced his prize turnip. It is somewhere in the garden.',
      requires: ['morning'],
      steps: [
        { label: 'Find the turnip in the walled garden', flag: 'pickup_turnip' },
        { label: 'Return it to Mr. Penny', flag: 'turnip_returned' }
      ],
      reward: { awareness: 5, item: "Penny's Discount Coupon" }
    },
    {
      id: 'memories', chapter: 2, title: 'BORROWED MEMORIES',
      hint: 'Mia keeps remembering things. The librarian keeps books that do the same.',
      requires: ['turnip'],
      steps: [
        { label: 'Talk to Mia three times', test: function (d) { return d.stats.talkMia >= 3; } },
        { label: 'Speak to Mrs. Vale at the archive', flag: 'talk_vale' }
      ],
      reward: { awareness: 6, line: 'Mrs. Vale: "Some of these books had your name in them. I have removed it."' }
    },
    {
      id: 'fragments', chapter: 2, title: 'PIECES OF THE BUILD',
      hint: 'Three glitch fragments are hidden in places the routine never visits.',
      requires: ['memories'],
      steps: [
        { label: 'Fragment #1 — your own house', flag: 'pickup_frag1' },
        { label: 'Fragment #2 — the abandoned house', flag: 'pickup_frag2' },
        { label: 'Fragment #3 — the overgrown garden', flag: 'pickup_frag3' }
      ],
      reward: { awareness: 6, line: 'The fragments hum. They sound almost like a loading screen.' }
    },
    {
      id: 'north', chapter: 3, title: 'NORTH OF NOWHERE',
      hint: 'The guard knows about the sealed door. So does the Stranger. Ask both.',
      requires: ['fragments'],
      steps: [
        { label: 'Question the gate guard', flag: 'talk_goodwin' },
        { label: 'Ask the Stranger what the fragments mean', flag: 'stranger_hint' }
      ],
      reward: { awareness: 5, line: 'Somewhere behind the village, a door unlocked itself.' }
    },
    {
      id: 'door', chapter: 3, title: 'THE ROOM THEY FORGOT',
      hint: 'Go north, through the sealed door, and read what is inside.',
      requires: ['north'],
      steps: [
        { label: 'Enter the development room', flag: 'terminalSeen' }
      ],
      reward: { awareness: 0 }
    }
  ];

  function stateOf(d, q) {
    if (!d.quests[q.id]) d.quests[q.id] = { done: false };
    return d.quests[q.id];
  }

  A.Quest = {
    byId: function (id) {
      for (var i = 0; i < A.QUESTS.length; i++) if (A.QUESTS[i].id === id) return A.QUESTS[i];
      return null;
    },
    done: function (d, id) {
      var q = this.byId(id);
      return !!(q && d.quests[id] && d.quests[id].done);
    },
    unlocked: function (d, q) {
      return q.requires.every(function (id) { return A.Quest.done(d, id); });
    },
    stepDone: function (d, step) {
      if (step.flag && d.flags[step.flag]) return true;
      if (step.test && step.test(d)) return true;
      return false;
    },
    progress: function (d, q) {
      var n = 0;
      q.steps.forEach(function (s) { if (A.Quest.stepDone(d, s)) n++; });
      return { n: n, total: q.steps.length };
    },
    active: function (d) {
      var out = [];
      A.QUESTS.forEach(function (q) {
        if (!A.Quest.done(d, q.id) && A.Quest.unlocked(d, q)) out.push(q);
      });
      return out;
    },
    current: function (d) {
      var a = this.active(d);
      return a.length ? a[0] : null;
    },
    objective: function (d) {
      var q = this.current(d);
      if (q) return q.hint;
      if (this.done(d, 'door')) return 'The truth is in the terminal. Go back if you wish.';
      return 'Another ordinary day in Pixelwood.';
    },
    /* Marks complete quests and returns them for the engine to reward. */
    update: function (d) {
      var finished = [];
      A.QUESTS.forEach(function (q) {
        if (A.Quest.done(d, q.id) || !A.Quest.unlocked(d, q)) return;
        var p = A.Quest.progress(d, q);
        if (p.n >= p.total) {
          stateOf(d, q).done = true;
          finished.push(q);
        }
      });
      return finished;
    },
    log: function (d) {
      var lines = [];
      A.QUESTS.forEach(function (q) {
        if (!A.Quest.unlocked(d, q)) return;
        var done = A.Quest.done(d, q.id);
        var p = A.Quest.progress(d, q);
        lines.push({
          title: q.title,
          chapter: q.chapter,
          done: done,
          active: !done,
          progress: p.n + '/' + p.total,
          steps: q.steps.map(function (s) {
            return { label: s.label, done: A.Quest.stepDone(d, s) };
          })
        });
      });
      return lines;
    }
  };

})(window.AWR);
