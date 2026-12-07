import { useEffect } from "react";

/**
 * Turns on scroll snapping for the page while the calling component is
 * mounted. The window scrolls the document, so the snap container is <html>;
 * the snap points are the sections styled with snapSectionSx.
 */
export const useHomeScrollSnap = () => {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollSnapType;
    root.style.scrollSnapType = "y mandatory";
    return () => {
      root.style.scrollSnapType = previous;
    };
  }, []);
};
