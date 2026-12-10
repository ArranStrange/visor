// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import PresetDetails from "../PresetDetail";

const query = vi.hoisted(() => ({ preset: null as Record<string, unknown> | null }));

vi.mock("@apollo/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@apollo/client")>();
  return {
    ...actual,
    useQuery: () => ({
      loading: false,
      error: undefined,
      data: { getPreset: query.preset },
      refetch: vi.fn(),
    }),
    useMutation: () => [vi.fn(() => Promise.resolve()), { loading: false }],
  };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: false, user: null }),
}));
vi.mock("@/hooks/useFeatured", () => ({ useFeatured: () => ({ isAdmin: false }) }));
vi.mock("@/hooks/useDocumentMeta", () => ({ useDocumentMeta: () => {} }));

// The page's children are tested on their own; here they only need to say
// where they landed.
const { stub } = vi.hoisted(() => ({
  stub: (name: string) => () => <div data-testid={name} />,
}));
vi.mock("@/components/content/DetailOpener", () => ({ default: stub("opener") }));
vi.mock("@/components/content/DetailActionBar", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/content/MoreLikeThis", () => ({ default: stub("more") }));
vi.mock("@/features/presets/components/PresetActions", () => ({ default: stub("actions") }));
vi.mock("@/features/lists/components/AddToListButton", () => ({ default: stub("add-to-list") }));
vi.mock("@/features/presets/components/PresetDescription", () => ({ default: stub("description") }));
vi.mock("@/features/presets/components/PresetSampleImages", () => ({ default: stub("photos") }));
vi.mock("@/features/presets/components/PresetCreatorNotes", () => ({ default: stub("notes") }));
vi.mock("@/features/discussions/components/DiscussionThread", () => ({ default: stub("discussion") }));
vi.mock("@/features/settings/components/XmpSettingsDisplay", () => ({ default: stub("recipe") }));
vi.mock("@/features/presets/components/dialogs/EditPresetDialog", () => ({ default: () => null }));
vi.mock("@/features/presets/components/dialogs/AddPhotoDialog", () => ({ default: () => null }));
vi.mock("@/features/presets/components/dialogs/FullscreenImageDialog", () => ({ default: () => null }));
vi.mock("@/components/content/DeleteContentDialog", () => ({ default: () => null }));
vi.mock("@/features/moderation/components/ReportDialog", () => ({ default: () => null }));

const basePreset = {
  id: "p1",
  slug: "market-colour",
  title: "Market Colour",
  description: "Warm colour for markets.",
  notes: "Shot on a grey day.",
  tags: [],
  sampleImages: [],
  creator: { id: "u1", username: "priya" },
  settings: { exposure: 0.2 },
};

// Shows the URL's search string so the tests can read which tab it holds.
const LocationProbe = () => (
  <output data-testid="search">{useLocation().search}</output>
);
const currentSearch = () => screen.getByTestId("search").textContent;

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/preset/:slug"
          element={
            <>
              <PresetDetails />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  query.preset = null;
});

describe("preset page tabs", () => {
  it("leads with the overview and keeps the recipe on the Details tab", () => {
    query.preset = basePreset;
    renderAt("/preset/market-colour");

    expect(screen.getByRole("tab", { name: "Overview" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByTestId("description")).toBeTruthy();
    expect(screen.getByTestId("photos")).toBeTruthy();
    expect(screen.getByTestId("notes")).toBeTruthy();
    expect(screen.getByTestId("discussion")).toBeTruthy();
    expect(screen.queryByTestId("recipe")).toBeNull();
    expect(screen.getByTestId("more")).toBeTruthy();
  });

  it("switches to the details and records it in the URL", () => {
    query.preset = basePreset;
    renderAt("/preset/market-colour");

    fireEvent.click(screen.getByRole("tab", { name: "Details" }));

    expect(screen.getByTestId("recipe")).toBeTruthy();
    expect(screen.queryByTestId("photos")).toBeNull();
    expect(currentSearch()).toBe("?tab=details");
    // Related presets show whichever tab is open.
    expect(screen.getByTestId("more")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(currentSearch()).toBe("");
  });

  it("opens straight onto the details from a link", () => {
    query.preset = basePreset;
    renderAt("/preset/market-colour?tab=details");

    expect(screen.getByRole("tab", { name: "Details" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByTestId("recipe")).toBeTruthy();
  });

  it("has no tabs when there are no settings to show", () => {
    query.preset = { ...basePreset, settings: null };
    renderAt("/preset/market-colour?tab=details");

    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByTestId("photos")).toBeTruthy();
    expect(screen.queryByTestId("recipe")).toBeNull();
  });
});
