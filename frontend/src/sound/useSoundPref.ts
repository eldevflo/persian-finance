import { useState, useCallback } from "react";

const STORAGE_KEY = "finance-sound";

/** Returns the stored sound preference (default: OFF/muted). */
function readPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

/**
 * useSoundPref — a simple hook for reading/writing the sound on/off preference.
 * Default is OFF (muted). Persists to localStorage under key "finance-sound".
 * Task 21 can consume this hook directly.
 */
export function useSoundPref() {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(readPref);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setSound = useCallback((enabled: boolean) => {
    setSoundEnabled(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch {
      // ignore
    }
  }, []);

  return { soundEnabled, toggleSound, setSound };
}
