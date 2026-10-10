import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from "rehype-raw";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Link } from 'react-router-dom';
import BlogEntry from '../components/BlogEntry';
import { BlogTitle } from '../pages/BlogIndex';
import EntryList, { SortOption } from '../components/EntryList';
import MusicWorkList from '../components/MusicWorkList';
import ExternalLink, { isExternal } from '../components/ExternalLink';
import usePageTitle from '../components/usePageTitle';

const time = (t: BlogTitle) => Date.parse(t.date) || 0;

const titleSorts: SortOption<BlogTitle>[] = [
    { key: 'default', label: 'Default' },
    { key: 'newest', label: 'Newest', compare: (a, b) => time(b) - time(a) },
    { key: 'oldest', label: 'Oldest', compare: (a, b) => time(a) - time(b) },
    { key: 'title', label: 'Title', compare: (a, b) => a.title.localeCompare(b.title) },
];

// custom elements usable from the markdown pages
const embeds = { 'music-list': MusicWorkList } as any;

// `title` names the tab for section pages ("Music"); a post or work page passes
// just its own entry, which is used instead. No title at all means the home page.
const Page = ({ pagetitles, markdown, title } : { pagetitles?: BlogTitle[], markdown: string, title?: string }) => {
    usePageTitle(title ?? (pagetitles?.length === 1 ? pagetitles[0].title : undefined));

    const [markdownText, setMarkdownText] = React.useState('');
    const [loading, setLoading] = React.useState(true)

    React.useEffect(() => {
        // Every route reuses this component, so a slow fetch for the page we just
        // left could land after the new one and overwrite it. Drop stale results.
        let current = true;
        setLoading(true);
        fetch(markdown)
            .then((response) => response.text())
            .then((text) => {
                if (!current) return;
                setMarkdownText(text);
                setLoading(false);
            });
        return () => { current = false; };
    }, [markdown]);

    const titles = pagetitles && (
        <EntryList
            items={pagetitles}
            getId={t => t.url}
            getTags={t => t.tags || []}
            getSearchText={t => [t.title, t.desc, t.date, ...(t.tags || [])].join(' ')}
            sorts={titleSorts}
            placeholder='Search'
            noun={['post', 'posts']}
            renderItem={t => <BlogEntry props={t}/>}
        />
    )

    return (
        <>
            {titles}
            {loading 
                ? 
                <div className="loading">
                </div>
                :
                <Markdown
                    children={markdownText}
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeRaw]}
                    components={{
                        ...embeds,
                        code(props) {
                            const {children, className, node, ...rest} = props
                            const match = /language-(\w+)/.exec(className || '')
                            return match ? (
                                <SyntaxHighlighter
                                    PreTag="div"
                                    children={String(children).replace(/\n$/, '')}
                                    language={match[1]}
                                    style={oneDark}
                                    className="codeBox"
                                />
                            ) : (
                                <code {...rest} className={className}>
                                    {children}
                                </code>
                            )
                        },
                        a(props) {
                            const {children, className, node, ...rest} = props
                            const href = props.href || ''
                            // other sites: new tab with the external icon
                            if (isExternal(href)) {
                                return <ExternalLink {...rest} className={className} href={href}>{children}</ExternalLink>
                            }
                            // footnotes, mailto: and other non-route links stay plain anchors
                            if (/#user-content-/.test(href) || /^[a-z][a-z0-9+.-]*:/i.test(href)) {
                                return <a {...rest} className={className} href={href}>{children}</a>
                            }
                            return <Link to={href}>{children}</Link>
                        }
                    }}
                />
            }
        </>
    )
}

export default Page;