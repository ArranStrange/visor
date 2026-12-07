// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import PresetSampleImages from "@/features/presets/components/PresetSampleImages";
import FilmSimSampleImages from "@/features/film-sims/components/FilmSimSampleImages";

afterEach(cleanup);

const AFTER = "https://res.cloudinary.com/demo/after.jpg";
const samples = [
  { id: "s1", url: "https://res.cloudinary.com/demo/s1.jpg", caption: "Beach" },
  { id: "s2", url: "https://res.cloudinary.com/demo/s2.jpg", caption: "Market" },
];

const openMenu = (alt: string) =>
  fireEvent.click(screen.getByRole("button", { name: `Photo options for ${alt}` }));

const menuItems = () =>
  within(screen.getByRole("menu"))
    .getAllByRole("menuitem")
    .map((item) => item.textContent);

describe("PresetSampleImages photo controls", () => {
  const renderPreset = (props: Partial<React.ComponentProps<typeof PresetSampleImages>> = {}) => {
    const handlers = {
      onSetCoverPhoto: vi.fn().mockResolvedValue(true),
      onResetCoverPhoto: vi.fn().mockResolvedValue(true),
      onDeletePhoto: vi.fn().mockResolvedValue(true),
    };
    render(
      <PresetSampleImages
        afterImage={AFTER}
        presetTitle="Tropical"
        sampleImages={samples}
        onImageClick={vi.fn()}
        canManagePhotos
        {...handlers}
        {...props}
      />
    );
    return handlers;
  };

  it("shows no menus to viewers who can't manage photos", () => {
    renderPreset({ canManagePhotos: false });
    expect(screen.queryByRole("button", { name: /Photo options/ })).toBeNull();
  });

  it("leaves the after image out of the grid; it is in the slider", () => {
    renderPreset();
    expect(screen.queryByAltText("After applying Tropical")).toBeNull();
    // No custom cover yet, so no badge.
    expect(screen.queryByText("Cover")).toBeNull();
  });

  it("sets a sample photo as the cover", async () => {
    const { onSetCoverPhoto } = renderPreset();
    openMenu("Beach");
    expect(menuItems()).toEqual(["Set as cover", "Delete photo"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Set as cover" }));
    await waitFor(() => expect(onSetCoverPhoto).toHaveBeenCalledWith("s1"));
  });

  it("badges a chosen cover and offers to go back to the after image", async () => {
    const { onResetCoverPhoto } = renderPreset({ thumbnail: samples[1].url });
    expect(screen.getAllByText("Cover")).toHaveLength(1);
    openMenu("Market");
    expect(menuItems()).toEqual(["Use the after image as cover", "Delete photo"]);
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Use the after image as cover" })
    );
    await waitFor(() => expect(onResetCoverPhoto).toHaveBeenCalled());
  });

  it("asks before deleting, then deletes", async () => {
    const { onDeletePhoto } = renderPreset();
    openMenu("Market");
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete photo" }));
    expect(onDeletePhoto).not.toHaveBeenCalled();

    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onDeletePhoto).toHaveBeenCalledWith("s2"));
  });

  it("shows the server's error when an action fails", async () => {
    renderPreset({
      onSetCoverPhoto: vi.fn().mockRejectedValue(new Error("Only the creator can do that")),
    });
    openMenu("Beach");
    fireEvent.click(screen.getByRole("menuitem", { name: "Set as cover" }));
    expect(await screen.findByText("Only the creator can do that")).toBeTruthy();
  });
});

describe("FilmSimSampleImages photo controls", () => {
  const renderFilmSim = (
    images = samples,
    props: Partial<React.ComponentProps<typeof FilmSimSampleImages>> = {}
  ) => {
    const handlers = {
      onSetMainPhoto: vi.fn().mockResolvedValue(true),
      onDeletePhoto: vi.fn().mockResolvedValue(true),
    };
    render(
      <FilmSimSampleImages
        filmSimName="Tropical"
        sampleImages={images}
        onImageClick={vi.fn()}
        canManagePhotos
        {...handlers}
        {...props}
      />
    );
    return handlers;
  };

  it("badges the first photo as the main one", () => {
    renderFilmSim();
    expect(screen.getAllByText("Main")).toHaveLength(1);
  });

  it("makes another photo the main one", async () => {
    const { onSetMainPhoto } = renderFilmSim();
    openMenu("Beach");
    expect(menuItems()).toEqual(["Delete photo"]);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    openMenu("Market");
    fireEvent.click(screen.getByRole("menuitem", { name: "Set as main photo" }));
    await waitFor(() => expect(onSetMainPhoto).toHaveBeenCalledWith("s2"));
  });

  it("never offers to delete the last photo", () => {
    renderFilmSim([samples[0]]);
    expect(screen.queryByRole("button", { name: /Photo options/ })).toBeNull();
  });
});
