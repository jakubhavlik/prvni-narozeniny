# Game spec: the twelve microgames

For the coding agent that builds the remaining games. `README.md` has the project rules; this file says exactly what each game is, how the player knows what to do, and what to check.

Conventions used below:

- The canvas is 360 logical units wide. Its height `H` varies from 560 to 780 with the phone, so anchor to `H` (for example `H - 176`), never to a fixed y near the bottom.
- All times are seconds at speed 1. The shell divides a round's duration by the round speed and multiplies `dt` by it before calling `update`.
- All text here is working English. It goes in `CONFIG.texts` and gets replaced by hand-written Czech at the very end.
- "Built" games are the reference for code style. Read `GAMES.burp`, `GAMES.shhh` and `GAMES.catch` in `js/app.js` before writing a new one.

## 1. The obviousness rule

A guest must know what to do **before the first touch**. Each game gets there in one of two ways, and the per-game sections say which:

- **Guide:** the scene itself shows the gesture until the player does it.
- **Previous knowledge:** the game reuses a gesture and a framing an earlier round already taught, or a real-world convention (a sleeping baby means quiet, an open mouth means feed).

Every game gets a guide anyway. Previous knowledge is what lets the guide be read in half a second.

### One visual language

Do not invent new signs. These six carry every instruction:

| Sign | Meaning | Code |
|---|---|---|
| White pointer hand | Do this, here, like this | `finger()` |
| Pointer hand crossed out in a red ring | Hands off. The ring drains with the time left | `handsOff()` |
| Dashed outline | Something belongs here | Catch draws one |
| Yellow chevrons | Move in this direction | `chevron()` |
| Row of pips above the baby | How many times | Burp draws them |
| Striped candle along the bottom | Time left in the round | `drawCandle()`, `timeLeft()` |

The command card shows the same pointer hand (`gestureIcon`), so "copy the hand" is learned once, on round 1.

### Guide rules

1. The guide is visible from the first frame of the round, including under the command card.
2. It demonstrates the real gesture at the real place and, in timing games, at the real moment. In Burp the hand presses exactly as the ring closes.
3. It disappears at the first correct action. If a game says so, it returns after 2.5 s without progress.
4. It never covers the thing it points at, and it is white so it cannot be mistaken for the parent's hand in the scene.
5. The hint pill at the top says the same rule in words. The guide must work for someone who never reads the pill.

### Two framings, never mixed

| Framing | How it looks | Timer runs out | How it fails |
|---|---|---|---|
| **Do it N times** | Pips fill up | Lose | Only by running out of time |
| **Hold on until the candle burns out** | No pips | Win | A visible accident (she wakes, she reaches the bowl) |

### Forgiveness

It is an invitation, not a test. Wrong input costs nothing unless a game's section says otherwise. Tap games accept a tap anywhere on the canvas unless stated. Windows and hit areas are generous on purpose; do not tighten them.

## 2. The run

| Round | Month | Game id | Speed | Framing | Gesture | First use of the gesture |
|---|---|---|---|---|---|---|
| 1 | 1 | `burp` | 1.0 | N times | Tap | Yes |
| 2 | 2 | `peek` | 1.0 | N times | Tap | |
| 3 | 3 | `catch` | 1.0 | Hold on | Drag | Yes |
| 4 | 4 | `shhh` | 1.0 | Hold on | Keep still | Yes |
| 5 | 5 | `stroke` | 1.15 | N times | Swipe | Yes |
| 6 | 6 | `feed` | 1.15 | N times | Tap | |
| 7 | 7 | `change` | 1.15 | N times | Drag and drop | Yes |
| 8 | 8 | `crawl` | 1.15 | Hold on | Tap | |
| 9 | 9 | `yuck` | 1.3 | Hold on | Swipe | |
| 10 | 10 | `stack` | 1.3 | N times | Tap | |
| 11 | 11 | `steps` | 1.3 | Hold on | Drag | |
| 12 | 12 | `blow` | 1.3 | Boss, untimed | Swipe | |

