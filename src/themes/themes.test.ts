import fs from 'fs';
import path from 'path';
import { THEMES } from '../components/Theme';

// Guards the default look: a theme's stylesheet may only style the page while
// that theme is on, so every selector in src/themes/<id>.css must start with
// :root[data-theme="<id>"]. Shared UI (like the theme switch) belongs in App.css.

const DIR = __dirname;
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.css'));

// split at top-level commas only (not the ones inside :not(...), :has(...), etc.)
function splitSelectors(list: string): string[] {
    const out: string[] = [];
    let depth = 0, start = 0;
    for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (c === ',' && depth === 0) { out.push(list.slice(start, i)); start = i + 1; }
    }
    out.push(list.slice(start));
    return out.map(s => s.trim()).filter(Boolean);
}

// every style rule's selector list, including rules nested in @media/@supports;
// @keyframes / @font-face bodies aren't selectors and are skipped
function selectorLists(css: string): string[] {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const lists: string[] = [];
    const walk = (text: string) => {
        let i = 0;
        while (i < text.length) {
            const open = text.indexOf('{', i);
            if (open < 0) break;
            const prelude = text.slice(i, open).trim();
            // find the matching close brace, skipping strings
            let depth = 1, j = open + 1, quote = '';
            for (; j < text.length && depth; j++) {
                const c = text[j];
                if (quote) { if (c === quote && text[j - 1] !== '\\') quote = ''; }
                else if (c === '"' || c === "'") quote = c;
                else if (c === '{') depth++;
                else if (c === '}') depth--;
            }
            const body = text.slice(open + 1, j - 1);
            if (/^@(media|supports|layer|container)\b/.test(prelude)) walk(body);
            else if (!prelude.startsWith('@')) lists.push(prelude);
            i = j;
        }
    };
    walk(css);
    return lists;
}

describe('theme stylesheets', () => {
    it('exist', () => {
        expect(files.length).toBeGreaterThan(0);
    });

    it.each(files)('%s is registered in THEMES and imported in App.tsx', file => {
        const id = path.basename(file, '.css');
        expect(Object.keys(THEMES)).toContain(id);
        const app = fs.readFileSync(path.join(DIR, '..', 'App.tsx'), 'utf8');
        expect(app).toContain(`./themes/${file}`);
    });

    it.each(files)('%s only styles the page while its theme is on', file => {
        const id = path.basename(file, '.css');
        const scope = `:root[data-theme="${id}"]`;
        const css = fs.readFileSync(path.join(DIR, file), 'utf8');
        const unscoped = selectorLists(css)
            .flatMap(splitSelectors)
            .filter(sel => !sel.startsWith(scope));
        expect(unscoped).toEqual([]);
    });
});
