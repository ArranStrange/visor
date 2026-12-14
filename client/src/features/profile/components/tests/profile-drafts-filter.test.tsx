// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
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

const names = () => screen.getAllByRole("listitem").map((li) => li.textContent);

afterEach(cleanup);

describe("profile drafts filter", () => {
  it("shows only drafts while the chip is on", () => {
    render(
      <ProfileUploadsGrid
        presets={[preset] as never}
        filmSims={[published, draft] as never}
        emptyStateMessage="Nothing yet"
      />
    );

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
    render(
      <ProfileUploadsGrid
        presets={[preset] as never}
        filmSims={[published] as never}
        emptyStateMessage="Nothing yet"
      />
    );
    expect(screen.queryByRole("button", { name: /Drafts/ })).toBeNull();
  });
});
