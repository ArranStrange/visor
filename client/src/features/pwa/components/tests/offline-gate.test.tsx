// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { Suspense } from "react";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OfflineGate from "../OfflineGate";

const status = vi.hoisted(() => ({ online: true }));

vi.mock("@/hooks/useOnlineStatus", () => ({
  useOnlineStatus: () => status.online,
}));

vi.mock("@/pages/Wallet", () => ({
  default: ({ standIn }: { standIn?: boolean }) => (
    <div>saved loadouts{standIn ? " (stand-in)" : ""}</div>
  ),
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Suspense fallback={null}>
        <OfflineGate>
          <div>the page</div>
        </OfflineGate>
      </Suspense>
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  status.online = true;
});

describe("OfflineGate", () => {
  it("shows the page when online", () => {
    renderAt("/");
    expect(screen.getByText("the page")).toBeTruthy();
  });

  it("shows the saved loadouts in place of the wall when offline", async () => {
    status.online = false;
    renderAt("/search");

    expect(await screen.findByText("saved loadouts (stand-in)")).toBeTruthy();
    expect(screen.queryByText("the page")).toBeNull();
  });

  it("leaves pages that work offline alone", () => {
    status.online = false;
    renderAt("/wallet");
    expect(screen.getByText("the page")).toBeTruthy();
  });
});
