'use strict';

const STR = CONFIG.texts, ROUNDS = CONFIG.rounds, T = CONFIG.timings, BASE_BPM = CONFIG.baseBpm;

/* ============================ SETUP ============================ */
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const C = { ink:'#1B1730', paper:'#FFF8EC', yolk:'#FFC83D', tomato:'#FF5C4D', mint:'#2EC4A0', cobalt:'#3355FF',
            night:'#1C2452', skin:'#FFD3B0', cheek:'#FF8FA3', hair:'#6B4226', hand:'#F4B183' };
const DISPLAY = "'Lilita One','Arial Rounded MT Bold',ui-rounded,system-ui,sans-serif";
const BODY = "'Nunito',ui-rounded,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
let DISPLAY_W = 900;   // heavy weight for the fallback face; 400 once Lilita One (single weight) has loaded
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
let W = 360, H = 640, SC = 1, DPR = 1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOutBack = t => { t = clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

function resize() {
  const vw = window.innerWidth || 360, vh = window.innerHeight || 640;
  SC = Math.min(vw / 360, vh / 560);
  W = 360; H = Math.min(vh / SC, 780);
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  cv.style.width = (W * SC) + 'px'; cv.style.height = (H * SC) + 'px';
  cv.width = Math.round(W * SC * DPR); cv.height = Math.round(H * SC * DPR);
}

/* ============================ DRAWING KIT ============================ */
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function disc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
/* A cut-paper shape: hard offset shadow, flat fill, ink outline. */
function paper(fill, path, o) {
  o = o || {};
  const sh = o.shadow == null ? 4 : o.shadow;
  if (sh) { ctx.save(); ctx.translate(sh, sh); path(); ctx.fillStyle = 'rgba(27,23,48,.28)'; ctx.fill(); ctx.restore(); }
  path(); ctx.fillStyle = fill; ctx.fill();
  if (!o.noStroke) { ctx.lineWidth = o.lw || 3; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function setFont(size, body, weight) {
  ctx.font = body ? `${weight || 900} ${size}px ${BODY}` : `${DISPLAY_W} ${size}px ${DISPLAY}`;
}
function fitSize(str, size, maxW, body, weight) {
  setFont(size, body, weight);
  const w = ctx.measureText(str).width;
  return w > maxW ? size * maxW / w : size;
}
function label(str, x, y, size, fill, o) {
  o = o || {};
  if (o.maxW) size = fitSize(str, size, o.maxW, o.body, o.weight);
  setFont(size, o.body, o.weight);
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  if (o.stroke) { ctx.lineWidth = o.sw || 6; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
/* A word slapped on like a sticker. Shrinks to fit, so longer translations still work. */
function sticker(str, x, y, size, bg, fg, rot, maxW) {
  if (size < 4 || !str) return;
  const s = fitSize(str, size, (maxW || W - 48) - 36, false);
  setFont(s, false);
  const w = ctx.measureText(str).width + 36, h = s * 1.4;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  paper(bg, () => rr(-w / 2, -h / 2, w, h, 10), { shadow: 5 });
  label(str, 0, s * 0.04, s, fg);
  ctx.restore();
}
function sunburst(cx, cy, c1, c2, rot) {
  ctx.fillStyle = c1; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.fillStyle = c2;
  const R = Math.hypot(W, H), n = 12;
  for (let i = 0; i < n; i++) { const a = i * TAU / n; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a, a + TAU / n / 2); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

/* Placeholder baby. In phase 3 the head becomes a photo cut-out with three expressions. */
function baby(x, y, s, mood, o) {
  o = o || {};
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(s * (o.sx || 1), s * (o.sy || 1));
  if (!o.headOnly) {
    paper(o.onesie || C.yolk, () => rr(-36, 30, 72, 78, 28));
    paper(C.skin, () => disc(-42, 58, 11), { shadow: 0 }); paper(C.skin, () => disc(42, 58, 11), { shadow: 0 });
  }
  paper(C.skin, () => disc(-45, 4, 9), { shadow: 0 }); paper(C.skin, () => disc(45, 4, 9), { shadow: 0 });
  paper(C.skin, () => disc(0, 0, 46));
  ctx.strokeStyle = C.hair; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -45); ctx.quadraticCurveTo(-16, -64, 2, -61); ctx.moveTo(5, -46); ctx.quadraticCurveTo(13, -60, 20, -53); ctx.stroke();
  ctx.fillStyle = C.cheek; ctx.globalAlpha = 0.75; disc(-27, 14, 8); ctx.fill(); disc(27, 14, 8); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ex = 17, ey = -4;
  if (mood === 'sleep') {
    ctx.beginPath(); ctx.arc(-ex, ey, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    disc(0, 20, 4); ctx.fill();
  } else if (mood === 'happy' || mood === 'burp') {
    ctx.beginPath(); ctx.arc(-ex, ey + 4, 7, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey + 4, 7, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    if (mood === 'burp') { ctx.beginPath(); ctx.ellipse(0, 22, 11, 13, 0, 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 14, 13, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.fillStyle = C.tomato; ctx.beginPath(); ctx.arc(0, 22, 6, 0, Math.PI); ctx.fill(); }
  } else if (mood === 'cry') {
    ctx.beginPath(); ctx.moveTo(-ex - 7, ey - 5); ctx.lineTo(-ex + 5, ey); ctx.lineTo(-ex - 7, ey + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 7, ey - 5); ctx.lineTo(ex - 5, ey); ctx.lineTo(ex + 7, ey + 5); ctx.stroke();
    rr(-13, 12, 26, 22, 10); ctx.fill();
    ctx.fillStyle = C.tomato; ctx.beginPath(); ctx.arc(0, 32, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#6FD3FF'; const d = (S.time * 2.4) % 1;
    disc(-ex - 8, ey + 10 + d * 26, 4.5); ctx.fill(); disc(ex + 8, ey + 10 + ((d + 0.5) % 1) * 26, 4.5); ctx.fill();
  } else if (mood === 'surprised') {
    disc(-ex, ey, 6); ctx.fill(); disc(ex, ey, 6); ctx.fill();
    ctx.fillStyle = C.paper; disc(-ex + 2, ey - 2, 2); ctx.fill(); disc(ex + 2, ey - 2, 2); ctx.fill();
    ctx.fillStyle = C.ink; disc(0, 20, 6.5); ctx.fill();
  } else {
    disc(-ex, ey, 4.5); ctx.fill(); disc(ex, ey, 4.5); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 13, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}
function partyHat(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2); ctx.scale(s, s);
  paper(C.tomato, () => { ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(23, 0); ctx.lineTo(-23, 0); ctx.closePath(); }, { shadow: 3 });
  paper(C.yolk, () => disc(0, -50, 7), { shadow: 0 });
  ctx.restore();
}
function hand(x, y, s, rot, sleeve) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  paper(C.cobalt, () => rr(-20, 24, 40, sleeve || 70, 10));
  paper(C.hand, () => { ctx.beginPath(); ctx.ellipse(-35, -2, 10, 16, -0.5, 0, TAU); }, { shadow: 0 });
  paper(C.hand, () => rr(-34, -16, 68, 48, 22));
  ctx.restore();
}
function pacifier(x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s || 1, s || 1);
  ctx.lineWidth = 9; ctx.strokeStyle = C.ink; disc(0, 15, 11); ctx.stroke();
  ctx.lineWidth = 4.5; ctx.strokeStyle = C.tomato; disc(0, 15, 11); ctx.stroke();
  paper(C.paper, () => { ctx.beginPath(); ctx.ellipse(0, -13, 8, 10, 0, 0, TAU); }, { shadow: 0 });
  paper(C.cobalt, () => { ctx.beginPath(); ctx.ellipse(0, 0, 23, 11, 0, 0, TAU); }, { shadow: 3 });
  ctx.restore();
}
function bottle(x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s || 1, s || 1);
  paper(C.hand, () => rr(-6, -34, 12, 14, 6), { shadow: 0 });
  paper(C.tomato, () => rr(-13, -24, 26, 9, 4), { shadow: 0 });
  paper(C.paper, () => rr(-13, -16, 26, 42, 9), { shadow: 3 });
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 3; i++) { ctx.moveTo(-13, -4 + i * 9); ctx.lineTo(-4, -4 + i * 9); } ctx.stroke();
  ctx.restore();
}
function gestureIcon(kind, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  paper(C.paper, () => disc(0, 0, 36), { shadow: 4 });
  if (kind === 'tap') {
    const p = (t * 2.2) % 1;
    ctx.strokeStyle = C.tomato; ctx.lineWidth = 4; ctx.globalAlpha = 1 - p; disc(0, 0, 10 + p * 20); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = C.ink; disc(0, 0, 9); ctx.fill();
  } else if (kind === 'still') {
    ctx.fillStyle = C.ink; disc(0, 0, 9); ctx.fill();
    ctx.strokeStyle = C.tomato; ctx.lineWidth = 6; ctx.lineCap = 'round'; disc(0, 0, 23); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(16, 16); ctx.stroke();
  } else {
    const dx = Math.sin(t * 7) * 9;
    ctx.strokeStyle = C.tomato; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(-19, -7); ctx.lineTo(-26, 0); ctx.lineTo(-19, 7); ctx.moveTo(19, -7); ctx.lineTo(26, 0); ctx.lineTo(19, 7); ctx.stroke();
    ctx.fillStyle = C.ink; disc(dx, 0, 9); ctx.fill();
  }
  ctx.restore();
}

/* In-scene hints. Shown from the start of a round until the player does the right thing. */
function arrowDown(x, y) {      // tip at (x, y)
  ctx.save(); ctx.translate(x, y);
  paper(C.yolk, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-17, -22); ctx.lineTo(-7, -22); ctx.lineTo(-7, -46); ctx.lineTo(7, -46); ctx.lineTo(7, -22); ctx.lineTo(17, -22); ctx.closePath(); }, { shadow: 3 });
  ctx.restore();
}
function tapHint(x, y, p) {     // p = 0..1 inside the beat; the arrow lands and the spot ripples as the beat does
  const near = p > 0.82 || p < 0.12, bob = near ? 0 : -8 - Math.sin(p * Math.PI) * 7;
  if (p < 0.3) { ctx.globalAlpha = 1 - p / 0.3; ctx.lineWidth = 4; ctx.strokeStyle = C.paper; disc(x, y, 14 + p * 60); ctx.stroke(); ctx.globalAlpha = 1; }
  paper(C.paper, () => disc(x, y, near ? 13 : 11), { shadow: near ? 1 : 4 });
  arrowDown(x, y - 20 + bob);
}
function chevron(x, y, dir) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, col] of [[11, C.ink], [5.5, C.yolk]]) {
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath();
    ctx.moveTo(x - dir * 6, y - 10); ctx.lineTo(x + dir * 6, y); ctx.lineTo(x - dir * 6, y + 10); ctx.stroke();
  }
}
function wrap(str, size, maxW, body, weight) {
  setFont(size, body, weight);
  const lines = []; let cur = '';
  for (const w of String(str).split(/\s+/)) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/* ============================ PARTICLES ============================ */
const P = [];
function burst(x, y, n, colors, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(o.v0 || 80, o.v1 || 260);
    P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up == null ? 80 : o.up), g: o.g == null ? 520 : o.g, life: 0,
             max: rnd(0.5, 1.1) * (o.life || 1), c: colors[i % colors.length], s: rnd(6, 11), rot: rnd(0, TAU), vr: rnd(-8, 8) });
  }
}
function stepParticles(dt) {
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life += dt; if (p.life > p.max) { P.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
}
function drawParticles() {
  for (const p of P) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = clamp(1.4 - 1.4 * p.life / p.max, 0, 1);
    ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); ctx.restore();
  }
}

