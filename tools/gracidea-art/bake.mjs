// Bakes the Gracidea theme's pixel pictures: opens sprites.html in headless
// Chrome, draws each one and writes it to public/assets/.
//
//   node tools/gracidea-art/bake.mjs
//
// Needs Google Chrome; talks to it over the DevTools protocol (Node 22+).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(HERE, '..', '..', 'public', 'assets');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// what to bake: file -> the expression (in sprites.html) that draws it (a
// canvas, written as a PNG, or SVG text)
const OUTPUTS = {
    'gracidea-forest.svg': 'sprites.wallpaper()',
    'gracidea-icons.png': 'sprites.icons()',
    'gracidea-logo.png': `sprites.logo(${JSON.stringify('file://' + join(HERE, '..', '..', 'src', 'logo.svg'))})`,
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'gracidea-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
try {
    let target;
    for (let i = 0; i < 60 && !target; i++) {
        await sleep(200);
        try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* not up yet */ }
    }
    if (!target) throw new Error('Chrome did not start');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r));
    let id = 0;
    const waiting = new Map();
    ws.addEventListener('message', m => {
        const msg = JSON.parse(m.data);
        if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
    });
    const send = (method, params = {}) => new Promise(r => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
    const evaluate = async expr => {
        const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
        if (res.result?.exceptionDetails) throw new Error(res.result.exceptionDetails.exception?.description || res.result.exceptionDetails.text);
        return res.result?.result?.value;
    };
    await send('Page.enable');
    await send('Page.navigate', { url: 'file://' + join(HERE, 'sprites.html') });
    for (let i = 0; i < 100 && await evaluate('typeof sprites') !== 'object'; i++) await sleep(100);
    for (const [file, make] of Object.entries(OUTPUTS)) {
        const made = await evaluate(`(async () => { const r = await (${make}); return typeof r === 'string' ? r : r.toDataURL('image/png'); })()`);
        writeFileSync(join(ASSETS, file), made.startsWith('data:') ? Buffer.from(made.slice(made.indexOf(',') + 1), 'base64') : made);
        console.log('wrote', join(ASSETS, file));
    }
    ws.close();
} finally {
    chrome.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
}
