import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_PREFIX = "visor-scroll:";
// Long enough for a page to come back from the Apollo cache and lay out
// (or for a slow network to deliver it), short enough not to fight anyone.
const RESTORE_TIMEOUT_MS = 4000;
// About half a second of the page not changing height counts as loaded.
const SETTLE_FRAMES = 30;

const storageKey = (locationKey: string) => `${STORAGE_PREFIX}${locationKey}`;

// React Router gives every fresh page load the key "default", so on its own
// it would be shared by every page opened from a link or a reload. Adding the
// address keeps them apart (and a reload of the same page still finds its
// spot).
const entryKey = (location: { key: string; pathname: string; search: string }) =>
  location.key === "default"
    ? `default:${location.pathname}${location.search}`
    : location.key;

const readSaved = (locationKey: string): number => {
  try {
    return Number(sessionStorage.getItem(storageKey(locationKey))) || 0;
  } catch {
    return 0;
  }
};

const writeSaved = (locationKey: string, top: number) => {
  try {
    sessionStorage.setItem(storageKey(locationKey), String(Math.round(top)));
  } catch {
    // Storage full or blocked: losing your place is the only cost.
  }
};

const maxScroll = () =>
  Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

/**
 * One place for scroll position across the whole app.
 *
 * - Going to a new page starts it at the top.
 * - Going back (or forward) puts you where you were on that page. The spot is
 *   saved per history entry as you scroll; on return it is restored as soon
 *   as the page is tall enough, and held there until the page stops growing,
 *   so content that loads in a moment later still lands you in the right
 *   place. Touching the screen or the wheel while it
 *   waits leaves you wherever you've scrolled to.
 * - Changes that keep the page (a tab, a filter in the URL) leave the scroll
 *   alone.
 */
const ScrollManager: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lastTop = useRef(0);
  const previousPath = useRef<string | null>(null);

  // The browser's own restoration runs before React has drawn the page, so it
  // lands short; this component does the job instead.
  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Save the position as you scroll, against whichever entry is current.
  // One listener for the app's lifetime: the key it writes to is switched in
  // the same step that scrolls the next page, so the old page's spot can't
  // be overwritten by the new page's scroll.
  const currentKey = useRef(entryKey(location));
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      lastTop.current = window.scrollY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        writeSaved(currentKey.current, lastTop.current)
      );
    };
    // Scroll events can lag (or be held back by the browser), so also note
    // the exact spot at the moment something might navigate: a tap or click,
    // or the browser's back and forward. Both run before React draws the
    // next page.
    const noteSpot = () => {
      lastTop.current = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", noteSpot, { capture: true });
    window.addEventListener("popstate", noteSpot, { capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", noteSpot, { capture: true });
      window.removeEventListener("popstate", noteSpot, { capture: true });
    };
  }, []);

  // Move to the right place for this navigation.
  useLayoutEffect(() => {
    const key = entryKey(location);
    if (currentKey.current !== key) {
      // The last spot on the page being left, before anything moves.
      writeSaved(currentKey.current, lastTop.current);
      currentKey.current = key;
    }
    const samePage = previousPath.current === location.pathname;
    previousPath.current = location.pathname;

    if (navigationType !== "POP") {
      if (!samePage) window.scrollTo(0, 0);
      return;
    }

    const target = readSaved(key);
    if (!target) {
      if (!samePage) window.scrollTo(0, 0);
      return;
    }

    let frame = 0;
    let cancelled = false;
    const started = performance.now();
    const stop = () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
    const userTookOver = () => stop();
    window.addEventListener("wheel", userTookOver, { passive: true, once: true });
    window.addEventListener("touchstart", userTookOver, { passive: true, once: true });
    window.addEventListener("keydown", userTookOver, { once: true });

    // Keep putting the page back on the spot until its height has held
    // still for a moment: sections that load in late can otherwise push the
    // content (and, with scroll snapping, the snapped section) away from it.
    let lastHeight = -1;
    let stableFrames = 0;
    const attempt = () => {
      if (cancelled) return;
      const height = document.documentElement.scrollHeight;
      stableFrames = height === lastHeight ? stableFrames + 1 : 0;
      lastHeight = height;
      const top = Math.min(target, maxScroll());
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo(0, top);
      const settled = maxScroll() >= target && stableFrames >= SETTLE_FRAMES;
      if (settled || performance.now() - started > RESTORE_TIMEOUT_MS) {
        stop();
        return;
      }
      frame = requestAnimationFrame(attempt);
    };
    attempt();

    return () => {
      stop();
      window.removeEventListener("wheel", userTookOver);
      window.removeEventListener("touchstart", userTookOver);
      window.removeEventListener("keydown", userTookOver);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- location.key covers every navigation
  }, [location.key, location.pathname, location.search, navigationType]);

  return null;
};

export default ScrollManager;
