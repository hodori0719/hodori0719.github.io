import React from 'react';
import { usePrivate, SEALED_POSTS, PRIVATE_NOTE } from '../components/Private';
import Page from './Page';
import usePageTitle from '../components/usePageTitle';
import { LockIcon } from '../components/BlogEntry';

// A private post: the post itself once unlocked, otherwise a locked notice that
// says where to find the link that unlocks it. Search engines are asked to
// leave either alone.
const PrivatePage = ({ slug }: { slug: string }) => {
    const { posts, ready } = usePrivate();
    useNoIndex();
    const post = posts?.[slug];
    if (post) {
        return <Page
            pagetitles={[{ title: post.title, url: `blog/${slug}`, date: post.date, tags: post.tags, imgSrc: post.imgSrc, desc: post.desc, isProject: false }]}
            text={post.markdown}
        />;
    }
    if (!ready) return <div className='loading'></div>;
    return <Locked date={SEALED_POSTS.find(p => p.slug === slug)?.date}/>;
};

const Locked = ({ date }: { date?: string }) => {
    usePageTitle('Private post');
    return (
        <div className='lockedPost'>
            <LockIcon/>
            <h2>Private post</h2>
            {date && <span className='blogTime'>{date}</span>}
            <p>{PRIVATE_NOTE || "This one's just for friends."}</p>
        </div>
    );
};

// <meta name="robots" content="noindex"> while the page is open
function useNoIndex() {
    React.useEffect(() => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex';
        document.head.appendChild(meta);
        return () => meta.remove();
    }, []);
}

export default PrivatePage;
