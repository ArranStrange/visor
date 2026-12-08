import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_PREFIX = "visor-wall-scroll:";

const storageKey = (locationKey: string) => `${STORAGE_PREFIX}${locationKey}`;

/**
 * Brings you back to where you were on the wall. The scroll position is
 * saved per history entry as you scroll; on back or forward (a POP
 * navigation) it is restored once the wall's first content is on screen.
 * The pages themselves come back from the Apollo cache, and the shuffle
 * seed lives for the session, so the same cards sit in the same places.
 *
 * A fresh visit (a link, a new search) starts at the top as usual.
 */
export function useWallScrollRestoration(ready: boolean) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const restored = useRef(false);

  // Save as you scroll, at most once a frame.
  useEffect(() => {
    let frame = 0;
    const save = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        try {
          sessionStorage.setItem(
            storageKey(location.key),
            String(Math.round(window.scrollY))
          );
        } catch {
          // Storage full or blocked: losing your place is the only cost.
        }
      });
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", save);
    };
  }, [location.key]);

  // Restore once, when coming back to this entry and the wall has content.
  useEffect(() => {
    if (restored.current || !ready || navigationType !== "POP") return;
    restored.current = true;
    let saved: number;
    try {
      saved = Number(sessionStorage.getItem(storageKey(location.key)));
    } catch {
      return;
    }
    if (!saved) return;
    // After this render has laid out the cards (they have fixed shapes,
    // so their height is known before the photos load).
    requestAnimationFrame(() => {
      window.scrollTo({ top: saved, behavior: "instant" as ScrollBehavior });
    });
  }, [ready, navigationType, location.key]);
}
