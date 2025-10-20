import { useState, useEffect, useCallback } from "react";

export function usePiAuth() {
  const [piUser, setPiUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const syncWithSDK = useCallback(() => {
    if (!window.Pi) return;
    window.Pi.init({ version: "2.0", sandbox: true /* ou false */ });
  }, []);

  const authenticatePi = useCallback(async () => {
    if (!window.Pi) throw new Error("SDK Pi absent");
    const auth = await window.Pi.authenticate(
      "sapi-etralis", // votre app-signature
      (p) => p.username
    );
    setPiUser(auth.user);
    setIsAuthenticated(true);
    return auth.user;
  }, []);

  /* auto-auth au montage */
  useEffect(() => {
    syncWithSDK();
    if (window.Pi) {
      window.Pi.init({ version: "2.0", sandbox: true });
      authenticatePi().catch(() => {});
    }
  }, [syncWithSDK, authenticatePi]);

  return {
    piUser,
    isAuthenticated,
    authenticatePi,
    syncWithSDK,
  };
}