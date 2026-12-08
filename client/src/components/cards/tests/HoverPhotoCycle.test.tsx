// @vitest-environment jsdom
import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import HoverPhotoCycle from "../HoverPhotoCycle";

const photos = ["https://x/a.jpg", "https://x/b.jpg", "https://x/c.jpg"];

function visiblePhoto(container: HTMLElement) {
  return [...container.querySelectorAll("img")].find(
    (img) => img.getAttribute("aria-hidden") === "false"
  )?.getAttribute("src");
}

function swipe(layer: Element, dx: number, dy = 0) {
  fireEvent.touchStart(layer, { touches: [{ clientX: 200, clientY: 200 }] });
  fireEvent.touchEnd(layer, {
    changedTouches: [{ clientX: 200 + dx, clientY: 200 + dy }],
  });
}

describe("HoverPhotoCycle on phones", () => {
  it("steps through the photos with sideways swipes", () => {
    const { container } = render(
      <HoverPhotoCycle photos={photos} alt="Look" active={false} swipeable />
    );
    const layer = container.querySelector('[aria-hidden="true"]')!;

    swipe(layer, -80);
    expect(visiblePhoto(container)).toBe("https://x/b.jpg");

    swipe(layer, -80);
    swipe(layer, -80); // already on the last photo: stays there
    expect(visiblePhoto(container)).toBe("https://x/c.jpg");

    swipe(layer, 80);
    expect(visiblePhoto(container)).toBe("https://x/b.jpg");
  });

  it("leaves a mostly vertical drag to the page", () => {
    const { container } = render(
      <HoverPhotoCycle photos={photos} alt="Look" active={false} swipeable />
    );
    const layer = container.querySelector('[aria-hidden="true"]')!;

    swipe(layer, -50, 120);

    expect(visiblePhoto(container)).toBeUndefined();
  });
});
