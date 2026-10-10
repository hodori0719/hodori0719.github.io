import { useEffect } from 'react';

const SITE = 'June Yoo';

// Sets the browser tab title: "Music · June Yoo", or just "June Yoo" with no title.
export default function usePageTitle(title?: string) {
    useEffect(() => {
        document.title = title ? `${title} · ${SITE}` : SITE;
    }, [title]);
}
