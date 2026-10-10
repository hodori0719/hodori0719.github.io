import React from 'react';
import { Link } from 'react-router-dom';
import EntryList, { SortOption } from './EntryList';
import { MusicWork, MusicWorks } from '../pages/MusicWorks';
import { compile, codeText, instrumentNames } from '../pages/Instrumentation';

const minutes = (d: string) =>
    (d.match(/\d+/g) || []).map(Number).reduce((sum: number, n: number) => sum + n, 0);

const sorts: SortOption<MusicWork>[] = [
    { key: 'newest', label: 'Newest' },
    { key: 'oldest', label: 'Oldest', compare: (a, b) => a.year - b.year },
    { key: 'title', label: 'Title', compare: (a, b) => a.title.localeCompare(b.title) },
    { key: 'composer', label: 'Composer', compare: (a, b) => (a.composers || '~').localeCompare(b.composers || '~') },
    { key: 'length', label: 'Longest', compare: (a, b) => minutes(b.duration) - minutes(a.duration) },
];

// Bubbles are centred over their group. If that would cross the edge of the
// content column (the page's own side margins), line the bubble up with the
// group's left or right edge instead.
const placeTip = (e: React.SyntheticEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const column = (el.closest('.content') || document.documentElement).getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(el, '::after').width) || 0;
    const left = r.left + r.width / 2 - width / 2;
    el.dataset.align = left < column.left ? 'start' : left + width > column.right ? 'end' : 'center';
};

// The compiled shorthand. Each group (woodwinds, brass, ...) is one hover/focus
// target whose bubble lists the whole family, one section per line; the family
// name is only in the label read by screen readers.
const InstrumentationCode = ({ work }: { work: MusicWork }) => (
    <span className='instCode'>
        {compile(work.layout, work.instruments).map((g, gi) => {
            const lines = g.tokens.filter(t => t.tip).map(t => t.tip);
            const code = (g.prefix ? g.prefix + ' ' : '') + g.tokens.map(t => t.text).join(g.separator);
            return (
                <React.Fragment key={gi}>
                    {gi > 0 && ' / '}
                    <span
                        className='instGroup'
                        tabIndex={0}
                        data-tip={lines.join('\n')}
                        aria-label={`${g.label}: ${lines.join(', ')}`}
                        onMouseEnter={placeTip}
                        onFocus={placeTip}
                    >
                        {code}
                    </span>
                </React.Fragment>
            );
        })}
    </span>
);

// Footnote label -> the number remark gave it, read from the rendered references
// (<a href="#user-content-fn-collab">4</a>) inside this element's children.
function footnoteNumbers(node: React.ReactNode, out: Record<string, string> = {}) {
    React.Children.forEach(node, child => {
        if (!React.isValidElement(child)) return;
        const props = child.props as { href?: string, children?: React.ReactNode };
        const m = /^#user-content-fn-(.+)$/.exec(props.href || '');
        if (m) out[m[1]] = String(props.children);
        else footnoteNumbers(props.children, out);
    });
    return out;
}

// Embedded from Music.md as <music-list>. Its markdown children only hold the
// footnote references ([^collab] etc.): that keeps remark rendering those
// footnotes and tells us their numbers. The list renders its own links to them.
const MusicWorkList = ({ children }: { children?: React.ReactNode }) => {
    const numbers = footnoteNumbers(children);

    const Work = (w: MusicWork, index: number, visible: MusicWork[]) => {
        let ref = null;
        if (w.note !== undefined) {
            // the first visible reference gets the id the footnote's back-link points to
            const first = visible.findIndex(v => v.note === w.note) === index;
            ref = (
                <sup>
                    <a
                        href={`#user-content-fn-${w.note}`}
                        id={first ? `user-content-fnref-${w.note}` : undefined}
                        data-footnote-ref
                        aria-describedby='footnote-label'
                    >
                        {numbers[w.note] ?? '?'}
                    </a>
                </sup>
            );
        }
        return (
            <div className='musicWork'>
                {w.composers && <>{w.composers} — </>}
                {w.slug
                    ? <Link to={`/music/work/${w.slug}`}><strong>{w.title}</strong></Link>
                    : <strong>{w.title}</strong>}
                {ref}
                {' '}{w.duration} ({w.year})
                <br />
                <em>{w.ensemble}</em> <InstrumentationCode work={w} />
            </div>
        );
    };

    return (
        <EntryList
            items={MusicWorks}
            getId={w => w.id}
            getTags={w => w.tags}
            pinnedTags={['Featured']}
            getSearchText={w => [w.title, w.composers, w.ensemble, w.year, ...w.tags,
                codeText(compile(w.layout, w.instruments)), ...instrumentNames(w.instruments)].join(' ')}
            sorts={sorts}
            placeholder='Search works'
            noun={['work', 'works']}
            paramPrefix='m-'
            renderItem={Work}
        />
    );
};

export default MusicWorkList;