/* ============================ AUDIO ============================
   All synthesised, no files. Silent phones stay silent, so nothing here carries information the screen does not. */
const AU = {
  ctx: null, master: null, muted: false, noiseBuf: null,
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.5; this.master.connect(this.ctx.destination);
        const b = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.5), this.ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = b;
      }
      if (this.ctx.state === 'suspended') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { this.ctx = null; }
  },
  ready() { return !!this.ctx && this.ctx.state === 'running'; },
  setMuted(m) {
    this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.5;
    try { localStorage.setItem('fym.muted', m ? '1' : '0'); } catch (e) {}
  },
  tone(f, d, o) {
    if (!this.ready()) return; o = o || {};
    try {
      const c = this.ctx, t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'square'; osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
      const v = o.vol == null ? 0.18 : o.vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + d + 0.03);
    } catch (e) {}
  },
  noise(d, o) {
    if (!this.ready() || !this.noiseBuf) return; o = o || {};
    try {
      const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = this.noiseBuf; f.type = o.type || 'highpass'; f.frequency.value = o.freq || 6000;
      g.gain.setValueAtTime(o.vol == null ? 0.12 : o.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + d + 0.02);
    } catch (e) {}
  },
};
const SFX = {
  tap()     { AU.tone(220, 0.06, { type: 'triangle', vol: 0.2, to: 140 }); },
  good(n)   { const k = Math.pow(1.122, n || 0); AU.tone(523 * k, 0.1, { vol: 0.13 }); AU.tone(784 * k, 0.12, { vol: 0.1, at: 0.06 }); },
  miss()    { AU.tone(160, 0.12, { type: 'sawtooth', vol: 0.12, to: 110 }); },
  win()     { [523, 659, 784, 1047].forEach((f, i) => AU.tone(f, 0.12, { vol: 0.13, at: i * 0.07 })); },
  lose()    { AU.tone(330, 0.2, { type: 'sawtooth', vol: 0.13, to: 220 }); AU.tone(220, 0.35, { type: 'sawtooth', vol: 0.13, to: 110, at: 0.18 }); },
  burp()    { AU.tone(140, 0.45, { type: 'sawtooth', vol: 0.22, to: 55 }); AU.noise(0.3, { type: 'lowpass', freq: 500, vol: 0.15 }); },
  cry()     { for (let i = 0; i < 3; i++) AU.tone(700, 0.22, { type: 'triangle', vol: 0.16, to: 480, at: i * 0.24 }); },
  pop()     { AU.tone(880, 0.08, { type: 'sine', vol: 0.2, to: 1500 }); },
  splat()   { AU.noise(0.18, { type: 'lowpass', freq: 900, vol: 0.25 }); AU.tone(120, 0.15, { type: 'sine', vol: 0.2, to: 60 }); },
  command() { AU.tone(660, 0.07, { vol: 0.12 }); AU.tone(990, 0.1, { vol: 0.12, at: 0.07 }); },
  faster()  { [392, 494, 587, 784, 988].forEach((f, i) => AU.tone(f, 0.09, { vol: 0.13, at: i * 0.06 })); },
  fanfare() { [523, 523, 523, 659, 784, 1047].forEach((f, i) => AU.tone(f, i === 5 ? 0.5 : 0.13, { vol: 0.15, at: [0, 0.14, 0.28, 0.42, 0.56, 0.72][i] })); },
  tick()    { AU.tone(1000, 0.03, { type: 'square', vol: 0.06 }); },
};

