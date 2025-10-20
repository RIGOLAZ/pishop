// usePiAuth.js
import { useState, useEffect } from 'react';

export const usePiAuth = () => {
  const [piUser, setPiUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const authenticatePi = async () => {
    try {
      // CORRECTION : Passer les scopes sous forme de tableau
      const scopes = ['username', 'payments', 'wallet_address'];
      const auth = await window.Pi.authenticate(scopes, null);
      setPiUser(auth.user);
      setIsAuthenticated(true);
      return auth;
    } catch (error) {
      console.error('Erreur auth Pi:', error);
      throw error;
    }
  };

  const syncWithSDK = () => {
    if (window.Pi) {
      window.Pi.init({ version: "2.0", sandbox: process.env.NODE_ENV !== 'production' });
    }
  };

  return {
    piUser,
    isAuthenticated,
    authenticatePi,
    syncWithSDK
  };
};