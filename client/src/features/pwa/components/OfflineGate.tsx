import React, { lazy } from "react";
import { useLocation } from "react-router-dom";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

const Wallet = lazy(() => import("@/pages/Wallet"));

/** Pages that work with no connection, so they are left alone. */
const WORKS_OFFLINE = new Set(["/wallet", "/terms", "/privacy"]);

/**
 * With no connection, every page that needs the server shows the loadouts
 * saved on this phone instead: the wall, presets and film sims can't load,
 * but what's keyed into your cameras can. Nothing navigates, so when the
 * signal comes back the page you were on is simply there again.
 *
 * navigator.onLine is only a hint (it's true behind a captive portal), so
 * this is the obvious case only: a phone in airplane mode or out of signal.
 * The wallet itself still decides to show its saved copy only when its
 * request really fails.
 */
const OfflineGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const online = useOnlineStatus();
  const { pathname } = useLocation();

  if (online || WORKS_OFFLINE.has(pathname)) return <>{children}</>;
  return <Wallet standIn />;
};

export default OfflineGate;
