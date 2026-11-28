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

const OWNER = "user-1";
const SAVED_AT = Date.UTC(2026, 0, 2);

const loadout = (id = "loadout-1"): Loadout => ({
  id,
  name: "Everyday",
  camera: "X-T5",
  cameraKey: "xt5",
  customBanks: 7,
  isActive: true,
  isStale: false,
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
    saveOfflineLoadouts([loadout()], OWNER, SAVED_AT);

    const restored = readOfflineLoadouts(OWNER);

    expect(restored).not.toBeNull();
    expect(restored?.savedAt).toBe(SAVED_AT);
    expect(restored?.loadouts).toHaveLength(1);
    // The slot payload is what Dial-In Mode plays from, so it has to
    // survive the round trip intact, not just the loadout envelope.
    expect(restored?.loadouts[0].slots[0].filmSim?.settings).toEqual({
      filmSimulation: "CLASSIC CHROME",
      dynamicRange: 400,
    });
  });

  it("returns null when nothing has been saved", () => {
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards unparseable JSON instead of throwing", () => {
    localStorage.setItem(OFFLINE_LOADOUTS_KEY, "{not json");

    expect(() => readOfflineLoadouts(OWNER)).not.toThrow();
    expect(readOfflineLoadouts(OWNER)).toBeNull();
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

    expect(readOfflineLoadouts(OWNER)).toBeNull();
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

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a record with no savedAt stamp", () => {
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        loadouts: [loadout()],
      })
    );

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("survives storage that refuses to write", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("QuotaExceededError");
      });

    expect(() => saveOfflineLoadouts([loadout()], OWNER)).not.toThrow();

    setItem.mockRestore();
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("survives storage that refuses to read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("survives storage that refuses to clear", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });

    expect(() => clearOfflineLoadouts()).not.toThrow();
  });

  it("clears the snapshot", () => {
    saveOfflineLoadouts([loadout()], OWNER);
    clearOfflineLoadouts();

    expect(readOfflineLoadouts(OWNER)).toBeNull();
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

describe("ownership", () => {
  it("refuses to hand one account's snapshot to another", () => {
    // The shared-phone case: clearing on sign-in is the first line of defence,
    // but it only holds while every future auth path remembers to call it.
    saveOfflineLoadouts([loadout()], OWNER, SAVED_AT);

    expect(readOfflineLoadouts("someone-else")).toBeNull();
  });

  it("drops the other account's snapshot rather than leaving it lying there", () => {
    saveOfflineLoadouts([loadout()], OWNER, SAVED_AT);

    readOfflineLoadouts("someone-else");

    // Gone for its original owner too — this is deliberate. A record that has
    // been offered to the wrong account has already outlived its session.
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("writes nothing when there is no owner to bind it to", () => {
    saveOfflineLoadouts([loadout()], "");

    expect(localStorage.getItem(OFFLINE_LOADOUTS_KEY)).toBeNull();
  });

  it("reads nothing when there is no owner to check against", () => {
    saveOfflineLoadouts([loadout()], OWNER, SAVED_AT);

    expect(readOfflineLoadouts("")).toBeNull();
  });
});

describe("records that would throw downstream", () => {
  const store = (record: unknown) =>
    localStorage.setItem(OFFLINE_LOADOUTS_KEY, JSON.stringify(record));

  const base = {
    version: OFFLINE_LOADOUTS_VERSION,
    savedAt: SAVED_AT,
    ownerId: OWNER,
  };

  // isActive/isStale/sourceChanged are Boolean! and always selected, so a
  // record without them is not something the server can produce.
  const flags = { isActive: true, isStale: false };

  it("discards a slot that is not an object", () => {
    // Array.isArray(slots) passes, then the wallet's slots.map((s) => s.index)
    // throws on null — at the camera, offline, where a crash is least
    // recoverable.
    store({ ...base, loadouts: [{ ...flags, id: "l1", slots: [null] }] });

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a slot with no usable index", () => {
    store({
      ...base,
      loadouts: [{ ...flags, id: "l1", slots: [{ index: "C1" }] }],
    });

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a timestamp that would blow up when rendered", () => {
    // 1e100 is finite, so a Number.isFinite check waves it through, and then
    // new Date(1e100).toISOString() throws RangeError.
    store({ ...base, savedAt: 1e100, loadouts: [] });

    expect(readOfflineLoadouts(OWNER)).toBeNull();
    expect(() => new Date(1e100).toISOString()).toThrow();
  });

  it("discards a timestamp from before the app existed", () => {
    store({ ...base, savedAt: 1_000_000, loadouts: [] });

    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("accepts a well-formed slot", () => {
    store({
      ...base,
      loadouts: [
        {
          ...flags,
          id: "l1",
          name: "Everyday",
          camera: "X-T5",
          cameraKey: "xt5",
          customBanks: 7,
          slots: [{ index: 1, filmSim: null, sourceChanged: false }],
        },
      ],
    });

    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });
});

describe("fields the offline wallet reads", () => {
  const store = (loadout: Record<string, unknown>) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts: [loadout],
      })
    );

  const valid = {
    id: "l1",
    name: "Everyday",
    camera: "X-T5",
    cameraKey: "xt5",
    customBanks: 7,
    isActive: true,
    isStale: false,
    slots: [{ index: 0, sourceChanged: false }],
  };

  it("accepts a well-formed loadout", () => {
    store(valid);
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });

  it("discards a bank count that would blow up the bank array", () => {
    // Wallet sizes its C1..Cn array with Array.from({ length: customBanks }).
    expect(() => Array.from({ length: 2 ** 32 })).toThrow(RangeError);

    store({ ...valid, customBanks: 2 ** 32 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a bank count large enough to hang the phone", () => {
    // Not a RangeError — just an allocation nobody survives on a phone.
    store({ ...valid, customBanks: 50_000_000 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a non-integer or negative bank count", () => {
    store({ ...valid, customBanks: 2.5 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();

    store({ ...valid, customBanks: -1 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a name or camera that isn't text", () => {
    // These render directly; an object child takes the screen down.
    store({ ...valid, name: { toString: "nope" } });
    expect(readOfflineLoadouts(OWNER)).toBeNull();

    store({ ...valid, camera: 42 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });
});

describe("nested slot contents", () => {
  const storeSlot = (slot: unknown) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts: [
          {
            id: "l1",
            name: "Everyday",
            camera: "X-T5",
            cameraKey: "xt5",
            customBanks: 7,
            isActive: true,
            isStale: false,
            slots: [{ sourceChanged: false, ...(slot as object) }],
          },
        ],
      })
    );

  it("discards a film sim name that isn't text", () => {
    // Dial-In calls slot.filmSim.name?.toUpperCase(). Optional chaining guards
    // null, not an object — this is a TypeError at the camera, offline.
    expect(() => (({}) as unknown as string).toUpperCase()).toThrow(TypeError);

    storeSlot({ index: 0, filmSim: { id: "s1", name: {}, slug: "x" } });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a white balance that isn't text", () => {
    // Reaches capitalize(), which calls charAt().
    storeSlot({
      index: 0,
      filmSim: { id: "s1", name: "Classic", settings: { whiteBalance: {} } },
    });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a white balance shift that isn't numeric", () => {
    storeSlot({
      index: 0,
      filmSim: {
        id: "s1",
        name: "Classic",
        settings: { wbShift: { r: "two", b: 0 } },
      },
    });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a dangling slot name that isn't text", () => {
    storeSlot({ index: 0, filmSim: null, filmSimName: { was: "Classic" } });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("keeps an empty bank, which is a real state", () => {
    storeSlot({ index: 3, filmSim: null, sourceChanged: false });
    expect(readOfflineLoadouts(OWNER)?.loadouts[0].slots).toHaveLength(1);
  });

  it("keeps a dangling slot, which is the whole point of the name snapshot", () => {
    // The recipe was deleted upstream; the bank still holds those settings.
    storeSlot({
      index: 0,
      filmSim: null,
      filmSimName: "Kodachrome 64",
      note: null,
    });
    expect(readOfflineLoadouts(OWNER)?.loadouts[0].slots).toHaveLength(1);
  });

  it("keeps a fully-populated slot", () => {
    storeSlot({
      index: 0,
      filmSim: {
        id: "s1",
        name: "Classic Chrome",
        slug: "classic-chrome",
        thumbnail: "https://cdn.test/a.jpg",
        settings: {
          whiteBalance: "daylight",
          filmSimulation: "CLASSIC CHROME",
          wbShift: { r: 2, b: -1 },
        },
      },
      filmSimName: "Classic Chrome",
      note: "warm",
    });
    expect(readOfflineLoadouts(OWNER)?.loadouts[0].slots).toHaveLength(1);
  });
});

describe("the last consumed fields", () => {
  const storeLoadout = (overrides: Record<string, unknown>) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts: [
          {
            id: "l1",
            name: "Everyday",
            camera: "X-T5",
            cameraKey: "xt5",
            customBanks: 7,
            isActive: true,
            isStale: false,
            slots: [{ index: 0, sourceChanged: false }],
            ...overrides,
          },
        ],
      })
    );

  it("discards a camera key that isn't text", () => {
    // Reaches normalizeCameraName(), which calls .toLowerCase().
    storeLoadout({ cameraKey: {} });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a sample image url that isn't text", () => {
    // SlotRow falls back to sampleImages[0].url, which reaches
    // optimizeImageUrl's .includes().
    storeLoadout({
      slots: [
        {
          index: 0,
          filmSim: { id: "s1", name: "Classic", sampleImages: [{ url: {} }] },
        },
      ],
    });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards an object where a printed setting should be a scalar", () => {
    storeLoadout({
      slots: [
        {
          index: 0,
          filmSim: {
            id: "s1",
            name: "Classic",
            settings: { grainEffect: { strength: "weak" } },
          },
        },
      ],
    });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("keeps the shapes the server actually returns", () => {
    storeLoadout({
      slots: [
        {
          index: 0,
          sourceChanged: false,
          filmSim: {
            id: "s1",
            name: "Classic Chrome",
            sampleImages: [{ url: "https://cdn.test/a.jpg" }],
            settings: {
              dynamicRange: 400,
              grainEffect: "WEAK",
              clarity: -2,
              whiteBalance: "daylight",
            },
          },
        },
      ],
    });
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });

  it("keeps a film sim with no sample images at all", () => {
    storeLoadout({
      slots: [
        {
          index: 0,
          filmSim: { id: "s1", name: "Classic" },
          sourceChanged: false,
        },
      ],
    });
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });
});

describe("settings that would print the wrong thing", () => {
  const storeSettings = (settings: unknown) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts: [
          {
            id: "l1",
            name: "Everyday",
            camera: "X-T5",
            cameraKey: "xt5",
            customBanks: 7,
            isActive: true,
            isStale: false,
            slots: [
              {
                index: 0,
                sourceChanged: false,
                filmSim: { id: "s1", name: "Classic", settings },
              },
            ],
          },
        ],
      })
    );

  // None of these crash. They put a wrong number in front of someone keying it
  // into a camera, which is the specific harm this feature could do.

  it("discards an array posing as settings", () => {
    // typeof [] is "object", so it read as "every setting absent" and Dial-In
    // would have instructed the user to enter factory defaults.
    storeSettings([]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards an array posing as a white balance shift", () => {
    storeSettings({ wbShift: [] });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a boolean where a number is printed", () => {
    // dynamicRange: true prints as "DRtrue".
    storeSettings({ dynamicRange: true });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a numeric string where a number is printed", () => {
    // color: "5" is silently read as 0 — the wrong setting, stated confidently.
    storeSettings({ color: "5" });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a number where a name is printed", () => {
    storeSettings({ grainEffect: 123 });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("keeps the types the server actually declares", () => {
    // FilmSimSettings: Int dynamicRange, Float highlight/shadow, String
    // grainEffect, WhiteBalanceShift wbShift.
    storeSettings({
      dynamicRange: 400,
      highlight: -1.5,
      shadow: 2,
      colour: 1,
      sharpness: 0,
      noiseReduction: -2,
      clarity: 3,
      grainEffect: "WEAK",
      colorChromeEffect: "STRONG",
      whiteBalance: "daylight",
      wbShift: { r: 2, b: -1 },
      filmSimulation: "CLASSIC CHROME",
    });
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });
});

describe("flags that decide what the wallet shows", () => {
  const storeLoadouts = (loadouts: unknown[]) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts,
      })
    );

  const base = {
    id: "l1",
    name: "Everyday",
    camera: "X-T5",
    cameraKey: "xt5",
    customBanks: 7,
    slots: [{ index: 0, sourceChanged: false }],
    isActive: true,
    isStale: false,
  };

  it("discards a non-boolean isActive", () => {
    // "false" is truthy. isActive picks which loadout the wallet shows, so
    // this selects the wrong one — and Dial-In then walks the user through
    // the wrong camera's banks.
    expect(Boolean("false")).toBe(true);

    storeLoadouts([{ ...base, isActive: "false" }]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a non-boolean isStale", () => {
    storeLoadouts([{ ...base, isStale: "no" }]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a non-boolean sourceChanged on a slot", () => {
    storeLoadouts([{ ...base, slots: [{ index: 0, sourceChanged: "false" }] }]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a fractional value where the camera takes a whole number", () => {
    storeLoadouts([
      {
        ...base,
        slots: [
          {
            index: 0,
            filmSim: { id: "s1", name: "Classic", settings: { clarity: 1.5 } },
          },
        ],
      },
    ]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("keeps the half-step tone values newer bodies actually take", () => {
    // highlight/shadow are Float precisely because X-T4-generation bodies
    // take half steps — rejecting these would be the over-validation that
    // silently disables offline.
    storeLoadouts([
      {
        ...base,
        slots: [
          {
            index: 0,
            sourceChanged: false,
            filmSim: {
              id: "s1",
              name: "Classic",
              settings: { highlight: -1.5, shadow: 0.5, clarity: 2 },
            },
          },
        ],
      },
    ]);
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });

  it("discards a nested array posing as a sample image", () => {
    storeLoadouts([
      {
        ...base,
        slots: [
          {
            index: 0,
            filmSim: { id: "s1", name: "Classic", sampleImages: [[]] },
          },
        ],
      },
    ]);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });
});

describe("flags that are absent rather than wrong", () => {
  // Boolean! fields the query always selects. Omitting or nulling them is not
  // something the server can produce, and tolerating it is not harmless: a
  // missing isActive makes the wallet fall back to the first loadout in the
  // list, which is another camera's banks, and a missing isStale or
  // sourceChanged silently suppresses a warning the user needed to see.
  const storeRaw = (loadout: Record<string, unknown>) =>
    localStorage.setItem(
      OFFLINE_LOADOUTS_KEY,
      JSON.stringify({
        version: OFFLINE_LOADOUTS_VERSION,
        savedAt: SAVED_AT,
        ownerId: OWNER,
        loadouts: [loadout],
      })
    );

  const complete = {
    id: "l1",
    name: "Everyday",
    camera: "X-T5",
    cameraKey: "xt5",
    customBanks: 7,
    isActive: true,
    isStale: false,
    slots: [{ index: 0, sourceChanged: false }],
  };

  it("accepts the complete record", () => {
    storeRaw(complete);
    expect(readOfflineLoadouts(OWNER)?.loadouts).toHaveLength(1);
  });

  it.each(["isActive", "isStale"])("discards a loadout missing %s", (field) => {
    const withoutField: Record<string, unknown> = { ...complete };
    delete withoutField[field];
    storeRaw(withoutField);
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it.each(["isActive", "isStale"])("discards a null %s", (field) => {
    storeRaw({ ...complete, [field]: null });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a slot missing sourceChanged", () => {
    storeRaw({ ...complete, slots: [{ index: 0 }] });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });

  it("discards a null sourceChanged", () => {
    storeRaw({ ...complete, slots: [{ index: 0, sourceChanged: null }] });
    expect(readOfflineLoadouts(OWNER)).toBeNull();
  });
});
