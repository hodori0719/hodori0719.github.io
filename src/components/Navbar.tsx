import {NavLink} from 'react-router-dom';

const Navbar = () => {
    return (
        <div className='navbar'>
            <div className='navlink'>
                <NavLink to="/"><div className='activeDot'></div><div>About</div></NavLink>
            </div>
            {/* 
            <div className='navlink'>
                <NavLink to="/projects"><div className='activeDot'></div><div>Projects</div></NavLink>
            </div> */}
            {/* Blog is hidden on the live site while posts are being revised;
                it still shows on the local dev server. Remove this check to publish. */}
            {process.env.NODE_ENV !== 'production' &&
                <div className='navlink'>
                    <NavLink to="/blog"><div className='activeDot'></div><div>Blog</div></NavLink>
                </div>
            }
            <div className='navlink'>
                <NavLink to="/music"><div className='activeDot'></div><div>Music</div></NavLink>
            </div>
            <div className='navlink'>
                <NavLink to="/contact"><div className='activeDot'></div><div>Contact</div></NavLink>
            </div>
        </div>
    )
}

export default Navbar;