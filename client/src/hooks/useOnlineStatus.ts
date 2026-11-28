import { useEffect, useState } from "react";

/**
 * Whether the browser thinks it has a connection.
 *
 * Treat this as a hint, never as proof. `navigator.onLine` is true on a
 * captive portal and on a Wi-Fi network with no route out, so nothing
 * that matters should branch on it alone — the wallet decides it is
 * showing saved data because the request *failed*, not because of this.
 * What this is good for is telling the user why, before they try.
 */
export const useOnlineStatus = (): boolean => {
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine !== false
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return online;
};
