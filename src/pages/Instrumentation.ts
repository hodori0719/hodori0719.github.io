// Canonical instrumentation metadata and the compiler that turns it into the
// shorthand shown on the music page. Edit a work's `instruments`, never its code.
//
// Shorthand, per section: main+aux1+aux2..., auxiliaries in the family's order.
//   a number in a slot = players on that auxiliary throughout
//   each * in a slot   = one player from the section doubling it
//   an empty slot before a later one is 0; trailing empty slots are dropped
// e.g. 2+1 = 2 flutes + piccolo, 2+* = 2 flutes, one doubling piccolo,
//      1+0+* = tuba doubling cimbasso

type InstrumentInfo = {
    name: string,
    plural?: string,  // default: name + 's'
    abbr?: string,    // used in list groups (t, 5p, pf, ...)
    counted?: boolean // list groups: always show the count (5p, not p)
}

export const INSTRUMENTS = {
    // woodwinds
    'flute': {}, 'piccolo': {}, 'alto flute': {},
    'oboe': {}, 'cor anglais': { plural: 'cors anglais' },
    'clarinet': {}, 'bass clarinet': {}, 'e-flat clarinet': { name: 'E♭ clarinet' },
    'alto clarinet': {}, 'contrabass clarinet': {},
    'bassoon': {}, 'contrabassoon': {},
    'soprano saxophone': {}, 'alto saxophone': {}, 'tenor saxophone': {}, 'baritone saxophone': {},
    // brass
    'horn': {}, 'trumpet': {}, 'cornet': {}, 'flugelhorn': {}, 'piccolo trumpet': {},
    'trombone': {}, 'alto trombone': {}, 'euphonium': {}, 'tuba': {}, 'cimbasso': {},
    // percussion, keyboards, plucked
    'timpani': { plural: 'timpani', abbr: 't' },
    'percussion': { name: 'percussionist', abbr: 'p', counted: true },
    'celesta': { abbr: 'cel' }, 'piano': { abbr: 'pf' }, 'keyboard': { abbr: 'key' },
    'harp': { abbr: 'hp' }, 'guitar': { abbr: 'gtr' }, 'electric bass': { plural: 'electric basses', abbr: 'eb' },
    // voices
    'soprano voice': { name: 'soprano' }, 'alto voice': { name: 'alto' },
    'tenor voice': { name: 'tenor' }, 'bass voice': { name: 'bass', plural: 'basses' },
    // strings
    'strings': { name: 'string section', abbr: 'str' },
    'violin': { abbr: 'vn' }, 'viola': { abbr: 'va' }, 'cello': { abbr: 'vc' },
    'double bass': { plural: 'double basses', abbr: 'cb' },
} satisfies Record<string, Partial<InstrumentInfo>>;

export type InstrumentId = keyof typeof INSTRUMENTS;

// A number of players, or players plus how many of them double each auxiliary.
export type InstrumentSpec = number | { players: number, doubling: Partial<Record<InstrumentId, number>> };
export type Instruments = Partial<Record<InstrumentId, InstrumentSpec>>;

type Family = { main: InstrumentId, aux?: InstrumentId[] };
type Group =
    // dotted section counts, e.g. "2+1.2.2+1+1.2+1" or "sax 0.2.1.0"
    | { kind: 'sections', label: string, prefix?: string, families: Family[] }
    // abbreviated list, e.g. "t.5p" or "pf.hp.gtr"
    | { kind: 'list', label: string, instruments: InstrumentId[] };

const f = (main: InstrumentId, ...aux: InstrumentId[]): Family => ({ main, aux });

const WOODWINDS = [
    f('flute', 'piccolo', 'alto flute'),
    f('oboe', 'cor anglais'),
    f('clarinet', 'bass clarinet', 'e-flat clarinet', 'alto clarinet', 'contrabass clarinet'),
    f('bassoon', 'contrabassoon'),
];
const SAXES = [f('soprano saxophone'), f('alto saxophone'), f('tenor saxophone'), f('baritone saxophone')];
const BRASS = [
    f('horn'),
    f('trumpet', 'cornet', 'flugelhorn', 'piccolo trumpet'),
    f('trombone', 'alto trombone'),
    f('tuba', 'euphonium', 'cimbasso'),
];
const PERCUSSION: Group = { kind: 'list', label: 'Percussion', instruments: ['timpani', 'percussion'] };
const KEYS: Group = { kind: 'list', label: 'Keyboards & plucked', instruments: ['celesta', 'piano', 'keyboard', 'harp', 'guitar', 'electric bass'] };

