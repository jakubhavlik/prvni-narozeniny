'use strict';

const ROUNDS = CONFIG.rounds, T = CONFIG.timings, BASE_BPM = CONFIG.baseBpm;

/* ============================ LANGUAGE ============================
   One file per language in js/lang. The chosen one is laid over English, so a missing key shows English, never a blank. */
const LANG_CODES = Object.keys(window.LANGS);
const overlay = (base, over) => {
  if (Array.isArray(base) || typeof base !== 'object') return over === undefined ? base : over;
  const out = {}; for (const k of Object.keys(base)) out[k] = overlay(base[k], over && over[k]); return out;
};
let STR, LANG;
function setLang(code) {
  LANG = LANGS[code] ? code : 'en'; STR = overlay(LANGS.en.texts, LANGS[LANG].texts);
  document.documentElement.lang = LANG;
}
function chooseLang(code) {   // a flag tap: remembered on this device
  setLang(code);
  try { localStorage.setItem('fym.langChosen', LANG); } catch (e) {}
}
function initialLang() {   // Czech, unless this device picked a flag before
  let saved = null; try { saved = localStorage.getItem('fym.langChosen'); } catch (e) {}
  return saved && LANGS[saved] ? saved : 'cs';
}
setLang(initialLang());

/* ============================ SETUP ============================ */
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const C = { ink:'#1B1730', paper:'#FFF8EC', yolk:'#FFC83D', tomato:'#FF5C4D', mint:'#2EC4A0', cobalt:'#3355FF',
            night:'#1C2452', skin:'#FFD3B0', cheek:'#FF8FA3', hair:'#6B4226', hand:'#F4B183' };
const DISPLAY = "'Baloo 2','Arial Rounded MT Bold',ui-rounded,system-ui,sans-serif";
const BODY = "'Nunito',ui-rounded,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
let W = 360, H = 640, SC = 1, DPR = 1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOutBack = t => { t = clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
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
  ctx.font = body ? `${weight || 900} ${size}px ${BODY}` : `800 ${size}px ${DISPLAY}`;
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

/* Placeholder baby. In phase 3 the head becomes a photo cut-out with three expressions, so every pose shares babyHead().
   Poses: sit (default), stand (o.lean tilts her about her feet), crawl (side view, facing right, o.step moves the limbs),
   lie (seen from above, hips at local y 118). o.eyeOpen and o.mouthOpen run from 0 to 1 and apply to the neutral face. */
const POSES = {
  sit(c) {
    paper(c, () => rr(-36, 30, 72, 78, 28));
    paper(C.skin, () => disc(-42, 58, 11), { shadow: 0 }); paper(C.skin, () => disc(42, 58, 11), { shadow: 0 });
  },
  stand(c, st) {
    paper(C.skin, () => rr(-28, 118, 22, 74 - Math.max(0, Math.sin(st)) * 6, 10), { shadow: 0 });
    paper(C.skin, () => rr(6, 118, 22, 74 - Math.max(0, -Math.sin(st)) * 6, 10), { shadow: 0 });
    paper(c, () => rr(-34, 36, 68, 92, 26));
    paper(C.skin, () => rr(-94, 44, 64, 18, 9), { shadow: 0 }); paper(C.skin, () => rr(30, 44, 64, 18, 9), { shadow: 0 });
  },
  crawl(c, st) {
    const a = Math.sin(st) * 9;
    for (const [x, r] of [[-26 - a, 11], [-104 + a, 13]]) paper(C.skin, () => disc(x, 84, r), { shadow: 0 });
    paper(c, () => rr(-124, 12, 108, 58, 28));
    for (const [x, r] of [[-4 + a, 11], [-84 - a, 13]]) paper(C.skin, () => disc(x, 86, r), { shadow: 0 });
  },
  lie(c, st) {
    const k = Math.sin(st) * 8;
    paper(C.skin, () => rr(-32, 120 + k, 24, 54, 12), { shadow: 0 }); paper(C.skin, () => rr(8, 120 - k, 24, 54, 12), { shadow: 0 });
    paper(C.skin, () => rr(-86, 46, 52, 18, 9), { shadow: 0 }); paper(C.skin, () => rr(34, 46, 52, 18, 9), { shadow: 0 });
    paper(c, () => rr(-38, 32, 76, 100, 30));
  },
};
function baby(x, y, s, mood, o) {
  o = o || {};
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(s * (o.sx || 1), s * (o.sy || 1));
  if (o.lean) { ctx.translate(0, 192); ctx.rotate(o.lean); ctx.translate(0, -192); }
  if (!o.headOnly) POSES[o.pose || 'sit'](o.onesie || C.yolk, o.step || 0);
  babyHead(mood, o);
  ctx.restore();
}
function babyHead(mood, o) {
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
    const eo = o.eyeOpen == null ? 1 : clamp(o.eyeOpen, 0, 1), mo = o.mouthOpen || 0;
    if (eo < 0.12) { ctx.beginPath(); ctx.arc(-ex, ey, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, ey, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else for (const x of [-ex, ex]) {
      ctx.beginPath(); ctx.ellipse(x, ey + 4.5 * (1 - eo), 4.5, 4.5 * eo, 0, 0, TAU); ctx.fill();
      if (eo < 0.95) { ctx.beginPath(); ctx.moveTo(x - 7, ey + 9 * (1 - eo) - 4); ctx.lineTo(x + 7, ey + 9 * (1 - eo) - 4); ctx.stroke(); }
    }
    if (mo > 0.05) {
      ctx.beginPath(); ctx.ellipse(0, 16, 10, 3 + 11 * mo, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.tomato; ctx.beginPath(); ctx.ellipse(0, 16 + 7 * mo, 6, 3 * mo, 0, 0, TAU); ctx.fill();
    } else { ctx.beginPath(); ctx.arc(0, 13, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  }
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
/* The guide finger. The same white glove shows what to do on the command card and inside every scene,
   so "copy the finger" only has to be learned once. Its fingertip is at (x, y). */
function finger(x, y, s, rot, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot == null ? 0.3 : rot); ctx.scale(s, s);
  if (alpha != null) ctx.globalAlpha = clamp(alpha, 0, 1);
  paper(C.paper, () => rr(7, 19, 11, 20, 5.5), { shadow: 0 });                      // three curled fingers
  paper(C.paper, () => rr(17, 21, 11, 20, 5.5), { shadow: 0 });
  paper(C.paper, () => rr(27, 24, 10, 18, 5), { shadow: 0 });
  paper(C.paper, () => rr(-9, 28, 46, 34, 13), { shadow: 3 });                      // palm
  paper(C.paper, () => { ctx.beginPath(); ctx.ellipse(-15, 40, 7, 12, 0.6, 0, TAU); }, { shadow: 0 });   // thumb
  paper(C.paper, () => rr(-8, -4, 16, 48, 8), { shadow: 0 });                       // index finger
  ctx.restore();
}
function gestureIcon(kind, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  paper(C.ink, () => disc(0, 0, 42), { shadow: 4 });
  if (kind === 'tap') {
    const p = (t * 2.2) % 1, down = p < 0.4;
    if (down) { ctx.globalAlpha = 1 - p / 0.4; ctx.strokeStyle = C.yolk; ctx.lineWidth = 4; disc(-2, -12, 8 + p * 50); ctx.stroke(); ctx.globalAlpha = 1; }
    finger(-8 - (down ? 0 : 2), -18 + (down ? 0 : 8), 0.66);
  } else if (kind === 'still') {
    finger(-8, -19, 0.66);
    ctx.strokeStyle = C.tomato; ctx.lineWidth = 7; ctx.lineCap = 'round'; disc(0, 0, 31); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(22, 22); ctx.stroke();
  } else if (kind === 'swipe') {
    const p = (t * 1.4) % 1, dx = lerp(-20, 20, easeInOut(p));
    ctx.strokeStyle = C.yolk; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const off of [14, 26]) { ctx.globalAlpha = 1 - off / 40; ctx.beginPath(); ctx.moveTo(dx - off - 4, -22); ctx.lineTo(dx - off + 3, -15); ctx.lineTo(dx - off - 4, -8); ctx.stroke(); }
    ctx.globalAlpha = 1; finger(dx - 4, -18, 0.66, 0.6);
  } else {
    const dx = Math.sin(t * 7) * 13;
    ctx.strokeStyle = C.yolk; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(-26, -22); ctx.lineTo(-33, -15); ctx.lineTo(-26, -8); ctx.moveTo(26, -22); ctx.lineTo(33, -15); ctx.lineTo(26, -8); ctx.stroke();
    finger(dx - 8, -18, 0.66);
  }
  ctx.restore();
}

/* In-scene guides. Shown from the start of a round until the player does the right thing. */
function tapHint(x, y, p) {     // p = 0..1 inside the beat: the finger presses as the beat lands and lifts in between
  const down = p > 0.85 || p < 0.15, lift = down ? 0 : 6 + Math.sin(p * Math.PI) * 10;
  if (p < 0.3) { ctx.globalAlpha = 1 - p / 0.3; ctx.lineWidth = 4; ctx.strokeStyle = C.paper; disc(x, y, 14 + p * 60); ctx.stroke(); ctx.globalAlpha = 1; }
  paper(C.yolk, () => disc(x, y, down ? 13 : 10), { shadow: 0 });
  finger(x - lift * 0.5, y + lift, 1, 0.5);
}
function handsOff(x, y, frac, k) {   // "don't": the guide finger crossed out, inside a ring that drains with the time left
  ctx.save(); ctx.translate(x, y); ctx.scale(k || 1, k || 1);
  paper(C.ink, () => disc(0, 0, 46), { shadow: 4 });
  finger(-8, -19, 0.66);
  ctx.lineCap = 'round'; ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,248,236,.22)'; disc(0, 0, 33); ctx.stroke();
  ctx.strokeStyle = C.tomato;
  if (frac > 0.004) { ctx.beginPath(); ctx.arc(0, 0, 33, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0, 1)); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-23, -23); ctx.lineTo(23, 23); ctx.stroke();
  ctx.restore();
}
function chevron(x, y, dir) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, col] of [[11, C.ink], [5.5, C.yolk]]) {
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath();
    ctx.moveTo(x - dir * 6, y - 10); ctx.lineTo(x + dir * 6, y); ctx.lineTo(x - dir * 6, y + 10); ctx.stroke();
  }
}
function chevronsAlong(x0, y0, x1, y1) {   // chevrons marching from (x0, y0) toward (x1, y1)
  const len = Math.hypot(x1 - x0, y1 - y0); if (len < 8) return;
  const n = Math.max(1, Math.round(len / 30)), ph = (S.time * 2.2) % 1, a = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i < n; i++) { const k = (i + ph) / n; ctx.save(); ctx.translate(lerp(x0, x1, k), lerp(y0, y1, k)); ctx.rotate(a); chevron(0, 0, 1); ctx.restore(); }
}
function dashed(path) { ctx.setLineDash([8, 6]); ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; path(); ctx.stroke(); ctx.setLineDash([]); }
function slot(x, y, w, h, r) {   // dashed outline: something belongs here
  paper('rgba(255,248,236,.4)', () => rr(x - w / 2, y - h / 2, w, h, r), { shadow: 0, noStroke: true });
  dashed(() => rr(x - w / 2, y - h / 2, w, h, r));
}
function dragLoop(x0, y0, x1, y1) {   // the guide finger drags from (x0, y0) to (x1, y1), over and over
  const u = (S.time * 0.9) % 1, a = u < 0.1 ? u / 0.1 : u > 0.8 ? (1 - u) / 0.2 : 1, k = easeInOut(clamp(u / 0.7, 0, 1));
  finger(lerp(x0, x1, k), lerp(y0, y1, k), 0.95, 0.3, a);
}
function underGuide(hx, tx, y) {   // Catch and Steady: where the hand belongs, and which way to move it
  const dir = Math.sign(tx - hx) || 1;
  slot(tx, y + 9, 84, 58, 24);
  chevronsAlong(hx + dir * 44, y + 6, tx - dir * 36, y + 6);
}
function swipeLoop(x, y, dx, dy, span) {   // the guide finger sweeps through (x, y) along (dx, dy), chevrons ahead of it
  const u = (S.time * 1.2) % 1, k = easeInOut(clamp(u / 0.75, 0, 1)), a = u < 0.08 ? u / 0.08 : u > 0.75 ? (1 - u) / 0.25 : 1;
  chevronsAlong(x - dx * span * 0.2, y - dy * span * 0.2, x + dx * span * 0.6, y + dy * span * 0.6);
  finger(x + dx * span * (k - 0.5), y + dy * span * (k - 0.5), 1, 0.3, a);
}
function pressFinger(x, y, down) {   // the guide finger over (x, y): pressing with a ripple when down, hovering lifted otherwise
  if (down) { const p = (S.time * 2.4) % 1; ctx.globalAlpha = 1 - p; ctx.lineWidth = 4; ctx.strokeStyle = C.paper; disc(x, y, 14 + p * 40); ctx.stroke(); ctx.globalAlpha = 1; }
  const lift = down ? 0 : 16;
  finger(x - lift * 0.5, y + lift, 1, 0.5);
}
function pips(n, have, x, y) {   // how many times: a row of pips that fill up
  const gap = 30, x0 = x - (n - 1) * gap / 2;
  for (let i = 0; i < n; i++) paper(i < have ? C.yolk : 'rgba(255,248,236,.35)', () => disc(x0 + i * gap, y, 10), { shadow: i < have ? 3 : 0, lw: 2.5 });
}
function swipeFrom(gs, x, y, min) {   // the stroke direction once the pressed pointer has moved min from where the stroke began
  if (!gs.press) return null;
  const dx = x - gs.press.x, dy = y - gs.press.y, d = Math.hypot(dx, dy);
  if (d < min) return null;
  gs.press = { x, y }; return { x: dx / d, y: dy / d };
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
            shake: 0, lastTick: 0, menu: null };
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
    pips(gs.need, gs.hits, W / 2, cy - 128);
    if (gs.msgT > 0 && !gs.result) sticker(gs.msg, W / 2, cy + 176, 24, gs.msgGood ? C.paper : C.ink, gs.msgGood ? C.ink : C.paper, gs.msgGood ? -0.04 : 0.04);
    if (!gs.result && gs.hits === 0) { const b = BEAT.now(); tapHint(W / 2 - 104, cy + 70, b - Math.floor(b)); }   // hint until the first good tap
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
      if (gs.result !== 'win') handsOff(cx, Math.min(H - 112, cy + 200), timeLeft(), 1 + (RM ? 0 : Math.sin(S.time * 4) * 0.03));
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
    const hinting = !gs.result && next && Math.abs(gs.hx - next.lx) > 30;
    if (hinting) underGuide(gs.hx, next.lx, gs.handY);
    hand(gs.hx, gs.handY, 1.12, 0, 46);
    let n = 0; for (const it of gs.items) if (it.state === 'caught') { drawItem(it, gs.hx - 12 + n * 26, gs.handY - 20, -0.2 + n * 0.5); n++; }
    if (hinting) dragLoop(gs.hx, gs.handY + 12, next.lx, gs.handY + 12);
  },
};

