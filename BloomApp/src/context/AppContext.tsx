// BloomApp/src/context/AppContext.tsx
// App-level UI state (SOS, Screen Time, Daily Positivity)

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const POSITIVITY_KEY = 'bloom_positivity_date';

interface AppContextValue {
  showSOS: boolean;
  setShowSOS: (v: boolean) => void;
  showScreenTime: boolean;
  setShowScreenTime: (v: boolean) => void;
  showPositivity: boolean;
  dismissPositivity: () => void;
}

const AppContext = createContext<AppContextValue>({
  showSOS: false,
  setShowSOS: () => {},
  showScreenTime: false,
  setShowScreenTime: () => {},
  showPositivity: false,
  dismissPositivity: () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [showSOS, setShowSOS] = useState(false);
  const [showScreenTime, setShowScreenTime] = useState(false);
  const [showPositivity, setShowPositivity] = useState(false);

  // Show daily positivity popup once per calendar day
  useEffect(() => {
    const checkPositivity = async () => {
      const stored = await AsyncStorage.getItem(POSITIVITY_KEY);
      const today = new Date().toDateString();
      if (stored !== today) {
        // Small delay so the app renders first
        setTimeout(() => setShowPositivity(true), 900);
      }
    };
    checkPositivity();
  }, []);

  const dismissPositivity = useCallback(async () => {
    await AsyncStorage.setItem(POSITIVITY_KEY, new Date().toDateString());
    setShowPositivity(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        showSOS,
        setShowSOS,
        showScreenTime,
        setShowScreenTime,
        showPositivity,
        dismissPositivity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  return useContext(AppContext);
}
