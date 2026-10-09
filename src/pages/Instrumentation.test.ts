import fs from 'fs';
import path from 'path';
import { compile, codeText, Instruments, InstrumentId } from './Instrumentation';
import { MusicWorks } from './MusicWorks';

// The shorthand each work showed before it was generated from metadata. The compiler
// must reproduce it exactly; change an entry here only when a code is meant to change.
const EXPECTED: Record<string, string> = {
    'suite-for-strings': '2+1.2.2+1 / cl 1.3.1.1.0 / sax 0.2.1.1 / 4.3.3.1.2 / 6p / hp.cb',
    'miku': '2+1+*.2+1.2+1.2+1 / 4.4+**.3.1+0+* / t.5p / pf.hp.gtr.eb / str',
    'kpop-demon-hunters': '3+*.2.3+1.1 / sax 0.2.2.1 / 3.3.4.1+1 / t.4p / 2key / str',
    'mendelssohn-quartet-2': '2+1.2.2+1+1.2+1 / sax 0.2.1.1 / 4.3.3.1 / t.5p / hp / str',
    'umineko': '3.2.2+1+1.0 / sax 0.2.1.0 / 4.3.4.1+1 / t.3p / pf.key.gtr / str',
    'kiki': '2.2.2+1.0 / sax 0.2.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'laufey': '2.2.2+1.0 / sax 0.2.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'somewhere-in-my-memory': '2+1.2.2+1.0 / sax 0.1.1.0 / 4.3.3.1+1 / t.4p / cel.hp / str',
    'dpoponomenon': '2+1.2.2+1.0 / sax 0.1.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'le-festin': '3+1.1.2+1.1 / sax 0.1.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'tiktok': '3+1.1.2+1.1 / sax 0.1.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'totoro': '2+1.2.2.0 / sax 0.1.1.0 / 4.3.2.1+1 / t.5p / pf.hp / str',
    'mermaid': '3+1.1.2+1.0 / sax 0.1.1.0 / 4.3.3.1+1 / t.4p / pf.hp / str',
    'merry-go-round': '2+*.1.2+1.1 / sax 0.1.1.0 / 2.2.2.1 / t.3p / pf.hp.gtr / str',
    'she-made-a-friend': '2+*.2+1.2+1.2+1 / 4.2.3.1 / t.3p / pf.hp / str',
    'genshin': '2+1.1.2.1 / sax 0.1.1.0 / 1.2.1.1 / t.4p / 3key.2gtr / str',
    'minecraft': '2+1.2.2.1 / sax 0.1.1.0 / 2.2.3.0 / t.4p / cel.pf.hp.gtr / str',
    'bohemian-rhapsody': '0.0.2+1.0 / sax 1.1.0.0 / 0.3.0.0 / cel / satb 0.0.4.2 / str 2.0.1.1',
    'accumula-town': '2+1.2+1.2+1.2+1 / 4.2+1.3.1 / t.3p / hp / str',
    'great-journey': '2+1.1+1.1+1.2 / 4.2.3.1 / t.2p / cel.hp / str',
    'umi-no-mieru-machi': '2vn.gtr.pf',
    'passacaglia': '2vn',
    'setsuko-and-seita': 'vn.pf',
};

const code = (layout: Parameters<typeof compile>[0], i: Instruments) => codeText(compile(layout, i));

describe('slot notation', () => {
    it.each([
        [{ flute: 2, piccolo: 1 }, '2+1.0.0.0'],
        [{ flute: { players: 2, doubling: { piccolo: 1 } } }, '2+*.0.0.0'],
        [{ flute: { players: 2, doubling: { 'alto flute': 1 } }, piccolo: 1 }, '2+1+*.0.0.0'],
        [{ clarinet: 2, 'bass clarinet': 1, 'e-flat clarinet': 1 }, '0.0.2+1+1.0'],
        [{ flute: 2, 'alto flute': 1 }, '2+0+1.0.0.0'],
    ] as [Instruments, string][])('woodwinds %j -> %s', (i, expected) => {
        expect(code('orchestra', i)).toBe(expected);
    });

    it('marks a doubled later auxiliary with an empty slot before it', () => {
        // an all-empty woodwind group is left out, so these are brass only
        expect(code('orchestra', { tuba: { players: 1, doubling: { cimbasso: 1 } } })).toBe('0.0.0.1+0+*');
        expect(code('orchestra', { trumpet: { players: 4, doubling: { cornet: 2 } } })).toBe('0.4+**.0.0');
    });

    it('rejects impossible metadata', () => {
        expect(() => compile('orchestra', { flute: { players: 2, doubling: { cornet: 1 } } })).toThrow(/cannot double/);
        expect(() => compile('orchestra', { flute: { players: 1, doubling: { piccolo: 1, 'alto flute': 1 } } })).toThrow(/doublers/);
        expect(() => compile('orchestra', { violin: 2 })).toThrow(/not placed/);
    });
});

