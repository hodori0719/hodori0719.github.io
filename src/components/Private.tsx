import React from 'react';
import { useNavigate } from 'react-router-dom';

// Private posts. Their text is only in the site encrypted (src/pages/sealed.json,
// made by `npm run seal` from the git-ignored private/ folder). A link with the
// secret in it (june.gripe/#k=..., written to private/link.txt) unlocks all of
// them at once: the part after # never leaves the browser, so the server, link
// previews and crawlers don't see it, and it's taken out of the address bar
// straight away. The key is then kept in this browser, so the link is only
// needed once. Locked posts say where to find the link. This keeps posts away
// from search engines and anyone who just happens by; it doesn't stop anyone
// the link reaches.

type Box = { iv: string, data: string };

export type PrivatePost = {
    slug: string,
    date: string,
    title: string,
    tags?: string[],
    imgSrc?: string,
    desc?: string,
    markdown: string,
};

type Sealed = { hint: string, salt: string, iterations: number, check: Box, posts: { slug: string, date: string, box: Box }[] };
const NONE: Sealed = { hint: '', salt: '', iterations: 0, check: { iv: '', data: '' }, posts: [] };

// src/pages/sealed.json is made by `npm run seal` (which `npm run deploy` runs
// first) and git-ignored, so the posts, even sealed, only go out with the site.
// Built without it (a fresh clone, say), the site just has no private posts.
function loadSealed(): Sealed {
    // require.context is webpack's, recognised only when called literally like
    // this; it isn't there in tests, hence the catch
    try {
        // @ts-ignore
        const files = require.context('../pages', false, /^\.\/sealed\.json$/);
        if (files.keys().length) return files(files.keys()[0]);
    } catch { /* no sealed posts */ }
    return NONE;
}
const sealed = loadSealed();

// what a locked post says: where friends can find the link (posts.json's hint)
export const PRIVATE_NOTE: string = sealed.hint;
export const SEALED_POSTS: { slug: string, date: string }[] = sealed.posts.map(p => ({ slug: p.slug, date: p.date }));

const KEY_STORAGE = 'private-key';
const unb64 = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const b64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...Array.from(new Uint8Array(bytes))));

// Web Crypto is only available on https (and localhost)
const canUnlock = () => typeof window !== 'undefined' && !!window.crypto?.subtle;

// the secret from an unlock link (#k=...), taken out of the address bar
function takeLinkSecret() {
    const m = window.location.hash.match(/^#k=([^&]+)/);
    if (!m) return null;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    try { return decodeURIComponent(m[1]).trim(); } catch { return null; }
}

async function deriveKey(secret: string) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: unb64(sealed.salt), iterations: sealed.iterations, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
}

const open = async (key: CryptoKey, box: Box) =>
    new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data)));

// every post, or null if the key is wrong
async function openAll(key: CryptoKey): Promise<Record<string, PrivatePost> | null> {
    try {
        await open(key, sealed.check);
    } catch {
        return null;
    }
    const posts: Record<string, PrivatePost> = {};
    for (const p of sealed.posts) posts[p.slug] = { slug: p.slug, date: p.date, ...JSON.parse(await open(key, p.box)) };
    return posts;
}

type PrivateState = {
    posts: Record<string, PrivatePost> | null,   // null while locked
    ready: boolean,                              // false until a link or saved unlock has been tried
    lock: () => void,
};

const PrivateContext = React.createContext<PrivateState>({ posts: null, ready: true, lock: () => {} });
export const usePrivate = () => React.useContext(PrivateContext);

export const PrivateProvider = ({ children }: { children: React.ReactNode }) => {
    const [posts, setPosts] = React.useState<Record<string, PrivatePost> | null>(null);
    const [ready, setReady] = React.useState(false);
    const navigate = useNavigate();

    // An unlock link (opened now, or later in this tab), which is then kept in
    // this browser; or else an unlock kept from before (dropped if the posts
    // have been re-sealed with a new link since).
    React.useEffect(() => {
        const fromLink = async () => {
            const secret = takeLinkSecret();
            if (!secret || !canUnlock() || !sealed.posts.length) return false;
            const key = await deriveKey(secret);
            const opened = await openAll(key);
            if (!opened) return false;
            try { localStorage.setItem(KEY_STORAGE, b64(await crypto.subtle.exportKey('raw', key))); } catch { /* unlocked for this visit */ }
            setPosts(opened);
            // from the front page, straight on to the posts
            if (window.location.pathname === '/') navigate('/blog');
            return true;
        };
        const fromSaved = async () => {
            const saved = localStorage.getItem(KEY_STORAGE);
            if (!saved || !canUnlock()) return;
            const key = await crypto.subtle.importKey('raw', unb64(saved), 'AES-GCM', false, ['decrypt']);
            const opened = await openAll(key);
            if (opened) setPosts(opened);
            else localStorage.removeItem(KEY_STORAGE);
        };
        (async () => {
            try {
                if (!await fromLink()) await fromSaved();
            } catch { /* stays locked */ }
            setReady(true);
        })();
        const onHash = () => { fromLink().catch(() => {}); };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const lock = React.useCallback(() => {
        try { localStorage.removeItem(KEY_STORAGE); } catch { /* nothing saved */ }
        setPosts(null);
    }, []);

    return <PrivateContext.Provider value={{ posts, ready, lock }}>{children}</PrivateContext.Provider>;
};
