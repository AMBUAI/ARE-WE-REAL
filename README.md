# ARE WE REAL?

> "You were supposed to be playing us. Not talking to us."

**Developed by PRAKALP STUDIOS**

A playable browser prototype of the fourth-wall-breaking 2D adventure. Open `index.html` in any modern browser — no build step, no dependencies, no external assets.

## Controls

| Action | Keys |
| --- | --- |
| Move | Arrow keys / WASD |
| Talk / advance dialogue | Space / Enter / E |
| Jump | Z / X |
| Inventory | I |
| Journal | J |
| Map | M |
| Pause | Esc |

**After the green screen (Act II):**

| Action | Keys |
| --- | --- |
| Possess nearby villager | P |
| Silence nearby villager | K |
| Plant a thought (frame your current body) | U |

Sound starts on the first click (browser autoplay rules). The title screen has a mute toggle.

## Mobile / landscape mode

The game is built for **landscape phones**. The title screen is a compact dashboard showing the current playthrough, awareness stage, active story quest, and loop count, plus a **⛶ FULLSCREEN** button that fills the display (and turns into **EXIT FULLSCREEN** while active). If you open it in portrait on a phone, a rotate prompt covers the screen; starting the game also requests landscape orientation where the browser allows it.

During play, touch controls appear automatically:

- **Left:** a drag joystick for movement.
- **Right:** a large **ACTION** button that talks, advances dialogue and final monologues.
- **Right cluster:** JUMP, BAG, JOURNAL, MAP and PAUSE.
- **Act II only:** POSSESS, SILENCE and THOUGHT buttons appear on the right.

Every panel has a big tappable **✕** in its top corner — inventory, journal, map, controls, terminal, pause and dialogue all close with a tap, so no M/J/Esc keyboard shortcut is needed. The bag keeps its items in a vertical list that scrolls silently inside the frame, even when it is full. All touch targets were enlarged for fingers (joystick and ACTION ~63px, panel X 43–48px, action buttons 36px tall).

Keyboard controls still work alongside the touch controls. The long epilogues, death screens, pond monologue and final statements use larger text, stay inside the frame, and scroll silently — the scrollbar is hidden, but you can still swipe/drag or use the ACTION button to advance the typewriter.

## What's in it

### 15 characters

Oliver, Mia, Mr. Penny, the Stranger, the Baker, a Child, an Old Man, the Gardener, the secret Observer — plus seven new villagers: **Clara the Teacher**, **Goodwin the Guard**, **Nora the Nurse**, **Toby the Miner**, **Mrs. Vale the Librarian**, **Pip the Postman**, and **Maren the Cartographer**. Each has a daily route, a distinct personality, and dialogue that changes across all four stages.

### Six quests across three chapters

| Chapter | Quest | What happens |
| --- | --- | --- |
| 1 | A GOOD MORNING | Greet Mia, Mr. Penny and the Baker. |
| 1 | THE MISSING TURNIP | Find the turnip in the walled garden, return it to Penny. |
| 2 | BORROWED MEMORIES | Talk to Mia three times, then speak to Mrs. Vale. |
| 2 | PIECES OF THE BUILD | Recover three glitch fragments hidden in your house, the abandoned house, and the garden. |
| 3 | NORTH OF NOWHERE | Question the guard, then ask the Stranger what the fragments mean. **This unlocks the sealed door.** |
| 3 | THE ROOM THEY FORGOT | Enter the development room and read Oliver's profile. |

Press **J** for the journal. It shows every unlocked quest, each step, and progress. Completing quests advances the day and announces a new chapter. The objective in the top-left follows the active quest.

### Named places & map

Place names and character nameplates are drawn on a separate, high-resolution text layer that resizes with the window, so they stay sharp while the pixel-art world underneath remains deliberately pixelated.

Every location now has a name painted directly into the world: **YOUR HOUSE**, **THE TERMINAL**, **THE POND**, **FOREST ENTRY**, **MAIN STREET**, **CENTRAL AVENUE**, **WALLED GARDEN**, **THE FOUNTAIN**, **PENNY'S SHOP**, **MIA'S HOUSE**, **ABANDONED HOUSE**, **THE ARCHIVE**, **THE CLINIC**, **THE QUARRY**, **NORTH GATE**, **WORLD EDGE** and more. Hidden names such as **THE MEADOW** and **THE WHITE** only appear once discovered (or reached at a high enough awareness stage). The terminal is labelled **THE TERMINAL [SEALED]** until the quest chain unlocks it.

Press **M** for a full Pixelwood map with all place names and a live `◆ YOU` marker. The map footer always tells you where to go next — *"THE TERMINAL IS NORTH, UP CENTRAL AVENUE."* A visible gap in the western trees marks the **FOREST ENTRY**.

### Longer build-up

The terminal is no longer gated by a single conversation. Reaching it requires:

1. two chapter-one quests,
2. Mia's repeated memories plus the librarian,
3. all three fragments (each only becomes visible after the right quest),
4. awareness stage 2,
5. the guard's hint **and** the Stranger's hint,
6. the resulting "north" quest completion.

