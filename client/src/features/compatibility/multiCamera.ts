import { findCamera } from "@/constants/fujifilmCameras";
import { getCompatibilityVerdict, type CompatibilitySubject } from "./verdict";
import type { CompatibilityStatus, CompatibilityVerdict } from "./types";

/** Best first: the order a card picks which verdict to show. */
const STATUS_RANK: CompatibilityStatus[] = [
  "FITS",
  "FITS_WITH_SUBSTITUTIONS",
  "PARTIAL",
  "INCOMPATIBLE",
  "UNVERIFIED",
];

export interface CameraVerdict {
  /** Catalogue name, e.g. "X-T3". */
  name: string;
  verdict: CompatibilityVerdict;
}

export interface MultiCameraVerdict {
  /** The best verdict any of the user's cameras gets. */
  status: CompatibilityStatus;
  /** The cameras that get it, in the user's order. */
  bestCameras: string[];
  /** Every camera's own verdict, in the user's order. */
  perCamera: CameraVerdict[];
  /** What the chip says: the cameras that fit, e.g. "X-T3", beside a tick. */
  label: string;
}

/** "X-T3", "X-T3 & X100VI", then "X-T3 +2" once a list gets long. */
export const nameCameras = (names: string[]) =>
  names.length > 2 ? `${names[0]} +${names.length - 1}` : names.join(" & ");

const labelFor = (
  status: CompatibilityStatus,
  bestCameras: string[],
  cameraCount: number
) => {
  const named = nameCameras(bestCameras);
  switch (status) {
    // The tick says it fits; the label just names the camera.
    case "FITS":
      return named;
    case "FITS_WITH_SUBSTITUTIONS":
      return `${named}, with tweaks`;
    case "PARTIAL":
      return `Partly fits ${named}`;
    case "INCOMPATIBLE":
      return cameraCount > 1 ? "Not on your cameras" : `Not on ${named}`;
    default:
      return "Not checked";
  }
};

/**
 * Can any of the user's cameras shoot this recipe? Each body gets its own
 * verdict; the card shows the best one and names the bodies that get it,
 * so an X-T3 and X100VI owner sees "X100VI" on a look only the newer
 * camera can do.
 */
export const getMultiCameraVerdict = (
  cameraKeys: string[],
  subject: CompatibilitySubject
): MultiCameraVerdict => {
  const perCamera = cameraKeys.map((key) => ({
    name: findCamera(key)?.name ?? key,
    verdict: getCompatibilityVerdict(key, subject),
  }));

  if (!perCamera.length) {
    return {
      status: "UNVERIFIED",
      bestCameras: [],
      perCamera,
      label: labelFor("UNVERIFIED", [], 0),
    };
  }

  const status = STATUS_RANK.find((rank) =>
    perCamera.some((entry) => entry.verdict.status === rank)
  ) as CompatibilityStatus;
  const bestCameras = perCamera
    .filter((entry) => entry.verdict.status === status)
    .map((entry) => entry.name);

  return {
    status,
    bestCameras,
    perCamera,
    label: labelFor(status, bestCameras, perCamera.length),
  };
};
