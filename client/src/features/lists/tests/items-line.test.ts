import { describe, it, expect } from "vitest";
import { itemsLine } from "../itemsLine";

const preset = (title: string) => ({ id: title, title, slug: title });
const sim = (name: string) => ({ id: name, name, slug: name });

describe("itemsLine", () => {
  it("names up to three items, presets first", () => {
    expect(itemsLine([preset("Golden Hour")], [sim("Berlin Chrome")])).toBe(
      "Golden Hour, Berlin Chrome"
    );
  });

  it("counts the rest, including items not loaded", () => {
    expect(
      itemsLine([preset("A"), preset("B")], [sim("C"), sim("D")])
    ).toBe("A, B, C +1");
    expect(itemsLine([preset("A")], [], 14)).toBe("A +13");
  });

  it("is empty for an empty list", () => {
    expect(itemsLine([], [])).toBe("");
  });
});
