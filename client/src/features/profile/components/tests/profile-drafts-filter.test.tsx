// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProfileUploadsGrid from "../ProfileUploadsGrid";

vi.mock("@/context/ContentTypeFilter", () => ({
  useContentType: () => ({ contentType: "all", setContentType: () => {} }),
}));
vi.mock("@/components/ui/ContentTypeToggle", () => ({
  default: () => <div data-testid="type-toggle" />,
}));
// The grid itself is covered elsewhere; here it only reports what it's given.
vi.mock("@/components/ui/ContentGridLoader", () => ({
  default: ({ customData }: { customData: Array<{ data: { title?: string; name?: string } }> }) => (
    <ul>
      {customData.map((item) => (
        <li key={item.data.title ?? item.data.name}>{item.data.title ?? item.data.name}</li>
      ))}
    </ul>
  ),
}));

const preset = { id: "p1", title: "Low Key Moody", slug: "low-key-moody" };
const published = { id: "f1", name: "Berlin Chrome", slug: "berlin-chrome", isPublic: true };
const draft = { id: "f2", name: "Kodak Tri-X 400", slug: "tri-x", isPublic: false };

const renderGrid = (
  props: { presets: unknown[]; filmSims: unknown[] },
  path = "/profile/u1"
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProfileUploadsGrid
        presets={props.presets as never}
        filmSims={props.filmSims as never}
        emptyStateMessage="Nothing yet"
      />
    </MemoryRouter>
  );

const names = () => screen.getAllByRole("listitem").map((li) => li.textContent);

afterEach(cleanup);

describe("profile drafts filter", () => {
  it("shows only drafts while the chip is on", () => {
    renderGrid({ presets: [preset], filmSims: [published, draft] });

    expect(names()).toEqual(["Low Key Moody", "Berlin Chrome", "Kodak Tri-X 400"]);

    const chip = screen.getByRole("button", { name: /Drafts · 1/ });
    fireEvent.click(chip);
    expect(names()).toEqual(["Kodak Tri-X 400"]);
    expect(screen.queryByTestId("type-toggle")).toBeNull();

    fireEvent.click(chip);
    expect(names()).toHaveLength(3);
    expect(screen.getByTestId("type-toggle")).toBeTruthy();
  });

  it("has no chip when there are no drafts", () => {
    renderGrid({ presets: [preset], filmSims: [published] });
    expect(screen.queryByRole("button", { name: /Drafts/ })).toBeNull();
  });

  it("counts draft presets and opens on ?drafts=1", () => {
    const draftPreset = { id: "p2", title: "Quiet Draft", slug: "quiet", isPublic: false };
    renderGrid(
      { presets: [preset, draftPreset], filmSims: [published, draft] },
      "/profile/u1?drafts=1"
    );
    expect(screen.getByRole("button", { name: /Drafts · 2/ })).toBeTruthy();
    expect(names()).toEqual(["Quiet Draft", "Kodak Tri-X 400"]);
  });
});
