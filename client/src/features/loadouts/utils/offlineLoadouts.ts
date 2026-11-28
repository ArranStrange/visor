import type { Loadout } from "@/features/loadouts/types/loadouts";

/**
 * A deliberately small offline copy of the signed-in user's loadouts.
 *
 * This is NOT a persisted Apollo cache. Persisting the whole cache would
 * write every browsed preset, film sim and image URL to the device to
 * serve one screen; this writes the one query Dial-In Mode cannot work
 * without (GET_MY_LOADOUTS) and nothing else.
 *
 * It is a read-through fallback, never a source of truth: Wallet shows
 * live data whenever the network answers, and only falls back here when
 * it doesn't. The savedAt stamp exists so the UI can say how old the
 * fallback is — a wallet claiming to show "what's in your camera right
 * now" from a month-old snapshot would be worse than showing nothing.
 *
 * Every read and write is wrapped: localStorage throws outright in some
 * private browsing modes, and no storage failure may blank the app.
 */

export const OFFLINE_LOADOUTS_KEY = "visor_offline_loadouts";

/**
 * Bump when the stored shape changes. A record written by an older build
 * is discarded rather than reinterpreted — half-understood slots would
 * put wrong numbers in front of someone keying them into a camera.
 */
export const OFFLINE_LOADOUTS_VERSION = 2;

/**
 * A snapshot is only ever readable by the account that wrote it.
 *
 * Clearing on every session boundary (see utils/session-storage) is the first
 * line, but it only holds as long as every future sign-in path remembers to
 * call it. Binding the record to its owner means a snapshot that outlives its
 * session still cannot be shown to anyone else: on a shared phone, the worst
 * case becomes an empty wallet rather than someone else's camera banks.
 */
export interface OfflineLoadouts {
  loadouts: Loadout[];
  /** When the snapshot was taken, as epoch milliseconds. */
  savedAt: number;
}

interface StoredRecord {
  version: number;
  savedAt: number;
  ownerId: string;
  loadouts: Loadout[];
}

/**
 * Timestamps outside this range are nonsense and, worse, throw: a savedAt of
 * 1e100 passes a finite check and then blows up in `new Date(...).toISOString()`
 * when the wallet renders the age.
 */
const MIN_SAVED_AT = Date.UTC(2020, 0, 1);
const MAX_SAVED_AT = Date.UTC(2100, 0, 1);

/**
 * Fujifilm bodies top out at seven custom banks today. The ceiling here is
 * generous headroom for a future body, not a claim about any real camera — its
 * job is to stop a corrupt value reaching `Array.from({ length: customBanks })`
 * in the wallet, where 2 ** 32 is a RangeError and a merely large number is an
 * allocation that hangs the phone.
 */
const MAX_CUSTOM_BANKS = 16;

/** Absent and null are both legitimate — the server declares these nullable. */
const isNullish = (value: unknown): boolean =>
  value === null || value === undefined;

const isOptionalString = (value: unknown): boolean =>
  isNullish(value) || typeof value === "string";

const isOptionalNumber = (value: unknown): boolean =>
  isNullish(value) || (typeof value === "number" && Number.isFinite(value));

/**
 * The settings Dial-In turns into on-screen instructions.
 *
 * `whiteBalance` reaches `capitalize`, which calls `charAt`; an object there is
 * a TypeError on the one screen that has to work with no signal. Optional
 * chaining does not help — an object is neither null nor undefined.
 */
/**
 * The settings Dial-In prints, typed as the server declares them
 * (FilmSimSettings in server/schema/typeDefs/filmSim.js).
 *
 * Exact types rather than "not an object": `dynamicRange: true` would print as
 * "DRtrue", and `color: "5"` is silently read as 0. Neither crashes — they put
 * the wrong number in front of someone keying it into a camera, which is the
 * particular harm this whole feature could do.
 */
/** Declared Int. A fractional value here is not something a camera can take. */
const PRINTED_INT_KEYS = [
  "dynamicRange",
  "clarity",
  // The query aliases the server's `colour` to `color`, so a real snapshot
  // carries the latter — both are accepted, neither is trusted.
  "colour",
  "color",
  "sharpness",
  "noiseReduction",
] as const;

/** Declared Float: bodies from the X-T4 generation take half-step tone values. */
const PRINTED_FLOAT_KEYS = ["highlight", "shadow"] as const;

