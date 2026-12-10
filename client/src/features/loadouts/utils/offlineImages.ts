import { optimizeImageUrl } from "@/utils/cloudinary";
import type { Loadout, LoadoutSlotFilmSim } from "../types/loadouts";

/**
 * The photos a saved wallet shows, kept on the device so it still looks
 * like your wallet with no signal.
 *
 * Only these photos: the service worker serves Cloudinary images from this
 * cache when the network fails (see vite.config.ts), and nothing else
 * writes to it, so browsing the wall never fills the phone with images.
 * The set is replaced on each save, so a slot you've emptied stops taking
 * up space.
 */

export const LOADOUT_IMAGE_CACHE = "visor-loadout-images";

/** The width SlotRow asks Cloudinary for; the cached URL must match it. */
export const SLOT_THUMB_WIDTH = 96;

/** The photo a slot shows: its thumbnail, else its first sample. */
export const slotThumbnail = (
  filmSim: LoadoutSlotFilmSim | null | undefined
): string | null =>
  filmSim?.thumbnail || filmSim?.sampleImages?.[0]?.url || null;

/** Every distinct image URL the wallet renders for these loadouts. */
export const loadoutImageUrls = (loadouts: Loadout[]): string[] => {
  const urls = loadouts.flatMap((loadout) =>
    loadout.slots.map((slot) => {
      const thumb = slotThumbnail(slot.filmSim);
      return thumb
        ? (optimizeImageUrl(thumb, SLOT_THUMB_WIDTH) ?? thumb)
        : null;
    })
  );
  return [...new Set(urls.filter((url): url is string => !!url))];
};

const hasCacheStorage = () => typeof caches !== "undefined";

/**
 * Make the image cache hold exactly these loadouts' photos. Best-effort
 * throughout: a photo that won't download, or a browser without Cache
 * Storage, just means a blank thumbnail offline — never an error.
 */
export const cacheLoadoutImages = async (loadouts: Loadout[]) => {
  if (!hasCacheStorage()) return;
  try {
    const cache = await caches.open(LOADOUT_IMAGE_CACHE);
    const wanted = new Set(loadoutImageUrls(loadouts));

    const stored = await cache.keys();
    await Promise.all(
      stored
        .filter((request) => !wanted.has(request.url))
        .map((request) => cache.delete(request))
    );

    await Promise.all(
      [...wanted].map(async (url) => {
        if (await cache.match(url)) return;
        try {
          const response = await fetch(url, { mode: "cors" });
          if (response.ok) await cache.put(url, response);
        } catch {
          // Offline or blocked: try again on the next save.
        }
      })
    );
  } catch (error) {
    console.error("Error caching loadout images:", error);
  }
};

/** Drop the photos, e.g. on sign-out, so the next account doesn't get them. */
export const clearLoadoutImages = async () => {
  if (!hasCacheStorage()) return;
  try {
    await caches.delete(LOADOUT_IMAGE_CACHE);
  } catch {
    // Nothing to recover.
  }
};
