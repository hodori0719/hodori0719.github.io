import React from 'react';
import logo from './logo.svg';
import './App.css';
import './themes/higurashi.css';
import './themes/teatime.css';
import './themes/dark.css';
import './themes/cypress.css';
import './themes/gracidea.css';
import Navbar from './components/Navbar';
import ContentRenderer from './components/ContentRenderer';
import { Link } from 'react-router-dom';
import { ThemeHub, HubButton, ThemeFilters, usePageEndMarker, useStickerTilt, useFlowBackdrop } from './components/Theme';
import { PrivateProvider } from './components/Private';

// The song under the logo, for themes that show a "now playing" (hidden otherwise)
const NOW_PLAYING = { title: '2009', artist: 'glaive', url: 'https://open.spotify.com/track/1LWYInY2Cl77jqgF4U1CJd' };

// both first names are in the text, for anything that reads it ("June Josh
// Yoo"); each theme shows one (Cypress Grove's street sign says Josh)
const TitleText = () => <span className="titleText"><span className="titleJune">June </span><span className="titleJosh">Josh </span><span className="titleY">Y</span>oo</span>;

function App() {
    usePageEndMarker();
    useStickerTilt();
    useFlowBackdrop();
    return (
        <div className="App">
          <ThemeFilters/>
          <div className="themeBackdrop" aria-hidden="true"></div>
          <PrivateProvider>
          <ThemeHub>
          <div className="container">
            <div className="sidebar">
              <div className="cart">
                <div className="logo">
                  <HubButton className="logoButton" title="Themes"><img src={logo} alt="Themes"></img></HubButton>
                  <a className="nowPlaying" href={NOW_PLAYING.url} target="_blank" rel="noopener noreferrer">
                    <span className="nowPlayingLabel">Now playing</span>
                    <span className="nowPlayingSong">{NOW_PLAYING.title} · {NOW_PLAYING.artist}</span>
                  </a>
                </div>
                <h1 className="mobile-header"><Link to="/"><TitleText/></Link></h1>
                <Navbar/>
              </div>
            </div>
            <div className="body">
              <h1 className="header"><Link to="/"><TitleText/></Link></h1>
              <ContentRenderer/>
              <div className="footer">
                <div className="copyright">© 2026 June Yoo</div>
                <div className="links">
                  <Link to="/about-this-site" aria-label="About this site">
                    {/* each icon's viewBox is cropped to its drawing, so they all come out the same size */}
                    <svg className="information" viewBox="2 2 20 20" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
                    </svg>
                  </Link>
                  <a href="https://linkedin.com/in/juneyoo" aria-label="LinkedIn">
                    {/* one shape with the letters cut out (even-odd), so the page shows through them in any theme */}
                    <svg className="linkedin" viewBox="3 3 122 122" aria-hidden="true">
                    <path fillRule="evenodd" d="M116 3H12a8.91 8.91 0 00-9 8.8v104.42a8.91 8.91 0 009 8.78h104a8.93 8.93 0 009-8.81V11.77A8.93 8.93 0 00116 3z M21.06 48.73h18.11V107H21.06zm9.06-29a10.5 10.5 0 11-10.5 10.49 10.5 10.5 0 0110.5-10.49M50.53 48.73h17.36v8h.24c2.42-4.58 8.32-9.41 17.13-9.41C103.6 47.28 107 59.35 107 75v32H88.89V78.65c0-6.75-.12-15.44-9.41-15.44s-10.87 7.36-10.87 15V107H50.53z"></path>
                    </svg>
                  </a>
                  <Link to="/rss.xml" target="_blank" rel="noopener noreferrer" aria-label="RSS feed">
                    <svg className="rss" viewBox="4 4.44 15.56 15.56" aria-hidden="true">
                    <path d="M4 4.44v2.83c7.03 0 12.73 5.7 12.73 12.73h2.83c0-8.59-6.97-15.56-15.56-15.56m0 5.66v2.83c3.9 0 7.07 3.17 7.07 7.07h2.83c0-5.47-4.43-9.9-9.9-9.9"></path>
                    <circle cx="6.18" cy="17.82" r="2.18"></circle>
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
          </div>
          </ThemeHub>
          </PrivateProvider>

          {/*<Graphic />*/}
        </div>
    );
}

export default App;