const PRINTED_STRING_KEYS = [
  "grainEffect",
  "grainSize",
  "colorChromeEffect",
  "colorChromeFxBlue",
] as const;

const isUsableSettings = (settings: unknown): boolean => {
  if (isNullish(settings)) return true;
  // typeof [] is "object". An array here reads as "every setting absent", and
  // Dial-In would cheerfully instruct the user to enter factory defaults.
  if (typeof settings !== "object" || Array.isArray(settings)) return false;

  const { whiteBalance, filmSimulation, wbShift } = settings as Record<
    string,
    unknown
  >;

  if (!isOptionalString(whiteBalance)) return false;
  if (!isOptionalString(filmSimulation)) return false;

  // Everything else Dial-In prints is a scalar. It is read loosely — coerced
  // with String(), compared against "OFF" — so the exact type matters less
  // than it not being an object, which would print as "[object Object]" next
  // to a camera dial or crash as a React child.
  const record = settings as Record<string, unknown>;
  for (const key of PRINTED_INT_KEYS) {
    const value = record[key];
    if (!isNullish(value) && !Number.isInteger(value)) return false;
  }
  for (const key of PRINTED_FLOAT_KEYS) {
    if (!isOptionalNumber(record[key])) return false;
  }
  for (const key of PRINTED_STRING_KEYS) {
    if (!isOptionalString(record[key])) return false;
  }

  if (!isNullish(wbShift)) {
    if (typeof wbShift !== "object" || Array.isArray(wbShift)) return false;
    const { r, b } = wbShift as Record<string, unknown>;
    for (const value of [r, b]) {
      if (!isNullish(value) && !Number.isInteger(value)) return false;
    }
  }

  return true;
};

/**
 * `name` is rendered as a React child and run through `toUpperCase`, so a
 * non-string takes down the whole screen rather than one row.
 */
const isUsableFilmSim = (filmSim: unknown): boolean => {
  if (isNullish(filmSim)) return true;
  if (typeof filmSim !== "object" || Array.isArray(filmSim)) return false;

  const { id, name, slug, thumbnail, settings } = filmSim as Record<
    string,
    unknown
  >;

  if (typeof id !== "string") return false;
  if (typeof name !== "string") return false;
  if (!isOptionalString(slug)) return false;
  if (!isOptionalString(thumbnail)) return false;

  // SlotRow falls back to sampleImages[0].url for the thumbnail, and that
  // value reaches optimizeImageUrl's .includes().
  const { sampleImages } = filmSim as Record<string, unknown>;
  if (!isNullish(sampleImages)) {
    if (!Array.isArray(sampleImages)) return false;
    const usable = sampleImages.every(
      (image) =>
        isNullish(image) ||
        (typeof image === "object" &&
          !Array.isArray(image) &&
          isOptionalString((image as Record<string, unknown>).url))
    );
    if (!usable) return false;
  }

  return isUsableSettings(settings);
};

const isUsableSlot = (slot: unknown): boolean => {
  if (typeof slot !== "object" || slot === null) return false;

  const { index, filmSim, filmSimName, note, sourceChanged } = slot as Record<
    string,
    unknown
  >;

  if (typeof index !== "number" || !Number.isInteger(index)) return false;
  // Declared Boolean! and always selected by the snapshot query, so requiring
  // it cannot reject a real record. Strict rather than boolean-or-absent: a
  // stray "false" string is truthy and raises a recipe-changed warning against
  // an unchanged slot, while a missing value silently suppresses a real one.
  if (typeof sourceChanged !== "boolean") return false;
  // The snapshot keeps the name even when the recipe is gone, so a dangling
  // slot still shows what was keyed in. It has to be text.
  if (!isOptionalString(filmSimName)) return false;
  if (!isOptionalString(note)) return false;

  return isUsableFilmSim(filmSim);
};

/**
 * Validates a stored record all the way down to the fields the wallet and
 * Dial-In actually read.
 *
 * A shallow check is not enough here. `slots: [null]` satisfies
 * `Array.isArray` and then throws in the wallet's `slots.map((s) => s.index)`,
 * and an out-of-range `savedAt` throws when the age is rendered. Anything that
 * would throw downstream is discarded at this boundary instead, because a
 * snapshot exists to be read in exactly the moments — offline, at the camera —
 * when an exception is least recoverable.
 */
