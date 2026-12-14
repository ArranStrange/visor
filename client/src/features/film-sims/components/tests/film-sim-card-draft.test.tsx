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
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: false, user: null }),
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

const filmSim = (isPublic?: boolean | null) => ({
  type: "film" as const,
  data: {
    id: "656f00000000000000000001",
    name: "Kodak Tri-X 400",
    slug: "kodak-tri-x-400-x100f",
    thumbnail: "",
    isPublic,
  },
});

const renderCard = (isPublic?: boolean | null) =>
  render(
    <ThemeProvider theme={visorTheme}>
      <MockedProvider mocks={[]}>
        <MemoryRouter>
          <ContentGridItem item={filmSim(isPublic)} />
        </MemoryRouter>
      </MockedProvider>
    </ThemeProvider>
  );

afterEach(cleanup);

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
