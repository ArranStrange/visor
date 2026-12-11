import { describe, it, expect } from "vitest";
import { validateFilmSimUpload } from "../validateFilmSimUpload";

const image = { url: "https://img.test/a.jpg", publicId: "a" };

describe("validateFilmSimUpload", () => {
  it("lets a draft through with just a name", () => {
    expect(
      validateFilmSimUpload(
        { title: "Kodachrome-ish", tags: [], uploadedImageUrls: [] },
        "draft"
      )
    ).toEqual([]);
  });

  it("still needs a name for a draft", () => {
    expect(
      validateFilmSimUpload({ title: "  ", tags: [], uploadedImageUrls: [] }, "draft")
    ).toEqual(["Name is required"]);
  });

  it("needs tags and a picture to publish", () => {
    expect(
      validateFilmSimUpload(
        { title: "Kodachrome-ish", tags: [], uploadedImageUrls: [] },
        "publish"
      )
    ).toEqual([
      "Please add at least one tag",
      "Please add at least one sample image",
    ]);
  });

  it("publishes when everything is there", () => {
    expect(
      validateFilmSimUpload(
        { title: "Kodachrome-ish", tags: ["warm"], uploadedImageUrls: [image] },
        "publish"
      )
    ).toEqual([]);
  });
});
