import React from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import logo from '../logo.svg';
import { usePrivate } from './Private';

// Site themes. The default look is the plain site CSS. Every other theme is:
//   - a stylesheet in src/themes/<id>.css (imported in App.tsx) whose rules are
//     all scoped to :root[data-theme="<id>"] (checked by themes.test.ts), and
//   - an entry below: its name, any web fonts (loaded only when it's switched
//     on) and CSS variables that the stylesheet can't set itself (e.g. url()s
//     of files in public/, which the CSS bundler would try to resolve).
// To add a theme: write the stylesheet, import it in App.tsx, add an entry here.
type ThemeConfig = {
    name: string,
    label?: React.ReactNode,         // its name as the hub sets it, if that's more than text
    mode: 'Light' | 'Dark',
    preview: string,                 // CSS background for its card in the theme hub
    themeColor: string,              // browser chrome tint (<meta name="theme-color">)
    fonts?: string,
    vars?: Record<string, string>,
    options?: ThemeOption[],         // switches in the hub, while it's the theme
};

// A part of a theme that can be switched off from the hub (on by default):
// while it's off, <html data-theme-off> lists its id, which the theme's
// stylesheet checks.
type ThemeOption = { id: string, label: string };

// LaTeX's card in the hub: the start of an article. Its title, a numbered
// section and text, a link in each of the theme's two link colours, and the
// end-of-proof box.
const LATEX_PAGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 144">
<g fill="#111"><rect x="30" y="15" width="56" height="5"/><rect x="14" y="40" width="4" height="4"/><rect x="22" y="40" width="36" height="4"/><rect x="14" y="101" width="8" height="3.5"/><rect x="26" y="101" width="28" height="3.5"/></g>
<rect x="41" y="25" width="34" height="2.5" fill="#666"/>
<g fill="#a3a3a3"><rect x="14" y="51" width="88" height="2"/><rect x="14" y="57" width="88" height="2"/><rect x="14" y="63" width="88" height="2"/><rect x="14" y="69" width="50" height="2"/><rect x="20" y="75" width="82" height="2"/><rect x="14" y="81" width="88" height="2"/><rect x="14" y="87" width="64" height="2"/><rect x="14" y="111" width="88" height="2"/><rect x="14" y="117" width="88" height="2"/><rect x="14" y="123" width="42" height="2"/></g>
<rect x="44" y="57" width="20" height="2" fill="#2a5fc4"/><rect x="58" y="81" width="24" height="2" fill="#127f94"/>
<rect x="96.5" y="121.5" width="5" height="5" fill="none" stroke="#d9893a"/>
</svg>`;

export const THEMES = {
    default: {
        name: 'Default',
        mode: 'Light',
        themeColor: '#ffffff',
        preview: 'linear-gradient(90deg, #79ae2e 0 18%, #fff 18%)',
    },
    dark: {
        name: 'Default Dark',
        mode: 'Dark',
        themeColor: '#111418',
        preview: 'linear-gradient(90deg, #9ccc5a 0 18%, #111418 18%)',
    },
    higurashi: {
        name: 'Onikakushi',
        mode: 'Dark',
        themeColor: '#12060c',
        preview: `linear-gradient(rgba(0, 0, 0, .4), rgba(0, 0, 0, .4)), url("${process.env.PUBLIC_URL}/assets/hinamizawa.jpg") center 30% / cover`,
        fonts: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@600;800&family=M+PLUS+1p:wght@400;500;700&family=Sofia+Sans+Extra+Condensed:wght@100..700&display=swap',
        // Shirakawa-go from the Ogimachi Joseki observatory, by Jason Ortego (CC0, Wikimedia Commons)
        vars: { '--hg-photo': `url("${process.env.PUBLIC_URL}/assets/hinamizawa.jpg")` },
        options: [{ id: 'filters', label: 'Image filters' }],
    },
    cypress: {
        name: 'Cypress Grove',
        mode: 'Dark',
        themeColor: '#0e1d2b',
        // a street sign in the night, with the print
        preview: `linear-gradient(#105b41, #105b41) 50% 50% / 54% 19% no-repeat, linear-gradient(#e8eee8, #e8eee8) 50% 50% / 57.5% 25% no-repeat, linear-gradient(#0b4a35, #0b4a35) 50% 50% / 60% 29% no-repeat, linear-gradient(rgba(14, 28, 41, .8), rgba(14, 28, 41, .8)), url("${process.env.PUBLIC_URL}/assets/cypress-print.png") -60px -40px / 380px, #0e1c29`,
        fonts: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600&family=Covered+By+Your+Grace&display=swap',
        // the sweater's print, the dagger and the specks, lifted from photos of the
        // sweater (tools/cypress-print)
        vars: {
            '--cg-print': `url("${process.env.PUBLIC_URL}/assets/cypress-print.png")`,
            '--cg-dagger': `url("${process.env.PUBLIC_URL}/assets/cypress-dagger.png")`,
            '--cg-dots': `url("${process.env.PUBLIC_URL}/assets/cypress-dots.png")`,
        },
        options: [{ id: 'lowercase', label: 'Lowercase' }],
    },
    teatime: {
        name: 'Tea Time',
        mode: 'Light',
        themeColor: '#fffaf3',
        preview: 'radial-gradient(circle, #ffd0e1 0 5px, transparent 5.5px) 0 0 / 22px 22px, radial-gradient(circle, #ffd0e1 0 5px, transparent 5.5px) 11px 11px / 22px 22px, #fffaf3',
        fonts: 'https://fonts.googleapis.com/css2?family=Coming+Soon&family=Montserrat:wght@900&family=Zen+Maru+Gothic:wght@500;700&family=DotGothic16&display=swap',
    },
    latex: {
        name: 'LaTeX',
        // its logo: the A raised and small, the E lowered (.texLogo in App.css)
        label: <span className='texLogo'>L<span className='texA'>a</span>T<span className='texE'>e</span>X</span>,
        mode: 'Light',
        themeColor: '#ffffff',
        preview: `url("data:image/svg+xml,${encodeURIComponent(LATEX_PAGE)}") center / cover, #fff`,
        // its fonts are in its stylesheet (latex.css). The logo drawn as the
        // figure's streamlines (tools/latex-logo), and the date under the
        // title, as \maketitle prints \today.
        vars: {
            '--tx-logo': `url("${process.env.PUBLIC_URL}/assets/latex-logo.png")`,
            '--tx-today': JSON.stringify(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })),
        },
    },
} satisfies Record<string, ThemeConfig>;

