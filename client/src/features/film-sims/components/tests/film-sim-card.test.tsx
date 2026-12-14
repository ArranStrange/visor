// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { visorTheme } from "@/theme/VISORTheme";
import { ContentGridItem } from "@/components/ui/content-grid-item";

vi.mock("@/context/CameraContext", () => ({
  useCamera: () => ({ cameraKeys: [], cameras: [], showAllGenerations: false }),
}));
const auth = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: Boolean(auth.user), user: auth.user }),
}));

// jsdom has neither; the card's lazy image and hover checks need both.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", NoopObserver);
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
}));

const filmSim = (isPublic?: boolean | null, extra = {}) => ({
  type: "film" as const,
  data: {
    id: "656f00000000000000000001",
    name: "Kodak Tri-X 400",
    slug: "kodak-tri-x-400-x100f",
    thumbnail: "",
    isPublic,
    creator: { id: "owner-1", username: "arran" },
    settings: { filmSimulation: "ACROS_G", dynamicRange: 400 },
    ...extra,
  },
});

const renderCard = (isPublic?: boolean | null, extra = {}) =>
  render(
    <ThemeProvider theme={visorTheme}>
      <MockedProvider mocks={[]}>
        <MemoryRouter>
          <ContentGridItem item={filmSim(isPublic, extra)} />
        </MemoryRouter>
      </MockedProvider>
    </ThemeProvider>
  );

afterEach(() => {
  cleanup();
  auth.user = null;
});

describe("film sim card draft badge", () => {
  it("badges a draft", () => {
    renderCard(false);
    expect(screen.getByTestId("film-sim-draft-badge").textContent).toBe(
      "Draft"
    );
  });

  it("leaves published and older recipes unbadged", () => {
    renderCard(true);
    expect(screen.queryByTestId("film-sim-draft-badge")).toBeNull();
    cleanup();
    renderCard(null);
    expect(screen.queryByTestId("film-sim-draft-badge")).toBeNull();
  });
});

describe("film sim card with no photo", () => {
  it("shows other people the recipe's settings", () => {
    renderCard(true);
    const sheet = screen.getByTestId("no-photo-spec-sheet");
    expect(sheet.textContent).toContain("Acros +G");
    expect(sheet.textContent).toContain("400");
    expect(screen.queryByTestId("no-photo-add-prompt")).toBeNull();
  });

  it("shows its creator the settings too when they're filled in", () => {
    auth.user = { id: "owner-1" };
    renderCard(false);
    expect(screen.getByTestId("no-photo-spec-sheet")).toBeTruthy();
    expect(screen.queryByTestId("no-photo-add-prompt")).toBeNull();
  });

  it("asks its creator to add a photo when there are no settings to show", () => {
    auth.user = { id: "owner-1" };
    renderCard(false, { settings: null });
    expect(screen.getByTestId("no-photo-add-prompt").textContent).toBe(
      "Add a photo"
    );
  });

  it("shows the photo when there is one", () => {
    renderCard(true, { thumbnail: "https://example.test/a.jpg" });
    expect(screen.queryByTestId("no-photo-spec-sheet")).toBeNull();
  });
});
