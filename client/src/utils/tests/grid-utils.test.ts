import { describe, expect, it } from "vitest";
import { calculateColumnCount, distributeByHeight } from "@/utils/gridUtils";

describe("calculateColumnCount", () => {
  it("goes from two columns on phones to six on wide screens", () => {
    expect(calculateColumnCount(375)).toBe(2);
    expect(calculateColumnCount(800)).toBe(3);
    expect(calculateColumnCount(1000)).toBe(4);
    expect(calculateColumnCount(1300)).toBe(5);
    expect(calculateColumnCount(1600)).toBe(6);
  });
});

describe("distributeByHeight", () => {
  it("puts each card in the shortest column", () => {
    // Two tall cards then two short ones across two columns: the short
    // ones should not both pile under the first tall card.
    const aspects = [1.5, 1.5, 1, 1];
    const columns = distributeByHeight([0, 1, 2, 3], 2, (i) => aspects[i]);

    expect(columns).toEqual([
      [0, 2],
      [1, 3],
    ]);
  });

  it("fills the gap under a short card first", () => {
    const aspects = [1, 2, 1];
    const columns = distributeByHeight([0, 1, 2], 2, (i) => aspects[i]);

    expect(columns).toEqual([[0, 2], [1]]);
  });
});
