import Home from '../pages/Home.md';
import Projects from '../pages/Projects.md';
import Music from '../pages/Music.md';
// import Arranging from '../pages/Arranging.md';
import Page from '../routes/Page';
import { Route, Routes, Navigate } from 'react-router-dom';
import { BlogIndex, ProjectIndex, MusicIndex } from '../pages/BlogIndex';
import Contact from '../routes/ContactForm';

// Blog pages are hidden on the live site while posts are being revised; in
// production these are empty and the routes below send visitors home.
const Writing: string = process.env.NODE_ENV === 'production' ? '' : require('../pages/Writing.md');
const Gallery: string = process.env.NODE_ENV === 'production' ? '' : require('../pages/Gallery.md');

const ContentRenderer = () => {
    const BlogRoutes = []
    const BlogTitles = []
    const ProjTitles = []
    const MusicTitles = []
    for (var index of BlogIndex) {
        BlogRoutes.push(<Route path={encodeURI(index.titleElem.url.replaceAll(" ", "-").replaceAll(/,|:/g, '').toLowerCase())} element={<Page pagetitles={[index.titleElem]} markdown={index.markdown}/>}></Route>);
        BlogTitles.push(index.titleElem);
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
                {process.env.NODE_ENV === 'production'
                    ? <Route path="/blog/*" element={<Navigate to="/" replace/>}/>
                    : <Route path="/blog" element={<Page title="Blog" pagetitles={BlogTitles} markdown={Writing}/>}/>}
                {BlogRoutes}
                <Route path="/music" element={<Page title="Music" markdown={Music}/>}/>
                {process.env.NODE_ENV === 'production'
                    ? <Route path="/gallery" element={<Navigate to="/" replace/>}/>
                    : <Route path="/gallery" element={<Page title="Gallery" markdown={Gallery}/>}/>}
                <Route path="/contact" element={<Contact/>}/>
            </Routes>
        </div>
    )
}

export default ContentRenderer;