# První narozeniny: first-year microgames

An interactive invitation to a first birthday. Guests play a short run of five-second microgames, one per month of the first year, and the invitation is the prize. Plain static site: no build step, no backend, no dependencies.

**Status:** phase 1 slice. Three of the twelve games (Burp, Shhh, Catch), each played twice at rising speed, with placeholder art and placeholder English text.

## Run it

Open `index.html`, or serve the folder with `python3 -m http.server 8000`.

On the title screen, "Practice one game" loops a single game. Space taps, arrow keys move the hand, M mutes.

## Layout

The same shape as `year-one`.

| File | What lives there |
|---|---|
| `index.html` | One canvas and two script tags |
| `css/style.css` | Page frame and colour tokens |
| `js/config.js` | Every word on screen, the order of rounds, the timings |
| `js/app.js` | Drawing kit, audio, the games, the shell that runs them |

## Rules agreed so far

1. **It is an invitation, not a test.** Games are easy and nothing tries to trick the player. Shhh has no bait: the only thing to do is nothing. Off-beat taps in Burp cost nothing.
2. **Every game opens with a hint in the scene** (an arrow, a target outline). It stays until the player does the right thing.
3. **A failed round explains itself.** A dialog says what went wrong and what to do next time (`why` and `fix` in the config), with a Try again button that restarts from round 1 at once.
4. **The invitation is always one tap away.** "Skip to the invitation" is on the title, the month cards and the failure dialog.
5. **It works with the sound off.** Nothing is communicated by sound alone, and iPhones give web pages no vibration.
6. **One gesture per game:** tap, keep still, drag or swipe. No sensors and no microphone.
7. **All text lives in `CONFIG.texts`.** It stays English until the end. The Czech text is the last step and is written by hand by the owners, not machine-translated. `<html lang>` becomes `cs` at that point.

## The twelve games

The milestones are placeholders. Swap in what really happened.

| Month | Working command | What you do | Gesture | Status |
|---|---|---|---|---|
| 1 | Burp! | Tap as the ring closes, three times | Tap on the beat | Built, with hint |
| 2 | Smile! | Peekaboo: tap the moment she looks | Tap timing | To do, needs a hint |
| 3 | Catch! | Slide a hand under the falling pacifier | Drag | Built, with hint |
| 4 | Shhh! | She is asleep: do nothing | Keep still | Built, no bait |
| 5 | Sleep! | Stroke her forehead until her eyes close | Swipe | To do |
| 6 | Feed! | Launch the spoon when her mouth opens | Tap timing | To do |
| 7 | Change! | Drag the old diaper off, drag the new one on | Drag | To do, make the drag obvious |
| 8 | Stop her! | Tap her before she crawls to the cat's bowl | Tap a moving target | To do |
| 9 | Not food! | Swipe away everything inedible heading for her mouth | Swipe | To do |
| 10 | Stack! | Drop three cups into a tower | Tap timing | To do |
| 11 | Steady! | First steps: keep your hands under her as she wobbles | Drag | To do |
| 12 | Blow! (boss) | Swipe fast to blow out the candle | Swipe | To do |

The slice plays Burp, Shhh, Catch twice. In the full version each game appears once: `CONFIG.rounds` gets twelve entries with `sp` rising in three steps.

## Adding a game

1. Add a module to `GAMES` in `js/app.js` with the hooks the others have: `icon`, `duration(level)`, `init(level)`, `down` / `move` / `key`, `update(state, dt)`, `timeout(state)`, `draw(state)`. A game ends by setting `state.result` to `'win'` or `'lose'`.
2. Add its texts under `texts.games.<id>` in `js/config.js`: `name`, `command`, `hint`, `win`, `lose`, `why`, `fix`.
3. Add it to `rounds`.

`window.__game` exposes the state for playtests and debugging.

## Next steps

1. The remaining eight games and the boss.
2. Feel pass: photo cut-outs of her face in three expressions (happy, crying, asleep), her laugh and her protest as the win and lose sounds.
3. The reveal: a map fly-in to the venue with MapLibre and OpenFreeMap (a static address card as fallback), date, time, place and an RSVP link.
4. Playtest with three people who have not seen it, one of them a non-gamer. Redesign or cut any game most of them fail at first sight.
5. Czech text.

## Publishing

Live on `stazinka-pozvanka.developing.party`, set up like `year-one`: an assets-only Cloudflare Worker, `stazinka-pozvanka-prvni-narozeniny`, uploaded by hand with `cf deploy` and a custom domain on the `developing.party` zone. There are no Workers Builds, so a push does not deploy.

`cloudflare.config.ts` holds the Worker name, the domain and `workersDev: false`. Every deploy applies it, so always deploy with it. Deploy from a staging folder with only the site files, so this README stays private:

```bash
s=$(mktemp -d) && mkdir "$s/site" && cp cloudflare.config.ts "$s" && cp -R index.html css js "$s/site" && (cd "$s" && cf deploy site)
```