/* --- Peekaboo: tap while her face is out from behind the blanket. One pip per peek. --- */
GAMES.peek = {
  icon: 'tap',
  duration: () => 5.0,
  init(lv) { return { lv, need: lv === 1 ? 2 : 3, hits: 0, vis: false, left: 0.6, peeks: 0, scored: false, drop: 0, squash: 0, wig: 0, result: null, rt: 0 }; },
  down(gs) {
    if (gs.vis && !gs.scored) {
      gs.scored = true; gs.hits++; gs.squash = 1; SFX.good(gs.hits); buzz(15); burst(W / 2, H * 0.5 - 4, 8, [C.paper, C.yolk]);
      if (gs.hits >= gs.need) { gs.result = 'win'; burst(W / 2, H * 0.5 - 60, 16, [C.mint, C.paper, C.yolk], { up: 160 }); }
    } else if (!gs.vis) { gs.wig = 1; SFX.tap(); }
  },
  update(gs, dt) {
    if (gs.result) gs.rt += dt;
    else if ((gs.left -= dt) <= 0) {
      gs.vis = !gs.vis;
      if (gs.vis) { gs.left = gs.peeks ? 0.9 : 1.2; gs.peeks++; gs.scored = false; } else gs.left = 0.5;
    }
    gs.drop += ((gs.vis || gs.result ? 1 : 0) - gs.drop) * Math.min(1, dt * 14);
    gs.squash = Math.max(0, gs.squash - dt * 5); gs.wig = Math.max(0, gs.wig - dt * 4);
  },
  timeout() { return 'lose'; },
  draw(gs) {
    const cy = H * 0.5, hy = cy - 10;
    sunburst(W / 2, cy, C.cheek, '#FFA3B4', RM ? 0 : S.time * 0.2);
    const mood = gs.result === 'lose' ? 'cry' : gs.result === 'win' || gs.squash > 0.2 ? 'happy' : 'surprised';
    baby(W / 2, hy, 1.3, mood, { sx: 1 + gs.squash * 0.1, sy: 1 - gs.squash * 0.08 });
    const thrown = gs.result === 'win' ? gs.rt : 0;
    ctx.save(); ctx.translate(W / 2, lerp(hy - 50, hy + 54, gs.drop) + 70 - thrown * 900); ctx.rotate(Math.sin(S.time * 40) * gs.wig * 0.05 + thrown * 5);
    paper(C.mint, () => rr(-82, -70, 164, 140, 18));
    ctx.strokeStyle = C.paper; ctx.lineWidth = 6; ctx.beginPath(); for (const y of [-38, 0, 38]) { ctx.moveTo(-72, y); ctx.lineTo(72, y); } ctx.stroke();
    if (!thrown) { paper(C.skin, () => disc(-42, -70, 12), { shadow: 0 }); paper(C.skin, () => disc(42, -70, 12), { shadow: 0 }); }
    ctx.restore();
    pips(gs.need, gs.hits, W / 2, hy - 112);
    if (!gs.result && gs.hits === 0) pressFinger(lerp(W / 2 + 96, W / 2, gs.drop), lerp(hy + 30, hy + 6, gs.drop), gs.vis && gs.drop > 0.6);
  },
};

