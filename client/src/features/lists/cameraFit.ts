import type { CompatibilitySubject } from "@/features/compatibility";
import { getMultiCameraVerdict } from "@/features/compatibility/multiCamera";

/** How many of a list's film sims the user's cameras can shoot. */
export interface ListCameraFit {
  fits: number;
  total: number;
}

type FilmSimLike = CompatibilitySubject & { settings?: unknown };

const FITTING = new Set(["FITS", "FITS_WITH_SUBSTITUTIONS"]);

/**
 * Counts the film sims any of the user's cameras can shoot, with the same
 * verdict the film sim cards show (a recipe that needs tweaks still fits).
 * Presets are left out: a Lightroom preset works on any camera's photos.
 * Null when there's nothing to say: no camera set, no film sims, or film
 * sims loaded without the settings the verdict reads.
 */
export const listCameraFit = (
  filmSims: FilmSimLike[] | null | undefined,
  cameraKeys: string[]
): ListCameraFit | null => {
  const sims = filmSims ?? [];
  if (!cameraKeys.length || !sims.length) return null;
  if (sims.some((sim) => sim.settings === undefined)) return null;
  const fits = sims.filter((sim) =>
    FITTING.has(
      getMultiCameraVerdict(cameraKeys, {
        settings: sim.settings as CompatibilitySubject["settings"],
        compatibleSensors: sim.compatibleSensors,
      }).status
    )
  ).length;
  return { fits, total: sims.length };
};

/** "3 of 4 film sims fit your X-T3", or the one-film-sim and all-fit forms. */
export const cameraFitLine = ({ fits, total }: ListCameraFit, cameras: string) => {
  if (total === 1) {
    return fits ? `Its film sim fits your ${cameras}` : `Its film sim doesn't fit your ${cameras}`;
  }
  if (fits === total) {
    return total === 2
      ? `Both film sims fit your ${cameras}`
      : `All ${total} film sims fit your ${cameras}`;
  }
  return `${fits} of ${total} film sims fit your ${cameras}`;
};
