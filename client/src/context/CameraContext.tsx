import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import { useMutation, useQuery } from "@apollo/client";
import { findCamera, type FujifilmCamera } from "@/constants/fujifilmCameras";
import {
  GET_USER_PROFILE,
  UPDATE_USER_PROFILE,
} from "@/features/auth/graphql/users";
import { useAuth } from "./AuthContext";
import {
  clearStoredCamera,
  readStoredCameraKeys,
  readStoredShowAllGenerations,
  toCameraKey,
  writeStoredCameraKeys,
  writeStoredShowAllGenerations,
} from "./camera-storage";

/**
 * The bodies the app personalises for: compatibility verdicts, dial-in
 * guidance and the sensor list filter all read from here. A user can have
 * several; the first is the primary camera, used wherever one body has to
 * be chosen (dial-in guidance, the picker's label).
 *
 * localStorage is the source of truth for the session (see camera-storage);
 * the profile copy exists so the choice survives a new device, and is only
 * read when this device has no choice of its own.
 */

interface CameraContextType {
  /** Normalized catalogue key of the primary camera, or null if none. */
  cameraKey: string | null;
  /** Catalogue entry for the primary camera; null when unset. */
  camera: FujifilmCamera | null;
  /** Sensor generation slug for the primary camera, e.g. "x-trans-iv". */
  sensorKey: string | null;
  /** Every chosen body's key, primary first. */
  cameraKeys: string[];
  /** Catalogue entries for cameraKeys, in the same order. */
  cameras: FujifilmCamera[];
  /** The distinct sensor generations across every chosen body. */
  sensorKeys: string[];
  /** True when the user wants results from every generation, not just theirs. */
  showAllGenerations: boolean;
  /** Replace the list with one body (or clear it with null). */
  setPrimaryCamera: (cameraName: string | null) => void;
  /** Replace the whole list; unknown names are dropped. */
  setCameras: (cameraNames: string[]) => void;
  /** Add a body to the end of the list, or take it out if it's there. */
  toggleCamera: (cameraName: string) => void;
  setShowAllGenerations: (showAll: boolean) => void;
}

const CameraContext = createContext<CameraContextType | undefined>(undefined);

interface CameraProviderProps {
  children: ReactNode;
}

interface CurrentUserCameraData {
  getCurrentUser: {
    id: string;
    primaryCamera?: string | null;
    myCameras?: string[] | null;
  } | null;
}

const toKeys = (cameraNames: (string | null | undefined)[]) => [
  ...new Set(
    cameraNames
      .map((name) => toCameraKey(name))
      .filter((key): key is string => key !== null)
  ),
];

export const CameraProvider: React.FC<CameraProviderProps> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cameraKeys, setCameraKeys] = useState<string[]>(readStoredCameraKeys);
  const [showAllGenerations, setShowAllGenerationsState] = useState<boolean>(
    readStoredShowAllGenerations
  );

  const [saveProfile] = useMutation(UPDATE_USER_PROFILE);

  // A pick made in this session wins over the profile, unconditionally. The
  // `skip` below stops the query from *starting* once a camera exists, but a
  // request already in flight still completes, and its handler closes over
  // the cameras from the render that created it — so a pick made while the
  // profile loads would be silently reverted to the server's value. This ref
  // is read at completion time, when the pick is already visible in it.
  const hasLocalSelection = useRef(false);
  const wasAuthenticated = useRef(isAuthenticated);

  useQuery<CurrentUserCameraData>(GET_USER_PROFILE, {
    skip: !isAuthenticated || cameraKeys.length > 0,
    fetchPolicy: "cache-first",
    onCompleted: (result) => {
      if (hasLocalSelection.current || cameraKeys.length > 0) return;
      const user = result?.getCurrentUser;
      // The list when the account has one; otherwise the single primary
      // camera saved before lists existed.
      const keys = user?.myCameras?.length
        ? toKeys(user.myCameras)
        : toKeys([user?.primaryCamera]);
      if (!keys.length) return;
      writeStoredCameraKeys(keys);
      setCameraKeys(keys);
    },
  });

  // Logging out has to empty the in-memory state as well as storage: the
  // provider is not remounted, so surviving cameras or showAllGenerations
  // would personalise the next account's session on a shared browser. Only a
  // true → false transition clears, so an anonymous visitor keeps the bodies
  // they picked without an account.
  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated) {
      hasLocalSelection.current = false;
      setCameraKeys([]);
      setShowAllGenerationsState(false);
      clearStoredCamera();
    }
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated]);

  const commitCameras = useCallback(
    function commitCameras(keys: string[]) {
      hasLocalSelection.current = true;
      setCameraKeys(keys);
      writeStoredCameraKeys(keys);

      if (!isAuthenticated) return;
      // The profile copy is what makes the choice survive a new device. It
      // is best-effort: a failed write must not undo the local choice. The
      // server stores canonical catalogue spellings and validates them, so
      // send names rather than normalized keys. primaryCamera goes too, for
      // a server that predates the list.
      const names = keys
        .map((key) => findCamera(key)?.name)
        .filter((name): name is string => !!name);
      saveProfile({
        variables: {
          input: { primaryCamera: names[0] ?? "", myCameras: names },
        },
      }).catch((error: unknown) =>
        console.error("Error saving cameras:", error)
      );
    },
    [isAuthenticated, saveProfile]
  );

  const setCameras = useCallback(
    (cameraNames: string[]) => commitCameras(toKeys(cameraNames)),
    [commitCameras]
  );

  const setPrimaryCamera = useCallback(
    (cameraName: string | null) =>
      commitCameras(cameraName ? toKeys([cameraName]) : []),
    [commitCameras]
  );

  const toggleCamera = useCallback(
    (cameraName: string) => {
      const key = toCameraKey(cameraName);
      if (!key) return;
      commitCameras(
        cameraKeys.includes(key)
          ? cameraKeys.filter((existing) => existing !== key)
          : [...cameraKeys, key]
      );
    },
    [cameraKeys, commitCameras]
  );

  const setShowAllGenerations = useCallback(function setShowAllGenerations(
    showAll: boolean
  ) {
    setShowAllGenerationsState(showAll);
    writeStoredShowAllGenerations(showAll);
  }, []);

  const value = useMemo<CameraContextType>(() => {
    const cameras = cameraKeys
      .map((key) => findCamera(key))
      .filter((camera): camera is FujifilmCamera => !!camera);
    const camera = cameras[0] ?? null;
    return {
      cameraKey: camera ? cameraKeys[0] : null,
      camera,
      sensorKey: camera?.sensorKey ?? null,
      cameraKeys,
      cameras,
      sensorKeys: [...new Set(cameras.map((body) => body.sensorKey))],
      showAllGenerations,
      setPrimaryCamera,
      setCameras,
      toggleCamera,
      setShowAllGenerations,
    };
  }, [
    cameraKeys,
    showAllGenerations,
    setPrimaryCamera,
    setCameras,
    toggleCamera,
    setShowAllGenerations,
  ]);

  return (
    <CameraContext.Provider value={value}>{children}</CameraContext.Provider>
  );
};

export const useCamera = (): CameraContextType => {
  const context = useContext(CameraContext);
  if (context === undefined) {
    throw new Error("useCamera must be used within a CameraProvider");
  }
  return context;
};