/* --- Sleep: stroke her forehead; every stroke closes her eyes a little more. The eyelids are the progress bar. --- */
GAMES.stroke = {
  icon: 'swipe',
  duration: () => 5.0,
  head: () => ({ x: W / 2, y: H * 0.42, r: 106 }),
  init(lv) { return { lv, need: lv === 1 ? 320 : 420, dist: 0, press: null, dir: 0, blink: 0, idle: 0, result: null, rt: 0 }; },
  down(gs, x, y) { gs.press = { x, y }; },
  up(gs) { gs.press = null; },
  move(gs, x, y) {
    if (!gs.press) return;
    const h = this.head(), p = gs.press, on = q => Math.hypot(q.x - h.x, q.y - h.y) <= h.r + 12;
    gs.press = { x, y };
    if (on(p) && on(gs.press)) this.rub(gs, Math.hypot(x - p.x, y - p.y), Math.sign(x - p.x));
  },
  key(gs, dir) { this.rub(gs, 90, dir); },
  rub(gs, d, dir) {
    if (gs.result || d <= 0) return;
    gs.dist += d; gs.idle = 0;
    if (dir && dir !== gs.dir) { if (gs.dir) { gs.blink = 1; AU.tone(330, 0.16, { type: 'sine', vol: 0.12, to: 290 }); } gs.dir = dir; }
    if (gs.dist >= gs.need) { gs.result = 'win'; SFX.good(4); }
  },
  update(gs, dt) { gs.idle += dt; gs.blink = Math.max(0, gs.blink - dt * 2.2); if (gs.result) gs.rt += dt; },
  timeout() { return 'lose'; },
  draw(gs) {
    const h = this.head(), p = clamp(gs.dist / gs.need, 0, 1), fy = h.y - 62;
    ctx.fillStyle = C.night; ctx.fillRect(-20, -20, W + 40, H + 40);
    paper('#DDE6FF', () => { ctx.beginPath(); ctx.ellipse(h.x, h.y + 20, 168, 120, 0, 0, TAU); });
    const shut = gs.result === 'win', eye = (1 - p) * (1 - Math.sin(gs.blink * Math.PI) * 0.7);
    baby(h.x, h.y, 2.3, shut ? 'sleep' : 'neutral', { headOnly: true, eyeOpen: eye });
    paper(C.mint, () => rr(-20, h.y + h.r - 6, W + 40, H, 40));
    if (shut) { const ph = (gs.rt * 0.6) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI); label('z', h.x + 70 + ph * 30, h.y - 90 - ph * 50, 22 + ph * 20, C.paper); ctx.globalAlpha = 1; }
    if (!gs.result && (p < 0.15 || gs.idle > 2.5)) {
      dashed(() => { ctx.beginPath(); ctx.moveTo(h.x - 70, fy + 8); ctx.quadraticCurveTo(h.x, fy - 14, h.x + 70, fy + 8); });
      chevron(h.x - 88, fy + 10, -1); chevron(h.x + 88, fy + 10, 1);
      const u = Math.sin(S.time * 3.2), t = (u + 1) / 2;
      finger(h.x + 70 * u, fy + 8 - 44 * t * (1 - t), 1, Math.PI - 0.3);
    }
  },
};

/* --- Feed: tap while her mouth is open. A miss lands on her cheek and costs nothing. --- */
GAMES.feed = {
  icon: 'tap',
  duration: () => 5.5,
  open: t => t % 1.4 >= 0.6,
  init(lv) { return { lv, need: lv === 1 ? 3 : 4, hits: 0, t: 0, spoon: 'idle', st: 0, eat: false, mouth: 0, chomp: 0, mess: [], result: null, rt: 0 }; },
  down(gs) {
    if (gs.spoon !== 'idle') return;
    gs.spoon = 'go'; gs.st = 0; gs.eat = this.open(gs.t) || this.open(gs.t + 0.15); SFX.tap();
  },
  update(gs, dt) {
    gs.t += dt; gs.st += dt; if (gs.result) gs.rt += dt;
    gs.chomp = Math.max(0, gs.chomp - dt * 5);
    if (gs.spoon === 'go' && gs.st >= 0.18) {
      gs.spoon = 'back'; gs.st = 0;
      const m = this.mouth();
      if (gs.eat) {
        gs.hits++; gs.chomp = 1; SFX.good(gs.hits); buzz(15); burst(m.x, m.y, 6, ['#FF9F43', C.paper]);
        if (gs.hits >= gs.need && !gs.result) gs.result = 'win';
      } else { gs.mess.push({ x: rnd(22, 36) * (Math.random() < 0.5 ? -1 : 1), y: rnd(2, 24), r: rnd(7, 11) }); SFX.splat(); }
    } else if (gs.spoon === 'back' && gs.st >= 0.3) gs.spoon = 'idle';
    const want = (gs.spoon === 'go' && gs.eat) || (!gs.result && this.open(gs.t)) ? 1 : 0;
    gs.mouth += (want - gs.mouth) * Math.min(1, dt * 16);
  },
  timeout() { return 'lose'; },
  mouth: () => ({ x: W / 2, y: H * 0.3 + 19 }),
  draw(gs) {
    const bx = W / 2, by = H * 0.3, m = this.mouth();
    ctx.fillStyle = '#FFE3B3'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#F6CF8E'; ctx.fillRect(-20, H * 0.62, W + 40, H);
    paper(C.tomato, () => rr(bx - 72, by - 44, 144, 176, 30));
    const mood = gs.result === 'lose' ? 'cry' : gs.result === 'win' || gs.chomp > 0.3 ? 'happy' : 'neutral';
    baby(bx, by, 1.05, mood, { mouthOpen: gs.mouth, sx: 1 + gs.chomp * 0.08, sy: 1 - gs.chomp * 0.06 });
    for (const s of gs.mess) paper('#FF9F43', () => disc(bx + s.x * 1.05, by + s.y * 1.05, s.r), { shadow: 0, lw: 2 });
    paper(C.paper, () => rr(bx - 104, by + 110, 208, 22, 11));
    pips(gs.need, gs.hits, bx, by - 94);
    const rest = { x: bx + 10, y: H - 250 }, bob = gs.mouth > 0.5 && gs.spoon === 'idle' ? Math.sin(S.time * 14) * 5 : 0;
    const k = gs.spoon === 'go' ? easeInOut(gs.st / 0.18) : gs.spoon === 'back' ? 1 - easeInOut(gs.st / 0.3) : 0;
    const sx = lerp(rest.x, m.x, k), sy = lerp(rest.y, m.y + 8, k) + bob;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + 6, sy + 8); ctx.lineTo(sx + 44, sy + 84); ctx.stroke();
    ctx.strokeStyle = '#C9CDD9'; ctx.lineWidth = 4.5; ctx.stroke();
    paper('#C9CDD9', () => { ctx.beginPath(); ctx.ellipse(sx, sy, 17, 11, 0, 0, TAU); }, { shadow: 2 });
    if (gs.spoon !== 'back') paper('#FF9F43', () => { ctx.beginPath(); ctx.ellipse(sx, sy - 3, 12, 7, 0, 0, TAU); }, { shadow: 0, lw: 2 });
    hand(sx + 50, sy + 96, 0.8, -0.45, 40);
    if (!gs.result && gs.hits === 0) pressFinger(sx + 26, sy + 46, gs.mouth > 0.5);
  },
};