- The existing shell shows the "Faster!" card whenever `sp` rises, so it appears before rounds 5 and 9.
- A failed round opens the dialog with that game's `why` and `fix`, and Try again restarts from round 1.
- Each game is played once, at level 1. Keep the `level` argument: the practice mode on the title screen plays a game at level 1, 2, 2.
- Target length of a clean run: about 80 seconds.

## 3. Engine changes the new games need

1. **`up` hook.** Forward `pointerup` and `pointercancel` to `S.game.up(state, x, y)` while playing. Swipe and drag-and-drop games need it.
2. **Pressed state.** `move` also fires for a mouse that is only hovering. Games that need a held drag keep their own `pressed` flag, set in `down` and cleared in `up`.
3. **`'swipe'` icon.** Add a fourth kind to `gestureIcon`: the pointer hand sweeping sideways with two chevrons trailing it.
4. **Untimed round.** If `duration()` returns `Infinity`, draw no candle, play no ticks, and never call `timeout`. `timeLeft()` returns 1.
5. **Twelve dots.** `drawDots` uses radius 11 and gap 10, which is 374 wide at twelve. Shrink both to fit `W - 40`.
6. **Baby poses.** `baby()` has six moods and one sitting pose. The new games need: `eyeOpen` from 0 to 1 (stroke), `mouthOpen` from 0 to 1 (feed, yuck), a crawling pose (crawl), a standing pose with a lean angle (steps), and a lying pose seen from above (change). Add them as options; keep the head drawing shared, because phase 3 replaces the head with a photo cut-out.
7. **Title screen.** Drop the "Prototype" pill. Show the practice chips only when `location.hash === '#practice'`.
8. **Config.** Twelve entries in `rounds`, twelve in `texts.monthTag`, one block per game in `texts.games` with `name`, `command`, `hint`, `win`, `lose`, `why`, `fix`.
9. **Keyboard.** Space taps. Arrow keys call `key(state, dir)` in drag games. In swipe games an arrow key counts as one swipe in that direction.

## 4. The games

### Round 1. Burp (`burp`), built

| | |
|---|---|
| Command / pill | "Burp her!" / "Tap when the ring closes" |
| Gesture, icon | Tap anywhere, `tap` |
| Framing | N times: 3 pips (level 2: 4) |
| Duration | 4.6 |

**Scene.** She sits facing the player on the parent's shoulder. A dashed circle surrounds her. A yellow ring shrinks onto it once per beat of the music (`BEAT`, 120 bpm at speed 1).

**Rules.** A tap within 0.17 s of the beat (level 2: 0.13 s) fills one pip, at most one per beat. An off-beat tap makes her wobble and shows "Off beat"; it costs nothing. Three pips win. Mashing wins too, and that is intended.

**Guide.** The pointer hand sits lower left of her and presses a yellow spot exactly as the ring closes, with a ripple, until the first pip.

**Previous knowledge.** None needed. This round teaches tap, pips, the candle and "copy the hand".

**Failure.** Why: "Time ran out before she burped." Fix: "Tap each time the yellow ring closes on the dashed circle."

**Checks.** No input for the whole round: lose. One tap on each of three beats: win before the candle is half gone. Taps every 150 ms: win.

### Round 2. Peekaboo (`peek`), to do

| | |
|---|---|
| Command / pill | "Peekaboo!" / "Tap when she peeks out" |
| Gesture, icon | Tap anywhere, `tap` |
| Framing | N times: 2 pips (level 2: 3) |
| Duration | 5.0 |

**Scene.** She sits in the middle holding a blanket up in front of her face. Only her hair and her fingers on the blanket's top edge show. From time to time she drops the blanket to her chin and her whole face is visible, eyes wide.

**Rules.** Cycle: hidden 0.6, peeking 1.2 the first time and 0.9 after that, hidden 0.5, and so on. A tap while her face is visible fills a pip and she laughs (`happy`); at most one pip per peek. A tap while she is hidden makes the blanket wiggle and costs nothing.

