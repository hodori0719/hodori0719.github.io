import React from 'react';

// Hosts that count as this site, so absolute links to them stay internal.
const OWN_HOSTS = ['june.gripe', 'www.june.gripe', 'hodori0719.github.io', 'localhost'];

// True for http(s) links that leave the site; relative paths, #anchors and
// links to our own hosts are internal. mailto: etc. are neither (no icon).
export function isExternal(href: string) {
    if (!/^https?:\/\//i.test(href)) return false;
    try {
        const host = new URL(href).hostname;
        return host !== window.location.hostname && !OWN_HOSTS.includes(host);
    } catch {
        return false;
    }
}

// Opens other sites in a new tab. The ↗ icon comes from CSS (see App.css), which
// marks every outgoing link in the page body, so it shows even on plain <a> tags.
const ExternalLink = ({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...rest} href={href} target='_blank' rel='noopener noreferrer'>
        {children}
    </a>
);

export default ExternalLink;
