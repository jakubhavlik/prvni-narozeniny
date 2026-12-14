// Runs inside the page. Drives each game's hooks on a fake clock, renders every frame, and reports the outcome.
window.__check = (() => {
  const DT = 1 / 60, realNow = performance.now.bind(performance);
  let clock = 0;
  const fake = on => { performance.now = on ? () => clock : realNow; if (on) { clock = realNow(); BEAT.setBpm(BEAT.bpm); } };

  function sim(id, input, o = {}) {
    const G = GAMES[id], lv = o.lv || 1;
    Object.assign(S, { phase: 'play', gid: id, game: G, rounds: [{ g: id, lv, sp: 1 }], r: 0, speed: 1, resolveAt: null, t: 0, menu: null });
    BEAT.setBpm(CONFIG.baseBpm);
    const gs = G.init(lv), dur = G.duration(lv), end = Math.min(dur, o.max || 12);
    S.gs = gs; S.dur = dur;
    const act = (hook, ...a) => { if (!gs.result && G[hook]) G[hook](gs, ...a); };
    const ctx = { G, gs, act, mem: {} };
    let t = 0, guide0 = null;
    for (; t < end - 1e-9 && !gs.result; t += DT) {
      if (input) input(ctx, t);
      clock += DT * 1000;
      if (!gs.result) G.update(gs, DT);
      S.t += DT; S.time += DT; render();
    }
    if (!gs.result && isFinite(dur) && t >= dur - 1e-9) gs.result = G.timeout(gs);
    S.phase = 'title';
    return { result: gs.result, t, gs };
  }

  const tap = (c, x = W / 2, y = H / 2) => { c.act('down', x, y); c.act('up', x, y); };
  const every = (sec, fn) => (c, t) => { const k = Math.floor(t / sec); if (c.mem.k !== k) { c.mem.k = k; fn(c, t); } };
  function swipe(c, x, y, dx, dy, len) { c.act('down', x, y); for (let i = 1; i <= 6; i++) c.act('move', x + dx * len * i / 6, y + dy * len * i / 6); c.act('up', x + dx * len, y + dy * len); }

  const solve = {
    burp: (c) => { const b = BEAT.now(), n = Math.round(b); if (Math.abs(b - n) * 60 / BEAT.bpm < 0.04 && c.mem.n !== n) { c.mem.n = n; tap(c); } },
    peek: (c) => { if (c.gs.vis && !c.gs.scored) tap(c); },
    catch: (c) => { const it = c.gs.items.find(i => i.state === 'air' || i.state === 'wait'); if (it) c.act('move', it.lx, 0); },
    shhh: null,
    stroke: (c) => {
      const h = c.G.head(), m = c.mem;
      if (!m.on) { m.x = h.x - 45; m.d = 1; m.on = true; c.act('down', m.x, h.y); }
      m.x += m.d * 9; if (Math.abs(m.x - h.x) >= 45) m.d = -m.d; c.act('move', m.x, h.y);
    },
    feed: (c) => { if (c.gs.spoon === 'idle' && c.G.open(c.gs.t)) tap(c); },
    change: (c) => {
      const gs = c.gs, it = gs.items[gs.step]; if (!it || it.ret) return;
      const tg = c.G.target(gs); c.act('down', it.x, it.y); c.act('move', tg.x, tg.y); c.act('up', tg.x, tg.y);
    },
    crawl: (c) => { if (c.gs.state === 'crawl' && c.gs.x > c.gs.x0 + 70) { const p = c.G.centre(c.gs); tap(c, p.x, p.y); } },
    yuck: (c) => { const it = c.G.cur(c.gs); if (it && it.t > 0.3) swipe(c, it.x, it.y, it.side, 0, 60); },
    stack: (c) => { if (c.gs.cup === 'hand' && Math.abs(c.G.sway(c.gs) - W / 2) < 8) tap(c); },
    steps: (c) => c.act('move', c.gs.x, 0),
    blow: every(0.4, (c) => swipe(c, W / 2 - 50, H / 2, 1, 0, 80)),
  };

  const cases = [];
  const want = (name, id, input, check, o) => cases.push({ name, id, input, check, o });
  const is = r => out => [out.result === r, r, out.result];
  for (const id of Object.keys(solve)) {
    const noneResult = { shhh: 'win', blow: null }[id] === undefined ? 'lose' : { shhh: 'win', blow: null }[id];
    want(`${id}: no input`, id, null, is(noneResult), id === 'blow' ? { max: 10 } : {});
    want(`${id}: correct input wins`, id, solve[id], is('win'));
    if (id !== 'shhh') want(`${id}: correct input wins at level 2`, id, solve[id], is('win'), { lv: 2 });
  }
  want('burp: taps every 150 ms win', 'burp', every(0.15, c => tap(c)), is('win'));
  want('peek: taps only while hidden lose', 'peek', c => { if (!c.gs.vis) tap(c); }, is('lose'));
  want('peek: one tap in each of the first two peeks wins', 'peek', c => { if (c.gs.vis && !c.mem[c.gs.peeks]) { c.mem[c.gs.peeks] = 1; tap(c); } }, is('win'));
  want('shhh: a touch at 1.0 loses', 'shhh', (c, t) => { if (t >= 1 && !c.mem.done) { c.mem.done = 1; tap(c); } }, is('lose'));
  want('stroke: taps only lose', 'stroke', every(0.3, c => tap(c, c.G.head().x, c.G.head().y)), is('lose'));
  want('stroke: arrow keys count as swipes', 'stroke', every(0.3, (c, t) => c.act('key', Math.floor(t / 0.3) % 2 ? 1 : -1)), is('win'));
  want('feed: taps every 200 ms win with purée on her face', 'feed', every(0.2, c => tap(c)), out => [out.result === 'win' && out.gs.mess.length > 0, 'win + mess', `${out.result} + ${out.gs.mess.length}`]);
  want('change: diaper dropped halfway returns, no fail', 'change', (c, t) => {
    const gs = c.gs, it = gs.items[0];
    if (!c.mem.done) { c.mem.done = 1; const mx = (it.x + gs.bin.x) / 2, my = (it.y + gs.bin.y) / 2; c.act('down', it.x, it.y); c.act('move', mx, my); c.act('up', mx, my); }
  }, out => { const it = out.gs.items[0]; const home = Math.hypot(it.x - it.home.x, it.y - it.home.y) < 1; return [home && out.gs.step === 0 && out.result === 'lose' && out.t > 5.9, 'returned, lost only at timeout', `home=${home} step=${out.gs.step} ${out.result}@${out.t.toFixed(2)}`]; });
  want('change: arrow key completes each step', 'change', every(0.5, c => c.act('key', 1)), is('win'));
  want('crawl: taps only on empty floor lose', 'crawl', every(0.3, c => tap(c, W - 120, 120)), is('lose'));
  want('crawl: a tap on her every 1.5 s wins', 'crawl', every(1.5, (c, t) => { if (t > 0) { const p = c.G.centre(c.gs); tap(c, p.x, p.y); } }), is('win'));
  want('yuck: swipes while nothing is on screen do nothing', 'yuck', c => {
    const it = c.G.cur(c.gs);
    if (!c.mem.first && it && it.t > 0.3) { c.mem.first = 1; swipe(c, it.x, it.y, it.side, 0, 60); }
    else if (c.mem.first === 1 && !it) { c.mem.first = 2; swipe(c, 100, 100, 1, 0, 80); }
  }, out => [out.gs.flicked === 1 && out.result === 'lose', 'one flick, then lose', `${out.gs.flicked} flicked, ${out.result}`]);
  want('yuck: a tap on the thing knocks it away', 'yuck', c => { const it = c.G.cur(c.gs); if (it && it.t > 0.4) tap(c, it.x, it.y); }, is('win'));
  want('stack: taps only at the far ends lose', 'stack', c => { if (c.gs.cup === 'hand' && Math.abs(c.G.sway(c.gs) - W / 2) > 75) tap(c); }, is('lose'));
  want('blow: taps only for 10 s do not win', 'blow', every(0.3, c => tap(c)), is(null), { max: 10 });
  want('blow: three swipes within 2 s win', 'blow', every(0.6, c => swipe(c, W / 2 - 50, H / 2, 1, 0, 80)), out => [out.result === 'win' && out.t < 2, 'win before 2 s', `${out.result}@${out.t.toFixed(2)}`]);

  function shell() {   // a clean run through all twelve rounds, then a failure and Try again
    const out = [], step = () => { clock += DT * 1000; S.time += DT; S.t += DT; update(DT); render(); };
    startRun(); let guard = 0;
    while (S.phase !== 'result' && guard++ < 60 * 200) {
      if (S.phase === 'play' && !S.gs.result && solve[S.gid]) {
        const c = { G: S.game, gs: S.gs, act: (h, ...a) => { if (!S.gs.result && S.game[h]) S.game[h](S.gs, ...a); }, mem: S.gs.__mem || (S.gs.__mem = {}) };
        solve[S.gid](c, S.t);
      }
      step();
      if (S.phase === 'fail') break;
    }
    out.push({ name: 'shell: clean run reaches the invitation with 12 wins', ok: S.phase === 'result' && S.results.length === 12 && S.results.every(Boolean), want: 'result, 12 wins', got: `${S.phase}, ${S.results.length} results, gid ${S.gid}` });
    startRun(); guard = 0;                                                           // win months 1 and 2, then do nothing in month 3
    while (S.phase !== 'fail' && guard++ < 60 * 60) {
      if (S.phase === 'play' && S.r < 2 && !S.gs.result) solve[S.gid]({ G: S.game, gs: S.gs, act: (h, ...a) => { if (!S.gs.result && S.game[h]) S.game[h](S.gs, ...a); }, mem: S.gs.__mem || (S.gs.__mem = {}) }, S.t);
      step();
    }
    const failedAt = S.r, kept = S.results.length;
    const g = STR.games[S.gid], hasText = !!(g && g.why && g.fix);
    for (let i = 0; i < 30; i++) step();
    const tries = S.tries; retryMonth();
    out.push({ name: 'shell: failure shows why/fix, Try again replays only that month', ok: hasText && failedAt === 2 && S.r === 2 && S.results.length === kept && S.tries === tries + 1 && S.phase === 'month', want: 'fail in month 3, back in month 3, 2 wins kept, tries+1', got: `failed r=${failedAt}, now r=${S.r}, wins ${kept}->${S.results.length}, tries ${tries}->${S.tries} ${S.phase} text=${hasText}` });
    goTitle();
    return out.concat(languages());
  }

  function languages() {   // every language: the flag switches it, every key resolves, every game draws in it
    const out = [], keys = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v).map(s => k + '.' + s) : [k]));
    const was = LANG, saved = localStorage.getItem('fym.langChosen');
    localStorage.removeItem('fym.langChosen'); localStorage.setItem('fym.lang', 'en');
    const fresh = initialLang();
    out.push({ name: 'lang: a device that never tapped a flag starts in Czech', ok: fresh === 'cs', want: 'cs', got: fresh });
    localStorage.removeItem('fym.lang'); if (saved) localStorage.setItem('fym.langChosen', saved);
    for (const code of LANG_CODES) {
      goTitle(); render();
      const flag = HOT.find(b => b.id === 'lang-' + code);
      if (flag) flag.fn(); else setLang(code);
      const missing = keys(LANGS.en.texts).filter(k => k.split('.').reduce((o, p) => (o == null ? o : o[p]), STR) == null);
      const extra = keys(LANGS[code].texts).filter(k => k.split('.').reduce((o, p) => (o == null ? o : o[p]), LANGS.en.texts) === undefined);
      out.push({ name: `lang ${code}: flag selects it, no missing or unknown keys`, ok: !!flag === LANG_CODES.length > 1 && LANG === code && !missing.length && !extra.length, want: 'flag, all keys', got: `flag=${!!flag} lang=${LANG} missing=[${missing}] unknown=[${extra}]` });
      for (const id of Object.keys(GAMES)) { Object.assign(S, { phase: 'fail', gid: id, game: GAMES[id], rounds: [{ g: id, lv: 1, sp: 1 }], r: 0, t: 1 }); S.gs = GAMES[id].init(1); S.dur = GAMES[id].duration(1); render(); S.phase = 'play'; render(); }
    }
    setLang(was); goTitle();
    return out;
  }

  return {
    ids: () => Object.keys(solve),
    all() {
      fake(true);
      try {
        const res = cases.map(c => { const out = sim(c.id, c.input, c.o); const [ok, w, g] = c.check(out); return { name: c.name, ok, want: String(w), got: String(g) }; });
        return res.concat(shell());
      } finally { fake(false); S.phase = 'title'; S.t = 1; }
    },
    firstFrame(id) {
      Object.assign(S, { phase: 'play', gid: id, game: GAMES[id], rounds: [{ g: id, lv: 1, sp: 1 }], r: 0, speed: 1, resolveAt: null, t: 0, menu: null });
      S.gs = GAMES[id].init(1); S.dur = GAMES[id].duration(1); render();
      return new Promise(r => requestAnimationFrame(() => r()));
    },
    screen(name) {
      goTitle(); S.menu = name === 'menu' ? 'main' : name === 'practice' ? 'practice' : null;
      if (name === 'result') { S.rounds = ROUNDS; S.results = ROUNDS.map(() => true); S.skipped = false; S.tries = 3; setPhase('result'); S.t = 3; }
      render();
      return new Promise(r => requestAnimationFrame(() => r()));
    },
  };
})();
