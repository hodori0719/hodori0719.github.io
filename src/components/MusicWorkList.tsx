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

// The compiled shorthand; each section shows its instruments on hover or focus.
const InstrumentationCode = ({ work }: { work: MusicWork }) => (
    <span className='instCode'>
        {compile(work.layout, work.instruments).map((g, gi) => (
            <React.Fragment key={gi}>
                {gi > 0 && ' / '}
                {g.prefix && g.prefix + ' '}
                {g.tokens.map((t, ti) => (
                    <React.Fragment key={ti}>
                        {ti > 0 && g.separator}
                        {t.tip
                            ? <span className='instToken' tabIndex={0} data-tip={t.tip} aria-label={`${t.text}: ${t.tip}`}>{t.text}</span>
                            : t.text}
                    </React.Fragment>
                ))}
            </React.Fragment>
        ))}
    </span>
);

// Embedded from Music.md as <music-list>. Its markdown children only hold the
// footnote references ([^3] etc.) so remark keeps those definitions; the list
// renders its own links to them instead.
const MusicWorkList = () => {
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
                        {w.note}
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