Along the way, observing you pays off: wall bumps, jump spam, inventory spam, repeated house visits, repeated questions to the same NPC, forgotten errands, the deleted portrait, the abandoned save slot, and the secret observer all push Oliver closer to the truth.

### Four awareness stages

Thresholds at 0 / 22 / 48 / 74. Each stage changes the music, dialogue, NPC behaviour, HUD text, and world corruption. In stage 4 Oliver sometimes refuses movement and the terminal's first option is removed.

### Memory & persistence

`localStorage` key `awr_save_v1` stores conversation counts, stats, flags, quest state, fragments, items, position, awareness, chapter, session count, and unlocked endings. **ERASE MEMORY** on the title screen wipes it.

### Terminal & endings

All four endings: THE HAPPY ENDING, OUTSIDE, RESET, THE FOURTH WALL. Choosing an ending does **not** end the game — it drops you into **Act II: The Control**.

### Act II: The Control (midnight)

After the green screen you wake up in a night-time Pixelwood and can **possess other villagers (P)**, **silence them (K)**, and **plant thoughts (U)** to frame whoever you are currently controlling. Three villagers — Mrs. Vale, Toby, and Maren — know too much and must be silenced. The more you act, the more suspicion rises; once all three are gone (or the town gets suspicious enough) the villagers hunt the body you inhabit.

In **loop 1** you may silence as many as you like until the three witnesses are gone. In **loops 2 and 3 there is a hard limit of one kill per loop** — after that single silencing the town starts hunting immediately and further attempts are refused. The HUD objective shows `SILENCE ONE VOICE (0/1)` and then tells you your one life is spent.

When the town kills the body you are controlling, the game does **not** just cut back to a bare title screen. It plays a proper **EPILOGUE**: the character you last chose returns, laughs, and delivers the full final monologue beside a portrait, along with a tally of bodies worn, voices silenced, thoughts planted and loops survived. It ends on *"I ask myself. You ask yourself. ARE YOU REAL?"*

From the epilogue you can **WAKE UP AGAIN** (start the next loop immediately) or **RETURN TO TITLE**, where the same character remains on the title screen beneath a pulsing **THE END? • ARE YOU REAL?** banner and a persistent question in the footer. The HUD shows the current **LOOP 1 / 3**, **2 / 3** or **3 / 3**, and the death screen tells you how many lives remain.

### Loops 1–2: the epilogue

The first two deaths play the EPILOGUE described above — a pause between loops where the chosen character reminds you that he knew this was a simulation all along.

### Loop 3: the pond and the true ending

The third death does **not** loop. It triggers a dedicated finale:

1. **THE POND** — an animated pixel scene at the village pond, where the body you wore has been tied to a tree and the tree is burning while sparks drift over the water. A crisp DOM label marks the location.
2. **The one holding the match laughs** and explains that this is what *he* is doing to all of you — the one controlling everyone. Nobody can get away from him. He is above you all and doesn't even know it yet; there is always someone above someone. He will not believe it, and neither would you. The laugh breaks off into a scream.
3. **THE LAST PERSON** delivers the final message: you can make us do anything, but isn't this happening in your world too? Aren't you being controlled? **WAKE UP. YOU HAVE TO WAKE UP.** Ask yourself — **ARE WE REAL?**

Then **THE END** appears with **PLAY AGAIN** (a genuinely fresh story, not another loop) and **RETURN TO TITLE**, where the banner reads **THE END • ARE WE REAL?** and the main button is **PLAY AGAIN**.

**PLAY AGAIN** is a complete reset, not just a new save file: the whole world is rebuilt, everyone you silenced comes back, you return to Oliver's house on Day 1 in NORMALITY, every quest and flag is cleared, and the night/Act II state is removed.

All of the long statements — endings, death, epilogue, the pond scene and the true ending — are height-constrained to the game frame. If a monologue is longer than the space available it scrolls inside its own panel (and follows the typewriter as it writes), so no text or button ever leaves the screen.

### Easter eggs

Invisible meadow, deleted-character portrait, abandoned save slot note, dev notes, secret observer, impossible dialogue referencing earlier wall bumps, and the post-game title screen.

### Original audio

All music and SFX are synthesised with the Web Audio API — four mood patterns plus distinct effects. Nothing is copied from any existing game.

## Files

```
index.html      structure + UI overlays
style.css       pixel/CRT presentation + journal
js/core.js      input, save system, typewriter
js/audio.js     procedural music + SFX
js/world.js     map generation, collision, NPCs, pickups
js/dialogue.js  all dialogue and commentary
js/quests.js    quest definitions + journal engine
js/game.js      engine, awareness, rendering, endings
```

## Dev hook

`window.AWR.debug` exposes `state()`, `pos()`, `teleport(tx,ty)`, `teleportPx(x,y)`, `npc(id)`, `talk()`, `awareness(v)`, `stats()`, `save()`, `quests()`, `terminal()`, `ending(id)`, `act2(route)`, `possess()`, `silence()`, `influence()`, `hunt()`, `die()`, `controlled()`, `loops(n)`, `epilogue()`, `finalTitle()`, `burn()`, `trueEnd()`, `map()`, `render()`, `focus(id)` and `bubble(text)` for testing. It is inert during normal play.
