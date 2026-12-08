import { describe, expect, it } from "vitest";
import { createShuffleOrder } from "@/hooks/useShuffleOrder";

describe("useShuffleOrder", () => {
  it("returns the same order for the same seed", () => {
    const firstOrder = createOrder(12, 42);
    const secondOrder = createOrder(12, 42);

    expect(secondOrder).toEqual(firstOrder);
  });

  it("returns different orders for known different seeds", () => {
    expect(createOrder(12, 1)).not.toEqual(createOrder(12, 2));
  });

  it("returns a permutation of every item index", () => {
    expect([...createOrder(12, 42)].sort((a, b) => a - b)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
  });

  it("keeps cards already on screen in place when the next page arrives", () => {
    const firstPage = createOrder(20, 7);
    const twoPages = createOrder(40, 7);

    expect(twoPages.slice(0, 20)).toEqual(firstPage);
    expect([...twoPages.slice(20)].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 20)
    );
  });
});

function createOrder(childrenLength: number, shuffleCounter: number) {
  return createShuffleOrder(childrenLength, true, shuffleCounter);
}
