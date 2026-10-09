import React from 'react';
import { useSearchParams } from 'react-router-dom';

export type SortOption<T> = {
    key: string,
    label: string,
    // omitted = keep the order the items were given in
    compare?: (a: T, b: T) => number,
}

type EntryListProps<T> = {
    items: T[],
    getId: (item: T) => string,
    getSearchText: (item: T) => string,
    renderItem: (item: T, index: number, visible: T[]) => React.ReactNode,
    getTags?: (item: T) => string[],
    // shown first, in this order, before the rest (which go by frequency)
    pinnedTags?: string[],
    sorts?: SortOption<T>[],
    placeholder?: string,
    // [singular, plural] for the result count
    noun?: [string, string],
    // controls stay hidden for lists shorter than this
    minItemsForControls?: number,
    // namespaces the URL params so several lists can share a page
    paramPrefix?: string,
}

const normalize = (s: string) =>
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function EntryList<T>({
    items, getId, getSearchText, renderItem, getTags, pinnedTags = [], sorts = [],
    placeholder = 'Search', noun = ['entry', 'entries'], minItemsForControls = 2, paramPrefix = '',
}: EntryListProps<T>) {
    const [params, setParams] = useSearchParams();
    const qKey = paramPrefix + 'q', tagKey = paramPrefix + 'tag', sortKey = paramPrefix + 'sort';

    const query = params.get(qKey) || '';
    const selected = (params.get(tagKey) || '').split(',').filter(Boolean);
    const sort = sorts.find(s => s.key === params.get(sortKey)) || sorts[0];

    const update = (changes: Record<string, string>) => {
        const next = new URLSearchParams(params);
        for (const [k, v] of Object.entries(changes)) {
            if (v) next.set(k, v); else next.delete(k);
        }
        setParams(next, { replace: true });
    };

    const tagsOf = (item: T) => getTags ? getTags(item) : [];
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    const searchable = React.useMemo(
        () => new Map(items.map(i => [getId(i), normalize(getSearchText(i))])),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [items]);

    const matches = (item: T, tags: string[]) => {
        const text = searchable.get(getId(item)) || '';
        return tokens.every(t => text.includes(t)) && tags.every(t => tagsOf(item).includes(t));
    };

    const visible = items.filter(i => matches(i, selected));
    if (sort?.compare) visible.sort(sort.compare);

    const allTags = React.useMemo(() => {
        const counts = new Map<string, number>();
        for (const i of items) for (const t of tagsOf(i)) counts.set(t, (counts.get(t) || 0) + 1);
        const pinned = pinnedTags.filter(t => counts.has(t));
        const rest = Array.from(counts.entries())
            .filter(([t]) => !pinned.includes(t))
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .map(([t]) => t);
        return [...pinned, ...rest];
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items]);
    // how many entries picking this tag would leave
    const tagCount = (tag: string) => items.filter(i => matches(i, [...selected, tag])).length;

    const toggleTag = (tag: string) => update({
        [tagKey]: (selected.includes(tag) ? selected.filter(t => t !== tag) : [...selected, tag]).join(','),
    });

    const filtering = query !== '' || selected.length > 0;
    const showControls = items.length >= minItemsForControls;
    const count = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`;

    return (
        <div className='entryList'>
            {showControls &&
                <div className='entryControls'>
                    <div className='entryControlsRow'>
                        <label className='entrySearch'>
                            <svg viewBox='0 0 24 24' aria-hidden='true'>
                                <circle cx='11' cy='11' r='6.5' />
                                <path d='M16 16l4.5 4.5' />
                            </svg>
                            <input
                                type='search'
                                value={query}
                                placeholder={placeholder}
                                aria-label={placeholder}
                                onChange={e => update({ [qKey]: e.target.value })}
                            />
                        </label>
                        <span className='entryCount'>
                            <span aria-live='polite'>
                                {filtering ? `${visible.length} of ${count(items.length)}` : count(items.length)}
                            </span>
                            {filtering &&
                                <button
                                    type='button'
                                    className='entryClear'
                                    aria-label='Clear search and tags'
                                    title='Clear search and tags'
                                    onClick={() => update({ [qKey]: '', [tagKey]: '' })}
                                >
                                    <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M7 7l10 10M17 7L7 17' /></svg>
                                </button>
                            }
                        </span>
                        {sorts.length > 1 &&
                            <label className='entrySort'>
                                <span className='entrySortLabel'>Sort</span>
                                {/* visible text is a plain span so it lines up with "Sort";
                                    the native select sits invisibly on top to handle input */}
                                <span className='entrySortValue'>{sort.label}</span>
                                <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M7 10l5 5 5-5' /></svg>
                                <select
                                    value={sort.key}
                                    aria-label='Sort by'
                                    onChange={e => update({ [sortKey]: e.target.value === sorts[0].key ? '' : e.target.value })}
                                >
                                    {sorts.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                                </select>
                            </label>
                        }
                    </div>
                    {allTags.length > 0 &&
                        <div className='entryTags'>
                            {allTags.map(tag => {
                                const active = selected.includes(tag);
                                const n = tagCount(tag);
                                return (
                                    <button
                                        key={tag}
                                        type='button'
                                        className={'entryTag' + (active ? ' active' : '')}
                                        disabled={!active && n === 0}
                                        aria-pressed={active}
                                        onClick={() => toggleTag(tag)}
                                    >
                                        <span className='activeDot'></span>
                                        {tag}
                                        {!active && <span className='entryTagCount'>{n}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    }
                </div>
            }
            {visible.length === 0
                ? <p className='entryEmpty'>Nothing matches.</p>
                : visible.map((i, n) => <React.Fragment key={getId(i)}>{renderItem(i, n, visible)}</React.Fragment>)
            }
        </div>
    );
}

export default EntryList;