export const LAYOUTS = {
    orchestra: [
        { kind: 'sections', label: 'Woodwinds', families: WOODWINDS },
        { kind: 'sections', label: 'Saxophones', prefix: 'sax', families: SAXES },
        { kind: 'sections', label: 'Brass', families: BRASS },
        PERCUSSION,
        KEYS,
        { kind: 'list', label: 'Strings', instruments: ['strings'] },
    ],
    // band: flutes/oboes/bassoons, then clarinets and saxes as their own groups,
    // brass with euphonium as its own section
    band: [
        { kind: 'sections', label: 'Woodwinds', families: [f('flute', 'piccolo', 'alto flute'), f('oboe', 'cor anglais'), f('bassoon', 'contrabassoon')] },
        { kind: 'sections', label: 'Clarinets', prefix: 'cl', families: [f('e-flat clarinet'), f('clarinet'), f('alto clarinet'), f('bass clarinet'), f('contrabass clarinet')] },
        { kind: 'sections', label: 'Saxophones', prefix: 'sax', families: SAXES },
        { kind: 'sections', label: 'Brass', families: [f('horn'), f('trumpet', 'cornet', 'flugelhorn'), f('trombone'), f('euphonium'), f('tuba')] },
        PERCUSSION,
        { kind: 'list', label: 'Keyboards & strings', instruments: ['celesta', 'piano', 'harp', 'double bass'] },
    ],
    mixed: [
        { kind: 'sections', label: 'Woodwinds', families: WOODWINDS },
        { kind: 'sections', label: 'Saxophones', prefix: 'sax', families: SAXES },
        { kind: 'sections', label: 'Brass', families: BRASS },
        PERCUSSION,
        KEYS,
        { kind: 'sections', label: 'Voices', prefix: 'satb', families: [f('soprano voice'), f('alto voice'), f('tenor voice'), f('bass voice')] },
        { kind: 'sections', label: 'Strings', prefix: 'str', families: [f('violin'), f('viola'), f('cello'), f('double bass')] },
    ],
    chamber: [
        { kind: 'list', label: 'Instruments', instruments: ['violin', 'viola', 'cello', 'double bass', 'guitar', 'harp', 'piano'] },
    ],
} satisfies Record<string, Group[]>;

export type Layout = keyof typeof LAYOUTS;

export type Token = { text: string, tip?: string };
export type CompiledGroup = { label: string, prefix?: string, tokens: Token[], separator: string };

const info = (id: InstrumentId): InstrumentInfo => ({ name: id, ...INSTRUMENTS[id] });
const named = (id: InstrumentId, n: number) => {
    const i = info(id);
    return n === 1 ? i.name : `${n} ${i.plural || i.name + 's'}`;
};

const players = (spec?: InstrumentSpec) => typeof spec === 'object' ? spec.players : spec || 0;
const doubling = (spec?: InstrumentSpec) => typeof spec === 'object' ? spec.doubling : {};

function compileSection(fam: Family, instruments: Instruments, used: Set<InstrumentId>): Token {
    const aux = fam.aux || [];
    const spec = instruments[fam.main];
    used.add(fam.main);
    const dbl = doubling(spec);
    for (const target of Object.keys(dbl) as InstrumentId[]) {
        if (!aux.includes(target)) throw new Error(`${fam.main} cannot double ${target} in this layout`);
    }
    const main = players(spec);
    const slots = aux.map(a => {
        used.add(a);
        if (typeof instruments[a] === 'object') throw new Error(`${a} is an auxiliary here and cannot double`);
        return { ded: players(instruments[a]), dbl: dbl[a] || 0 };
    });
    const doublers = slots.reduce((s, x) => s + x.dbl, 0);
    if (doublers > main) throw new Error(`more ${fam.main} doublers than players`);
    while (slots.length && !slots[slots.length - 1].ded && !slots[slots.length - 1].dbl) slots.pop();

    const text = String(main) + slots
        .map(s => '+' + (s.ded ? String(s.ded) : s.dbl ? '' : '0') + '*'.repeat(s.dbl))
        .join('');

    // tooltip: "4 trumpets (2 doubling cornet), piccolo"
    const parts: string[] = [];
    if (main) {
        const doubled = aux.filter(a => dbl[a]).map(a =>
            main === 1 ? `doubling ${info(a).name}` : `${dbl[a]} doubling ${info(a).name}`);
        parts.push(named(fam.main, main) + (doubled.length ? ` (${doubled.join('; ')})` : ''));
    }
    aux.forEach((a, i) => { if (slots[i]?.ded) parts.push(named(a, slots[i].ded)); });

    return { text, tip: parts.length ? parts.join(', ') : undefined };
}

function compileListItem(id: InstrumentId, instruments: Instruments, used: Set<InstrumentId>): Token | null {
    used.add(id);
    const spec = instruments[id];
    if (typeof spec === 'object') throw new Error(`${id} cannot double in a list group`);
    const n = spec || 0;
    if (!n) return null;
    const i = info(id);
    const abbr = i.abbr || id;
    return { text: (n > 1 || i.counted ? n : '') + abbr, tip: named(id, n) };
}

export function compile(layout: Layout, instruments: Instruments): CompiledGroup[] {
    const used = new Set<InstrumentId>();
    const out: CompiledGroup[] = [];
    for (const group of LAYOUTS[layout] as Group[]) {
        if (group.kind === 'sections') {
            const tokens = group.families.map(fam => compileSection(fam, instruments, used));
            // a group of all zeros is left out (no saxes, no voices, ...)
            if (tokens.some(t => t.text !== '0')) out.push({ label: group.label, prefix: group.prefix, tokens, separator: '.' });
        } else {
            const tokens = group.instruments
                .map(id => compileListItem(id, instruments, used))
                .filter((t): t is Token => t !== null);
            if (tokens.length) out.push({ label: group.label, tokens, separator: '.' });
        }
    }
    const unused = (Object.keys(instruments) as InstrumentId[]).filter(id => !used.has(id) && players(instruments[id]));
    if (unused.length) throw new Error(`not placed by the ${layout} layout: ${unused.join(', ')}`);
    return out;
}

export const codeText = (groups: CompiledGroup[]) =>
    groups.map(g => (g.prefix ? g.prefix + ' ' : '') + g.tokens.map(t => t.text).join(g.separator)).join(' / ');

// every instrument by name, for search
export const instrumentNames = (instruments: Instruments) =>
    (Object.keys(instruments) as InstrumentId[]).flatMap(id => [info(id).name, ...Object.keys(doubling(instruments[id]))]);
