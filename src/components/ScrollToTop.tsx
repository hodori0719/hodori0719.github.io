import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { pageTop } from "./Theme";

// Jump to the top on every page change. Instant on purpose: the page uses
// `scroll-behavior: smooth` (for footnote links), and a smooth scroll that runs
// while a long page is swapped for a short one gets cut off and can leave the
// screen unpainted until the user scrolls. Layout effect so it happens before
// the new page is drawn.
// (the page's top may sit below a runway, see pageTop in Theme.tsx)
const toTop = () => window.scrollTo({ top: pageTop(), left: 0, behavior: 'instant' as ScrollBehavior });

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    toTop();
    // once more after the page's markdown has loaded and laid out
    const id = setTimeout(toTop, 100);
    return () => clearTimeout(id);
  }, [pathname]);

  return null;
}
