import { describe, it, expect } from "vitest";
import { slotsWith, newRecipeForSlotHref } from "../slotInput";
import type { LoadoutSlot } from "@/features/loadouts/types/loadouts";

const slot = (
  index: number,
  id: string | null,
  note: string | null = null
): LoadoutSlot => ({
  index,
  filmSim: id ? { id, name: id, slug: id } : null,
  filmSimName: id ?? "Deleted recipe",
  note,
  sourceChanged: false,
});

describe("slotsWith", () => {
  it("sets one bank and echoes the rest", () => {
    expect(
      slotsWith([slot(1, "a", "street"), slot(3, null)], 0, "new")
    ).toEqual([
      { index: 1, filmSimId: "a", note: "street" },
      { index: 3, note: null },
      { index: 0, filmSimId: "new", note: null },
    ]);
  });

  it("replaces whatever was in the bank", () => {
    expect(slotsWith([slot(2, "old")], 2, "new")).toEqual([
      { index: 2, filmSimId: "new", note: null },
    ]);
  });

  it("links to the upload form for that bank", () => {
    expect(newRecipeForSlotHref("abc", 4)).toBe(
      "/upload/filmsim?loadout=abc&slot=4"
    );
  });
});
