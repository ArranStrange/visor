// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  OFFLINE_LOADOUTS_KEY,
  OFFLINE_LOADOUTS_VERSION,
  clearOfflineLoadouts,
  offlineLoadoutsAgeMs,
  readOfflineLoadouts,
  saveOfflineLoadouts,
} from "@/features/loadouts/utils/offlineLoadouts";
import type { Loadout } from "@/features/loadouts/types/loadouts";

const loadout = (id = "loadout-1"): Loadout => ({
  id,
  name: "Everyday",
  camera: "X-T5",
  cameraKey: "xt5",
  customBanks: 7,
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
});

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("offline loadout snapshot", () => {
  it("round trips loadouts and the time they were saved", () => {
    saveOfflineLoadouts([loadout()], 1_000_000);

    const restored = readOfflineLoadouts();

    expect(restored).not.toBeNull();
    expect(restored?.savedAt).toBe(1_000_000);
    expect(restored?.loadouts).toHaveLength(1);
    // The slot payload is what Dial-In Mode plays from, so it has to
    // survive the round trip intact, not just the loadout envelope.
    expect(restored?.loadouts[0].slots[0].filmSim?.settings).toEqual({
      filmSimulation: "CLASSIC CHROME",
      dynamicRange: 400,
    });
  });

  it("returns null when nothing has been saved", () => {
    expect(readOfflineLoadouts()).toBeNull();
  });

  it("discards unparseable JSON instead of throwing", () => {
    localStorage.setItem(OFFLINE_LOADOUTS_KEY, "{not json");

    expect(() => readOfflineLoadouts()).not.toThrow();
    expect(readOfflineLoadouts()).toBeNull();
    // Dropped, not left behind: a value that failed once fails every time.
    expect(localStorage.getItem(OFFLINE_LOADOUTS_KEY)).toBeNull();
  });

  it("discards a record written by a different schema version", () => {
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION + 1,
        savedAt: 1_000_000,
        loadouts: [loadout()],
      })
    );

    expect(readOfflineLoadouts()).toBeNull();
    expect(localStorage.getItem(OFFLINE_LOADOUTS_KEY)).toBeNull();
  });

  it("discards a record whose loadouts aren't the shape the wallet reads", () => {
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: 1_000_000,
        loadouts: [{ id: "loadout-1" }],
      })
    );

    expect(readOfflineLoadouts()).toBeNull();
  });

  it("discards a record with no savedAt stamp", () => {
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        loadouts: [loadout()],
      })
    );

    expect(readOfflineLoadouts()).toBeNull();
  });

  it("survives storage that refuses to write", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("QuotaExceededError");
      });

    expect(() => saveOfflineLoadouts([loadout()])).not.toThrow();

    setItem.mockRestore();
    expect(readOfflineLoadouts()).toBeNull();
  });

  it("survives storage that refuses to read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });

    expect(readOfflineLoadouts()).toBeNull();
  });

  it("survives storage that refuses to clear", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });

    expect(() => clearOfflineLoadouts()).not.toThrow();
  });

  it("clears the snapshot", () => {
    saveOfflineLoadouts([loadout()]);
    clearOfflineLoadouts();

    expect(readOfflineLoadouts()).toBeNull();
  });
});

describe("offlineLoadoutsAgeMs", () => {
  it("measures how old a snapshot is", () => {
    expect(offlineLoadoutsAgeMs({ loadouts: [], savedAt: 1_000 }, 61_000)).toBe(
      60_000
    );
  });

  it("floors a backwards clock at zero rather than reporting a future age", () => {
    expect(offlineLoadoutsAgeMs({ loadouts: [], savedAt: 9_000 }, 1_000)).toBe(
      0
    );
  });
});
