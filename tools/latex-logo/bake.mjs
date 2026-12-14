// Bakes the LaTeX theme's logo: renders render.html in headless Chrome and
// saves it as public/assets/latex-logo.png.
//   node tools/latex-logo/bake.mjs
// Needs Google Chrome (the macOS path below; set CHROME to use another).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../public/assets/latex-logo.png');
const chromePath = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9400 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'latex-logo-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

// (file access from files: the page reads src/logo.svg)
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 100 && !page; i++) {
    await sleep(100);
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const waiting = new Map();
  ws.addEventListener('message', m => { const msg = JSON.parse(m.data); waiting.get(msg.id)?.(msg); waiting.delete(msg.id); });
  const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.navigate', { url: 'file://' + join(here, 'render.html') });
  let png;
  for (let i = 0; i < 300 && !png; i++) {
    await sleep(200);
    const r = await send('Runtime.evaluate', { expression: 'window.__png || null', returnByValue: true });
    png = r.result?.result?.value;
  }
  if (!png) throw new Error('render.html never finished');
  writeFileSync(out, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  console.log('wrote', out);
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