/* --- Change: drag the used diaper to the bin, then the clean one onto her. A drop anywhere else glides back. --- */
GAMES.change = {
  icon: 'drag',
  duration: () => 6.0,
  init() {
    const by = H * 0.27, hips = { x: W / 2, y: by + 118 }, bin = { x: 74, y: H - 150 }, fresh = { x: W - 74, y: H - 150 };
    const item = home => ({ home, x: home.x, y: home.y, ox: 0, oy: 0, ret: false });
    return { by, hips, bin, fresh, items: [item(hips), item(fresh)], step: 0, held: false, flap: 0, kick: 0, result: null, rt: 0 };
  },
  target(gs) { return gs.step === 0 ? gs.bin : gs.hips; },
  hint(gs) { return STR.games.change[gs.step === 0 ? 'hint' : 'hint2']; },
  down(gs, x, y) {
    const it = gs.items[gs.step];
    if (it && Math.hypot(x - it.x, y - it.y) <= 60) { gs.held = true; it.ret = false; it.ox = it.x - x; it.oy = it.y - y; }
  },
  move(gs, x, y) { const it = gs.items[gs.step]; if (gs.held && it) { it.x = x + it.ox; it.y = y + it.oy; } },
  up(gs) {
    if (!gs.held) return;
    gs.held = false;
    const it = gs.items[gs.step], tg = this.target(gs);
    if (Math.hypot(it.x - tg.x, it.y - tg.y) <= 70) this.done(gs); else it.ret = true;
  },
  key(gs) { this.done(gs); },
  done(gs) {
    if (gs.step === 0) { gs.items[0].gone = true; gs.flap = 1; SFX.pop(); buzz(15); burst(gs.bin.x, gs.bin.y - 30, 10, [C.paper, '#B8F27C'], { up: 140 }); gs.step = 1; }
    else { const it = gs.items[1]; it.x = gs.hips.x; it.y = gs.hips.y; gs.kick = 1; SFX.good(2); buzz(20); burst(gs.hips.x, gs.hips.y, 12, [C.yolk, C.paper]); gs.step = 2; gs.result = 'win'; }
  },
  update(gs, dt) {
    if (gs.result) gs.rt += dt;
    gs.flap = Math.max(0, gs.flap - dt * 2.5); gs.kick = Math.max(0, gs.kick - dt * 1.5);
    for (const it of gs.items) if (it.ret) {
      it.x += (it.home.x - it.x) * Math.min(1, dt * 10); it.y += (it.home.y - it.y) * Math.min(1, dt * 10);
      if (Math.hypot(it.home.x - it.x, it.home.y - it.y) < 1) { it.x = it.home.x; it.y = it.home.y; it.ret = false; }
    }
  },
  timeout() { return 'lose'; },
  diaper(x, y, dirty, alpha) {
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    paper(dirty ? '#E9DCC3' : C.paper, () => rr(x - 36, y - 22, 72, 46, 18));
    if (dirty) {
      ctx.strokeStyle = '#7BB33A'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const dx of [-16, 0, 16]) { ctx.beginPath(); const w = Math.sin(S.time * 6 + dx) * 3; ctx.moveTo(x + dx, y - 30); ctx.quadraticCurveTo(x + dx + 7 + w, y - 40, x + dx, y - 50); ctx.stroke(); }
    } else { paper(C.yolk, () => rr(x - 40, y - 18, 14, 12, 5), { shadow: 0, lw: 2 }); paper(C.yolk, () => rr(x + 26, y - 18, 14, 12, 5), { shadow: 0, lw: 2 }); }
    ctx.restore();
  },
  draw(gs) {
    ctx.fillStyle = '#BFEFE2'; ctx.fillRect(-20, -20, W + 40, H + 40);
    paper('#FFC8D3', () => rr(W / 2 - 112, gs.by - 82, 224, 290, 32));
    const b = gs.bin;
    paper(C.cobalt, () => rr(b.x - 34, b.y - 30, 68, 74, 12));
    ctx.save(); ctx.translate(b.x - 38, b.y - 30); ctx.rotate(-gs.flap * 0.9); paper(C.ink, () => rr(0, -10, 76, 12, 6), { shadow: 2 }); ctx.restore();
    const mood = gs.result === 'lose' ? 'cry' : gs.result === 'win' ? 'happy' : 'neutral';
    baby(W / 2, gs.by, 1, mood, { pose: 'lie', step: gs.kick * S.time * 30 });
    const [used, clean] = gs.items;
    if (!used.gone) this.diaper(used.x, used.y, true);
    this.diaper(clean.x, clean.y, false, gs.step === 0 ? 0.45 : 1);
    if (gs.result) return;
    const it = gs.items[gs.step], tg = this.target(gs);
    if (gs.held) { ctx.save(); ctx.translate(tg.x, tg.y); ctx.scale(1 + Math.sin(S.time * 8) * 0.08, 1 + Math.sin(S.time * 8) * 0.08); slot(0, 0, 96, 72, 20); ctx.restore(); }
    else if (!it.ret) {
      slot(tg.x, tg.y, 96, 72, 20);
      const d = Math.hypot(tg.x - it.x, tg.y - it.y), ux = (tg.x - it.x) / d, uy = (tg.y - it.y) / d;
      chevronsAlong(it.x + ux * 50, it.y + uy * 50, tg.x - ux * 54, tg.y - uy * 54);
      dragLoop(it.x, it.y, tg.x, tg.y);
    }
  },
};

/* --- Stop her: tap her before she crawls to the cat's bowl. Each pick-up sends her back, a little faster. --- */
GAMES.crawl = {
  icon: 'tap',
  duration: () => 5.0,
  ground: () => H * 0.62,
  init(lv) { const x0 = 112, bowl = W - 54; return { lv, x0, bowl, x: x0, v: (bowl - 52 - x0) / (lv === 1 ? 2.2 : 1.8), state: 'crawl', ct: 0, from: 0, picks: 0, step: 0, squash: 0, result: null, rt: 0 }; },
  centre(gs) { return { x: gs.x - 36, y: this.ground() - 46 }; },
  aim(gs) { return this.centre(gs); },
  down(gs, x, y) {
    const c = this.centre(gs);
    if (gs.state !== 'crawl' || Math.hypot(x - c.x, y - c.y) > 70) return;
    gs.state = 'carry'; gs.ct = 0; gs.from = gs.x; gs.picks++; gs.squash = 1; SFX.pop(); buzz(15);
  },
  update(gs, dt) {
    if (gs.result) { gs.rt += dt; return; }
    gs.squash = Math.max(0, gs.squash - dt * 4);
    if (gs.state === 'crawl') {
      gs.x += gs.v * dt; gs.step += dt * 9;
      if (gs.x >= gs.bowl - 52) { gs.x = gs.bowl - 52; gs.result = 'lose'; SFX.splat(); buzz(60); S.shake = 8; }
    } else {
      gs.ct += dt; gs.step += dt * 26; gs.x = lerp(gs.from, gs.x0, easeInOut(gs.ct / 0.35));
      if (gs.ct >= 0.35) { gs.state = 'crawl'; gs.v *= 1.15; SFX.good(gs.picks); }
    }
  },
  timeout() { return 'win'; },
  draw(gs) {
    const gy = this.ground(), lift = gs.state === 'carry' ? Math.sin(clamp(gs.ct / 0.35, 0, 1) * Math.PI) * 60 : 0;
    ctx.fillStyle = '#FFE3B3'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#E9C58F'; ctx.fillRect(-20, gy, W + 40, H);
    ctx.strokeStyle = 'rgba(27,23,48,.15)'; ctx.lineWidth = 2; ctx.beginPath(); for (let y = gy + 30; y < H; y += 34) { ctx.moveTo(-20, y); ctx.lineTo(W + 20, y); } ctx.stroke();
    ctx.fillStyle = C.ink; ctx.fillRect(-20, gy - 2, W + 40, 3);
    const cx = W - 22, cy = gy - 52, stare = gs.result === 'lose';                  // the cat, who has opinions
    paper(C.ink, () => { ctx.beginPath(); ctx.ellipse(cx, cy + 22, 26, 32, 0, 0, TAU); }, { shadow: 0, noStroke: true });
    paper(C.ink, () => disc(cx - 6, cy - 20, 20), { shadow: 0, noStroke: true });
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(cx - 24, cy - 28); ctx.lineTo(cx - 20, cy - 48); ctx.lineTo(cx - 8, cy - 36); ctx.moveTo(cx + 2, cy - 36); ctx.lineTo(cx + 10, cy - 48); ctx.lineTo(cx + 12, cy - 28); ctx.fill();
    ctx.fillStyle = C.yolk; for (const ex of [-14, 2]) { ctx.beginPath(); ctx.ellipse(cx + ex, cy - 22, 4, stare ? 4 : 2, 0, 0, TAU); ctx.fill(); }
    slot(gs.bowl, gy - 14, 92, 52, 18);
    paper(C.cobalt, () => { ctx.beginPath(); ctx.ellipse(gs.bowl, gy - 10, 34, 13, 0, 0, Math.PI); ctx.lineTo(gs.bowl - 34, gy - 10); }, { shadow: 2 });
    paper('#8B5A2B', () => { ctx.beginPath(); ctx.ellipse(gs.bowl, gy - 12, 26, 6, 0, 0, TAU); }, { shadow: 0, lw: 2 });
    const s = 0.75, mood = gs.result === 'lose' ? 'happy' : gs.state === 'carry' ? 'happy' : 'neutral';
    baby(gs.x, gy - 69 - lift, s, mood, { pose: 'crawl', step: gs.step, sx: 1 + gs.squash * 0.08, sy: 1 - gs.squash * 0.08 });
    if (gs.result === 'lose') paper('#8B5A2B', () => disc(gs.x + 4, gy - 69 + 16, 7), { shadow: 0, lw: 2 });
    if (gs.state === 'carry') hand(gs.x - 40, gy - 150 - lift, 0.8, Math.PI, 140);
    const half = (gs.x0 + gs.bowl) / 2;
    if (!gs.result && gs.state === 'crawl' && (gs.picks === 0 || gs.x > half)) { const c = this.centre(gs); pressFinger(c.x - 10, c.y - 8, (S.time * 2.5) % 1 < 0.5); }
  },
};

