import React from 'react';

// Private posts. Their text is only in the site encrypted (src/pages/sealed.json,
// made by `npm run seal` from the git-ignored private/ folder); the answer to the
// hint in the theme hub unlocks all of them at once. The derived key is kept in
// this browser so visitors only answer once. This keeps posts away from casual
// snoopers and crawlers; it isn't meant to hold up against a determined guesser.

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

// The blog, and so its private posts, is hidden on the live site for now; this
// also hides the answer field in the hub there. Delete the check to go live
// (along with the ones in Navbar and ContentRenderer).
export const PRIVATE_ENABLED = process.env.NODE_ENV !== 'production';

type Sealed = { hint: string, salt: string, iterations: number, check: Box, posts: { slug: string, date: string, box: Box }[] };
const NONE: Sealed = { hint: '', salt: '', iterations: 0, check: { iv: '', data: '' }, posts: [] };

// src/pages/sealed.json is local for now (git-ignored, made by `npm run seal`):
// it's loaded only on the dev server, if it exists. In a production build this
// branch is dropped at compile time, so the posts can't end up in the bundle.
// To publish them: un-ignore the file and import it directly.
function loadSealed(): Sealed {
    // the condition must stay a plain process.env check: webpack only leaves
    // out what's inside an `if` it can settle at build time
    if (process.env.NODE_ENV !== 'production') {
        // require.context is webpack's, recognised only when called literally
        // like this; it isn't there in tests, hence the catch
        try {
            // @ts-ignore
            const files = require.context('../pages', false, /^\.\/sealed\.json$/);
            if (files.keys().length) return files(files.keys()[0]);
        } catch { /* no sealed posts */ }
    }
    return NONE;
}
const sealed = loadSealed();

export const PRIVATE_HINT: string = sealed.hint;
export const SEALED_POSTS: { slug: string, date: string }[] = sealed.posts.map(p => ({ slug: p.slug, date: p.date }));

const KEY_STORAGE = 'private-key';
const unb64 = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const b64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...Array.from(new Uint8Array(bytes))));

// Web Crypto is only available on https (and localhost)
export const canUnlock = () => typeof window !== 'undefined' && !!window.crypto?.subtle;

// forgiving about how people type it: "7", " 7. ", "Seven"
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export function normalizeAnswer(answer: string) {
    const t = answer.trim().toLowerCase().replace(/[.!?\s]+$/, '').replace(/\s+/g, ' ');
    const n = NUMBER_WORDS.indexOf(t);
    return n >= 0 ? String(n) : t;
}

async function deriveKey(answer: string) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizeAnswer(answer)), 'PBKDF2', false, ['deriveKey']);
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
    ready: boolean,                              // false until a saved unlock has been tried
    unlock: (answer: string) => Promise<boolean>,
    lock: () => void,
};

const PrivateContext = React.createContext<PrivateState>({ posts: null, ready: true, unlock: async () => false, lock: () => {} });
export const usePrivate = () => React.useContext(PrivateContext);

export const PrivateProvider = ({ children }: { children: React.ReactNode }) => {
    const [posts, setPosts] = React.useState<Record<string, PrivatePost> | null>(null);
    const [ready, setReady] = React.useState(false);

    // pick up an unlock saved in this browser (dropped if the posts were re-sealed
    // with a different password)
    React.useEffect(() => {
        (async () => {
            try {
                const saved = localStorage.getItem(KEY_STORAGE);
                if (saved && canUnlock()) {
                    const key = await crypto.subtle.importKey('raw', unb64(saved), 'AES-GCM', false, ['decrypt']);
                    const opened = await openAll(key);
                    if (opened) setPosts(opened);
                    else localStorage.removeItem(KEY_STORAGE);
                }
            } catch { /* stays locked */ }
            setReady(true);
        })();
    }, []);

    const unlock = React.useCallback(async (answer: string) => {
        if (!canUnlock()) return false;
        const key = await deriveKey(answer);
        const opened = await openAll(key);
        if (!opened) return false;
        try { localStorage.setItem(KEY_STORAGE, b64(await crypto.subtle.exportKey('raw', key))); } catch { /* unlocked for this visit */ }
        setPosts(opened);
        return true;
    }, []);

    const lock = React.useCallback(() => {
        try { localStorage.removeItem(KEY_STORAGE); } catch { /* nothing saved */ }
        setPosts(null);
    }, []);

    return <PrivateContext.Provider value={{ posts, ready, unlock, lock }}>{children}</PrivateContext.Provider>;
};