**Guide.** While she is hidden, the pointer hand hovers lifted beside her head. The moment she peeks, it presses on her nose with a ripple. Gone after the first pip.

**Previous knowledge.** Tap and pips from Burp. Peekaboo itself. The mechanic is whack-a-mole with one mole.

**Feedback.** Each pip: squash, giggle sound (`SFX.good`), small burst. Win: blanket thrown in the air.

**Failure.** Why: "She peeked out and nobody said boo." Fix: "Tap while you can see her face."

**Checks.** No input: lose. Tap only while hidden: lose, and no error. One tap inside each of the first two peeks: win.

### Round 3. Catch (`catch`), built

| | |
|---|---|
| Command / pill | "Catch!" / "Drag the hand" |
| Gesture, icon | Drag (a tap at the right place also works), `drag` |
| Framing | Hold on: catch what she throws; it must not hit the floor |
| Duration | 3.6 (level 2: 4.2) |

**Scene.** She sits in a very tall high chair at the top. The parent's hand is at `H - 176`, the floor at `H - 124`.

**Rules.** At 0.45 she throws a pacifier that lands 1.9 later at a random x, at least 95 away from the hand. The hand follows the pointer's x. It is caught if the hand is within 56 when it passes hand height. If it reaches the floor: lose. Level 2 throws a pacifier at 0.3 and a bottle at 1.35, each flying for 1.55.

**Guide.** A dashed outline where the hand should be, a growing shadow on the floor under the landing spot, chevrons from the hand toward the outline, and the pointer hand dragging from the hand to the outline in a loop. All of it disappears once the hand is within 30 of the spot, and returns for the next item.

**Previous knowledge.** None needed. This round teaches drag and the dashed outline.

**Failure.** Why: "It landed on the floor." Fix: "Slide the hand under the shadow before it lands."

**Checks.** No input: lose when it lands. Pointer moved to the landing x before it lands: win.

### Round 4. Shhh (`shhh`), built

| | |
|---|---|
| Command / pill | "Shhh!" / "Hands off until the candle burns out" |
| Gesture, icon | None, `still` |
| Framing | Hold on: she must stay asleep |
| Duration | 3.2 (level 2: 3.8) |

**Scene.** Night. She sleeps in a cot, "z" letters drift up. Nothing else moves and nothing invites a touch.

**Rules.** Any touch after the first 0.25 wakes her: lose. The candle burning out is the win.

**Guide.** The crossed-out pointer hand sits below the cot inside a red ring that drains with the time left, so "how long" is answered at the same place as "what".

**Previous knowledge.** The candle has burned down three times by now. A sleeping baby means quiet.

**Failure.** Why: "You touched the screen and woke her." Fix: "Keep your hands off until the candle burns out."

**Checks.** No input: win. One touch at 1.0: lose.

### Round 5. Sleep (`stroke`), to do

| | |
|---|---|
| Command / pill | "Sleep, sleep…" / "Stroke her forehead" |
| Gesture, icon | Swipe side to side, `swipe` |
| Framing | N times, shown by her eyelids instead of pips |
| Duration | 5.0 |

**Scene.** Close-up: her head fills most of the width (scale about 2.3), lying on a pillow, night colours. Her eyes are open and she looks at the player.

**Rules.** While the pointer is pressed, add up the distance it travels anywhere on her head. Progress is distance divided by 320 (level 2: 420), so about four strokes. `eyeOpen = 1 - progress`: her eyelids come down as the player strokes. Progress never goes back. At 1 her eyes are shut: win. Taps without movement do nothing.

**Guide.** A dashed arc across her forehead with chevrons at both ends, and the pointer hand sliding left and right along it. Gone once progress passes 0.15. Returns after 2.5 s without progress.

**Previous knowledge.** A finger held on the screen and moved, from Catch. Stroking a baby to sleep. This round teaches swipe.

