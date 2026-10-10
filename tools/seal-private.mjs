// Seals the private posts: reads the readable drafts in private/ (git-ignored)
// and writes src/pages/sealed.json, which is the only part that is committed and
// deployed. Each post's title, tags, picture and text are encrypted (AES-GCM,
// key from the password via PBKDF2); only its date and an opaque link are left
// readable, so the site can list "Private post" placeholders.
//
//   private/password     the answer, e.g. 7 (normalised like the site does)
//   private/posts.json   { hint, posts: [{ date, title, tags?, imgSrc?, desc?, file }] }
//   private/posts/*.md   the posts
//
// Run: npm run seal. Re-sealing with the same password keeps the salt (and so
// the links and visitors' saved unlocks); a new password starts afresh.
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

// must match normalizeAnswer in src/components/Private.tsx for digit answers
const normalize = s => s.trim().toLowerCase().replace(/[.!?\s]+$/, '').replace(/\s+/g, ' ');

async function deriveKey(answer, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(normalize(answer)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function seal(key, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
    return { iv: b64(iv), data: b64(new Uint8Array(data)) };
}

async function opens(key, box) {
    try {
        await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data));
        return true;
    } catch {
        return false;
    }
}

const password = readFileSync(path.join(PRIVATE, 'password'), 'utf8');
const config = JSON.parse(readFileSync(path.join(PRIVATE, 'posts.json'), 'utf8'));

// reuse the old salt if the password still matches, so links stay the same
let salt = crypto.getRandomValues(new Uint8Array(16));
if (existsSync(OUT)) {
    const old = JSON.parse(readFileSync(OUT, 'utf8'));
    const oldSalt = unb64(old.salt);
    if (old.iterations === ITERATIONS && await opens(await deriveKey(password, oldSalt), old.check)) salt = oldSalt;
}
const key = await deriveKey(password, salt);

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
console.log(`sealed ${posts.length} post(s) into ${path.relative(ROOT, OUT)}: ${posts.map(p => p.slug).join(', ')}`);