/* --- Not food: swipe away whatever she is bringing to her mouth. Nothing edible ever comes, so there is no rule to guess. --- */
GAMES.yuck = {
  icon: 'swipe',
  duration: () => 5.6,
  head: () => ({ x: W / 2, y: H * 0.42 }),
  mouth() { const h = this.head(); return { x: h.x, y: h.y + 27 }; },
  init(lv) {
    const kinds = lv === 1 ? ['keys', 'sock', 'remote'] : ['keys', 'sock', 'remote', 'keys'];
    const gs = { lv, items: kinds.map((kind, i) => ({ kind, side: i % 2 ? 1 : -1, state: 'wait', t: 0, x: 0, y: 0, vx: 0, vy: 0, rot: 0 })), i: 0, gap: 0, flicked: 0, press: null, surprise: 0, result: null, rt: 0 };
    this.update(gs, 0);                                                            // the first thing is on its way from the first frame, so the guide is too
    return gs;
  },
  cur(gs) { const it = gs.items[gs.i]; return it && it.state === 'come' ? it : null; },
  flick(gs, dx, dy) {
    const it = this.cur(gs); if (!it || gs.result) return;
    it.state = 'fly'; it.vx = dx * 760; it.vy = dy * 760 - 160; gs.flicked++; gs.i++; gs.gap = 0.25; gs.surprise = 1;
    SFX.pop(); buzz(15); burst(it.x, it.y, 8, [C.paper, C.yolk]);
    if (gs.flicked === gs.items.length) gs.result = 'win';
  },
  down(gs, x, y) {
    gs.press = { x, y };
    const it = this.cur(gs), m = this.mouth();
    if (it && Math.hypot(x - it.x, y - it.y) <= 44) { const d = Math.hypot(it.x - m.x, it.y - m.y) || 1; this.flick(gs, (it.x - m.x) / d, (it.y - m.y) / d); }
  },
  move(gs, x, y) { const d = swipeFrom(gs, x, y, 40); if (d) this.flick(gs, d.x, d.y); },
  up(gs) { gs.press = null; },
  key(gs, dir) { this.flick(gs, dir, -0.3); },
  update(gs, dt) {
    if (gs.result) gs.rt += dt;
    gs.surprise = Math.max(0, gs.surprise - dt * 2.5);
    const m = this.mouth(), nx = gs.items[gs.i];
    if (nx && nx.state === 'wait' && !gs.result && (gs.gap -= dt) <= 0) nx.state = 'come';
    for (const it of gs.items) {
      if (it.state === 'come' && !gs.result) {
        it.t += dt; const k = Math.pow(clamp(it.t / 1.4, 0, 1), 1.15);
        it.x = lerp(m.x + it.side * 120, m.x + it.side * 8, k); it.y = lerp(m.y + 160, m.y, k) - Math.sin(k * Math.PI) * 30; it.rot = it.side * (1 - k) * 0.6;
        if (it.t >= 1.4) { it.state = 'eaten'; gs.result = 'lose'; SFX.lose(); buzz(60); S.shake = 8; }
      } else if (it.state === 'fly') { it.vy += 900 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.side * 14 * dt; }
    }
  },
  timeout() { return 'win'; },
  thing(kind, x, y, rot, k) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k || 1, k || 1);
    if (kind === 'keys') {
      ctx.lineWidth = 7; ctx.strokeStyle = C.ink; disc(0, -10, 10); ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = C.yolk; disc(0, -10, 10); ctx.stroke();
      paper(C.yolk, () => rr(-14, -2, 10, 32, 4)); paper('#C9CDD9', () => rr(4, -2, 10, 28, 4));
    } else if (kind === 'sock') {
      paper(C.tomato, () => { ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(10, -24); ctx.lineTo(10, 8); ctx.quadraticCurveTo(10, 24, -8, 24); ctx.lineTo(-24, 24); ctx.quadraticCurveTo(-34, 14, -24, 6); ctx.lineTo(-12, 6); ctx.closePath(); });
      ctx.strokeStyle = C.paper; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(8, -14); ctx.moveTo(-10, -4); ctx.lineTo(8, -4); ctx.stroke();
    } else {
      paper(C.ink, () => rr(-11, -28, 22, 56, 8), { shadow: 3 });
      ctx.fillStyle = C.tomato; disc(0, -16, 4.5); ctx.fill(); ctx.fillStyle = C.paper; for (const [bx, by] of [[-4, -2], [4, -2], [-4, 8], [4, 8]]) { disc(bx, by, 2.6); ctx.fill(); }
    }
    ctx.restore();
  },
  draw(gs) {
    const h = this.head(), m = this.mouth(), lose = gs.result === 'lose';
    sunburst(W / 2, h.y, C.cobalt, '#4263FF', RM ? 0 : S.time * 0.15);
    const mood = lose ? 'happy' : gs.surprise > 0.4 ? 'surprised' : 'neutral';
    baby(h.x, h.y, 1.5, mood, { mouthOpen: lose ? 0 : 1 });
    for (const it of gs.items) {
      if (it.state === 'come') {
        ctx.strokeStyle = C.ink; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h.x + it.side * 60, h.y + 120); ctx.lineTo(it.x, it.y + 14); ctx.stroke();
        ctx.strokeStyle = C.skin; ctx.lineWidth = 20; ctx.stroke();
        this.thing(it.kind, it.x, it.y, it.rot); paper(C.skin, () => disc(it.x, it.y + 14, 14), { shadow: 0 });
      } else if (it.state === 'fly' && it.y < H + 60) this.thing(it.kind, it.x, it.y, it.rot);
      else if (it.state === 'eaten') this.thing(it.kind, m.x + 14, m.y + 2, 0.4, 0.7);
    }
    const it = this.cur(gs);
    if (!gs.result && gs.flicked === 0 && it) swipeLoop(it.x, it.y, it.side, 0, 90);
  },
};