**Feedback.** Each direction change: soft sound, slightly heavier eyelids, one slow blink. Win: mood `sleep`, a "z" drifts up.

**Failure.** Why: "Her eyes were still open when time ran out." Fix: "Stroke her forehead side to side until her eyes close."

**Checks.** No input: lose. Taps only: lose. Pressed drag of 4 x 90 across the head: win.

### Round 6. Feed (`feed`), to do

| | |
|---|---|
| Command / pill | "Feed her!" / "Tap when her mouth is open" |
| Gesture, icon | Tap anywhere, `tap` |
| Framing | N times: 3 pips (level 2: 4) |
| Duration | 5.5 |

**Scene.** She sits in the high chair, upper middle. At the bottom the parent's hand holds a spoon of purée, aimed at her.

**Rules.** Her mouth cycles: shut 0.6, open 0.8, starting with shut. A tap sends the spoon to her mouth in 0.18. If her mouth is open at the tap, or opens within 0.15 after it, she eats: one pip. Otherwise the purée lands on her cheek, the spoon comes back in 0.3, and nothing is lost. Purée on her face stays for the rest of the round.

**Guide.** The pointer hand rests on the spoon, lifted while her mouth is shut and pressing while it is open. Gone after the first pip. When her mouth is open the spoon also bobs.

**Previous knowledge.** "Tap at the right moment" from Burp and Peekaboo; pips. An open mouth means feed.

**Feedback.** Eat: chomp squash, `SFX.good`, the spoon returns clean. Miss: splat, `SFX.splat`, no "wrong" sound.

**Failure.** Why: "She was still hungry when time ran out." Fix: "Tap while her mouth is open."

**Checks.** No input: lose. A tap in each of the first three open windows: win. Taps every 200 ms: win, with purée on her face.

### Round 7. Change (`change`), to do

| | |
|---|---|
| Command / pill | "Change her!" / "Drag the diaper to the bin" then "Drag the clean one onto her" |
| Gesture, icon | Drag and drop, `drag` |
| Framing | N times: 2 steps, shown as 2 pips |
| Duration | 6.0 |

**Scene.** Seen from above: she lies on a changing mat in the middle, head toward the top, wearing a used diaper with stink lines. A bin is at the bottom left. A clean diaper is at the bottom right, dimmed.

**Rules.** Step 1: press on the used diaper (hit radius 60), it follows the pointer; release within 70 of the bin and it drops in: pip. Released anywhere else, it glides back onto her and nothing is lost. Step 2 starts at once: the clean diaper lights up; drag it onto her (within 70): pip and win. Until step 1 is done the clean diaper cannot be picked up, so there is no wrong order.

**Guide.** One step at a time. A dashed outline at the target (bin, then her hips), chevrons along the straight line from the item to the target, and the pointer hand that presses on the item, drags along the line and lifts, in a loop. It hides while the player is holding the item, and the dashed outline pulses instead. The pill text changes with the step.

**Previous knowledge.** Drag and the dashed outline from Catch. Picking a thing up and dropping it is new, which is why the guide shows the whole press, drag, release.

**Feedback.** Bin: lid flap, puff, `SFX.pop`. Clean diaper on: she kicks, `SFX.good`.

**Failure.** Why: "She was still waiting for a fresh diaper." Fix: "Drag the old diaper to the bin, then the new one onto her."

**Checks.** No input: lose. Used diaper dropped halfway: it returns, no fail. Both drags done: win.

### Round 8. Stop her (`crawl`), to do

| | |
|---|---|
| Command / pill | "Stop her!" / "Tap her before she gets to the bowl" |
| Gesture, icon | Tap on her, `tap` |
| Framing | Hold on: she must not reach the bowl |
| Duration | 5.0 |

**Scene.** A floor seen from the side. The cat's bowl is at the right edge with a dashed outline around it. She crawls from the left edge toward it. The cat's bowl is a placeholder for the family's real story.