/* One beat clock drives both the music and anything on screen that moves in time (the Burp ring). */
const BEAT = {
  bpm: BASE_BPM, t0: performance.now() / 1000, b0: 0,
  now() { return this.b0 + (performance.now() / 1000 - this.t0) * this.bpm / 60; },
  setBpm(b) { this.b0 = this.now(); this.t0 = performance.now() / 1000; this.bpm = b; },
};
const MUSIC = {
  on: false, k: 0,   // k counts eighth notes
  start() { this.on = true; this.k = Math.ceil(BEAT.now() * 2); },
  stop() { this.on = false; },
  tick() {
    if (!this.on) return;
    const nowB = BEAT.now();
    if (!AU.ready() || this.k / 2 < nowB) this.k = Math.ceil(nowB * 2);
    if (!AU.ready()) return;
    const horizon = nowB + 0.14 * BEAT.bpm / 60;
    while (this.k / 2 <= horizon) { this.note(this.k, Math.max(0, (this.k / 2 - nowB) * 60 / BEAT.bpm)); this.k++; }
  },
  note(k, at) {
    const step = ((k % 16) + 16) % 16, beat = 60 / BEAT.bpm;
    const bass = [98, 0, 98, 0, 130.8, 0, 130.8, 0, 146.8, 0, 146.8, 0, 130.8, 0, 110, 0][step];
    const lead = [392, 0, 494, 587, 0, 523, 0, 659, 587, 0, 740, 0, 659, 523, 440, 0][step];
    if (bass) AU.tone(bass, beat * 0.45, { type: 'triangle', vol: 0.2, at });
    if (lead) AU.tone(lead, beat * 0.22, { vol: 0.04, at });
    if (step % 2 === 1) AU.noise(0.03, { vol: 0.05, at });
    else AU.tone(150, 0.09, { type: 'sine', vol: 0.22, to: 50, at });
  },
};

/* ============================ STATE ============================ */
const S = { phase: 'title', t: 0, dur: 0, time: 0, rounds: ROUNDS, r: 0, results: [], game: null, gs: null, gid: '',
            speed: 1, resolveAt: null, frozen: 1, faster: false, skipped: false, practice: false, practiceId: null, tries: 1,
            shake: 0, lastTick: 0 };
try { AU.muted = localStorage.getItem('fym.muted') === '1'; } catch (e) {}

/* ============================ MICROGAMES ============================
   Each game is a module with the same hooks, so one can be added or cut without touching the shell:
   icon, duration(level), init(level), down/move/key, update(state, dt), timeout(state), draw(state).
   A game ends by setting state.result to 'win' or 'lose'. dt arrives already multiplied by the round speed. */
const GAMES = {};