/* --- Stack: tap when the swaying cup is over the tower. A miss rolls away and a new cup arrives; nothing is lost. --- */
GAMES.stack = {
  icon: 'tap',
  duration: () => 6.0,
  cupH: 44,
  init(lv) { return { lv, need: lv === 1 ? 3 : 4, hits: 0, t: 0, cup: 'hand', ct: 0, cx: W / 2, rolls: [], squash: 0, result: null, rt: 0 }; },
  floor: () => H - 112,
  reach: 38,                                                                       // how far off centre a cup still lands
  sway(gs) { return W / 2 + 80 * Math.sin(TAU * (gs.t / 2.2 + 0.25)); },
  top(gs) { return this.floor() - this.cupH * (1 + gs.hits); },
  inside(gs) { return Math.abs(this.sway(gs) - W / 2) <= this.reach; },
  down(gs) { if (gs.cup !== 'hand') return; gs.cup = 'drop'; gs.ct = 0; gs.cx = this.sway(gs); SFX.tap(); },
  update(gs, dt) {
    gs.t += dt; gs.ct += dt; if (gs.result) gs.rt += dt;
    gs.squash = Math.max(0, gs.squash - dt * 5);
    if (gs.cup === 'drop' && gs.ct >= 0.3) {
      if (Math.abs(gs.cx - W / 2) <= this.reach) {
        gs.hits++; gs.squash = 1; SFX.good(gs.hits); buzz(15); burst(W / 2, this.top(gs) + this.cupH, 6, [C.paper, C.yolk]);
        if (gs.hits >= gs.need) { gs.result = 'win'; gs.cup = 'none'; } else { gs.cup = 'wait'; gs.ct = 0; }
      } else {
        const dir = Math.sign(gs.cx - W / 2);
        gs.rolls.push({ x: gs.cx, y: this.top(gs), vx: dir * 170, vy: -220, rot: 0 }); SFX.miss(); gs.cup = 'wait'; gs.ct = 0;
      }
    } else if (gs.cup === 'wait' && gs.ct >= 0.25) gs.cup = 'hand';
    for (const r of gs.rolls) { r.vy += 900 * dt; r.y = Math.min(this.floor(), r.y + r.vy * dt); r.x += r.vx * dt; r.rot += r.vx / 24 * dt; }
  },
  timeout() { return 'lose'; },
  drawCup(x, yb, rot, glow) {
    const c = this.cupH;
    ctx.save(); ctx.translate(x, yb - c / 2); ctx.rotate(rot || 0);
    paper(C.tomato, () => { ctx.beginPath(); ctx.moveTo(-24, -c / 2); ctx.lineTo(24, -c / 2); ctx.lineTo(32, c / 2); ctx.lineTo(-32, c / 2); ctx.closePath(); }, { shadow: 3 });
    if (glow) { ctx.lineWidth = 4; ctx.strokeStyle = C.yolk; ctx.beginPath(); ctx.moveTo(-28, -c / 2 - 4); ctx.lineTo(28, -c / 2 - 4); ctx.lineTo(37, c / 2 + 4); ctx.lineTo(-37, c / 2 + 4); ctx.closePath(); ctx.stroke(); }
    ctx.restore();
  },
  draw(gs) {
    const fl = this.floor(), c = this.cupH, hy = 176, x = this.sway(gs);
    sunburst(W / 2, H * 0.4, C.mint, '#43D0AE', RM ? 0 : S.time * 0.12);
    ctx.fillStyle = '#BFEFE2'; ctx.fillRect(-20, fl, W + 40, H); ctx.fillStyle = C.ink; ctx.fillRect(-20, fl - 1, W + 40, 3);
    const fall = gs.result === 'win' ? clamp((gs.rt - 0.25) * 3, 0, 1.4) : 0;
    baby(64, fl - 67, 0.62, gs.result === 'lose' ? 'cry' : gs.result === 'win' || gs.squash > 0.3 ? 'happy' : 'neutral');
    if (!gs.result && gs.cup !== 'none') {
      dashed(() => rr(W / 2 - this.reach, hy, this.reach * 2, this.top(gs) - hy, 10));
    }
    ctx.save(); ctx.translate(W / 2 + 32, fl); ctx.rotate(fall); ctx.translate(-W / 2 - 32, -fl);
    for (let i = 0; i <= gs.hits; i++) this.drawCup(W / 2, fl - c * i, 0, false);
    ctx.restore();
    for (const r of gs.rolls) if (r.x > -60 && r.x < W + 60) this.drawCup(r.x, r.y + c / 2, r.rot);
    if (gs.cup === 'drop') this.drawCup(gs.cx, lerp(hy + c, this.top(gs), Math.pow(clamp(gs.ct / 0.3, 0, 1), 2)), 0);
    hand(x, hy - 46, 0.8, Math.PI, 56);
    if (gs.cup === 'hand') this.drawCup(x, hy + c - 4, 0, this.inside(gs));
    pips(gs.need, gs.hits, W / 2, 80);
    if (!gs.result && gs.hits === 0) pressFinger(W - 74, fl - 70, gs.cup === 'hand' && this.inside(gs));
  },
};

/* --- Steady: her first steps. Keep the hands under her; on her own too long, she sits down. --- */
GAMES.steps = {
  icon: 'drag',
  duration: () => 5.0,
  init(lv) {
    const v = lv === 1 ? 90 : 130;
    return { lv, t: 0, a1: v * 0.6 / 0.9, a2: v * 0.4 / 2.1, sg: Math.random() < 0.5 ? -1 : 1, x: W / 2, hx: W / 2, tx: W / 2, u: 0, stepT: 0, step: 0, result: null, rt: 0 };
  },
  bx(gs, t) { return W / 2 + gs.sg * (gs.a1 * Math.sin(0.9 * t) + gs.a2 * Math.sin(2.1 * t - Math.PI / 2) + gs.a2); },
  waist: () => H - 110 - 99,
  down(gs, x) { gs.tx = x; },
  move(gs, x) { gs.tx = x; },
  key(gs, dir) { gs.tx = clamp(gs.tx + dir * 70, 40, W - 40); },
  update(gs, dt) {
    if (gs.result) { gs.rt += dt; return; }
    gs.t += dt; gs.x = this.bx(gs, gs.t);
    gs.hx += (clamp(gs.tx, 40, W - 40) - gs.hx) * Math.min(1, dt * 22);
    const held = Math.abs(gs.hx - gs.x) <= 60;
    gs.u = clamp(gs.u + (held ? -dt / 0.3 : dt / 0.9), 0, 1);
    if (held && (gs.stepT += dt) >= 0.4) { gs.stepT = 0; gs.step += Math.PI; SFX.tap(); }
    if (gs.u >= 1) { gs.result = 'lose'; SFX.splat(); buzz(60); S.shake = 10; }
  },
  timeout() { return 'win'; },
  draw(gs) {
    const fy = H - 110, wy = this.waist(), s = 0.85, sat = gs.result === 'lose';
    ctx.fillStyle = '#DDE6FF'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#E9C58F'; ctx.fillRect(-20, fy, W + 40, H); ctx.fillStyle = C.ink; ctx.fillRect(-20, fy - 1, W + 40, 3);
    const lean = Math.sign(gs.x - gs.hx) * gs.u * 0.45;
    if (sat) baby(gs.x, fy - 108 * s, s, 'cry');
    else baby(gs.x, fy - 192 * s, s, gs.result === 'win' ? 'happy' : 'neutral', { pose: 'stand', lean, step: gs.step });
    if (!sat && gs.u > 0.02) {
      const ty = fy - 192 * s - 76;
      ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(27,23,48,.25)'; ctx.beginPath(); ctx.arc(gs.x, ty, 20, Math.PI, TAU); ctx.stroke();
      ctx.strokeStyle = C.tomato; ctx.beginPath(); ctx.arc(gs.x, ty, 20, Math.PI, Math.PI + Math.PI * gs.u); ctx.stroke();
    }
    const hinting = !gs.result && Math.abs(gs.hx - gs.x) > 60;
    if (hinting) underGuide(gs.hx, gs.x, wy);
    hand(gs.hx - 44, wy, 0.72, 0.25, 50); hand(gs.hx + 44, wy, 0.72, -0.25, 50);
    if (hinting) dragLoop(gs.hx, wy + 12, gs.x, wy + 12);
  },
};