**Rules.** She needs 2.2 to cross (level 2: 1.8). A tap within 70 of her picks her up: the parent's hand carries her back to the left in 0.35, she giggles and sets off again 15% faster. Taps elsewhere do nothing. If she reaches the bowl: lose. The candle burning out is the win. She needs stopping two or three times.

**Guide.** The pointer hand travels with her, pressing on her back in a loop, until the first pick-up. It returns whenever she is past the halfway line.

**Previous knowledge.** "Tap her" from Peekaboo. "Hold on until the candle burns out" from Shhh. The dashed outline now marks where she must not get to, the same sign Catch used for where the hand should go, so it reads as "this is the place that matters".

**Feedback.** Pick-up: squash, `SFX.pop`, legs keep paddling in the air. Lose: she sits in front of the bowl with a mouthful, cat stares.

**Failure.** Why: "She got to the cat's bowl." Fix: "Tap her before she gets there. She will try again."

**Checks.** No input: lose at about 2.2. A tap on her every 1.5: win. Taps only on empty floor: lose.

### Round 9. Not food (`yuck`), to do

| | |
|---|---|
| Command / pill | "Not food!" / "Swipe it away from her mouth" |
| Gesture, icon | Swipe, `swipe` |
| Framing | Hold on: nothing may reach her mouth |
| Duration | 5.6 |

**Scene.** Her head in the middle, mouth wide open, her own hand bringing things up to it. Three things come one at a time from alternating sides: keys, a sock, the TV remote (level 2: four). Placeholders for the family's real list.

**Rules.** Each thing takes 1.4 to reach her mouth. The next starts 0.25 after the previous one is gone. A swipe of 40 or more anywhere on the canvas flicks the current thing away in the swipe direction. A tap directly on the thing also knocks it away. If a thing reaches her mouth: lose. When the last one is gone: win. Nothing edible ever appears, so there is no rule to guess.

**Guide.** The pointer hand swipes across the first thing, away from her mouth, in a loop, with chevrons in that direction. Gone after the first flick.

**Previous knowledge.** Swipe from Sleep. "Hold on" from Shhh and Stop her.

**Feedback.** Flick: the thing spins off screen, `SFX.pop`, she looks surprised and then reaches for the next. Lose: she chews, proud.

**Failure.** Why: "That went into her mouth." Fix: "Swipe each thing away before it gets there."

**Checks.** No input: lose at about 1.4. A swipe within a second of each thing appearing: win. Swipes while nothing is on screen: no effect.

### Round 10. Stack (`stack`), to do

| | |
|---|---|
| Command / pill | "Stack!" / "Tap when the cup is over the tower" |
| Gesture, icon | Tap anywhere, `tap` |
| Framing | N times: 3 pips (level 2: 4) |
| Duration | 6.0 |

**Scene.** A floor. One cup already stands at the bottom middle as the tower's base. The parent's hand holds the next cup above and sways it left and right (amplitude 90, period 1.4). A dashed column rises from the tower top to the swaying cup's height. She watches from the side.

**Rules.** A tap drops the cup straight down in 0.3. If its centre is within 34 of the tower's centre it lands, slides to the centre, and fills a pip. Otherwise it bounces off and rolls away, and a new cup is in the hand 0.25 later; nothing is lost. Three cups win. The tower never falls during the round.

**Guide.** The pointer hand at the bottom, lifted while the cup is outside the dashed column and pressing while it is inside. The cup gets a yellow outline while inside. Gone after the first pip.

**Previous knowledge.** "Tap at the right moment" from Burp, Peekaboo and Feed; pips; the dashed outline as "it belongs here".

**Feedback.** Land: thud squash, `SFX.good`. Win: she swipes the whole tower over and laughs.

**Failure.** Why: "The tower was not finished in time." Fix: "Tap when the cup is over the tower."

**Checks.** No input: lose. A tap each time the cup crosses the centre: win within three passes. Taps only at the far ends: lose, no error.

### Round 11. Steady (`steps`), to do

