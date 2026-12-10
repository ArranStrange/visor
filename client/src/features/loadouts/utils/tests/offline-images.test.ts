import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  cacheLoadoutImages,
  loadoutImageUrls,
  slotThumbnail,
} from "../offlineImages";
import type { Loadout } from "../../types/loadouts";

const CLOUD = "https://res.cloudinary.com/demo/image/upload/v1";

const loadoutWith = (
  filmSims: (Loadout["slots"][number]["filmSim"] | null)[]
): Loadout =>
  ({
    id: "l1",
    name: "Everyday",
    camera: "X-T5",
    cameraKey: "xt5",
    customBanks: 7,
    slots: filmSims.map((filmSim, index) => ({
      index,
      filmSim,
      filmSimName: filmSim?.name ?? null,
      note: null,
      sourceChanged: false,
    })),
    isActive: true,
    isStale: false,
    staleReason: null,
    keyedInAt: null,
    slotsChangedAt: null,
  }) as Loadout;

const sim = (name: string, thumbnail: string | null, sample?: string) => ({
  id: name,
  name,
  slug: name,
  thumbnail,
  sampleImages: sample ? [{ id: `${name}-s`, url: sample }] : [],
});

describe("slotThumbnail", () => {
  it("prefers the thumbnail, then the first sample photo", () => {
    expect(slotThumbnail(sim("a", `${CLOUD}/a.jpg`, `${CLOUD}/b.jpg`))).toBe(
      `${CLOUD}/a.jpg`
    );
    expect(slotThumbnail(sim("a", null, `${CLOUD}/b.jpg`))).toBe(
      `${CLOUD}/b.jpg`
    );
    expect(slotThumbnail(null)).toBeNull();
  });
});

describe("loadoutImageUrls", () => {
  it("lists each photo once, at the size the wallet draws it", () => {
    const urls = loadoutImageUrls([
      loadoutWith([
        sim("a", `${CLOUD}/a.jpg`),
        sim("b", `${CLOUD}/a.jpg`),
        null,
        sim("c", null),
      ]),
    ]);

    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("w_96");
    expect(urls[0]).toContain("a.jpg");
  });
});

describe("cacheLoadoutImages", () => {
  const store = new Map<string, Response>();

  beforeEach(() => {
    store.clear();
    const fakeCache = {
      keys: async () => [...store.keys()].map((url) => ({ url })),
      match: async (url: string) => store.get(url),
      put: async (url: string, response: Response) => {
        store.set(url, response);
      },
      delete: async (request: { url: string }) => store.delete(request.url),
    };
    vi.stubGlobal("caches", { open: async () => fakeCache });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("img", { status: 200 }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("stores the loadouts' photos and drops ones no longer used", async () => {
    store.set("https://res.cloudinary.com/old.jpg", new Response("old"));

    await cacheLoadoutImages([loadoutWith([sim("a", `${CLOUD}/a.jpg`)])]);

    const keys = [...store.keys()];
    expect(keys).toHaveLength(1);
    expect(keys[0]).toContain("a.jpg");
  });

  it("doesn't download a photo it already has", async () => {
    const [url] = loadoutImageUrls([loadoutWith([sim("a", `${CLOUD}/a.jpg`)])]);
    store.set(url, new Response("cached"));

    await cacheLoadoutImages([loadoutWith([sim("a", `${CLOUD}/a.jpg`)])]);

    expect(fetch).not.toHaveBeenCalled();
  });

  it("shrugs off a failed download", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      })
    );

    await expect(
      cacheLoadoutImages([loadoutWith([sim("a", `${CLOUD}/a.jpg`)])])
    ).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(store.size).toBe(0);
  });
});