export type Theme = keyof typeof THEMES;
const THEME_IDS = Object.keys(THEMES) as Theme[];
const STORAGE_KEY = 'theme';
const OFF_KEY = 'themeOff';              // the options switched off: ["<theme>.<option>", ...]

const config = (theme: Theme): ThemeConfig => THEMES[theme];

// the options switched off, read once and kept here, so a switch still works
// for the visit when the browser won't store it
let off: Set<string> | null = null;
function switchedOff() {
    if (!off) {
        try {
            const saved = JSON.parse(localStorage.getItem(OFF_KEY) || '[]');
            off = new Set(Array.isArray(saved) ? saved : []);
        } catch {
            off = new Set();
        }
    }
    return off;
}

export const optionOn = (theme: Theme, id: string) => !switchedOff().has(`${theme}.${id}`);

// marks the theme's switched-off options on <html> for its stylesheet
function applyOptions(theme: Theme) {
    const ids = (config(theme).options || []).filter(o => !optionOn(theme, o.id)).map(o => o.id);
    if (ids.length) document.documentElement.dataset.themeOff = ids.join(' ');
    else delete document.documentElement.dataset.themeOff;
}

export function setOption(theme: Theme, id: string, on: boolean) {
    const set = switchedOff();
    if (on) set.delete(`${theme}.${id}`);
    else set.add(`${theme}.${id}`);
    try { localStorage.setItem(OFF_KEY, JSON.stringify(Array.from(set))); } catch { /* still applies for this visit */ }
    applyOptions(theme);
}

function loadFonts(href?: string) {
    if (!href || document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
}

export function applyTheme(theme: Theme) {
    const root = document.documentElement;
    // clear every other theme's variables, then set this one's
    for (const id of THEME_IDS) for (const name of Object.keys(config(id).vars || {})) root.style.removeProperty(name);
    if (theme === 'default') delete root.dataset.theme;
    else root.dataset.theme = theme;
    for (const [name, value] of Object.entries(config(theme).vars || {})) root.style.setProperty(name, value);
    applyOptions(theme);
    // Safari tints its tab bar from this; without it, the old theme's colour can linger
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', config(theme).themeColor);
    loadFonts(config(theme).fonts);
}

export function savedTheme(): Theme {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved && (THEME_IDS as string[]).includes(saved) ? saved as Theme : 'default';
    } catch {
        return 'default';
    }
}