const isUsableRecord = (value: unknown): value is StoredRecord => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<StoredRecord>;
  if (record.version !== OFFLINE_LOADOUTS_VERSION) return false;
  if (typeof record.ownerId !== "string" || record.ownerId.length === 0) {
    return false;
  }
  if (
    typeof record.savedAt !== "number" ||
    !Number.isFinite(record.savedAt) ||
    record.savedAt < MIN_SAVED_AT ||
    record.savedAt > MAX_SAVED_AT
  ) {
    return false;
  }
  if (!Array.isArray(record.loadouts)) return false;
  return record.loadouts.every((loadout) => {
    if (typeof loadout !== "object" || loadout === null) return false;
    const {
      id,
      name,
      camera,
      cameraKey,
      customBanks,
      slots,
      isActive,
      isStale,
    } = loadout as Loadout;

    // Rendered as text: a non-string here is "Objects are not valid as a React
    // child", which takes the whole screen down rather than one row.
    if (typeof id !== "string") return false;
    if (typeof name !== "string") return false;
    if (typeof camera !== "string") return false;
    // Passed to buildDialInSteps, which resolves it through
    // normalizeCameraName() and calls .toLowerCase().
    if (!isOptionalString(cameraKey)) return false;

    // Both declared Boolean! and always selected, so strict is safe. isActive
    // decides which loadout the wallet shows: a truthy "false" picks the wrong
    // one, and a missing value makes the wallet fall back to the first in the
    // list. Either way Dial-In walks the user through another camera's banks.
    // A missing isStale silently suppresses a real staleness warning.
    for (const flag of [isActive, isStale]) {
      if (typeof flag !== "boolean") return false;
    }

    // Sizes the bank array. See MAX_CUSTOM_BANKS.
    if (
      typeof customBanks !== "number" ||
      !Number.isInteger(customBanks) ||
      customBanks < 0 ||
      customBanks > MAX_CUSTOM_BANKS
    ) {
      return false;
    }

    if (!Array.isArray(slots)) return false;
    return slots.every(isUsableSlot);
  });
};

/** Snapshot a successful GET_MY_LOADOUTS result. Best-effort. */
export const saveOfflineLoadouts = (
  loadouts: Loadout[],
  ownerId: string,
  now: number = Date.now()
): void => {
  // No owner, no snapshot: an unattributable record could not be safely read
  // back by anyone, so writing one is pure risk.
  if (!ownerId) return;
  try {
    const record: StoredRecord = {
      version: OFFLINE_LOADOUTS_VERSION,
      savedAt: now,
      ownerId,
      loadouts,
    };
    localStorage.setItem(OFFLINE_LOADOUTS_KEY, JSON.stringify(record));
  } catch (error) {
    console.error("Error storing offline loadouts:", error);
  }
};

/**
 * The last good snapshot for this account, or null. A record that can't be
 * parsed, is the wrong version, belongs to a different account, or doesn't
 * carry the fields the wallet reads is dropped from storage rather than
 * returned — carrying a known-bad value forward just defers the same failure.
 */
export const readOfflineLoadouts = (
  ownerId: string
): OfflineLoadouts | null => {
  if (!ownerId) return null;

  let raw: string | null;
  try {
    raw = localStorage.getItem(OFFLINE_LOADOUTS_KEY);
  } catch (error) {
    console.error("Error reading offline loadouts:", error);
    return null;
  }
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.error("Error parsing offline loadouts:", error);
    clearOfflineLoadouts();
    return null;
  }

  if (!isUsableRecord(parsed)) {
    clearOfflineLoadouts();
    return null;
  }

  if (parsed.ownerId !== ownerId) {
    // Someone else's snapshot on a shared device. Drop it rather than leave it
    // for whoever signs in next.
    clearOfflineLoadouts();
    return null;
  }

  return { loadouts: parsed.loadouts, savedAt: parsed.savedAt };
};

/** Drop the snapshot. Called on logout alongside the other visor_ keys. */
export const clearOfflineLoadouts = (): void => {
  try {
    localStorage.removeItem(OFFLINE_LOADOUTS_KEY);
  } catch (error) {
    console.error("Error clearing offline loadouts:", error);
  }
};

/**
 * Age of a snapshot in milliseconds, floored at zero. A clock that moved
 * backwards (timezone change, NTP correction) would otherwise produce a
 * negative age and render as "in 3 hours".
 */
export const offlineLoadoutsAgeMs = (
  snapshot: OfflineLoadouts,
  now: number = Date.now()
): number => Math.max(0, now - snapshot.savedAt);
