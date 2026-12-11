/*
 * The order of the rounds and the timings. Every word on screen lives in js/lang/<code>.js, one file per language.
 * Colors and fonts: css/style.css (top :root block) and the C palette at the top of js/app.js.
 */
window.CONFIG = {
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