// The hub: the logo opens a full-screen panel that wipes out of the button in a
// circle. It holds the themes (light ones, then dark), switches for parts of
// the current theme (if it has any) and, once private posts are unlocked (by
// their link: see Private.tsx), a way to lock them again.
// Picking a theme swaps it while the screen is covered, then the panel wipes
// back into the button, so the change happens behind a stinger instead of as a
// sudden flash. Each theme styles the hub itself (.hub) in its own stylesheet.
type Edge = 'Top' | 'Bottom';
const EDGES: Edge[] = ['Top', 'Bottom'];
const HubContext = React.createContext<(from: HTMLElement, keyboard: boolean) => void>(() => {});
const MODES = ['Light', 'Dark'] as const;
// the hub's rows, made once (a row restarts its scrolling when its list changes)
const ROWS = MODES.map(mode => ({ mode, ids: THEME_IDS.filter(id => config(id).mode === mode) }));

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// iOS (and iPadOS) Safari, whose bars show the page's background (see tintEdge)
const IOS = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('-webkit-touch-callout', 'none');

// the hub's background as it is now (colour and patterns), to lay over it
// (.hubFrom); its background stays put when it scrolls, so the copy follows
const hubBackdrop = (el: HTMLElement): React.CSSProperties => {
    const s = getComputedStyle(el);
    return {
        top: el.scrollTop,
        backgroundColor: s.backgroundColor,
        backgroundImage: s.backgroundImage,
        backgroundSize: s.backgroundSize,
        backgroundPosition: s.backgroundPosition,
        backgroundRepeat: s.backgroundRepeat,
        backgroundBlendMode: s.backgroundBlendMode,
    };
};
const EASE = 'cubic-bezier(.7, 0, .3, 1)';

// the fraction of the wipe's time at which EASE reaches `progress` (0..1), so
// the bars can switch the moment the circle reaches them
const bezier = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
function easeTimeAt(progress: number) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (bezier(0, 1, mid) < progress) lo = mid; else hi = mid;
    }
    return bezier(.7, .3, lo);
}

// CSS `ease` (the theme crossfade's, .hubFrom): how far along it is a fraction
// `t` of the way through
function ease(t: number) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (bezier(.25, .25, mid) < t) lo = mid; else hi = mid;
    }
    return bezier(.1, 1, lo);
}

// the colour a theme gives Safari's bar at an edge (--edgeTop, --edgeBottom in
// App.css), or transparent: the page shows through
const themeEdge = (edge: Edge) => `var(--edge${edge}, transparent)`;

// iOS Safari shows a fresh strip's colour in its bar about two frames after
// the strip appears (measured on an iPhone, recording its screen; a
// transparent one, handing the bar back to the page, shows at once)
const BAR_LAG = 33;


