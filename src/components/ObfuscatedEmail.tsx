import React from 'react';

// An email address that people can read, select and copy, but that address
// harvesters can't easily pick up. Layers, after Spencer Mortensen's measurements
// (spencermortensen.com/articles/email-obfuscation):
//   1. JS conversion: the address never appears in the source or bundle; the name and
//      the domain are stored with two different encodings and decoded in the browser.
//   2. Built after mount: nothing is in the HTML until JavaScript has run.
//   3. CSS display:none decoys: junk fragments between the real ones, hidden by a
//      stylesheet class (not inline styles). Copying skips them; a text scraper doesn't.
//   4. No mailto: link at all; the address and its icon are one control that copies
//      on click, and the text can still be drag-selected by hand.
// Avoided on purpose: CSS `content`, reversed text and images, which break copy-paste.

// name: reversed, each code XOR 0x5a
const NAME = [35, 48, 116, 53, 53, 35, 63, 52, 47, 48];
// domain: each code shifted up by 7 + its position
const DOMAIN = [110, 117, 106, 115, 119, 58, 112, 125, 124];

const decodeName = () => NAME.map(c => String.fromCharCode(c ^ 0x5a)).reverse().join('');
const decodeDomain = () => DOMAIN.map((c, i) => String.fromCharCode(c - 7 - i)).join('');

// Split the real text into a few pieces and slip a decoy between each.
const DECOYS = ['mail', 'nospam', 'x', 'example', 'invalid'];
type Piece = { text: string, decoy: boolean };
function scramble(real: string, seed: number): Piece[] {
    const pieces: Piece[] = [];
    let i = 0, n = seed;
    while (i < real.length) {
        n = (n * 7 + 3) % 11;
        const len = 1 + (n % 4);
        pieces.push({ text: real.slice(i, i + len), decoy: false });
        i += len;
        if (i < real.length) pieces.push({ text: DECOYS[n % DECOYS.length], decoy: true });
    }
    return pieces;
}

const ObfuscatedEmail = () => {
    const [parts, setParts] = React.useState<{ name: string, domain: string } | null>(null);
    const [copied, setCopied] = React.useState(false);
    const textRef = React.useRef<HTMLSpanElement>(null);

    React.useEffect(() => {
        setParts({ name: decodeName(), domain: decodeDomain() });
    }, []);

    if (!parts) return <span className='obEmail' aria-busy='true' />;

    const address = () => parts.name + String.fromCharCode(64) + parts.domain;

    const copy = async () => {
        let ok = false;
        try {
            await navigator.clipboard.writeText(address());
            ok = true;
        } catch {
            // clipboard API blocked (iframes, some browsers): copy the selected text instead,
            // which skips the hidden decoys; if that fails too, the address stays selected
            const sel = window.getSelection();
            if (sel && textRef.current) {
                const range = document.createRange();
                range.selectNodeContents(textRef.current);
                sel.removeAllRanges();
                sel.addRange(range);
                ok = document.execCommand('copy');
                if (ok) sel.removeAllRanges();
            }
        }
        if (ok) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
    };

    const render = (pieces: Piece[]) => pieces.map((p, i) =>
        p.decoy
            ? <span key={i} className='obX'>{p.text}</span>
            : <span key={i}>{p.text}</span>);

    // a drag that selects part of the address is a manual copy; don't copy over it
    const onClick = () => {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && textRef.current?.contains(sel.anchorNode)) return;
        copy();
    };

    return (
        <span
            className={'obEmail' + (copied ? ' copied' : '')}
            role='button'
            tabIndex={0}
            title='Copy email address'
            onClick={onClick}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(); } }}
        >
            <span className='obText' ref={textRef}>
                {render(scramble(parts.name, 3))}
                <span>{String.fromCharCode(64)}</span>
                <span className='obX'>{DECOYS[1]}.</span>
                {render(scramble(parts.domain, 5))}
            </span>
            <span className='srOnly' role='status'>{copied ? 'Copied' : ''}</span>
        </span>
    );
};

export default ObfuscatedEmail;
