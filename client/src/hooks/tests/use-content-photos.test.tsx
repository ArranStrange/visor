// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { gql } from "@apollo/client";
import { useContentPhotos } from "../useContentPhotos";

const upload = vi.hoisted(() => vi.fn());
vi.mock("../../utils/cloudinary", () => ({ uploadToCloudinary: upload }));

const ADD_PHOTO = gql`
  mutation AddPhotoToPreset($presetId: ID!, $imageUrl: String!, $caption: String) {
    addPhotoToPreset(presetId: $presetId, imageUrl: $imageUrl, caption: $caption) {
      id
    }
  }
`;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MockedProvider mocks={[]}>{children}</MockedProvider>
);

const pick = (result: { current: ReturnType<typeof useContentPhotos> }) => {
  const file = new File(["x"], "shot.jpg", { type: "image/jpeg" });
  act(() =>
    result.current.handlePhotoFileChange({
      target: { files: [file] },
    } as unknown as React.ChangeEvent<HTMLInputElement>)
  );
};

// Braces matter: a function returned from beforeEach runs as a clean-up.
beforeEach(() => {
  upload.mockReset();
});

describe("useContentPhotos", () => {
  it("uploads through the preset photo setting that exists in Cloudinary", async () => {
    upload.mockImplementation(async () => {
      throw new Error("stop here");
    });
    const { result } = renderHook(
      () => useContentPhotos({ contentId: "p1", addPhotoMutation: ADD_PHOTO }),
      { wrapper }
    );
    pick(result);
    await act(() => result.current.handlePhotoUpload());
    expect(upload).toHaveBeenCalledWith(
      expect.any(File),
      expect.objectContaining({ uploadPreset: "PresetBeforeAndAfter" })
    );
  });

  it("tells the person when the upload fails, and clears it on a new pick", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    upload.mockImplementation(async () => {
      throw new Error("Upload preset not found");
    });
    const { result } = renderHook(
      () => useContentPhotos({ contentId: "p1", addPhotoMutation: ADD_PHOTO }),
      { wrapper }
    );
    pick(result);
    await act(() => result.current.handlePhotoUpload());
    expect(result.current.photoError).toMatch(/couldn't be uploaded/);
    expect(result.current.uploadingPhoto).toBe(false);

    pick(result);
    expect(result.current.photoError).toBeNull();
  });
});
