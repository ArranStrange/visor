import { describe, it, expect } from "vitest";
import { editorialRows } from "../editorialRows";

const lists = (photos: number[]) =>
  photos.map((n, i) => ({ id: `l${i}`, photos: n }));
const shape = (items: ReturnType<typeof lists>) =>
  editorialRows(items, (l) => l.photos).map((r) => [
    r.size,
    r.items.map((l) => l.id),
  ]);

describe("editorialRows", () => {
  it("repeats spread, pair, trio", () => {
    expect(shape(lists([1, 1, 1, 1, 1, 1, 1, 1, 1])).map(([s]) => s)).toEqual([
      "spread",
      "pair",
      "trio",
      "spread",
      "pair",
    ]);
  });

  it("gives each spread to the fullest list left, keeping the rest in order", () => {
    expect(shape(lists([2, 9, 4, 12, 3, 1]))).toEqual([
      ["spread", ["l3"]],
      ["pair", ["l0", "l1"]],
      ["trio", ["l2", "l4", "l5"]],
    ]);
  });

  it("sizes a short tail to what is left", () => {
    expect(shape(lists([5, 4, 3, 2, 1, 1, 1, 1]))).toEqual([
      ["spread", ["l0"]],
      ["pair", ["l1", "l2"]],
      ["trio", ["l3", "l4", "l5"]],
      ["spread", ["l6"]],
      ["spread", ["l7"]],
    ]);
  });

  it("keeps the given order when no photo count is passed", () => {
    expect(
      editorialRows(lists([2, 9, 4]), undefined).map((r) => r.items.map((l) => l.id))
    ).toEqual([["l0"], ["l1", "l2"]]);
  });

  it("handles nothing and one", () => {
    expect(shape([])).toEqual([]);
    expect(shape(lists([3]))).toEqual([["spread", ["l0"]]]);
  });
});