/* --- Blow: the boss. Swipe across the flame of her first birthday candle. No timer, no way to fail. --- */
GAMES.blow = {
  icon: 'swipe',
  duration: () => Infinity,
  cake: () => ({ x: W / 2, y: H * 0.56 }),
  init() { return { f: 1, lean: 0, flick: 0, press: null, idle: 0, swiped: false, streak: 0, sdir: 1, result: null, rt: 0 }; },
  down(gs, x, y) { gs.press = { x, y }; gs.flick = 1; },
  up(gs) { gs.press = null; },
  move(gs, x, y) { const d = swipeFrom(gs, x, y, 60); if (d) this.puff(gs, d.x); },
  key(gs, dir) { this.puff(gs, dir); },
  puff(gs, dx) {
    if (gs.result) return;
    gs.f -= 0.34; gs.lean = Math.sign(dx) || 1; gs.sdir = gs.lean; gs.swiped = true; gs.idle = 0; gs.streak = 1;
    AU.noise(0.3, { type: 'bandpass', freq: 900, vol: 0.25 });
    if (gs.f <= 0) {
      const c = this.cake(); gs.f = 0; gs.result = 'win'; SFX.good(5); buzz([30, 40, 80]); S.shake = 10;
      burst(c.x, c.y - 110, 40, [C.yolk, C.tomato, C.cobalt, C.mint, C.paper], { up: 260, v1: 360, life: 1.6 });
    }
  },
  update(gs, dt) {
    gs.flick = Math.max(0, gs.flick - dt * 4); gs.streak = Math.max(0, gs.streak - dt * 3); gs.lean *= Math.max(0, 1 - dt * 3);
    if (gs.result) { gs.rt += dt; return; }
    gs.idle += dt;
    if (gs.idle > 1) gs.f = Math.min(1, gs.f + 0.08 * dt);                           // grows back only after a pause, so steady swiping always wins
  },
  draw(gs) {
    const c = this.cake(), win = gs.result === 'win', top = c.y - 40, len = 70;
    sunburst(W / 2, H * 0.4, C.yolk, '#FFD566', RM ? 0 : S.time * 0.2);
    ctx.fillStyle = C.cobalt; ctx.fillRect(-20, c.y + 64, W + 40, H);
    baby(c.x, top - 156, 0.9, win ? 'happy' : 'surprised', { onesie: C.tomato });
    if (win) { const k = Math.abs(Math.sin(gs.rt * 14)) * 10; paper(C.skin, () => disc(c.x - 52 - k, top - 70, 11), { shadow: 0 }); paper(C.skin, () => disc(c.x + 52 + k, top - 70, 11), { shadow: 0 }); }
    paper(C.paper, () => rr(c.x - 130, c.y + 56, 260, 18, 9));
    paper(C.cheek, () => rr(c.x - 96, top, 192, 104, 18));
    paper(C.paper, () => { ctx.beginPath(); ctx.moveTo(c.x - 96, top + 30); for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(c.x - 96 + i * 24 - 12, top + (i % 2 ? 44 : 30), c.x - 96 + i * 24, top + 30); ctx.lineTo(c.x + 96, top + 10); ctx.quadraticCurveTo(c.x + 96, top, c.x + 80, top); ctx.lineTo(c.x - 80, top); ctx.quadraticCurveTo(c.x - 96, top, c.x - 96, top + 10); ctx.closePath(); }, { shadow: 0 });
    const p = S.phase === 'command' ? easeInOut(clamp(S.t / S.dur, 0, 1)) : 1;           // the round's candle climbs onto the cake
    ctx.save(); ctx.translate(lerp(30, c.x, p), lerp(H - 38, top, p)); ctx.rotate(lerp(Math.PI / 2, 0, p));
    ctx.rotate(-Math.PI / 2); wax(0, -8, len, 16, C.cobalt); ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -len); ctx.lineTo(0, -len - 6); ctx.stroke();
    if (!win) flame(0, -len - 5, (0.35 + 0.65 * gs.f) * (1 + Math.sin(S.time * 15) * 0.08 + gs.flick * Math.sin(S.time * 60) * 0.2), C.yolk, gs.lean * 0.6);
    ctx.restore();
    const fy = top - len - 18;
    if (win) { ctx.strokeStyle = 'rgba(255,248,236,.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c.x, top - len - 6); for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(c.x + (i % 2 ? 10 : -10), top - len - 6 - i * 14 + 7, c.x, top - len - 6 - i * 14 - gs.rt * 20); ctx.stroke(); }
    if (gs.streak > 0) { ctx.globalAlpha = gs.streak; ctx.strokeStyle = C.paper; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const dy of [-14, 0, 14]) { const x0 = c.x - gs.sdir * 120 * gs.streak; ctx.beginPath(); ctx.moveTo(x0, fy + dy); ctx.lineTo(x0 + gs.sdir * 70, fy + dy); ctx.stroke(); } ctx.globalAlpha = 1; }
    if (!gs.result && S.phase === 'play' && (!gs.swiped || gs.idle > 2.5)) swipeLoop(c.x, fy, 1, 0, 150);
  },
};

/* ============================ SHELL ============================ */
function setPhase(p, dur) { S.phase = p; S.t = 0; S.dur = dur || 0; }
function startRun(practiceId) {
  S.menu = null; S.practiceId = practiceId || null; S.practice = !!practiceId;
  S.rounds = practiceId ? [{ g: practiceId, lv: 1, sp: 1 }, { g: practiceId, lv: 2, sp: 1.25 }, { g: practiceId, lv: 2, sp: 1.45 }] : ROUNDS;
  S.r = 0; S.results = []; S.skipped = false; P.length = 0;
  S.tries = 1;
  BEAT.setBpm(BASE_BPM); MUSIC.start(); enterMonth();
}
function retryMonth() { S.tries++; P.length = 0; MUSIC.start(); enterMonth(true); }   // a failed month is replayed on its own, never the whole year
function enterMonth(retry) {
  const r = S.rounds[S.r], prev = S.rounds[S.r - 1];
  S.speed = r.sp; S.faster = !retry && !!prev && r.sp > prev.sp; BEAT.setBpm(BASE_BPM * r.sp);
  if (S.faster) SFX.faster();
  const base = retry ? T.monthRetry : T.month;                                      // a retry gets back into play fast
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
function skipToInvite() { S.menu = null; S.skipped = true; S.practice = false; S.rounds = ROUNDS; S.results = []; enterResult(); }
function goTitle() { MUSIC.stop(); P.length = 0; setPhase('title'); }

function timeLeft() {   // 1 to 0 across the round, frozen once the round is decided
  if (S.phase === 'command') return 1;
  return S.resolveAt != null ? S.frozen : clamp(1 - S.t / S.dur, 0, 1);
}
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
      if (gs.result === 'win' && !isFinite(S.dur)) { if (S.t - S.resolveAt >= T.boss) { S.results.push(true); nextRound(); } }   // the boss goes straight on
      else if (gs.result === 'win') { if (S.t - S.resolveAt >= T.resolve) enterVerdict(); }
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

/* ---- language flags on the title, drawn so they look the same on every system (Windows has no emoji flags) ---- */
const FLAGS = {
  cs(w, h) {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h / 2); ctx.fillStyle = '#D7141A'; ctx.fillRect(0, h / 2, w, h / 2);
    ctx.fillStyle = '#11457E'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w / 2, h / 2); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  },
  en(w, h) {
    ctx.fillStyle = '#012169'; ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'butt';
    for (const [lw, col] of [[h * 0.3, '#FFFFFF'], [h * 0.1, '#C8102E']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h); ctx.stroke(); }
    for (const [lw, col] of [[h * 0.42, '#FFFFFF'], [h * 0.24, '#C8102E']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); }
  },
};
function langFlags() {
  if (LANG_CODES.length < 2) return;
  const w = 34, h = 23, gap = 14, y = 36;
  let x = W / 2 - (LANG_CODES.length * w + (LANG_CODES.length - 1) * gap) / 2;
  for (const code of LANG_CODES) {
    const on = code === LANG, x0 = x, lift = on ? 0 : 2;
    HOT.push({ id: 'lang-' + code, x: x0 - 6, y: y - h / 2 - 8, w: w + 12, h: h + 16, fn: () => chooseLang(code) });
    ctx.save(); ctx.translate(x0, y - h / 2 + lift); if (!on) ctx.globalAlpha = 0.55;
    paper(C.ink, () => rr(-2, -2, w + 4, h + 4, 5), { shadow: on ? 3 : 0, noStroke: true });
    ctx.save(); rr(0, 0, w, h, 3); ctx.clip(); (FLAGS[code] || (() => { ctx.fillStyle = C.paper; ctx.fillRect(0, 0, w, h); label(code.toUpperCase(), w / 2, h / 2, 12, C.ink, { body: true }); }))(w, h); ctx.restore();
    if (on) { ctx.lineWidth = 3; ctx.strokeStyle = C.yolk; rr(-4, -4, w + 8, h + 8, 6); ctx.stroke(); }
    ctx.restore();
    x += w + gap;
  }
}

