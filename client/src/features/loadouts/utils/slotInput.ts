import type {
  LoadoutSlot,
  LoadoutSlotInput,
} from "@/features/loadouts/types/loadouts";

/**
 * The slot input for setLoadoutSlots with one bank set to a recipe. The
 * mutation replaces the whole array, so every other bank is echoed back as
 * it is; a bank with no filmSimId keeps its name snapshot server-side.
 */
export function slotsWith(
  slots: LoadoutSlot[],
  index: number,
  filmSimId: string
): LoadoutSlotInput[] {
  return [
    ...slots
      .filter((slot) => slot.index !== index)
      .map((slot) => ({
        index: slot.index,
        ...(slot.filmSim?.id ? { filmSimId: slot.filmSim.id } : {}),
        note: slot.note ?? null,
      })),
    { index, filmSimId, note: null },
  ];
}

/** "/upload/filmsim?loadout=…&slot=…": a new recipe made for one bank. */
export const newRecipeForSlotHref = (loadoutId: string, index: number) =>
  `/upload/filmsim?loadout=${encodeURIComponent(loadoutId)}&slot=${index}`;
