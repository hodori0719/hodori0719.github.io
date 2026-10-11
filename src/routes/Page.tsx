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
// The page's markdown is fetched from `markdown` (a bundled file), or given
// directly as `text` (an unlocked private post).
const Page = ({ pagetitles, markdown, text, title } : { pagetitles?: BlogTitle[], markdown?: string, text?: string, title?: string }) => {
    // a single entry with no section title is a post's own header, not a list
    const isPost = !title && pagetitles?.length === 1;
    usePageTitle(title ?? (isPost ? pagetitles![0].title : undefined));

    const [markdownText, setMarkdownText] = React.useState('');
    const [loading, setLoading] = React.useState(true)

    React.useEffect(() => {
        // Every route reuses this component, so a slow fetch for the page we just
        // left could land after the new one and overwrite it. Drop stale results.
        if (text !== undefined || !markdown) {
            setMarkdownText(text ?? '');
            setLoading(false);
            return;
        }
        let current = true;
        setLoading(true);
        fetch(markdown)
            .then((response) => response.text())
            .then((body) => {
                if (!current) return;
                setMarkdownText(body);
                setLoading(false);
            });
        return () => { current = false; };
    }, [markdown, text]);

    const titles = pagetitles && (
        <EntryList
            items={pagetitles}
            getId={t => t.url}
            getTags={t => t.tags || []}
            getSearchText={t => [t.title, t.desc, t.date, ...(t.tags || [])].join(' ')}
            sorts={titleSorts}
            placeholder='Search'
            noun={['post', 'posts']}
            renderItem={t => <BlogEntry props={t} header={isPost}/>}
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
                                // iOS draws the footnotes' ↩ as an emoji; ask for the text glyph
                                const text = React.Children.map(children, c => typeof c === 'string' ? c.replace(/↩(?!\uFE0E)/g, '↩\uFE0E') : c);
                                return <a {...rest} className={className} href={href}>{text}</a>
                            }
                            return <Link to={href}>{children}</Link>
                        },
                        // a picture's alt text again, as a caption a theme can show
                        // under it (hidden otherwise); a sibling, not a wrapper, so
                        // the picture stays a direct child of its paragraph
                        img(props) {
                            const {node, ...rest} = props
                            // a video written like a picture (![alt](clip.mp4)) plays as one;
                            // the #t asks browsers (iOS Safari especially) to show its first
                            // frame before it's played, rather than a black box
                            if (/\.(mp4|m4v|mov|webm)$/i.test(props.src || '')) {
                                return <video src={`${props.src}#t=0.1`} title={props.title} aria-label={props.alt} controls playsInline preload='metadata'/>
                            }
                            return <>
                                <img {...rest} alt={props.alt}/>
                                {props.alt && <span className='picCaption' aria-hidden='true'>{props.alt}</span>}
                            </>
                        }
                    }}
                />
            }
        </>
    )
}

export default Page;