// A row of themes in the hub. When they don't all fit across (on a phone, say),
// the row scrolls sideways and round and round: the tiles are repeated
// (LOOP_COPIES times; only the middle copy is reachable by keyboard or screen
// reader) and, whenever the scrolling settles, it's moved back to the middle
// copy by whole sets, which looks the same.
const LOOP_COPIES = 7;
const HubRow = ({ ids, current, onChoose }: { ids: Theme[], current: Theme, onChoose: (id: Theme) => void }) => {
    const track = React.useRef<HTMLUListElement>(null);
    const [loop, setLoop] = React.useState(false);

    // do the tiles fit? (measured from the first set, whether or not it repeats)
    React.useLayoutEffect(() => {
        const el = track.current;
        if (!el) return;
        const check = () => {
            const first = el.children[0] as HTMLElement | undefined;
            const last = el.children[ids.length - 1] as HTMLElement | undefined;
            if (first && last) setLoop(last.offsetLeft + last.offsetWidth - first.offsetLeft > el.clientWidth);
        };
        check();
        const resize = new ResizeObserver(check);
        resize.observe(el);
        return () => resize.disconnect();
    }, [ids]);

    // the distance from one copy of the set to the next
    const period = (el: HTMLElement) => (el.children[ids.length] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;

    // starting to loop: show the middle copy, with the current theme (if it's in
    // this row) in the middle
    React.useLayoutEffect(() => {
        const el = track.current;
        if (!el || !loop) return;
        const middle = Math.floor(LOOP_COPIES / 2) * ids.length;
        const tile = el.children[middle + Math.max(0, ids.indexOf(current))] as HTMLElement;
        el.scrollLeft = tile.offsetLeft + tile.offsetWidth / 2 - el.clientWidth / 2;
    }, [loop]); // eslint-disable-line react-hooks/exhaustive-deps

    // and keep it near the middle copy
    React.useEffect(() => {
        const el = track.current;
        if (!el || !loop) return;
        let timer: ReturnType<typeof setTimeout>;
        let touching = false;           // never under a finger that's still on it
        const recentre = () => {
            if (touching) return;
            const p = period(el);
            const middleStart = (el.children[0] as HTMLElement).offsetLeft + Math.floor(LOOP_COPIES / 2) * p;
            const sets = Math.round((el.scrollLeft + el.clientWidth / 2 - middleStart - p / 2) / p);
            if (sets) el.scrollLeft -= sets * p;
        };
        const onScroll = () => { clearTimeout(timer); timer = setTimeout(recentre, 150); };
        const onTouchStart = () => { touching = true; };
        const onTouchEnd = () => { touching = false; onScroll(); };
        el.addEventListener('scroll', onScroll, { passive: true });
        el.addEventListener('touchstart', onTouchStart, { passive: true });
        el.addEventListener('touchend', onTouchEnd, { passive: true });
        el.addEventListener('touchcancel', onTouchEnd, { passive: true });
        return () => {
            el.removeEventListener('scroll', onScroll);
            el.removeEventListener('touchstart', onTouchStart);
            el.removeEventListener('touchend', onTouchEnd);
            el.removeEventListener('touchcancel', onTouchEnd);
            clearTimeout(timer);
        };
    }, [loop, ids]); // eslint-disable-line react-hooks/exhaustive-deps

    const copies = loop ? LOOP_COPIES : 1;
    const real = Math.floor(copies / 2);
    return (
        <ul className={'hubThemes' + (loop ? ' hubLoop' : '')} ref={track}>
            {Array.from({ length: copies }, (_, copy) => ids.map(id => (
                <li key={copy + id} aria-hidden={copy === real ? undefined : true}>
                    <button
                        type='button'
                        className='hubTheme'
                        tabIndex={copy === real ? undefined : -1}
                        aria-pressed={id === current}
                        onClick={() => onChoose(id)}
                    >
                        <span className='hubPreview' aria-hidden='true' style={{ background: config(id).preview }} />
                        <span className='hubName'>{config(id).label ?? config(id).name}</span>
                    </button>
                </li>
            )))}
        </ul>
    );
};

export const ThemeHub = ({ children }: { children: React.ReactNode }) => {
    const [open, setOpen] = React.useState(false);
    const [theme, setTheme] = React.useState<Theme>(savedTheme);
    const [switching, setSwitching] = React.useState(false);   // the logo spins
    const [faded, setFaded] = React.useState(false);           // the cards are faded out
    const [fadeFrom, setFadeFrom] = React.useState<React.CSSProperties | null>(null);   // the old theme's background, fading out
    const [hubKey, setHubKey] = React.useState(0);
    // the edge strips (.themeEdge): the theme's own, or the hub's colour while
    // it's open. iOS Safari reads their colour for its bars only when they
    // appear, so each change swaps in fresh ones (a new key).
    const [edgeColor, setEdgeColor] = React.useState<Record<Edge, string | null>>({ Top: null, Bottom: null });
    const [edgeKey, setEdgeKey] = React.useState<Record<Edge, number>>({ Top: 0, Bottom: 0 });
    const edgeTimers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
    const edgeFrame = React.useRef(0);
    // a theme's spinning logo (3.6s a turn) is phased to the page clock, fixed
    // once per copy of the hub, so a fresh copy carries on at the same angle
    const spinDelay = React.useMemo(() => -(performance.now() % 3600), [hubKey, open]); // eslint-disable-line react-hooks/exhaustive-deps
    const busy = React.useRef(false);
    const hub = React.useRef<HTMLDivElement>(null);
    const opener = React.useRef<HTMLElement | null>(null);
    const byKeyboard = React.useRef(false);
    const { posts, lock } = usePrivate();
    const [, rerender] = React.useReducer((n: number) => n + 1, 0);    // after a switch

    // iOS Safari colours its status bar (Top) and toolbar (Bottom) from fixed
    // elements at those edges, or at the very top of a page from the page's
    // background, none of which know about the hub (it's cut off at the bars).
    // While the hub covers an edge, paint that bar with the hub's colour
    // (--hubBg); null hands it back to the theme. The page's background is
    // tinted only there: elsewhere it would just show around the hub as it
    // wipes in and out, behind the page.
    const paintEdge = (edge: Edge, color: string | null) => {
        // off is a fresh strip in the theme's own colour, not none: see hide()
        setEdgeColor(c => ({ ...c, [edge]: color ?? themeEdge(edge) }));
        setEdgeKey(k => ({ ...k, [edge]: k[edge] + 1 }));
        if (edge !== 'Top') return;
        const root = document.documentElement;
        if (color && IOS) {
            root.style.backgroundColor = color;
            document.body.style.backgroundColor = color;
        } else if (!color) {
            root.style.removeProperty('background-color');
            document.body.style.removeProperty('background-color');
        }
    };
    // ...in the hub's colour, and the browser's theme-color with it
    const tintEdge = (edge: Edge, on: boolean) => {
        const root = document.documentElement;
        const color = on ? getComputedStyle(root).getPropertyValue('--hubBg').trim() : null;
        paintEdge(edge, color);
        if (edge === 'Top') {
            document.querySelector('meta[name="theme-color"]')?.setAttribute('content',
                color ?? config((root.dataset.theme as Theme | undefined) ?? 'default').themeColor);
        }
    };
    // While the hub crossfades to another theme (.hubFrom fading out), the bars
    // go with it: every frame, fresh strips in the colour (from the hub's old
    // colour to its new one) the crossfade will have reached by the time
    // Safari shows them.
    const fadeEdges = (from: number[], to: number[]) => {
        // (elsewhere only theme-color shows it: switched at once)
        if (!IOS) {
            for (const edge of EDGES) tintEdge(edge, true);
            return;
        }
        const frame = () => {
            const fade = hub.current?.querySelector('.hubFrom')?.getAnimations()[0];
            const time = fade?.currentTime;
            const duration = Number(fade?.effect?.getComputedTiming().duration);
            if (fade && time == null) {             // not started yet
                edgeFrame.current = requestAnimationFrame(frame);
                return;
            }
            const p = typeof time === 'number' && duration > 0 && from.length === 3 && to.length === 3
                ? ease(Math.min(1, (time + BAR_LAG) / duration)) : 1;
            flushSync(() => {
                if (p < 1) for (const edge of EDGES) paintEdge(edge, `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * p)).join(', ')})`);
                else for (const edge of EDGES) tintEdge(edge, true);
            });
            if (p < 1) edgeFrame.current = requestAnimationFrame(frame);
        };
        edgeFrame.current = requestAnimationFrame(frame);
    };
    const clearEdgeTimers = () => {
        edgeTimers.current.forEach(clearTimeout);
        edgeTimers.current = [];
        cancelAnimationFrame(edgeFrame.current);
    };

    // the circle: centred on the button that opened the hub, full size covers
    // the hub; measured in the hub's own box
    const geometry = () => {
        const box = hub.current?.getBoundingClientRect() ?? new DOMRect(0, 0, window.innerWidth, window.innerHeight);
        const b = opener.current?.getBoundingClientRect();
        const x = (b ? b.left + b.width / 2 : window.innerWidth / 2) - box.left;
        const y = (b ? b.top + b.height / 2 : window.innerHeight / 2) - box.top;
        const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
        // how far the circle must grow to reach the middle of each bar's edge
        const reach = { Top: Math.hypot(box.width / 2 - x, y), Bottom: Math.hypot(box.width / 2 - x, box.height - y) };
        return { x, y, r, reach };
    };
    const circle = (full: boolean) => {
        const { x, y, r } = geometry();
        return `circle(${full ? r : 0}px at ${x}px ${y}px)`;
    };
    // each bar switches when the circle reaches it: growing, at that radius;
    // shrinking, when it falls back inside it
    const scheduleEdges = (opening: boolean, duration: number) => {
        clearEdgeTimers();
        const { r, reach } = geometry();
        for (const edge of EDGES) {
            const share = Math.min(1, reach[edge] / r);
            const at = duration * easeTimeAt(opening ? share : 1 - share);
            // (a colour early by Safari's lag, so the bar shows it right then;
            // handing a bar back to the page shows at once)
            edgeTimers.current.push(setTimeout(() => tintEdge(edge, opening), Math.max(0, at - (opening ? BAR_LAG : 0))));
        }
    };

    const show = React.useCallback((from: HTMLElement, keyboard: boolean) => {
        if (busy.current) return;
        opener.current = from;
        byKeyboard.current = keyboard;
        setFaded(false);                // (still faded if a theme was just chosen)
        setOpen(true);
    }, []);

    // wipe in; keyboard users land on the current theme, mouse users on the hub
    // itself (so no focus ring appears until they press Tab)
    React.useLayoutEffect(() => {
        const el = hub.current;
        if (!open || !el) return;
        document.documentElement.classList.add('hubOpen');
        const duration = reducedMotion() ? 0 : 520;
        // once the hub covers the screen, the page under it is hidden: Safari's
        // toolbar would otherwise show it through its glass (the hub, fixed,
        // stops at the toolbar)
        el.animate([{ clipPath: circle(false) }, { clipPath: circle(true) }], { duration, easing: EASE })
            .finished.then(() => { if (hub.current && !busy.current) document.documentElement.classList.add('hubCovered'); }, () => {});
        scheduleEdges(true, duration);
        if (byKeyboard.current) el.querySelector<HTMLButtonElement>('.hubTheme[aria-pressed="true"]:not([tabindex="-1"])')?.focus();
        else el.focus({ preventScroll: true });
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    // the hub's colours never outlive it (e.g. if it's unmounted while open)
    React.useEffect(() => {
        if (!open) return;
        return () => {
            document.documentElement.classList.remove('hubCovered');
            document.documentElement.style.removeProperty('background-color');
            document.body.style.removeProperty('background-color');
        };
    }, [open]);

    const hide = async () => {
        const el = hub.current;
        if (!el) return;
        busy.current = true;
        document.documentElement.classList.remove('hubCovered');
        const duration = reducedMotion() ? 0 : 460;
        scheduleEdges(false, duration);
        await el.animate([{ clipPath: circle(true) }, { clipPath: circle(false) }], { duration, easing: EASE, fill: 'forwards' }).finished;
        // make sure both bars are back (a timer may not have fired yet)
        clearEdgeTimers();
        for (const edge of EDGES) tintEdge(edge, false);
        document.documentElement.classList.remove('hubOpen');
        // iOS Safari keeps the colour of a fixed element at an edge even after
        // it's gone (and through scrolling), until a new one appears there. So
        // the hub's strips are replaced by fresh ones in the theme's own colour
        // for that bar, and they stay. Most themes have none: transparent,
        // which Safari treats like no strip at all (its glass over the page).
        setEdgeColor({ Top: themeEdge('Top'), Bottom: themeEdge('Bottom') });
        setEdgeKey(k => ({ Top: k.Top + 1, Bottom: k.Bottom + 1 }));
        setOpen(false);
        busy.current = false;
        // hand focus back to the logo only for keyboard users: after a click,
        // Safari would draw a focus ring there (and leave it where the logo sat
        // in the old theme)
        if (byKeyboard.current) opener.current?.focus({ preventScroll: true });
        else (document.activeElement as HTMLElement | null)?.blur();
    };

    const choose = async (id: Theme) => {
        if (busy.current) return;
        if (id === theme) return hide();
        busy.current = true;
        setSwitching(true);                       // the logo spins
        setFaded(true);                           // and the cards fade
        await sleep(reducedMotion() ? 0 : 280);
        // the hub crossfades to the new theme: a copy of its old background
        // (patterns too, which can't fade by themselves) is laid over it and
        // fades out (.hubFrom). It's in place before the theme changes, so the
        // new background never shows on its own first.
        const el = hub.current;
        const colorOf = () => (el ? getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [] : []).slice(0, 3).map(Number);
        const from = colorOf();
        if (el && !reducedMotion()) flushSync(() => setFadeFrom(hubBackdrop(el)));
        applyTheme(id);
        setTheme(id);
        try { localStorage.setItem(STORAGE_KEY, id); } catch { /* still switches for this visit */ }
        // and so do the browser's bars, in step with it
        clearEdgeTimers();
        fadeEdges(from, colorOf());
        await sleep(reducedMotion() ? 0 : 620);
        setSwitching(false);
        // iOS Safari samples a full-screen layer's colour for its edges when the
        // layer appears, but not when its colour later changes. So swap in an
        // identical fresh copy of the hub, now in the new colour, before closing.
        setFadeFrom(null);
        setHubKey(k => k + 1);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        busy.current = false;
        // it closes on the new logo alone: the cards stay faded until it next opens
        await hide();
    };

    // Escape closes; Tab stays inside the hub
    const onKey = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); if (!busy.current) hide(); return; }
        if (e.key !== 'Tab') return;
        const items = Array.from(hub.current?.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])') || []);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    return (
        <HubContext.Provider value={show}>
            {EDGES.map(edge => (
                <div
                    key={edge + edgeKey[edge]}
                    className={`themeEdge themeEdge${edge}`}
                    aria-hidden='true'
                    style={edgeColor[edge] ? { display: 'block', backgroundColor: edgeColor[edge]!, zIndex: 101 } : undefined}
                />
            ))}
            {children}
            {open && createPortal(
                <div
                    key={hubKey}
                    className={'hub' + (switching ? ' hubSwitching' : '') + (faded ? ' hubFaded' : '')}
                    ref={hub}
                    role='dialog'
                    aria-modal='true'
                    aria-label='Themes and private posts'
                    tabIndex={-1}
                    onKeyDown={onKey}
                    onClick={e => { if (e.target === e.currentTarget && !busy.current) hide(); }}
                >
                    {fadeFrom && <div className='hubFrom' aria-hidden='true' style={fadeFrom} />}
                    <div className='hubInner'>
                        <span className='hubLogoWrap'>
                            <img className='hubLogo' src={logo} alt='' style={{ animationDelay: `${spinDelay}ms` }} />
                        </span>
                        {ROWS.map(({ mode, ids }) => (
                            <section className='hubGroup' key={mode} aria-label={`${mode} themes`}>
                                <h2 className='hubGroupName'>{mode}</h2>
                                <HubRow ids={ids} current={theme} onChoose={choose} />
                            </section>
                        ))}
                        {/* the theme's own switches (hanging under the rest, so the
                            hub keeps its layout from theme to theme) */}
                        {config(theme).options && <div className='hubOptions'>
                            {config(theme).options!.map(o => (
                                <button
                                    key={theme + o.id}
                                    type='button'
                                    role='switch'
                                    className='hubOption'
                                    aria-checked={optionOn(theme, o.id)}
                                    onClick={() => { setOption(theme, o.id, !optionOn(theme, o.id)); rerender(); }}
                                >
                                    <span className='hubOptionName'>{o.label}</span>
                                    <span className='hubSwitch' aria-hidden='true' />
                                </button>
                            ))}
                        </div>}
                        {posts && <div className='hubUnlock'>
                            <span className='hubUnlockStatus'>Private posts unlocked</span>
                            <button type='button' className='hubUnlockButton' onClick={lock}>Lock again</button>
                        </div>}
                    </div>
                    <button type='button' className='hubClose' aria-label='Close' onClick={() => { if (!busy.current) hide(); }}>
                        <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M6 6l12 12M18 6L6 18' /></svg>
                    </button>
                </div>,
                document.body,
            )}
        </HubContext.Provider>
    );
};

