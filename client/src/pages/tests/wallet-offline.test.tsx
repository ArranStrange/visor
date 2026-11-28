// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MockedProvider } from "@apollo/client/testing";
import Wallet from "../Wallet";
import { GET_MY_LOADOUTS } from "@/features/loadouts/graphql/loadouts";
import {
  readOfflineLoadouts,
  saveOfflineLoadouts,
} from "@/features/loadouts/utils/offlineLoadouts";
import type { Loadout } from "@/features/loadouts/types/loadouts";

const SIGNED_IN_USER = { id: "user-1", username: "arran" };

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: true, user: SIGNED_IN_USER }),
}));

const loadout: Loadout = {
  id: "loadout-1",
  name: "Everyday",
  camera: "X-T5",
  cameraKey: "xt5",
  customBanks: 2,
  slots: [
    {
      index: 0,
      filmSim: {
        id: "sim-1",
        name: "Everyday Chrome",
        slug: "everyday-chrome",
        settings: { filmSimulation: "CLASSIC CHROME", dynamicRange: 400 },
      },
      filmSimName: "Everyday Chrome",
      note: null,
      sourceChanged: false,
    },
  ],
  isActive: true,
  isStale: false,
  staleReason: null,
  keyedInAt: null,
  slotsChangedAt: null,
};

const liveResult = {
  request: { query: GET_MY_LOADOUTS },
  result: {
    data: {
      getMyLoadouts: [
        {
          __typename: "Loadout",
          ...loadout,
          slots: [
            {
              __typename: "LoadoutSlot",
              ...loadout.slots[0],
              filmSim: {
                __typename: "FilmSim",
                id: "sim-1",
                name: "Everyday Chrome",
                slug: "everyday-chrome",
                thumbnail: null,
                compatibleSensors: [],
                settings: null,
                sampleImages: [],
              },
            },
          ],
        },
      ],
    },
  },
};

const deadNetwork = {
  request: { query: GET_MY_LOADOUTS },
  error: new Error("Failed to fetch"),
};

const renderWallet = (mocks: unknown[]) =>
  render(
    <MockedProvider mocks={mocks as never[]}>
      <MemoryRouter>
        <Wallet />
      </MemoryRouter>
    </MockedProvider>
  );

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Wallet with no network", () => {
  it("falls back to the saved copy and says how old it is", async () => {
    saveOfflineLoadouts(
      [loadout],
      SIGNED_IN_USER.id,
      Date.now() - 3 * 60 * 60 * 1000
    );

    renderWallet([deadNetwork]);

    // The loadout renders — this is the thing Dial-In Mode plays from.
    expect(await screen.findByText(/X-T5 · Everyday/)).toBeTruthy();
    // And it is labelled as saved, not passed off as live. The wallet's
    // promise is "what's in your camera right now".
    expect(await screen.findByText(/this is the copy saved/i)).toBeTruthy();
    expect(screen.getByText(/3 hours ago/)).toBeTruthy();
  });

  it("shows the error state when there is no saved copy to fall back to", async () => {
    renderWallet([deadNetwork]);

    expect(
      await screen.findByText(/Couldn't load your loadouts/i)
    ).toBeTruthy();
  });
});

describe("Wallet with a network", () => {
  it("snapshots a successful load and shows no staleness banner", async () => {
    renderWallet([liveResult]);

    expect(await screen.findByText(/X-T5 · Everyday/)).toBeTruthy();
    expect(screen.queryByText(/this is the copy saved/i)).toBeNull();

    await waitFor(() => {
      expect(readOfflineLoadouts(SIGNED_IN_USER.id)?.loadouts).toHaveLength(1);
    });
  });
});