| | |
|---|---|
| Command / pill | "Steady!" / "Keep the hands under her" |
| Gesture, icon | Drag, `drag` |
| Framing | Hold on: she must stay on her feet |
| Duration | 5.0 |

**Scene.** She stands, full height, arms out, taking her first steps. Her position drifts left and right (a sum of two sine waves, at most 90 per second; level 2: 130). The parent's two hands are at her waist height and follow the pointer's x, with the same follow code as Catch.

**Rules.** She is supported while the hands are within 60 of her. Unsupported, she leans further every frame and a red arc above her head fills. After 0.9 unsupported in a row she sits down with a bump: lose. Supported again, the arc empties in 0.3. The candle burning out is the win.

**Guide.** The Catch guide, unchanged: dashed outline under her where the hands belong, chevrons toward it, pointer hand dragging in a loop. Shown whenever the hands are more than 60 away, at any point in the round.

**Previous knowledge.** This is Catch with the falling thing replaced by her: be under it. Same sprites, same guide, so nothing new to read.

**Feedback.** Supported: small steps, `SFX.tap` per step. Leaning: arms windmill. Win: she walks into the parent's arms.

**Failure.** Why: "She sat down with a bump." Fix: "Keep the hands under her the whole way."

**Checks.** No input: lose shortly after her first drift past 60. Pointer tracking her x each frame: win.

### Round 12. Blow (`blow`), the boss, to do

| | |
|---|---|
| Command / pill | "Blow!" / "Swipe across the flame" |
| Gesture, icon | Swipe, `swipe` |
| Framing | Boss: untimed, cannot fail |
| Duration | `Infinity` |

**Scene.** A birthday cake in the middle with one candle: the same striped candle that timed every round, now standing upright. During the command card, animate the bottom candle lifting from its place onto the cake. She sits behind the cake, wide-eyed.

**Rules.** Flame strength starts at 1. A swipe of 60 or more anywhere takes off 0.34 and leans the flame in the swipe direction. The flame grows back at 0.08 per second, never above 1. At 0 it goes out: win, then straight to the result screen. A tap makes the flame flicker and nothing else. There is no timer, no `timeout` and no failure dialog.

**Guide.** The pointer hand swipes across the flame in a loop with chevrons, until the first swipe. Returns after 2.5 s without a swipe.

**Previous knowledge.** Swipe from Sleep and Not food. The candle itself: the player has watched it for eleven rounds.

**Feedback.** Each swipe: whoosh (`AU.noise`), air streaks, the flame shrinks by a third. Out: a wisp of smoke, she claps, the biggest burst in the game, `SFX.fanfare`.

**Checks.** No input for 10 s: still playing, guide visible, no error. Three swipes within 2 s: win. Taps only: no win, no error.

## 5. Checks for every game

Run these in a headless browser at 360 x 560 and at 390 x 844, reading state from `window.__game.S`:

1. No console errors or warnings through a full clean run.
2. For each game: doing nothing gives the result its section says, and that result arrives without an error.
3. For each game: the scripted correct input wins.
4. For each game: the listed wrong input does not fail the round, except Shhh.
5. A failure shows the game's own `why` and `fix`, and Try again lands on round 1 with `S.tries` one higher.
6. Nothing in a scene overlaps the hint pill (top 56) or the candle (bottom 70) at either size.
7. The guide is on screen in the first frame of every round and gone after the first correct action.
8. A screenshot of each game's first frame, shown to someone who has not seen the game: they can say what to do. This one is for the owners to run with real people.

## 6. Open decisions for the owners

1. **Restart point.** A failure in round 10 sends the guest back to round 1. With twelve rounds that is up to 70 seconds of replay. Alternatives: retry the same round, or checkpoints at rounds 5 and 9.
2. **A second chance in Shhh.** The first touch could make her stir and show the crossed-out hand larger, with only the second touch waking her.
3. **Real moments.** Rounds 2, 8, 9 and 10 use generic placeholders (peekaboo, the cat's bowl, keys and a sock, stacking cups). Swap in what really happened.