// A button that opens the hub.
export const HubButton = ({ className, title = 'Themes', children }: { className?: string, title?: string, children: React.ReactNode }) => {
    const open = React.useContext(HubContext);
    return (
        // a click with no mouse position (detail 0) came from Enter or Space
        <button type='button' className={className} title={title} aria-haspopup='dialog' onClick={e => open(e.currentTarget, e.detail === 0)}>
            {children}
        </button>
    );
};

// The "2000s background photo" look: slight paint-like wobble, posterize, and
// dark "poster edges" inked along the outlines (as on the original covers).
// Used by the Higurashi CSS via url(#higurashi-paint).
export const ThemeFilters = () => (
    <svg width='0' height='0' style={{ position: 'absolute' }} aria-hidden='true' focusable='false'>
        <filter id='higurashi-paint' colorInterpolationFilters='sRGB'>
            <feTurbulence type='fractalNoise' baseFrequency='0.035' numOctaves='2' seed='7' result='noise' />
            <feDisplacementMap in='SourceGraphic' in2='noise' scale='3' xChannelSelector='R' yChannelSelector='G' result='wobble' />
            <feGaussianBlur in='wobble' stdDeviation='0.6' result='soft' />
            <feComponentTransfer in='soft' result='poster'>
                <feFuncR type='discrete' tableValues='0 .14 .28 .43 .57 .71 .86 1' />
                <feFuncG type='discrete' tableValues='0 .14 .28 .43 .57 .71 .86 1' />
                <feFuncB type='discrete' tableValues='0 .16 .33 .5 .66 .83 1' />
            </feComponentTransfer>
            {/* "poster edges": find edges in the softened image and ink them in */}
            {/* edges come from a blurred copy, so fine grain isn't inked; only edges
                above a threshold (~.07) turn dark */}
            <feGaussianBlur in='wobble' stdDeviation='1.4' result='edgeSource' />
            <feColorMatrix in='edgeSource' type='saturate' values='0' result='gray' />
            <feConvolveMatrix in='gray' order='3' kernelMatrix='-1 -1 -1 -1 8 -1 -1 -1 -1' preserveAlpha='true' result='edges' />
            <feComponentTransfer in='edges' result='ink'>
                <feFuncR type='linear' slope='-6' intercept='1.42' />
                <feFuncG type='linear' slope='-6' intercept='1.42' />
                <feFuncB type='linear' slope='-6' intercept='1.42' />
            </feComponentTransfer>
            <feBlend in='poster' in2='ink' mode='multiply' />
        </filter>
        {/* the logo look: a condensed face whose strokes waver like a 2000s ripple filter */}
        <filter id='higurashi-melt' x='-5%' y='-10%' width='110%' height='120%' colorInterpolationFilters='sRGB'>
            <feTurbulence type='fractalNoise' baseFrequency='0.018 0.11' numOctaves='2' seed='4' result='ripple' />
            <feDisplacementMap in='SourceGraphic' in2='ripple' scale='3.5' xChannelSelector='R' yChannelSelector='G' />
        </filter>
        {/* cypress grove's instant photos: lifted, teal-ish shadows, warm creamy
            highlights, a little less colour */}
        <filter id='cypress-instant' colorInterpolationFilters='sRGB'>
            <feColorMatrix type='saturate' values='.82' />
            <feComponentTransfer>
                <feFuncR type='table' tableValues='.09 .5 .97' />
                <feFuncG type='table' tableValues='.12 .5 .95' />
                <feFuncB type='table' tableValues='.15 .46 .9' />
            </feComponentTransfer>
        </filter>
    </svg>
);

