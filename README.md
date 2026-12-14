# První narozeniny: first-year microgames

An interactive invitation to a first birthday. Guests play a short run of five-second microgames, one per month of the first year, and the invitation is the prize. Plain static site: no build step, no backend, no dependencies.

**Status:** phase 2. All twelve games are built and played once each at rising speed, with placeholder art and placeholder English text.

## Run it

Open `index.html`, or serve the folder with `python3 -m http.server 8000`.

The menu icon at the top left holds "Practice one game", which loops a single game, and "Skip to the invitation". Space taps, arrow keys move the hand or count as a swipe, M mutes.

## Layout

The same shape as `year-one`.

| File | What lives there |
|---|---|
| `index.html` | One canvas and two script tags |
| `css/style.css` | Page frame and colour tokens |
| `js/config.js` | The order of rounds, the timings |
| `js/lang/<code>.js` | Every word on screen, one file per language |
| `js/app.js` | Drawing kit, audio, the games, the shell that runs them |

## Rules agreed so far

1. **It is an invitation, not a test.** Games are easy and nothing tries to trick the player. Shhh has no bait: the only thing to do is nothing. Off-beat taps in Burp cost nothing.
2. **Every game is obvious before the first touch.** Either the scene shows a guide (a white pointer hand doing the gesture, a dashed outline, chevrons) until the player does the right thing, or the game reuses a gesture an earlier round already taught. `GAMES.md` has the full rule and the check for each game.
3. **A failed round explains itself.** A dialog says what went wrong and what to do next time (`why` and `fix` in the language file), with a Try again button that replays only that month at once.
4. **The way out is there, but quiet.** "Skip to the invitation" sits in the small menu at the top left of the title, the month cards and the failure dialog. Guests should play, so nothing on screen invites skipping.
5. **It works with the sound off.** Nothing is communicated by sound alone, and iPhones give web pages no vibration.
6. **One gesture per game:** tap, keep still, drag or swipe. No sensors and no microphone.
7. **All text lives in `js/lang`.** One file per language, picked with the flags on the title and remembered per device once a flag is tapped; until then the game is in Czech. A key missing from a language falls back to English. The Czech in `cs.js` is a draft written by Fable from the English; the owners read it and rewrite what does not sound like them.

## The twelve games

`GAMES.md` is the detailed spec: scene, rules, numbers, guide, failure texts and checks for every game, plus the engine changes they need. The milestones are placeholders; swap in what really happened.

| Month | Game | What you do | How the player knows | Status |
|---|---|---|---|---|
| 1 | Burp | Tap as the ring closes, three times | Guide hand taps on the beat; pips | Built |
| 2 | Peekaboo | Tap when she peeks out from the blanket | Guide hand taps her on the first peek; tap from 1 | Built |
| 3 | Catch | Slide a hand under the falling pacifier | Dashed outline, chevrons, guide hand dragging | Built |
| 4 | Shhh | She is asleep: do nothing | Crossed-out hand in a ring that drains with the time | Built |
| 5 | Sleep | Stroke her forehead until her eyes close | Guide hand strokes; her eyelids are the progress | Built |
| 6 | Feed | Tap while her mouth is open | Guide hand taps on the open mouth; timing from 1 and 2 | Built |
| 7 | Change | Drag the old diaper to the bin, the new one onto her | One outline and one guide drag at a time | Built |
| 8 | Stop her | Tap her before she crawls to the cat's bowl | Guide hand rides on her; "hold on" from 4 | Built |
| 9 | Not food | Swipe away what is heading for her mouth | Guide hand flicks the first one; nothing edible mixed in | Built |
| 10 | Stack | Tap when the cup is over the tower | Dashed column, guide hand taps inside it | Built |
| 11 | Steady | First steps: keep the hands under her | The Catch guide again: be under the thing | Built |
| 12 | Blow (boss) | Swipe across the flame until it goes out | Guide hand swipes; untimed, cannot fail | Built |

Each game appears once, in the order above. Blow deviates from `GAMES.md` in one point: the flame grows back only after a 1 s pause, otherwise three swipes within 2 s could not win.

## Adding a game

1. Add a module to `GAMES` in `js/app.js` with the hooks the others have: `icon`, `duration(level)`, `init(level)`, `down` / `move` / `key`, `update(state, dt)`, `timeout(state)`, `draw(state)`. A game ends by setting `state.result` to `'win'` or `'lose'`.
2. Add its texts under `texts.games.<id>` in every `js/lang/<code>.js`: `name`, `command`, `hint`, `win`, `lose`, `why`, `fix`.
3. Add it to `rounds`.

`window.__game` exposes the state for playtests and debugging.

## Checks

`node tests/check.mjs [screenshot-dir]` runs the `GAMES.md` §5 checks in muted headless Chrome at 360×560 and 390×844: no input, the scripted correct input at both levels, the listed wrong inputs, a clean twelve-round run, and a failure with Try again. With a directory it also saves the first frame of every game. It also checks that every language file has exactly the English keys. `FYM_LANG=cs` runs it in Czech.

## Next steps

1. Feel pass: photo cut-outs of her face in three expressions (happy, crying, asleep), her laugh and her protest as the win and lose sounds.
2. The reveal: a map fly-in to the venue with MapLibre and OpenFreeMap (a static address card as fallback), date, time, place and an RSVP link.
3. Playtest with three people who have not seen it, one of them a non-gamer. Redesign or cut any game most of them fail at first sight.
4. The owners' pass over the Czech draft.

## Publishing

Live on `stazinka-pozvanka.developing.party`, from the Cloudflare Pages project `prvni-narozeniny`, which is connected to this GitHub repo. A push to `main` deploys to production, and other branches get preview deployments. Pages serves the repo root as it is, with no build step, so every file here is public, this README included.