describe('every work', () => {
    it('has an expected code', () => {
        expect(MusicWorks.map(w => w.id).sort()).toEqual(Object.keys(EXPECTED).sort());
    });

    it.each(MusicWorks.map(w => [w.id, w] as const))('%s compiles to its code', (id, w) => {
        expect(codeText(compile(w.layout, w.instruments))).toBe(EXPECTED[id]);
    });

    it.each(MusicWorks.map(w => [w.id, w] as const))('%s has a hover description for every non-empty section', (_, w) => {
        for (const g of compile(w.layout, w.instruments))
            for (const t of g.tokens)
                if (!/^0$/.test(t.text)) expect(t.tip).toBeTruthy();
    });
});

// Pages with a full instrument list must agree with the metadata for winds, saxes and
// brass (percussion is listed by instrument there, not by player).
const PAGE_NAMES: [RegExp, InstrumentId][] = [
    [/^piccolo/, 'piccolo'], [/^alto flute/, 'alto flute'], [/^flute/, 'flute'],
    [/^cor anglais/, 'cor anglais'], [/^oboe/, 'oboe'],
    [/^bass clarinet/, 'bass clarinet'], [/^clarinet in e♭/, 'e-flat clarinet'], [/^clarinet/, 'clarinet'],
    [/^contrabassoon/, 'contrabassoon'], [/^bassoon/, 'bassoon'],
    [/^soprano sax/, 'soprano saxophone'], [/^alto sax/, 'alto saxophone'],
    [/^tenor sax/, 'tenor saxophone'], [/^baritone sax/, 'baritone saxophone'],
    [/^horn/, 'horn'], [/^cornet/, 'cornet'], [/^trumpet/, 'trumpet'],
    [/^(tenor )?trombone/, 'trombone'], [/^euphonium/, 'euphonium'], [/^cimbasso/, 'cimbasso'], [/^tuba/, 'tuba'],
];
const lookup = (name: string) => PAGE_NAMES.find(([re]) => re.test(name.toLowerCase()))?.[1];

function fromPage(md: string): Instruments {
    const section = md.match(/## Instrumentation([\s\S]*?)### Percussion/);
    if (!section) throw new Error('no list');
    const out: Record<string, any> = {};
    for (const line of section[1].split('\n')) {
        const m = line.trim().match(/^- (?:(\d+) )?([^(]+?)\s*(?:\((.*)\))?$/);
        const id = m && lookup(m[2]);
        if (!m || !id) continue;
        const n = Number(m[1] || 1);
        const dbl = m[3]?.match(/^(.*)doubling (.*)$/);
        if (dbl) {
            const target = lookup(dbl[2])!;
            const who = (dbl[1].match(/\d+(st|nd|rd|th)/g) || []).length || 1;
            out[id] = { players: n, doubling: { [target]: who } };
        } else {
            out[id] = n;
        }
    }
    return out;
}

const WIND_BRASS = new Set(PAGE_NAMES.map(([, id]) => id));
const PAGE_FILES: Record<string, string> = { 'merry-go-round': 'howls' };

describe('work pages', () => {
    const withLists = MusicWorks.filter(w => {
        const f = path.join(__dirname, 'music', (PAGE_FILES[w.id] || w.id) + '.md');
        return fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('## Instrumentation');
    });

    it('covers the pieces that list their instruments', () => {
        expect(withLists.map(w => w.id).sort()).toEqual(['kiki', 'merry-go-round', 'miku', 'totoro', 'umineko']);
    });

    it.each(withLists.map(w => [w.id, w] as const))('%s matches its page', (_, w) => {
        const md = fs.readFileSync(path.join(__dirname, 'music', (PAGE_FILES[w.id] || w.id) + '.md'), 'utf8');
        const meta = Object.fromEntries(Object.entries(w.instruments).filter(([id]) => WIND_BRASS.has(id as InstrumentId)));
        expect(meta).toEqual(fromPage(md));
    });
});
