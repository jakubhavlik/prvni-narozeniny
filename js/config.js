/*
 * Everything you are likely to tweak lives here: every word on screen, the order of the rounds and the timings.
 * Colors and fonts: css/style.css (top :root block) and the C palette at the top of js/app.js.
 *
 * All of `texts` is placeholder English. Translating it is the last step of the project.
 */
window.CONFIG = {
  texts: {
    title1: 'First',
    title2: 'Year',
    subtitle: 'the microgames',
    proto: 'Prototype: 3 of 12 games',
    start: 'Tap to start',
    practice: 'Practice one game',
    skip: 'Skip to the invitation',
    month: 'Month',
    round: 'Round',
    faster: 'Faster!',
    monthTag: ['First burp', 'First long nap', 'First throw', 'Burp, again', 'Nap, again', 'Throw, again'],
    good: 'Nice!',
    offbeat: 'Off beat',
    /* why = what went wrong, fix = what to do next time. Both show in the dialog after a failed round. */
    games: {
      burp:  { name: 'Burp',  command: 'Burp her!', hint: 'Tap when the ring closes', win: 'BURP!',        lose: 'No burp',
               why: 'Time ran out before she burped.', fix: 'Tap each time the yellow ring closes on the dashed circle.' },
      shhh:  { name: 'Shhh',  command: 'Shhh!',     hint: "Don't touch anything",     win: 'Still asleep', lose: 'WAAAH!',
               why: 'You touched the screen and woke her.', fix: 'Keep your hands off until the candle burns out.' },
      catch: { name: 'Catch', command: 'Catch!',    hint: 'Drag the hand',            win: 'Got it!',      lose: 'On the floor',
               why: 'It landed on the floor.', fix: 'Slide the hand under the shadow before it lands.' },
    },
    retry: 'Try again',
    retryNote: 'Starts again from month 1',
    madeIt: 'You made it!',
    tries: 'Tries: {n}',
    skipped: 'Game skipped',
    inviteTitle: "You're invited",
    invite: ['[Name] turns one', '[Date] at [time]', '[Place]'],
    inviteNote: 'Placeholder. The map and RSVP come in phase 4.',
    again: 'Play again',
    toTitle: 'Title',
  },

  // One entry per round, played in this order. g = game id (GAMES in js/app.js), lv = difficulty level, sp = speed.
  rounds: [
    { g: 'burp',  lv: 1, sp: 1 },    { g: 'shhh', lv: 1, sp: 1 },    { g: 'catch', lv: 1, sp: 1 },
    { g: 'burp',  lv: 2, sp: 1.25 }, { g: 'shhh', lv: 2, sp: 1.25 }, { g: 'catch', lv: 2, sp: 1.25 },
  ],

  // Seconds, at speed 1.
  timings: { month: 1.15, monthRetry: 0.6, faster: 0.9, command: 0.85, resolve: 0.3, failDelay: 0.6, verdict: 0.95 },

  // Music tempo at speed 1. The Burp ring closes on this beat.
  baseBpm: 120
};