/* --- Burp: tap as the ring closes. On-beat taps add a pip; off-beat taps cost nothing, this is an invitation, not a test. --- */
GAMES.burp = {
  icon: 'tap',
  duration: () => 4.6,
  init(lv) { return { lv, need: lv === 1 ? 3 : 4, hits: 0, win: lv === 1 ? 0.17 : 0.13, last: -99, squash: 0, wob: 0, pat: 0, msg: '', msgT: 0, msgGood: true, result: null, rt: 0 }; },
  down(gs) {
    const b = BEAT.now(), n = Math.round(b), err = Math.abs(b - n) * 60 / BEAT.bpm, cy = H * 0.5;
    gs.pat = 1;
    if (err <= gs.win) {
      if (n === gs.last) return;
      gs.last = n; gs.hits++; gs.squash = 1; gs.msg = STR.good; gs.msgGood = true; gs.msgT = 0.45;
      SFX.good(gs.hits); buzz(15); burst(W / 2, cy + 20, 8, [C.paper, C.yolk]); S.shake = Math.max(S.shake, 4);
      if (gs.hits >= gs.need) { gs.result = 'win'; SFX.burp(); buzz([30, 40, 70]); S.shake = 13; burst(W / 2 + 40, cy - 30, 16, ['#B8F27C', C.paper, C.mint], { up: 160 }); }
    } else {
      gs.wob = 1; gs.msg = STR.offbeat; gs.msgGood = false; gs.msgT = 0.45; SFX.miss();
    }
  },
  update(gs, dt) {
    gs.squash = Math.max(0, gs.squash - dt * 5); gs.wob = Math.max(0, gs.wob - dt * 4); gs.pat = Math.max(0, gs.pat - dt * 7);
    gs.msgT = Math.max(0, gs.msgT - dt); if (gs.result) gs.rt += dt;
  },
  timeout() { return 'lose'; },
  draw(gs) {
    const cy = H * 0.5, rcx = W / 2, rcy = cy + 28, R0 = 112;
    sunburst(W / 2, cy, C.tomato, '#FF7466', RM ? 0 : S.time * 0.25);
    paper(C.cobalt, () => rr(-30, cy + 116, W + 60, H, 70));                       // the parent's shoulder
    if (!gs.result) {
      const b = BEAT.now(), p = b - Math.floor(b);
      ctx.setLineDash([12, 9]); ctx.lineWidth = 5; ctx.strokeStyle = C.paper; disc(rcx, rcy, R0); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = lerp(0.2, 1, p); ctx.lineWidth = 8; ctx.strokeStyle = C.yolk; disc(rcx, rcy, lerp(R0 + 84, R0, p)); ctx.stroke(); ctx.globalAlpha = 1;
      if (p < 0.16) { ctx.globalAlpha = 1 - p / 0.16; ctx.lineWidth = 13; ctx.strokeStyle = C.paper; disc(rcx, rcy, R0); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    const sq = gs.squash, mood = gs.result === 'win' ? 'burp' : gs.result === 'lose' ? 'cry' : sq > 0.3 ? 'surprised' : 'neutral';
    baby(W / 2, cy - 10, 1.35, mood, { sx: 1 + sq * 0.12, sy: 1 - sq * 0.1, rot: Math.sin(S.time * 40) * gs.wob * 0.06 });
    hand(W / 2 + 104 - gs.pat * 26, cy + 76, 0.95, -1.15);
    const gap = 30, x0 = W / 2 - (gs.need - 1) * gap / 2;
    for (let i = 0; i < gs.need; i++) paper(i < gs.hits ? C.yolk : 'rgba(255,248,236,.35)', () => disc(x0 + i * gap, cy - 128, 10), { shadow: i < gs.hits ? 3 : 0, lw: 2.5 });
    if (gs.msgT > 0 && !gs.result) sticker(gs.msg, W / 2, cy + 176, 24, gs.msgGood ? C.paper : C.ink, gs.msgGood ? C.ink : C.paper, gs.msgGood ? -0.04 : 0.04);
    if (!gs.result && gs.hits === 0) { const b = BEAT.now(); tapHint(W / 2 - 94, cy + 64, b - Math.floor(b)); }   // hint until the first good tap
  },
};

/* --- Shhh: touch nothing until the candle burns out. No bait: the only thing to do is nothing. --- */
GAMES.shhh = {
  icon: 'still',
  duration: lv => (lv === 1 ? 3.2 : 3.8),
  init(lv) { return { lv, t: 0, result: null, rt: 0 }; },
  down(gs) {
    if (gs.t < 0.25) return;                                                       // grace for a finger still landing
    gs.result = 'lose'; SFX.cry(); buzz([60, 40, 60]); S.shake = 14;
  },
  update(gs, dt) {
    gs.t += dt; if (gs.result) gs.rt += dt;
  },
  timeout() { return 'win'; },
  draw(gs) {
    const cx = W / 2, cy = H * 0.47, woke = gs.result === 'lose';
    ctx.fillStyle = woke ? '#3A2A6B' : C.night; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#141A40'; ctx.fillRect(-20, cy + 104, W + 40, H);
    paper('#2B3A8C', () => rr(W - 132, 74, 96, 108, 10));                          // window, moon
    ctx.save(); rr(W - 132, 74, 96, 108, 10); ctx.clip();
    ctx.fillStyle = C.yolk; disc(W - 86, 124, 22); ctx.fill(); ctx.fillStyle = '#2B3A8C'; disc(W - 76, 116, 20); ctx.fill();
    ctx.fillStyle = C.paper; [[W - 116, 96], [W - 60, 162], [W - 112, 150]].forEach(s => { disc(s[0], s[1], 2); ctx.fill(); });
    ctx.restore();
    for (let i = 0; i < 8; i++) paper(C.yolk, () => rr(cx - 122 + i * 33, cy - 74, 12, 150, 6), { shadow: 2 });   // cot
    paper(C.yolk, () => rr(cx - 132, cy - 86, 264, 16, 8));
    paper(C.paper, () => rr(cx - 126, cy + 22, 252, 58, 14));
    paper('#DDE6FF', () => { ctx.beginPath(); ctx.ellipse(cx - 56, cy + 22, 58, 22, 0, 0, TAU); }, { shadow: 2 });
    const k = woke ? 1 + Math.sin(S.time * 30) * 0.04 : 1 + Math.sin(S.time * 2.2) * 0.015;
    baby(cx - 54, cy - 2, 0.92 * k, woke ? 'cry' : 'sleep', { headOnly: true, rot: woke ? 0 : -0.14 });
    paper(C.mint, () => rr(cx - 22, cy - 6, 140, 62, 26));
    paper(C.yolk, () => rr(cx - 132, cy + 74, 264, 16, 8));
    paper(C.yolk, () => rr(cx - 120, cy + 90, 14, 26, 5), { shadow: 2 }); paper(C.yolk, () => rr(cx + 106, cy + 90, 14, 26, 5), { shadow: 2 });
    if (!woke) {
      for (let i = 0; i < 3; i++) { const ph = (S.time * 0.55 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI); label('z', cx - 8 + ph * 46 + i * 6, cy - 54 - ph * 62, 16 + ph * 22, C.paper); ctx.globalAlpha = 1; }
    }
  },
};

/* --- Catch: she throws, you slide a hand under it. A shadow marks where it lands. --- */
GAMES.catch = {
  icon: 'drag',
  duration: lv => (lv === 1 ? 3.6 : 4.2),
  init(lv) {
    const handY = H - 176, startY = 196, floorY = H - 124;
    const mk = (t0, T2, kind, from) => {
      let lx; do { lx = rnd(54, W - 54); } while (Math.abs(lx - from) < 95);
      const v0 = 170, g = 2 * (handY - startY + v0 * T2) / (T2 * T2);
      return { t0, T: T2, lx, v0, g, kind, x: W / 2, y: startY, py: startY, state: 'wait', rot: 0 };
    };
    let items;
    if (lv === 1) items = [mk(0.45, 1.9, 'paci', W / 2)];
    else { const a = mk(0.3, 1.55, 'paci', W / 2); items = [a, mk(1.35, 1.55, 'bottle', a.lx)]; }
    return { lv, t: 0, hx: W / 2, tx: W / 2, handY, startY, floorY, items, caught: 0, result: null, rt: 0, throwT: 0 };
  },
  down(gs, x) { gs.tx = x; },
  move(gs, x) { gs.tx = x; },
  key(gs, dir) { gs.tx = clamp(gs.tx + dir * 70, 40, W - 40); },
  update(gs, dt) {
    gs.t += dt; if (gs.result) gs.rt += dt;
    gs.throwT = Math.max(0, gs.throwT - dt);
    gs.hx += (clamp(gs.tx, 40, W - 40) - gs.hx) * Math.min(1, dt * 22);
    for (const it of gs.items) {
      if (it.state === 'wait') { if (gs.t >= it.t0 && !gs.result) { it.state = 'air'; gs.throwT = 0.35; SFX.tap(); } continue; }
      if (it.state !== 'air') continue;
      const tt = gs.t - it.t0;
      it.py = it.y; it.x = lerp(W / 2, it.lx, tt / it.T); it.y = gs.startY - it.v0 * tt + 0.5 * it.g * tt * tt; it.rot += dt * 7;
      if (!gs.result && it.py < gs.handY && it.y >= gs.handY && Math.abs(it.x - gs.hx) <= 56) {
        it.state = 'caught'; gs.caught++; SFX.pop(); buzz(20); burst(it.x, gs.handY - 12, 8, [C.paper, C.yolk]);
        if (gs.caught === gs.items.length) gs.result = 'win';
      } else if (it.y >= gs.floorY) {
        it.y = gs.floorY; it.state = 'floor';
        if (!gs.result) { gs.result = 'lose'; SFX.splat(); buzz(60); S.shake = 10; }
      }
    }
  },
  timeout(gs) { return gs.caught === gs.items.length ? 'win' : 'lose'; },
  draw(gs) {
    const fy = gs.floorY + 16;
    ctx.fillStyle = C.mint; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = -1; i < 9; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? C.paper : '#BFEFE2'; ctx.fillRect(i * 45, fy + j * 45, 45, 45); }
    ctx.fillStyle = C.ink; ctx.fillRect(-20, fy - 3, W + 40, 3);
    for (let y = 292; y < fy - 40; y += 72) { const ry = y; paper('#E9DCC3', () => rr(W / 2 - 54, ry, 108, 8, 4), { shadow: 0, lw: 2.5 }); }   // rungs: a very high chair
    paper('#E9DCC3', () => rr(W / 2 - 60, 222, 11, fy - 222, 5), { shadow: 2 }); paper('#E9DCC3', () => rr(W / 2 + 49, 222, 11, fy - 222, 5), { shadow: 2 });
    paper(C.tomato, () => rr(W / 2 - 52, 100, 104, 122, 24));
    const mood = gs.result === 'lose' ? 'cry' : gs.result === 'win' || gs.throwT > 0 ? 'happy' : 'neutral';
    baby(W / 2, 152, 0.8, mood, { sy: 1 + gs.throwT * 0.2 });
    paper(C.paper, () => rr(W / 2 - 76, 208, 152, 20, 10));
    for (const it of gs.items) if (it.state === 'air') {
      const k = clamp((gs.t - it.t0) / it.T, 0, 1);
      ctx.fillStyle = `rgba(27,23,48,${0.14 + 0.3 * k})`; ctx.beginPath(); ctx.ellipse(it.lx, fy - 8, 12 + 18 * k, 4 + 4 * k, 0, 0, TAU); ctx.fill();
    }
    const drawItem = (it, x, y, rot) => (it.kind === 'paci' ? pacifier(x, y, rot, 1.05) : bottle(x, y, rot, 1));
    for (const it of gs.items) if (it.state === 'air' || it.state === 'floor') drawItem(it, it.x, it.y, it.state === 'floor' ? 1.3 : it.rot);
    const next = gs.items.find(it => it.state === 'air' || it.state === 'wait');
    if (!gs.result && next && Math.abs(gs.hx - next.lx) > 30) {                    // hint: where the hand should go
      const dir = Math.sign(next.lx - gs.hx) || 1, from = gs.hx + dir * 44, span = (next.lx - dir * 36 - from) * dir;
      paper('rgba(255,248,236,.4)', () => rr(next.lx - 42, gs.handY - 20, 84, 58, 24), { shadow: 0, noStroke: true });
      ctx.setLineDash([8, 6]); ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; rr(next.lx - 42, gs.handY - 20, 84, 58, 24); ctx.stroke(); ctx.setLineDash([]);
      if (span > 8) { const n = Math.max(1, Math.round(span / 30)), ph = (S.time * 2.2) % 1; for (let i = 0; i < n; i++) chevron(from + dir * span * ((i + ph) / n), gs.handY + 6, dir); }
      arrowDown(next.lx, gs.handY - 26 + (RM ? 0 : Math.sin(S.time * 8) * 5));
    }
    hand(gs.hx, gs.handY, 1.12, 0, 46);
    let n = 0; for (const it of gs.items) if (it.state === 'caught') { drawItem(it, gs.hx - 12 + n * 26, gs.handY - 20, -0.2 + n * 0.5); n++; }
  },
};

/* ============================ SHELL ============================ */
function setPhase(p, dur) { S.phase = p; S.t = 0; S.dur = dur || 0; }
function startRun(practiceId, retry) {
  S.practiceId = practiceId || null; S.practice = !!practiceId;
  S.rounds = practiceId ? [{ g: practiceId, lv: 1, sp: 1 }, { g: practiceId, lv: 2, sp: 1.25 }, { g: practiceId, lv: 2, sp: 1.45 }] : ROUNDS;
  S.r = 0; S.results = []; S.skipped = false; P.length = 0;
  S.tries = retry ? S.tries + 1 : 1;
  BEAT.setBpm(BASE_BPM); MUSIC.start(); enterMonth();
}
function restart() { startRun(S.practiceId, true); }
function enterMonth() {
  const r = S.rounds[S.r], prev = S.rounds[S.r - 1];
  S.speed = r.sp; S.faster = !!prev && r.sp > prev.sp; BEAT.setBpm(BASE_BPM * r.sp);
  if (S.faster) SFX.faster();
  const base = S.r === 0 && S.tries > 1 ? T.monthRetry : T.month;                // a retry gets back into play fast
  setPhase('month', (base + (S.faster ? T.faster : 0)) / Math.sqrt(S.speed));
}
function enterCommand() {
  const r = S.rounds[S.r];
  S.gid = r.g; S.game = GAMES[r.g]; S.gs = S.game.init(r.lv); S.resolveAt = null; S.frozen = 1; S.lastTick = 0;
  SFX.command(); setPhase('command', T.command / Math.sqrt(S.speed));
}
function enterPlay() { setPhase('play', S.game.duration(S.rounds[S.r].lv) / S.speed); }
function enterVerdict() {
  S.results.push(true); SFX.win(); burst(W / 2, 90, 20, [C.yolk, C.paper, C.mint, C.cobalt], { up: 40 });
  setPhase('verdict', T.verdict / Math.sqrt(S.speed));
}
function enterFail() { MUSIC.stop(); SFX.lose(); setPhase('fail'); }
function nextRound() { S.r++; if (S.r < S.rounds.length) enterMonth(); else enterResult(); }
function enterResult() { MUSIC.stop(); if (!S.skipped) SFX.fanfare(); setPhase('result'); }
function skipToInvite() { S.skipped = true; S.practice = false; S.rounds = ROUNDS; S.results = []; enterResult(); }
function goTitle() { MUSIC.stop(); P.length = 0; setPhase('title'); }

function update(dt) {
  MUSIC.tick(); stepParticles(dt); S.shake = Math.max(0, S.shake - dt * 40);
  if (S.phase === 'month') { if (S.t >= S.dur) enterCommand(); }
  else if (S.phase === 'command') { if (S.t >= S.dur) enterPlay(); }
  else if (S.phase === 'play') {
    const gs = S.gs;
    S.game.update(gs, dt * S.speed);
    if (!gs.result && S.t >= S.dur) gs.result = S.game.timeout(gs);
    if (gs.result) {
      if (S.resolveAt == null) { S.resolveAt = S.t; S.frozen = clamp(1 - S.t / S.dur, 0, 1); }
      if (gs.result === 'win') { if (S.t - S.resolveAt >= T.resolve) enterVerdict(); }
      else if (S.t - S.resolveAt >= T.failDelay) enterFail();
    } else {
      const left = S.dur - S.t;
      if (left < 1.2 && S.t - S.lastTick > 0.24) { S.lastTick = S.t; SFX.tick(); }
    }
  }
  else if (S.phase === 'verdict') { S.game.update(S.gs, dt * S.speed); if (S.t >= S.dur) nextRound(); }
  else if (S.phase === 'fail') { S.game.update(S.gs, dt); }
  else if (S.phase === 'result') {
    if (!S.skipped && S.t < 2 && Math.random() < 0.3) burst(rnd(20, W - 20), -10, 3, [C.yolk, C.tomato, C.cobalt, C.paper], { v0: 20, v1: 90, up: 0, g: 260, life: 2.4 });
  }
}

/* ---- buttons: drawn and registered in the same call, hit-tested on release ---- */
const HOT = []; let pressed = null;
function chip(id, str, cx, cy, bg, fg, fn, size, hgt) {
  size = size || 16; hgt = hgt || 36;
  setFont(size, true);
  const w = Math.min(W - 32, ctx.measureText(str).width + 30), x = cx - w / 2, y = cy - hgt / 2, dn = pressed === id ? 2 : 0;
  HOT.push({ id, x: x - 3, y: y - 4, w: w + 6, h: hgt + 8, fn });
  ctx.save(); ctx.translate(dn, dn);
  paper(bg, () => rr(x, y, w, hgt, hgt / 2), { shadow: dn ? 1 : 4 }); label(str, cx, cy + 1, size, fg, { body: true, maxW: w - 20 });
  ctx.restore();
  return w;
}
function chipRow(items, cy, bg, fg, size) {
  setFont(size || 15, true);
  const ws = items.map(it => Math.min(W - 32, ctx.measureText(it.str).width + 30)), gap = 10, tot = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  let x = W / 2 - tot / 2;
  items.forEach((it, i) => { chip(it.id, it.str, x + ws[i] / 2, cy, bg, fg, it.fn, size || 15); x += ws[i] + gap; });
}
function muteButton() {
  const x = W - 34, y = 36;
  HOT.push({ id: 'mute', x: x - 22, y: y - 22, w: 44, h: 44, fn: () => AU.setMuted(!AU.muted) });
  paper(C.paper, () => disc(x, y, 18), { shadow: 3 });
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x - 10, y - 4); ctx.lineTo(x - 5, y - 4); ctx.lineTo(x + 1, y - 9); ctx.lineTo(x + 1, y + 9); ctx.lineTo(x - 5, y + 4); ctx.lineTo(x - 10, y + 4); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  if (AU.muted) { ctx.strokeStyle = C.tomato; ctx.beginPath(); ctx.moveTo(x + 5, y - 4); ctx.lineTo(x + 12, y + 4); ctx.moveTo(x + 12, y - 4); ctx.lineTo(x + 5, y + 4); ctx.stroke(); }
  else { ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.arc(x + 2, y, 6, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 2, y, 10.5, -0.8, 0.8); ctx.stroke(); }
}