// Marks the last line of text on the page (class "pageEnd") so a theme can put
// a "next page" cursor right after the final word. Re-checked whenever the
// content changes, since pages load their markdown after navigating.
export function usePageEndMarker() {
    const { pathname } = useLocation();
    React.useEffect(() => {
        const content = document.querySelector('.content');
        if (!content) return;
        const mark = () => {
            content.querySelectorAll('.pageEnd').forEach(e => e.classList.remove('pageEnd'));
            // walk down to the innermost block that ends with the page's last words:
            // stop once the last thing in it is plain text or an inline element
            let el: Element = content;
            for (;;) {
                const lastNode = Array.from(el.childNodes).reverse().find(n =>
                    n.nodeType === Node.ELEMENT_NODE
                        ? (n as HTMLElement).innerText?.trim() && !(n as Element).matches('.srOnly, .sr-only, h2#footnote-label')
                        : n.textContent?.trim());
                if (!lastNode || lastNode.nodeType !== Node.ELEMENT_NODE) break;
                const next = lastNode as Element;
                if (getComputedStyle(next).display.startsWith('inline')) break;
                el = next;
            }
            // only after running text: a page that ends on a title, image or list of
            // posts gets no cursor
            if (el !== content && el.matches('p, li, blockquote, .musicWork')) el.classList.add('pageEnd');
        };
        mark();
        const observer = new MutationObserver(mark);
        observer.observe(content, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [pathname]);
}

// Gives each picture on the page its own slight tilt (--tilt) and tape placement
// (--tape-x, --tape-tilt), for themes that show pictures stuck on like photos.
// Neighbours lean opposite ways; how far comes from a hash of the picture's
// address, so a picture keeps the same angle every visit. Unused by the default.
export function useStickerTilt() {
    const { pathname } = useLocation();
    React.useEffect(() => {
        const content = document.querySelector('.content');
        if (!content) return;
        const tilt = () => content.querySelectorAll('img').forEach((img, i) => {
            let h = 2166136261;
            for (const c of img.getAttribute('src') || String(i)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
            const holder = (img.closest('.portalImg') as HTMLElement | null) || img;
            holder.style.setProperty('--tilt', `${(i % 2 ? 1 : -1) * (0.3 + (h % 60) / 100)}deg`);
            holder.style.setProperty('--tape-x', `${32 + (h >>> 8) % 36}%`);
            holder.style.setProperty('--tape-tilt', `${(h >>> 16) % 9 - 4}deg`);
        });
        tilt();
        // pages load their markdown after navigating; only new elements matter
        // (setting the variables above doesn't re-trigger this)
        const observer = new MutationObserver(tilt);
        observer.observe(content, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [pathname]);
}

// Keeps the page copy of a theme's backdrop (.themeBackdropFlow, see App.css) in
// view: it's ordinary page content, so it moves with scrolling, and this puts it
// back under the screen on every scroll. It sits first in <body>, under
// everything; its box is as long as the page and clips the copy, so it never
// makes the page longer. Themes that don't show it cost one cheap transform.
export function useFlowBackdrop() {
    React.useEffect(() => {
        const box = document.createElement('div');
        box.className = 'themeBackdropFlow';
        box.setAttribute('aria-hidden', 'true');
        const layer = document.createElement('div');
        box.appendChild(layer);
        document.body.insertBefore(box, document.body.firstChild);
        const root = document.getElementById('root');
        const contentEnd = () => (root?.getBoundingClientRect().bottom ?? 0) + window.scrollY;

        const scrolled = () => { layer.style.transform = `translate3d(0, ${window.scrollY}px, 0)`; };
        const fit = () => {
            box.style.height = `${Math.max(contentEnd(), window.innerHeight)}px`;
            scrolled();
        };
        fit();
        window.addEventListener('scroll', scrolled, { passive: true });
        window.addEventListener('resize', fit);
        const resized = new ResizeObserver(fit);
        if (root) resized.observe(root);
        return () => {
            window.removeEventListener('scroll', scrolled);
            window.removeEventListener('resize', fit);
            resized.disconnect();
            box.remove();
        };
    }, []);
}