/* ---- the small menu, top left: practice and the way out to the invitation, there for whoever looks ---- */
function menuButton() {
  const x = 34, y = 36;
  HOT.push({ id: 'menu', x: x - 22, y: y - 22, w: 44, h: 44, fn: () => { S.menu = S.menu ? null : 'main'; } });
  paper(C.paper, () => disc(x, y, 18), { shadow: 3 });
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
  for (const dy of [-6, 0, 6]) { ctx.moveTo(x - 8, y + dy); ctx.lineTo(x + 8, y + dy); } ctx.stroke();
}
function drawMenu() {
  if (!S.menu) return;
  HOT.push({ id: 'menu-bg', x: -20, y: -20, w: W + 40, h: H + 40, fn: () => { S.menu = null; } });
  ctx.fillStyle = 'rgba(27,23,48,.45)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  if (S.menu === 'main') {
    const cx = 134;
    paper(C.paper, () => rr(16, 62, 236, 110, 16), { shadow: 5 });
    chip('m-practice', STR.practice, cx, 92, C.yolk, C.ink, () => { S.menu = 'practice'; }, 14, 34);
    chip('m-skip', STR.skip, cx, 140, C.ink, C.paper, skipToInvite, 13, 30);
  } else {
    const ids = [...new Set(ROUNDS.map(r => r.g))], rows = Math.ceil(ids.length / 3), top = 62, h = 56 + rows * 44;
    paper(C.paper, () => rr(16, top, W - 32, h, 16), { shadow: 5 });
    label(STR.practice, W / 2, top + 26, 15, C.ink, { body: true, maxW: W - 60 });
    ids.forEach((id, i) => chip('p-' + id, STR.games[id].name, W / 2 + (i % 3 - 1) * 104, top + 66 + Math.floor(i / 3) * 44, C.yolk, C.ink, () => startRun(id), 13, 32));
  }
  menuButton();
}

/* ---- the candle that times every round ---- */
function drawCandle(frac) {
  const x0 = 30, y = H - 46, h = 16, len = 16 + (W - 60 - 34) * frac, low = frac < 0.3;
  paper(C.paper, () => rr(x0 - 12, y - 5, 16, h + 10, 6), { shadow: 3 });
  wax(x0, y, len, h, low ? C.tomato : C.cobalt);
  const fx = x0 + len + 5;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + len, y + h / 2); ctx.quadraticCurveTo(fx, y + h / 2, fx, y + 1); ctx.stroke();
  if (frac > 0.001) flame(fx, y, 1 + Math.sin(S.time * (low ? 40 : 15)) * 0.1 + (low ? 0.2 : 0), low ? C.tomato : C.yolk, 0);
}
function wax(x0, y, len, h, col) {   // the candle's striped body, lying along x
  paper(C.paper, () => rr(x0, y, len, h, 8), { shadow: 3 });
  ctx.save(); rr(x0, y, len, h, 8); ctx.clip(); ctx.strokeStyle = col; ctx.lineWidth = 7;
  for (let sx = x0 - 20; sx < x0 + len + 20; sx += 20) { ctx.beginPath(); ctx.moveTo(sx, y + h + 3); ctx.lineTo(sx + 14, y - 3); ctx.stroke(); }
  ctx.restore();
  rr(x0, y, len, h, 8); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
}
function flame(x, y, k, fill, lean) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean || 0); ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(12, -9, 7, -1); ctx.quadraticCurveTo(0, 5, -7, -1); ctx.quadraticCurveTo(-12, -9, 0, -24); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -5, 3.2, 5, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill();
  ctx.restore();
}
function drawHint() {
  const str = S.game.hint ? S.game.hint(S.gs) : STR.games[S.gid].hint, size = fitSize(str, 16, W - 120, true);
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
  const yBtn = 92 + why.length * 24 + 4 + fix.length * 21 + 26, yNote = yBtn + 40, ch = yNote + 26;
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
  chip('retry', STR.retry, cx, top + yBtn, C.yolk, C.ink, retryMonth, 20, 48);
  label(STR.retryNote, cx, top + yNote, 12, 'rgba(27,23,48,.6)', { body: true, weight: 700, maxW: tw });
  ctx.restore();
  menuButton();
  if (S.t < 0.35) HOT.length = mark;                                               // a tap still in flight from the round cannot press these
}
function drawDots(cy) {
  const n = S.rounds.length, k = Math.min(1, (W - 40) / (n * 22 + (n - 1) * 10)), r = 11 * k, gap = 10 * k, m = k;
  let x = W / 2 - (n * r * 2 + (n - 1) * gap) / 2 + r;
  for (let i = 0; i < n; i++, x += r * 2 + gap) {
    const done = i < S.results.length, cur = i === S.results.length && S.phase !== 'result';
    if (done) {
      const win = S.results[i], px = x;
      paper(win ? C.mint : C.tomato, () => disc(px, cy, r), { shadow: 2, lw: 2.5 });
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if (win) { ctx.moveTo(x - 5 * m, cy); ctx.lineTo(x - 1.5 * m, cy + 4 * m); ctx.lineTo(x + 5.5 * m, cy - 4 * m); } else { ctx.moveTo(x - 4 * m, cy - 4 * m); ctx.lineTo(x + 4 * m, cy + 4 * m); ctx.moveTo(x + 4 * m, cy - 4 * m); ctx.lineTo(x - 4 * m, cy + 4 * m); }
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
  const ty = Math.max(H * 0.15, 100), sy = ty + 138, by0 = Math.max(H * 0.54, sy + 112), start = Math.max(H * 0.775, by0 + 150);   // stacked from the top, so short screens do not overlap
  bigWord(STR.title1, W / 2 - 22, ty, 84, -0.07);
  bigWord(STR.title2, W / 2 + 26, ty + 74, 84, -0.07);
  sticker(STR.subtitle, W / 2 + 34, sy, 22, C.yolk, C.ink, 0.04, W - 80);
  const by = by0 + (RM ? 0 : Math.sin(S.time * 2.4) * 4), blink = (S.time % 3.2) > 3.0;
  baby(W / 2, by, 1, blink ? 'happy' : 'neutral', { onesie: C.tomato });
  partyHat(W / 2 + 8, by - 40, 0.9);
  sticker(STR.start, W / 2, start, 30 * (1 + (RM ? 0 : Math.sin(S.time * 5) * 0.04)), C.paper, C.ink, -0.03, W - 80);
  langFlags(); menuButton(); muteButton();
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
  drawDots(H - 60);
  menuButton(); muteButton();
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
  label(STR.inviteNote, 0, 66, 14, C.cobalt, { body: true, weight: 900, maxW: 256 });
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
    if (isFinite(S.game.duration(S.rounds[S.r].lv))) drawCandle(timeLeft());
    if (S.phase === 'command') drawCommand();
    else if (S.phase === 'verdict') drawVerdict();
    else if (S.phase === 'fail') drawFail();
    else drawHint();
  }
  drawParticles();
  drawMenu();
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
  const p = pos(e), b = hitTest(p), was = pressed; pressed = null;
  if (playing() && S.game.up) S.game.up(S.gs, p.x, p.y);
  if (b && b.id === was) { SFX.tap(); b.fn(); }
  else if (!was && S.phase === 'title' && S.t > 0.25) startRun();
});
cv.addEventListener('pointercancel', () => { pressed = null; if (playing() && S.game.up) S.game.up(S.gs); });
cv.addEventListener('click', () => AU.unlock());
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault(); AU.unlock();
    if (S.menu) S.menu = null;
    else if (S.phase === 'title' || S.phase === 'result') startRun();
    else if (S.phase === 'fail') { if (S.t > 0.35) retryMonth(); }
    else if (playing() && S.game.down) {
      const a = S.game.aim ? S.game.aim(S.gs) : { x: S.gs.tx != null ? S.gs.tx : W / 2, y: H / 2 };
      S.game.down(S.gs, a.x, a.y); if (S.game.up) S.game.up(S.gs, a.x, a.y);
    }
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    if (playing() && S.game.key) { e.preventDefault(); S.game.key(S.gs, e.code === 'ArrowLeft' ? -1 : 1); }
  } else if (e.code === 'KeyM') AU.setMuted(!AU.muted);
});
document.addEventListener('visibilitychange', () => { if (!AU.ctx) return; try { if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); } catch (e) {} });
window.addEventListener('resize', resize);

/* ============================ BOOT ============================ */
if (document.fonts && document.fonts.load) {
  const chars = [...new Set(JSON.stringify(LANGS))].join('');                    // every glyph any language needs, so Latin Extended (Ť, ř, ů) loads too
  document.fonts.load("800 40px 'Baloo 2'", chars).catch(() => {});
  document.fonts.load('900 16px Nunito', chars).catch(() => {}); document.fonts.load('700 16px Nunito', chars).catch(() => {});
}
resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  S.time += dt;
  if (!S.menu) { S.t += dt; update(dt); }                                          // an open menu pauses the month cards
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = { S, BEAT, GAMES, HOT };   // handle for playtests and debugging
