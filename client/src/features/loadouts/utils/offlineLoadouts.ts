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
export const OFFLINE_LOADOUTS_VERSION = 1;

export interface OfflineLoadouts {
  loadouts: Loadout[];
  /** When the snapshot was taken, as epoch milliseconds. */
  savedAt: number;
}

interface StoredRecord {
  version: number;
  savedAt: number;
  loadouts: Loadout[];
}

/**
 * Structural floor for a stored record. It is not a full validation of
 * the Loadout type — it catches a truncated or foreign value, and the
 * version field catches a shape change. Anything subtler is the schema
 * version's job.
 */
const isUsableRecord = (value: unknown): value is StoredRecord => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<StoredRecord>;
  if (record.version !== OFFLINE_LOADOUTS_VERSION) return false;
  if (typeof record.savedAt !== "number" || !Number.isFinite(record.savedAt)) {
    return false;
  }
  if (!Array.isArray(record.loadouts)) return false;
  return record.loadouts.every(
    (loadout) =>
      typeof loadout === "object" &&
      loadout !== null &&
      typeof (loadout as Loadout).id === "string" &&
      Array.isArray((loadout as Loadout).slots)
  );
};

/** Snapshot a successful GET_MY_LOADOUTS result. Best-effort. */
export const saveOfflineLoadouts = (
  loadouts: Loadout[],
  now: number = Date.now()
): void => {
  try {
    const record: StoredRecord = {
      version: OFFLINE_LOADOUTS_VERSION,
      savedAt: now,
      loadouts,
    };
    localStorage.setItem(OFFLINE_LOADOUTS_KEY, JSON.stringify(record));
  } catch (error) {
    console.error("Error storing offline loadouts:", error);
  }
};

/**
 * The last good snapshot, or null when there isn't one. A record that
 * can't be parsed, is the wrong version, or doesn't carry the fields the
 * wallet reads is dropped from storage rather than returned — carrying a
 * known-bad value forward just defers the same failure.
 */
export const readOfflineLoadouts = (): OfflineLoadouts | null => {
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
