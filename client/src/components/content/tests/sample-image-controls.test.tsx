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

  it("badges the after image as the cover until another is chosen", () => {
    renderPreset();
    expect(screen.getAllByText("Cover")).toHaveLength(1);
    // The after image is already the cover, so it has nothing to offer.
    expect(
      screen.queryByRole("button", { name: "Photo options for After applying Tropical" })
    ).toBeNull();
  });

  it("sets a sample photo as the cover", async () => {
    const { onSetCoverPhoto } = renderPreset();
    openMenu("Beach");
    expect(menuItems()).toEqual(["Set as cover", "Delete photo"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Set as cover" }));
    await waitFor(() => expect(onSetCoverPhoto).toHaveBeenCalledWith("s1"));
  });

  it("offers to put the cover back on the after image", async () => {
    const { onResetCoverPhoto } = renderPreset({ thumbnail: samples[1].url });
    openMenu("Market");
    expect(menuItems()).toEqual(["Delete photo"]);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    openMenu("After applying Tropical");
    fireEvent.click(screen.getByRole("menuitem", { name: "Set as cover" }));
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
