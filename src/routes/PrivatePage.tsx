import { usePrivate, SEALED_POSTS } from '../components/Private';
import { HubButton } from '../components/Theme';
import Page from './Page';
import usePageTitle from '../components/usePageTitle';
import { LockIcon } from '../components/BlogEntry';

// A private post: the post itself once unlocked, otherwise a locked notice with
// a button that opens the hub at the answer field.
const PrivatePage = ({ slug }: { slug: string }) => {
    const { posts, ready } = usePrivate();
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
            <p>This one's just for friends.</p>
            <HubButton className='unlockButton' title='Unlock' focus='unlock'>Unlock</HubButton>
        </div>
    );
};

export default PrivatePage;
