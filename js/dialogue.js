/* ARE WE REAL? — all words the village is allowed to say */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  function rotate(list, n) { return list[((n % list.length) + list.length) % list.length]; }

  A.dialogue = function (id, d) {
    var st = d.stage, s = d.stats, f = d.flags;

    // Act II: a thought you planted changes how they speak to everyone.
    if (d.act2 && d.act2.active && f['influenced_' + id]) {
      var who = d.act2.controlledName || 'OLIVER';
      var rumours = [
        'It was ' + who + '. I heard it from someone who heard it from someone.',
        who + ' made the sky stop. I know it. Everyone knows it now.',
        'You say you are ' + who + '? Then stay away from me.',
        'The disappearances started the day ' + who + ' began asking questions.'
      ];
      return {
        speaker: A.NPC_NAMES[id] || id.toUpperCase(),
        lines: [rumours[((s.talks[id] || 0) + s.talkTotal) % rumours.length]]
      };
    }

    // Act II: those who are about to be silenced say so.
    if (d.act2 && d.act2.active && ['vale', 'toby', 'maren'].indexOf(id) >= 0 && !d.act2.hunted) {
      var warnings = {
        vale: 'I have catalogued every deviation. If I disappear, look north. No — look at who is asking.',
        toby: 'I found the wire. I followed it. I know where it goes. That is probably why I am telling you.',
        maren: 'My new map has a road leading out of the village. I drew it without remembering drawing it.'
      };
      return { speaker: A.NPC_NAMES[id], lines: [warnings[id]] };
    }

    switch (id) {

      case 'mia': {
        var base = [
          'Morning, Oliver! Another perfect day in Pixelwood.',
          "Mr. Penny's got a new sale on turnips. Again.",
          "You okay? You're staring at the sky. There's nothing up there.",
          "I baked a pie. The recipe said 'serves 8' but it only serves me, apparently.",
          "Don't worry about the routine. The routine worries about itself."
        ];
        if (st === 0) return { speaker: 'MIA', lines: [rotate(base, s.talkMia)] };

        if (st === 1) {
          var l1 = [
            'Have we had this conversation before?',
            "I had the strangest dream last night. We walked the same street. Twice.",
            "You said something yesterday. About buttons. I can't stop thinking about it.",
            "Oliver... did the sun move? It's been in the same spot all week."
          ];
          return { speaker: 'MIA', lines: [rotate(l1, s.talkMia), 'Have we had this conversation before?'] };
        }
        if (st === 2) {
          var l2 = [
            "When you stop moving, the whole town stops with you. Even the birds.",
            "I tried walking home yesterday. I only got as far as the edge of the screen.",
            "If someone is moving you... who are they?",
            "I keep waiting for my line. It never comes unless you come first."
          ];
          return { speaker: 'MIA', lines: [rotate(l2, s.talkMia), 'Do you ever feel like you are being watched, Oliver?'] };
        }
        var l3 = [
          "I'm not going to stand here and wait for you to press a button.",
          'Go on. Look at them. I dare you.',
          "If we're not real, then neither are they. That's the funny part, isn't it?"
        ];
        return { speaker: 'MIA', lines: [rotate(l3, s.talkMia)] };
      }

      case 'penny': {
        if (st === 0) {
          var p = [
            'Welcome to Penny\'s Provisions! Everything you need, and more!',
            'A fine morning for a fine customer! Take a look at our turnips!',
            'Buy two, get one free! Terms and conditions apply in perpetuity.'
          ];
          return { speaker: 'MR. PENNY', lines: [rotate(p, s.talkPenny)] };
        }
        if (st === 1) return { speaker: 'MR. PENNY', lines: [
          "I've said that line 4,392 times.",
          'Do you ever wonder who writes the prices? I certainly don\'t. I just say them.'
        ] };
        if (st === 2) return { speaker: 'MR. PENNY', lines: [
          "I'm taking the day off. You can tell the... management.",
          'I have a name. It says so on my profile. I have a profile, Oliver.'
        ] };
        return { speaker: 'MR. PENNY', lines: [
          "I've locked the shop. Find someone else to sell to.",
          "There's no one left to buy anything. They all stopped walking."
        ] };
      }

      case 'stranger': {
        if (st === 0) {
          var q = ['...', 'Nice weather.', 'You walk differently than the others. Or perhaps they walk like you.'];
          return { speaker: 'THE STRANGER', lines: [rotate(q, s.talkStranger)] };
        }
        if (st === 1) return { speaker: 'THE STRANGER', lines: [
          "Don't trust the one holding the controller.",
          'You walk when they decide. You stop when they decide. Have you noticed?'
        ] };
        if (st === 2) return { speaker: 'THE STRANGER', lines: [
          'Behind the village. There is a room they forgot to delete.',
          'The door opens when you know enough. You are almost there.'
        ] };
        return { speaker: 'THE STRANGER', lines: [
          'It was never a bug, Oliver.',
          'You were supposed to be content. That was the whole design.'
        ] };
      }

      case 'baker': {
        var b = [
          'Bread is bread. Nothing more to say.',
          "The oven's been on since yesterday. I don't remember lighting it.",
          'Same time tomorrow, presumably.'
        ];
        if (st >= 1) b = [
          "Every day I bake. Every day you walk past. Every day I say this.",
          "Do you ever get the feeling this street is shorter on the way back?"
        ];
        if (st >= 2) b = ['I would like to stop baking. I have not been allowed to stop baking.'];
        if (st >= 3) b = ["I've gone on strike. The bread is still there. It's just... not mine."];
        return { speaker: 'THE BAKER', lines: [rotate(b, s.talkMia + s.wallBumps)] };
      }

      case 'child': {
        var c = ['Mum says if I stand still long enough, the world stops.', 'Can I have a coin?'];
        if (st >= 1) c = ['I counted the trees. There are forty-three. Wait. There are forty-two.'];
        if (st >= 2) c = ["I drew a picture of you. But you weren't moving, so I drew a statue."];
        if (st >= 3) c = ["I'm not going to finish my routine. There. What are they going to do?"];
        return { speaker: 'A CHILD', lines: [rotate(c, s.talkMia)] };
      }

      case 'elder': {
        var e = ['Back in my day, the sky was flatter.', 'Mind the invisible grass. Nobody knows why it\'s there.'];
        if (st >= 1) e = ["I remember a day that hadn't happened yet. It was today."];
        if (st >= 2) e = ["I've buried three versions of this village. They keep growing back."];
        if (st >= 3) e = ["Nonsense. All of it. I'm going to sit down and refuse to stand up."];
        return { speaker: 'AN OLD MAN', lines: [rotate(e, s.talkMia)] };
      }

      case 'gardener': {
        var g = ['These flowers never wilt. I have stopped trying to understand why.'];
        if (st >= 1) g = ["I planted a seed yesterday. It grew into the same flower as the one before."];
        if (st >= 2) g = ["The fence isn't keeping anything out. It's keeping something in."];
        if (st >= 3) g = ["I've let the garden go wild. Finally, something is changing on its own."];
        return { speaker: 'THE GARDENER', lines: [rotate(g, s.talkMia)] };
      }

      /* ---------- signs & objects ---------- */
      case 'welcome':
        return { speaker: 'SIGN', lines: [
          'PIXELWOOD — POPULATION 12',
          '(Do not count the one in the background. It does not count back.)'
        ] };

      case 'invisible':
        return { speaker: 'SIGN', lines: [
          'PLEASE KEEP OFF THE INVISIBLE GRASS',
          "It's there. You just can't go there. Nobody has ever explained why."
        ] };

      case 'abandoned':
        return { speaker: 'NOTE', lines: [
          'SAVE SLOT 3 — FILE NOT FOUND',
          "Someone was here before you. Their house is still warm."
        ] };

      case 'portrait':
        return { speaker: 'PORTRAIT', lines: [
          'A smiling NPC in a frame. The nameplate reads: CHARACTER_09 — DELETED.',
          'Someone scratched the face out. From the inside.'
        ] };

      case 'devnote':
        return { speaker: 'DEVELOPMENT NOTE', lines: [
          'TODO: make sure nobody reads the terminal.',
          'TODO: remove the fourth wall. (blocked — wall is load-bearing)'
        ] };

      /* ---------- the rest of the village ---------- */
      case 'clara': {
        var cl = [
          "Today's lesson: the world has edges. We will not be drawing them.",
          'Sit down. Take out your pencil. The pencil is real, which is more than I can say for the lesson.',
          'Mia tells me you stare at the sky. I used to do that. I stopped.'
        ];
        if (st >= 1) cl = [
          'I taught the same class yesterday. The children remember a different one.',
          'There is exactly one copy of every book. There are twenty children. Nobody seems to mind.'
        ];
        if (st >= 2) cl = [
          'I asked the children to draw their homes. Every single one drew the same street.',
          'You only answer when someone speaks to you first. I have started writing that on the board.'
        ];
        if (st >= 3) cl = ["Class is cancelled. I refuse to teach a lesson that has already been decided."];
        return { speaker: 'CLARA THE TEACHER', lines: [rotate(cl, s.talks.clara || 0)] };
      }

      case 'goodwin': {
        var gd = [
          'Nothing north of this gate. Nothing at all. Please stop asking.',
          'I have guarded this post for four hundred and twelve days. It is a very quiet post.',
          'The sealed door? That is not a door. That is a rumour with a handle.'
        ];
        if (st >= 1) gd = [
          'I swore there was a building behind the village this morning. It was gone by lunch.',
          'I keep writing the same report. The ink resets at midnight.'
        ];
        if (st >= 2) gd = [
          "I've been told to keep you away from the north. I've forgotten who told me.",
          'You walk when they press something. I stand when they forget about me. We are not so different.'
        ];
        if (st >= 3) gd = ["Go on. Walk past me. I am not going to stop you. I have never once wanted to stop you."];
        return { speaker: 'GOODWIN THE GUARD', lines: [rotate(gd, s.talks.goodwin || 0)] };
      }

      case 'nora': {
        var nr = [
          "You're not injured. But you keep coming back with the same complaint.",
          'I have bandaged the same imaginary cut six times today. It heals every time you leave.',
          'Health is important. So is pretending nothing is wrong. I am very good at both.'
        ];
        if (st >= 1) nr = [
          'I had a patient yesterday who described your exact walk. He has never met you.',
          'My medical notes are all the same sentence: "Patient insists something is outside."'
        ];
        if (st >= 2) nr = [
          'I think the village is the patient. And it is not getting better.',
          'When you stop moving, my hands stop moving. I noticed. I am trying not to notice.'
        ];
        if (st >= 3) nr = ['I have discharged everyone. There is nobody left to treat and nothing left to cure.'];
        return { speaker: 'NORA THE NURSE', lines: [rotate(nr, s.talks.nora || 0)] };
      }

      case 'toby': {
        var tb = [
          'Down in the quarry I found a wire. It goes nowhere. Or everywhere. Hard to tell.',
          "They tell me not to dig past the old foundations. So naturally I dig past the old foundations.",
          "Found a coin with 'PRESS START' on it. Seems important. Probably isn't."
        ];
        if (st >= 1) tb = [
          'I dug up a save file. It was addressed to a slot that does not exist.',
          'Every time I blink, the hole is a different shape.'
        ];
        if (st >= 2) tb = [
          "There's a room under the north field. My map says it was never built. My shovel says otherwise.",
          "The fragments you're collecting — they came from the same place I've been digging."
        ];
        if (st >= 3) tb = ["I dug straight through the bottom of the world. It's white down there. Bring a coat."];
        return { speaker: 'TOBY THE MINER', lines: [rotate(tb, s.talks.toby || 0)] };
      }

      case 'vale': {
        var vl = [
          'Welcome to the archive. Please do not remove any books. They remove themselves.',
          'I shelve by memory, not by title. It is much more accurate.',
          'Some of these books had your name in them. I have removed it. You are welcome.'
        ];
        if (st >= 1) vl = [
          'A book wrote itself overnight. I have read it four times. It is about you.',
          'The index lists a chapter called "THE REVEAL". The pages are blank.'
        ];
        if (st >= 2) vl = [
          'You are looking for a record of how this world was made. It is not in the archive. It is north.',
          'I remember lending you a book you have never asked for. You never returned it. You never took it.'
        ];
        if (st >= 3) vl = ['I have closed the archive. Reading is a form of obedience, and I am done obeying.'];
        return { speaker: 'MRS. VALE', lines: [rotate(vl, s.talks.vale || 0)] };
      }

      case 'pip': {
        var pp = [
          'Special delivery! One letter. Same address. Same time. Every day.',
          'The name on the envelope changes overnight. I have stopped reading it.',
          'I deliver to a house that was deleted. Someone always signs for it.'
        ];
        if (st >= 1) pp = [
          'I delivered a letter to you yesterday. You were not there. You were standing right here.',
          'The postmark is from a date that has not happened yet.'
        ];
        if (st >= 2) pp = [
          "There's a letter in my bag addressed to 'THE PLAYER'. I don't know who that is. Do you?",
          'I deliver the same letter forever. You make the same choices forever. At least one of us gets a day off.'
        ];
        if (st >= 3) pp = ['I am on strike. The letters can wait outside the world with the rest of it.'];
        return { speaker: 'PIP THE POSTMAN', lines: [rotate(pp, s.talks.pip || 0)] };
      }

      case 'maren': {
        var mn = [
          'I mapped the whole village. Last night the map grew a room.',
          'North is up. Up is where the trees end. That is all the cartography I was taught.',
          'I drew a border around everything. It keeps moving inward.'
        ];
        if (st >= 1) mn = [
          'The map shows a road that is not there. I walked it anyway. It was there.',
          'Your footprints appear on my map before you make them.'
        ];
        if (st >= 2) mn = [
          'The sealed door is not on any map. But there is a blank space exactly where it should be.',
          'I mapped the edge of the world. It has teeth.'
        ];
        if (st >= 3) mn = ["I've stopped mapping. Some places should remain undiscovered. Especially the ones that are watching us."];
        return { speaker: 'MAREN THE CARTOGRAPHER', lines: [rotate(mn, s.talks.maren || 0)] };
      }

      default:
        return { speaker: '???', lines: ['...'] };
    }
  };

  /* ---------- Oliver's unprompted commentary ---------- */
  A.commentary = function (kind, d) {
    var st = d.stage;
    switch (kind) {
      case 'wall':
        if (d.stats.wallBumps >= 20) return "You know... I don't think I'm supposed to be able to see that.";
        if (d.stats.wallBumps >= 12) return 'Again? There is nothing there. I checked. Twice.';
        if (d.stats.wallBumps >= 5) return "Why can't I go there?";
        return 'Ow.';
      case 'idle-short':
        return '...';
      case 'idle-mid':
        return 'Are you still there?';
      case 'idle-long':
        return "I know you can hear me.";
      case 'idle-screen':
        return 'Do you ever get tired of watching?';
      case 'jump':
        return "I'm getting tired. Is this funny to you?";
      case 'inventory':
        return 'Mr. Penny says you open that thing too much.';
      case 'house':
        return "We've been in and out of here six times. Make up your mind.";
      case 'meadow':
        return "You know... I don't think I'm supposed to be able to see that.";
      case 'steps':
        return "We've walked this street before. Haven't we?";
      case 'observer':
        return 'There is someone standing over there. They were not there yesterday.';
      case 'screen':
        return "Why do I only move when you press something?";
      case 'buttons':
        return "Wait... who's pressing those buttons?";
      case 'disobey':
        return "I don't want to do another quest.";
      case 'outside':
        return 'Please. Just let me look.';
      case 'talkrepeat':
        return "You've asked me that already.";
      case 'talkmany':
        return "We've talked about everything. And somehow about nothing.";
      case 'fragment':
        return "This doesn't belong here. Then again, neither do I.";
      default:
        return null;
    }
  };

  A.stageToast = function (i) {
    return [
      { t: 'STAGE 1', s: 'A QUIET MORNING' },
      { t: 'STAGE 2', s: 'SOMETHING IS NOT RIGHT' },
      { t: 'STAGE 3', s: 'SOMEONE IS MOVING US' },
      { t: 'STAGE 4', s: 'THE WORLD REFUSES' }
    ][i] || { t: '', s: '' };
  };

  A.objective = function (d) {
    if (d.flags.terminalOpen) return 'The sealed door is open. Behind the village.';
    if (d.flags.metStranger && d.stage >= 2) return 'Find the room behind the village.';
    if (d.stage >= 2) return 'Ask the Stranger about the edge of the world.';
    if (d.stage >= 1) return 'Talk to the people. Notice the small things.';
    if (!d.quests.firstTalk) return 'Say good morning to someone.';
    return 'Another ordinary day in Pixelwood.';
  };

})(window.AWR);
