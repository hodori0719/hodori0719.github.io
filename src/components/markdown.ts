// The pages' markdown (bundled as files, so fetched by URL), each fetched once
// a visit and kept: going back to a page shows it at once. The rest are
// fetched ahead in the background (prefetchMarkdown), so going to a page for
// the first time doesn't wait on the network either.
const texts = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

// a page's text, if it's here already
export const cachedMarkdown = (url: string) => texts.get(url);

export function loadMarkdown(url: string): Promise<string> {
    const text = texts.get(url);
    if (text !== undefined) return Promise.resolve(text);
    let load = pending.get(url);
    if (!load) {
        load = fetch(url)
            .then(response => {
                if (!response.ok) throw new Error(`${url}: ${response.status}`);
                return response.text();
            })
            .then(body => {
                texts.set(url, body);
                return body;
            })
            .finally(() => pending.delete(url));
        pending.set(url, load);
    }
    return load;
}

// these, one after another, once the first page has had time to settle
export function prefetchMarkdown(urls: string[]) {
    let stopped = false;
    const timer = setTimeout(async () => {
        for (const url of urls) {
            if (stopped) return;
            try { await loadMarkdown(url); } catch { /* fetched again if it's visited */ }
        }
    }, 1500);
    return () => { stopped = true; clearTimeout(timer); };
}
