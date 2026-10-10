import React from 'react';
import {Link} from 'react-router-dom';
import Devicons from './Devicons';
import { BlogTitle } from '../pages/BlogIndex'

export const LockIcon = () => (
    <svg className='lockIcon' viewBox='0 0 24 24' aria-hidden='true'>
        <rect x='5' y='10.5' width='14' height='10' rx='2.2' />
        <path d='M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' />
    </svg>
);

// In a list, the title and picture link to the post. As a post's own header
// (`header`), the same layout is shown without links or the "Read" hover.
const BlogEntry = ({props, header = false} : {props : BlogTitle, header?: boolean}) => {
    const link: string = "../" + encodeURI(props.url.replaceAll(" ", "-").toLowerCase())
    const heading = (
        <>
            <h2 className={'blogTitle'}>{props.locked && <LockIcon/>}{props.title}</h2>
            <span className='blogTime'>{props.date}</span>
        </>
    )

    return (
        <div className={'pageTitle' + (props.locked ? ' lockedEntry' : '')}>
            {header
                ? <div className='blogEntry'>{heading}</div>
                : <Link className='blogEntry' to={link}>{heading}</Link>}
            <div className='metadata'>
                {props.tech && <Devicons devicons={props.tech} gh={props.gh}/>}
                {props.imgSrc &&
                    <div className='portalImg'>
                        {header
                            ? <img src={props.imgSrc} alt=""></img>
                            : <Link to={link} className='portalLink' aria-label={`Read ${props.title}`}>
                                <img src={props.imgSrc} alt=""></img>
                                <span className='readLabel' aria-hidden='true'>Read →</span>
                            </Link>}
                    </div>
                }
                {props.desc}
            </div>
        </div>
    )
}

export default BlogEntry;