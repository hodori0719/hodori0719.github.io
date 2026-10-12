import Home from '../pages/Home.md';
import Projects from '../pages/Projects.md';
import Music from '../pages/Music.md';
import Writing from '../pages/Writing.md';
// import Arranging from '../pages/Arranging.md';
import Page from '../routes/Page';
import { Route, Routes, Navigate } from 'react-router-dom';
import { BlogIndex, ProjectIndex, MusicIndex, BlogTitle } from '../pages/BlogIndex';
import Contact from '../routes/ContactForm';
import { SEALED_POSTS, usePrivate } from './Private';
import PrivatePage from '../routes/PrivatePage';
import { useEffect } from 'react';
import { prefetchMarkdown } from './markdown';

const ContentRenderer = () => {
    const { posts } = usePrivate();
    // every page's text, fetched ahead: the main pages, then each work and project
    useEffect(() => prefetchMarkdown([Home, Music, Writing, Projects,
        ...[...BlogIndex, ...MusicIndex, ...ProjectIndex].map(page => page.markdown)]), []);
    const BlogRoutes = []
    const BlogTitles: BlogTitle[] = []
    const ProjTitles = []
    const MusicTitles = []
    for (var index of BlogIndex) {
        BlogRoutes.push(<Route path={encodeURI(index.titleElem.url.replaceAll(" ", "-").replaceAll(/,|:/g, '').toLowerCase())} element={<Page pagetitles={[index.titleElem]} markdown={index.markdown}/>}></Route>);
        BlogTitles.push(index.titleElem);
    }
    // private posts: a "Private post" placeholder (just the date) until unlocked
    for (const sealed of SEALED_POSTS) {
        const post = posts?.[sealed.slug];
        const url = `blog/${sealed.slug}`;
        BlogRoutes.push(<Route key={url} path={url} element={<PrivatePage slug={sealed.slug}/>}/>);
        BlogTitles.push(post
            ? { title: post.title, url, date: post.date, tags: post.tags, imgSrc: post.imgSrc, desc: post.desc, isProject: false }
            : { title: 'Private post', url, date: sealed.date, isProject: false, locked: true });
    }
    for (var proj of ProjectIndex) {
        BlogRoutes.push(<Route path={encodeURI(proj.titleElem.url.replaceAll(" ", "-").replaceAll(/,|:/g, '').toLowerCase())} element={<Page pagetitles={[proj.titleElem]} markdown={proj.markdown}/>}></Route>);
        ProjTitles.push(proj.titleElem);
    }
    for (var work of MusicIndex) {
        BlogRoutes.push(<Route path={encodeURI(work.titleElem.url.replaceAll(" ", "-").toLowerCase())} element={<Page pagetitles={[work.titleElem]} markdown={work.markdown}/>}></Route>);
        MusicTitles.push(work.titleElem);
    }

    return (
        <div className="content">
            <Routes>
                <Route path="/" element={<Page markdown={Home}/>} />
                <Route path="/about" element={<Navigate to="/"/>} />
                <Route path="/projects" element={<Page title="Projects" pagetitles={ProjTitles} markdown={Projects}/>}/>
                <Route path="/blog" element={<Page title="Blog" pagetitles={BlogTitles} markdown={Writing}/>}/>
                {BlogRoutes}
                <Route path="/music" element={<Page title="Music" markdown={Music}/>}/>
                <Route path="/contact" element={<Contact/>}/>
            </Routes>
        </div>
    )
}

export default ContentRenderer;