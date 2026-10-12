// Seals the private posts: reads the readable drafts in private/ (git-ignored)
// and writes src/pages/sealed.json, which is the only part that is deployed.
// Each post's title, tags, picture and text are encrypted (AES-GCM, key from
// the link's secret via PBKDF2); only its date and an opaque link are left
// readable, so the site can list "Private post" placeholders.
//
//   private/password     the secret in the unlock link (made by --new-link)
//   private/posts.json   { hint, posts: [{ date, title, tags?, imgSrc?, desc?, file }] }
//                        hint: what locked posts say, i.e. where friends can find the link
//   private/posts/*.md   the posts
//   private/link.txt     written here: the link that unlocks them, https://<site>/#k=<secret>
//
// Run: npm run seal (npm run deploy runs it first). `npm run seal -- --new-link`
// first makes a new random secret: links shared before stop working, and so do
// unlocks kept in visitors' browsers. Posts keep their addresses either way.
// Without a private/ folder (another machine) it leaves sealed.json as it is.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PRIVATE = path.join(ROOT, 'private');
const OUT = path.join(ROOT, 'src/pages/sealed.json');
const ITERATIONS = 250000;

const enc = new TextEncoder();
const b64 = bytes => Buffer.from(bytes).toString('base64');
const unb64 = text => new Uint8Array(Buffer.from(text, 'base64'));

async function deriveKey(secret, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function seal(key, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
    return { iv: b64(iv), data: b64(new Uint8Array(data)) };
}

if (!existsSync(PRIVATE)) {
    console.log('No private/ folder here: leaving src/pages/sealed.json as it is.');
    process.exit(0);
}
const PASSWORD = path.join(PRIVATE, 'password');
if (process.argv.includes('--new-link')) {
    // 12 characters that need no escaping in a link (72 random bits)
    writeFileSync(PASSWORD, Buffer.from(crypto.getRandomValues(new Uint8Array(9))).toString('base64url') + '\n');
}
if (!existsSync(PASSWORD)) {
    console.error('No private/password yet: run `npm run seal -- --new-link` to make one.');
    process.exit(1);
}
const secret = readFileSync(PASSWORD, 'utf8').trim();
const config = JSON.parse(readFileSync(path.join(PRIVATE, 'posts.json'), 'utf8'));

// the old salt if there is one, so the posts keep their addresses
let salt = crypto.getRandomValues(new Uint8Array(16));
if (existsSync(OUT)) {
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    if (old.iterations === ITERATIONS && old.salt) salt = unb64(old.salt);
}
const key = await deriveKey(secret, salt);

// opaque, stable link per post: a hash of the salt and its file name
async function slugFor(file) {
    const digest = await crypto.subtle.digest('SHA-256', Buffer.concat([Buffer.from(salt), enc.encode(file)]));
    return Buffer.from(digest).toString('hex').slice(0, 10);
}

const posts = [];
for (const post of config.posts) {
    const markdown = readFileSync(path.join(PRIVATE, 'posts', post.file), 'utf8');
    const { file, date, ...meta } = post;
    posts.push({ slug: await slugFor(file), date, box: await seal(key, JSON.stringify({ ...meta, markdown })) });
}

const sealed = { hint: config.hint, salt: b64(salt), iterations: ITERATIONS, check: await seal(key, 'ok'), posts };
writeFileSync(OUT, JSON.stringify(sealed, null, 2) + '\n');

// the site's address: its custom domain, or the homepage in package.json
const cname = path.join(ROOT, 'public/CNAME');
const site = existsSync(cname)
    ? 'https://' + readFileSync(cname, 'utf8').trim()
    : JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).homepage.replace(/\/$/, '');
writeFileSync(path.join(PRIVATE, 'link.txt'), `${site}/#k=${encodeURIComponent(secret)}\n`);

console.log(`sealed ${posts.length} post(s) into ${path.relative(ROOT, OUT)}: ${posts.map(p => p.slug).join(', ')}`);
console.log('the link that unlocks them is in private/link.txt');