/* ---- the candle that times every round ---- */
function drawCandle(frac) {
  const x0 = 30, y = H - 46, h = 16, len = 16 + (W - 60 - 34) * frac, low = frac < 0.3;
  paper(C.paper, () => rr(x0 - 12, y - 5, 16, h + 10, 6), { shadow: 3 });
  paper(C.paper, () => rr(x0, y, len, h, 8), { shadow: 3 });
  ctx.save(); rr(x0, y, len, h, 8); ctx.clip(); ctx.strokeStyle = low ? C.tomato : C.cobalt; ctx.lineWidth = 7;
  for (let sx = x0 - 20; sx < x0 + len + 20; sx += 20) { ctx.beginPath(); ctx.moveTo(sx, y + h + 3); ctx.lineTo(sx + 14, y - 3); ctx.stroke(); }
  ctx.restore();
  rr(x0, y, len, h, 8); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
  const fx = x0 + len + 5, fl = 1 + Math.sin(S.time * (low ? 40 : 15)) * 0.1 + (low ? 0.2 : 0);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + len, y + h / 2); ctx.quadraticCurveTo(fx, y + h / 2, fx, y + 1); ctx.stroke();
  if (frac > 0.001) {
    ctx.save(); ctx.translate(fx, y); ctx.scale(fl, fl);
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(12, -9, 7, -1); ctx.quadraticCurveTo(0, 5, -7, -1); ctx.quadraticCurveTo(-12, -9, 0, -24); ctx.closePath();
    ctx.fillStyle = low ? C.tomato : C.yolk; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -5, 3.2, 5, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill();
    ctx.restore();
  }
}
function drawHint() {
  const str = STR.games[S.gid].hint, size = fitSize(str, 16, W - 120, true);
  setFont(size, true); const w = ctx.measureText(str).width + 28;
  paper(C.ink, () => rr(W / 2 - w / 2, 20, w, 32, 16), { shadow: 0, noStroke: true });
  label(str, W / 2, 37, size, C.paper, { body: true });
}
function drawCommand() {
  ctx.fillStyle = 'rgba(27,23,48,.5)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const pop = easeOutBack(S.t / 0.22);
  sticker(STR.games[S.gid].command, W / 2, H * 0.36, 66 * pop, C.yolk, C.ink, -0.06, W - 28);
  if (S.t > 0.12) gestureIcon(S.game.icon, W / 2, H * 0.36 + 96, S.t);
}
function drawVerdict() {
  const win = S.gs.result === 'win', pop = easeOutBack(S.t / 0.2), g = STR.games[S.gid];
  ctx.save(); ctx.translate(56, 74); ctx.scale(pop, pop); ctx.rotate(win ? -0.14 : 0.12);
  paper(win ? C.mint : C.tomato, () => disc(0, 0, 34), { shadow: 5, lw: 3.5 });
  ctx.strokeStyle = C.paper; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (win) { ctx.moveTo(-15, 1); ctx.lineTo(-4, 12); ctx.lineTo(16, -11); } else { ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); }
  ctx.stroke(); ctx.restore();
  sticker(win ? g.win : g.lose, W / 2 + 38, 74, 32 * pop, C.paper, C.ink, win ? 0.03 : -0.03, W - 120);
}
function drawFail() {
  const g = STR.games[S.gid], cx = W / 2, cw = W - 44, tw = cw - 44, k = easeOutBack(S.t / 0.22);
  ctx.fillStyle = `rgba(27,23,48,${0.55 * clamp(S.t / 0.15, 0, 1)})`; ctx.fillRect(-20, -20, W + 40, H + 40);
  const why = wrap(g.why, 18, tw, true, 900), fix = wrap(g.fix, 15.5, tw, true, 700);
  const yBtn = 92 + why.length * 24 + 4 + fix.length * 21 + 26, yNote = yBtn + 40, ySkip = yNote + 30, ch = ySkip + 31;
  const top = Math.max(64, H * 0.47 - ch / 2);
  ctx.save(); ctx.translate(cx, top + ch / 2); ctx.scale(k, k); ctx.translate(-cx, -(top + ch / 2));
  paper(C.paper, () => rr(cx - cw / 2, top, cw, ch, 20), { shadow: 7 });
  ctx.save(); ctx.translate(cx, top); ctx.rotate(0.1);
  paper(C.tomato, () => disc(0, 0, 28), { shadow: 4 });
  ctx.strokeStyle = C.paper; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, 10); ctx.moveTo(10, -10); ctx.lineTo(-10, 10); ctx.stroke();
  ctx.restore();
  label(g.lose, cx, top + 56, 38, C.tomato, { maxW: tw });
  let y = top + 92;
  for (const ln of why) { label(ln, cx, y, 18, C.ink, { body: true }); y += 24; }
  y += 4;
  for (const ln of fix) { label(ln, cx, y, 15.5, C.ink, { body: true, weight: 700 }); y += 21; }
  const mark = HOT.length;
  chip('retry', STR.retry, cx, top + yBtn, C.yolk, C.ink, restart, 20, 48);
  label(STR.retryNote, cx, top + yNote, 12, 'rgba(27,23,48,.6)', { body: true, weight: 700, maxW: tw });
  chip('skip', STR.skip, cx, top + ySkip, C.ink, C.paper, skipToInvite, 13, 30);
  if (S.t < 0.35) HOT.length = mark;                                               // a tap still in flight from the round cannot press these
  ctx.restore();
}
function drawDots(cy) {
  const n = S.rounds.length, r = 11, gap = 10; let x = W / 2 - (n * r * 2 + (n - 1) * gap) / 2 + r;
  for (let i = 0; i < n; i++, x += r * 2 + gap) {
    const done = i < S.results.length, cur = i === S.results.length && S.phase !== 'result';
    if (done) {
      const win = S.results[i], px = x;
      paper(win ? C.mint : C.tomato, () => disc(px, cy, r), { shadow: 2, lw: 2.5 });
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if (win) { ctx.moveTo(x - 5, cy); ctx.lineTo(x - 1.5, cy + 4); ctx.lineTo(x + 5.5, cy - 4); } else { ctx.moveTo(x - 4, cy - 4); ctx.lineTo(x + 4, cy + 4); ctx.moveTo(x + 4, cy - 4); ctx.lineTo(x - 4, cy + 4); }
      ctx.stroke();
    } else if (cur) { const px = x, k = 1 + Math.sin(S.time * 10) * 0.12; paper(C.paper, () => disc(px, cy, r * k), { shadow: 2, lw: 2.5 }); }
    else { ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(27,23,48,.45)'; disc(x, cy, r - 1); ctx.stroke(); }
  }
}
function bigWord(str, x, y, size, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  const s = fitSize(str, size, W - 60, false);
  label(str, 5, 6, s, 'rgba(27,23,48,.35)', { stroke: 'rgba(27,23,48,.35)', sw: 10 });
  label(str, 0, 0, s, C.paper, { stroke: C.ink, sw: 10 });
  ctx.restore();
}

function drawTitle() {
  sunburst(W / 2, H * 0.5, C.cobalt, '#4263FF', RM ? 0 : S.time * 0.12);
  const ps = fitSize(STR.proto, 13, W - 130, true, 700); setFont(ps, true, 700); const pw = ctx.measureText(STR.proto).width + 24;
  paper(C.ink, () => rr(W / 2 - pw / 2, 22, pw, 28, 14), { shadow: 0, noStroke: true }); label(STR.proto, W / 2, 37, ps, C.paper, { body: true, weight: 700 });
  bigWord(STR.title1, W / 2 - 22, H * 0.165, 84, -0.07);
  bigWord(STR.title2, W / 2 + 26, H * 0.165 + 74, 84, -0.07);
  sticker(STR.subtitle, W / 2 + 34, H * 0.165 + 138, 22, C.yolk, C.ink, 0.04, W - 80);
  const by = H * 0.54 + (RM ? 0 : Math.sin(S.time * 2.4) * 4), blink = (S.time % 3.2) > 3.0;
  baby(W / 2, by, 1, blink ? 'happy' : 'neutral', { onesie: C.tomato });
  partyHat(W / 2 + 8, by - 40, 0.9);
  sticker(STR.start, W / 2, H * 0.775, 30 * (1 + (RM ? 0 : Math.sin(S.time * 5) * 0.04)), C.paper, C.ink, -0.03, W - 80);
  label(STR.practice, W / 2, H - 104, 13, C.paper, { body: true, weight: 700, maxW: W - 40 });
  chipRow(['burp', 'shhh', 'catch'].map(id => ({ id: 'p-' + id, str: STR.games[id].name, fn: () => startRun(id) })), H - 74, C.yolk, C.ink, 15);
  chip('skip', STR.skip, W / 2, H - 30, C.ink, C.paper, skipToInvite, 13, 30);
  muteButton();
}
function drawMonth() {
  sunburst(W / 2, H * 0.4, C.yolk, '#FFD566', RM ? 0 : S.time * 0.3);
  const pop = easeOutBack(S.t / 0.25);
  label((S.practice ? STR.round : STR.month).toUpperCase(), W / 2, H * 0.2, 30, C.ink, { maxW: W - 120 });
  ctx.save(); ctx.translate(W / 2, H * 0.37); ctx.scale(pop, pop);
  label(String(S.r + 1), 6, 7, 150, 'rgba(27,23,48,.3)'); label(String(S.r + 1), 0, 0, 150, C.paper, { stroke: C.ink, sw: 12 });
  ctx.restore();
  sticker(S.practice ? STR.games[S.rounds[S.r].g].name : (STR.monthTag[S.r] || ''), W / 2, H * 0.55, 26, C.paper, C.ink, -0.03, W - 60);
  if (S.faster) { const k = easeOutBack((S.t - 0.4) / 0.2); if (S.t > 0.4) sticker(STR.faster, W / 2, H * 0.69, 54 * k, C.tomato, C.paper, 0.07 + (RM ? 0 : Math.sin(S.time * 30) * 0.02), W - 50); }
  drawDots(H - 92);
  chip('skip', STR.skip, W / 2, H - 38, C.ink, C.paper, skipToInvite, 13, 30);
  muteButton();
}
function drawResult() {
  sunburst(W / 2, H * 0.3, C.mint, '#43D0AE', RM ? 0 : S.time * 0.1);
  if (S.skipped) sticker(STR.skipped, W / 2, 86, 24, C.paper, C.ink, -0.02, W - 110);
  else {
    sticker(STR.madeIt, W / 2, 76, 38, C.paper, C.ink, -0.03, W - 110);
    label(fmt(STR.tries, { n: S.tries }), W / 2, 130, 15, C.ink, { body: true, weight: 700, maxW: W - 60 });
  }
  const cy = Math.max(300, H * 0.56);
  ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(-0.015);
  paper(C.paper, () => rr(-150, -96, 300, 192, 18), { shadow: 7 });
  ctx.setLineDash([7, 7]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(27,23,48,.35)'; rr(-140, -86, 280, 172, 12); ctx.stroke(); ctx.setLineDash([]);
  label(STR.inviteTitle, 0, -52, 36, C.tomato, { maxW: 250 });
  STR.invite.forEach((ln, i) => label(ln, 0, -12 + i * 25, 17, C.ink, { body: true, maxW: 250 }));
  label(STR.inviteNote, 0, 70, 11.5, 'rgba(27,23,48,.6)', { body: true, weight: 700, maxW: 256 });
  ctx.restore();
  chipRow([{ id: 'again', str: STR.again, fn: () => startRun() }, { id: 'title', str: STR.toTitle, fn: goTitle }], H - 58, C.yolk, C.ink, 17);
  muteButton();
}

function render() {
  ctx.setTransform(SC * DPR, 0, 0, SC * DPR, 0, 0);
  HOT.length = 0;
  ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (S.shake > 0 && !RM) ctx.translate(rnd(-1, 1) * S.shake, rnd(-1, 1) * S.shake);
  if (S.phase === 'title') drawTitle();
  else if (S.phase === 'month') drawMonth();
  else if (S.phase === 'result') drawResult();
  else {
    S.game.draw(S.gs);
    const frac = S.phase === 'command' ? 1 : S.resolveAt != null ? S.frozen : clamp(1 - S.t / S.dur, 0, 1);
    drawCandle(frac);
    if (S.phase === 'command') drawCommand();
    else if (S.phase === 'verdict') drawVerdict();
    else if (S.phase === 'fail') drawFail();
    else drawHint();
  }
  drawParticles();
  ctx.restore();
}

/* ============================ INPUT ============================ */
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / SC, y: (e.clientY - r.top) / SC }; }
function hitTest(p) { for (let i = HOT.length - 1; i >= 0; i--) { const b = HOT[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; }
const playing = () => S.phase === 'play' && S.gs && !S.gs.result;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AU.unlock();
  const p = pos(e), b = hitTest(p); pressed = b ? b.id : null;
  if (!b && playing() && S.game.down) S.game.down(S.gs, p.x, p.y);
});
cv.addEventListener('pointermove', e => { if (playing() && S.game.move) { const p = pos(e); S.game.move(S.gs, p.x, p.y); } });
cv.addEventListener('pointerup', e => {
  AU.unlock();
  const b = hitTest(pos(e)), was = pressed; pressed = null;
  if (b && b.id === was) { SFX.tap(); b.fn(); }
  else if (!was && S.phase === 'title' && S.t > 0.25) startRun();
});
cv.addEventListener('pointercancel', () => { pressed = null; });
cv.addEventListener('click', () => AU.unlock());
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault(); AU.unlock();
    if (S.phase === 'title' || S.phase === 'result') startRun();
    else if (S.phase === 'fail') { if (S.t > 0.35) restart(); }
    else if (playing() && S.game.down) S.game.down(S.gs, S.gs.tx != null ? S.gs.tx : W / 2, H / 2);
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    if (playing() && S.game.key) { e.preventDefault(); S.game.key(S.gs, e.code === 'ArrowLeft' ? -1 : 1); }
  } else if (e.code === 'KeyM') AU.setMuted(!AU.muted);
});
document.addEventListener('visibilitychange', () => { if (!AU.ctx) return; try { if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); } catch (e) {} });
window.addEventListener('resize', resize);

/* ============================ BOOT ============================ */
if (document.fonts && document.fonts.load) {
  document.fonts.load("400 40px 'Lilita One'").then(f => { if (f && f.length) DISPLAY_W = 400; }).catch(() => {});
  document.fonts.load('900 16px Nunito').catch(() => {}); document.fonts.load('700 16px Nunito').catch(() => {});
}
resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  S.time += dt; S.t += dt;
  update(dt); render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = { S, BEAT, GAMES, HOT };   // handle for playtests and debugging
