// GAMES.md §5 checks in headless Chrome, muted. No dependencies: Chrome DevTools Protocol over Node's WebSocket.
// Usage: node tests/check.mjs [screenshot-dir]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.argv[2];
const inPage = readFileSync(join(root, 'tests', 'sim.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function session(width, height, port) {
  const dir = mkdtempSync(join(tmpdir(), 'fym-'));
  const proc = spawn(CHROME, ['--headless=new', '--mute-audio', '--autoplay-policy=user-gesture-required', `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(100);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
  }
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const pending = new Map(), problems = [], waiters = [];
  ws.onmessage = m => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(msg.params.type)) problems.push(msg.params.type + ': ' + msg.params.args.map(a => a.value ?? a.description).join(' '));
    if (msg.method === 'Log.entryAdded' && ['error', 'warning'].includes(msg.params.entry.level) && !/fonts\.g/.test(msg.params.entry.url || '') && !/navigator\.vibrate/.test(msg.params.entry.text)) problems.push('log: ' + msg.params.entry.text);
    if (msg.method === 'Page.loadEventFired') waiters.splice(0).forEach(f => f());
  };
  const send = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pending.set(i, r => (r.error ? ko(new Error(method + ': ' + r.error.message)) : ok(r.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  const lang = process.env.FYM_LANG ? `localStorage.setItem('fym.langChosen', ${JSON.stringify(process.env.FYM_LANG)});` : '';
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('fym.muted', '1'); ${lang} } catch (e) {}` });
  const loaded = new Promise(r => waiters.push(r));
  await send('Page.navigate', { url: 'file://' + join(root, 'index.html') });
  await loaded; await sleep(300);
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const close = () => { ws.close(); proc.kill(); setTimeout(() => rmSync(dir, { recursive: true, force: true }), 500); };
  return { send, evaluate, problems, close };
}

let failed = 0;
for (const [i, [w, h]] of [[360, 560], [390, 844]].entries()) {
  const s = await session(w, h, 9333 + i);
  try {
    await s.evaluate('document.fonts.ready.then(() => document.fonts.size)');
    await s.evaluate(inPage);
    const res = await s.evaluate('__check.all()');
    console.log(`\n== ${w}x${h}`);
    for (const r of res) { if (!r.ok) failed++; console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `: expected ${r.want}, got ${r.got}`}`); }
    if (shots) {
      mkdirSync(shots, { recursive: true });
      for (const id of await s.evaluate('__check.ids()')) {
        await s.evaluate(`__check.firstFrame(${JSON.stringify(id)})`);
        const { data } = await s.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shots, `${w}x${h}-${id}.png`), Buffer.from(data, 'base64'));
      }
      for (const scr of ['title', 'menu', 'practice', 'result']) {
        await s.evaluate(`__check.screen(${JSON.stringify(scr)})`);
        const { data } = await s.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shots, `${w}x${h}-_${scr}.png`), Buffer.from(data, 'base64'));
      }
    }
    if (s.problems.length) { failed++; console.log('FAIL console:\n  ' + s.problems.join('\n  ')); } else console.log('ok   no console errors or warnings');
  } finally { s.close(); }
}
console.log(failed ? `\n${failed} failing` : '\nall passed');
process.exit(failed ? 1 : 0);
