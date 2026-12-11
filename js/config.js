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
    start: 'Tap to start',
    practice: 'Practice one game',
    skip: 'Skip to the invitation',
    month: 'Month',
    round: 'Round',
    faster: 'Faster!',
    monthTag: ['First burp', 'First peekaboo', 'First throw', 'First long nap', 'First lullaby', 'First purée',
               'First big change', 'First crawl', 'First taste of everything', 'First tower', 'First steps', 'First birthday'],
    good: 'Nice!',
    offbeat: 'Off beat',
    /* why = what went wrong, fix = what to do next time. Both show in the dialog after a failed round. */
    games: {
      burp:  { name: 'Burp',  command: 'Burp her!', hint: 'Tap when the ring closes', win: 'BURP!',        lose: 'No burp',
               why: 'Time ran out before she burped.', fix: 'Tap each time the yellow ring closes on the dashed circle.' },
      shhh:  { name: 'Shhh',  command: 'Shhh!',     hint: 'Hands off until the candle burns out',     win: 'Still asleep', lose: 'WAAAH!',
               why: 'You touched the screen and woke her.', fix: 'Keep your hands off until the candle burns out.' },
      catch: { name: 'Catch', command: 'Catch!',    hint: 'Drag the hand',            win: 'Got it!',      lose: 'On the floor',
               why: 'It landed on the floor.', fix: 'Slide the hand under the shadow before it lands.' },
      peek:   { name: 'Peekaboo', command: 'Peekaboo!', hint: 'Tap when she peeks out', win: 'Boo!', lose: 'Hiding',
                why: 'She peeked out and nobody said boo.', fix: 'Tap while you can see her face.' },
      stroke: { name: 'Sleep', command: 'Sleep, sleep…', hint: 'Stroke her forehead', win: 'Asleep', lose: 'Wide awake',
                why: 'Her eyes were still open when time ran out.', fix: 'Stroke her forehead side to side until her eyes close.' },
      feed:   { name: 'Feed', command: 'Feed her!', hint: 'Tap when her mouth is open', win: 'Yum!', lose: 'Still hungry',
                why: 'She was still hungry when time ran out.', fix: 'Tap while her mouth is open.' },
      change: { name: 'Change', command: 'Change her!', hint: 'Drag the diaper to the bin', hint2: 'Drag the clean one onto her', win: 'Fresh!', lose: 'Still waiting',
                why: 'She was still waiting for a fresh diaper.', fix: 'Drag the old diaper to the bin, then the new one onto her.' },
      crawl:  { name: 'Stop her', command: 'Stop her!', hint: 'Tap her before she gets to the bowl', win: 'Saved!', lose: 'Cat food',
                why: 'She got to the cat\'s bowl.', fix: 'Tap her before she gets there. She will try again.' },
      yuck:   { name: 'Not food', command: 'Not food!', hint: 'Swipe it away from her mouth', win: 'Clean!', lose: 'Mmm, keys',
                why: 'That went into her mouth.', fix: 'Swipe each thing away before it gets there.' },
      stack:  { name: 'Stack', command: 'Stack!', hint: 'Tap when the cup is over the tower', win: 'Tower!', lose: 'Unfinished',
                why: 'The tower was not finished in time.', fix: 'Tap when the cup is over the tower.' },
      steps:  { name: 'Steady', command: 'Steady!', hint: 'Keep the hands under her', win: 'She walks!', lose: 'Bump',
                why: 'She sat down with a bump.', fix: 'Keep the hands under her the whole way.' },
      blow:   { name: 'Blow', command: 'Blow!', hint: 'Swipe across the flame', win: 'Happy birthday!', lose: '',
                why: '', fix: '' },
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
    { g: 'burp',   lv: 1, sp: 1 },    { g: 'peek',  lv: 1, sp: 1 },    { g: 'catch', lv: 1, sp: 1 },    { g: 'shhh',  lv: 1, sp: 1 },
    { g: 'stroke', lv: 1, sp: 1.15 }, { g: 'feed',  lv: 1, sp: 1.15 }, { g: 'change', lv: 1, sp: 1.15 }, { g: 'crawl', lv: 1, sp: 1.15 },
    { g: 'yuck',   lv: 1, sp: 1.3 },  { g: 'stack', lv: 1, sp: 1.3 },  { g: 'steps', lv: 1, sp: 1.3 },  { g: 'blow',  lv: 1, sp: 1.3 },
  ],

  // Seconds, at speed 1. boss = pause after the last candle goes out, before the invitation.
  timings: { month: 1.15, monthRetry: 0.6, faster: 0.9, command: 0.85, resolve: 0.3, failDelay: 0.6, verdict: 0.95, boss: 1.4 },

  // Music tempo at speed 1. The Burp ring closes on this beat.
  baseBpm: 120
};
