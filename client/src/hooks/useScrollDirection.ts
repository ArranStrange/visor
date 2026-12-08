import { useEffect, useState } from "react";

/**
 * Whether the page is being scrolled down (away from the top) or up, with a
 * little slack so a jittery trackpad doesn't flicker anything. Near the top
 * of the page it always reports "up".
 */
export function useScrollDirection(topZone = 160, slack = 10) {
  const [direction, setDirection] = useState<"up" | "down">("up");

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < topZone) {
          setDirection("up");
        } else if (Math.abs(y - last) > slack) {
          setDirection(y > last ? "down" : "up");
        } else {
          return;
        }
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [topZone, slack]);

  return direction;
}
