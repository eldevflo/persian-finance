/**
 * SoundProvider — optional React context that exposes `play(name)` to the
 * component tree. Internally reuses the same useSound logic.
 *
 * Usage:
 *   <SoundProvider>
 *     <App />
 *   </SoundProvider>
 *
 * Then in any child:
 *   const { play } = useSoundContext();
 *   play("success");
 *
 * Note: wrapping the app in SoundProvider is *optional* — components can call
 * `useSound()` directly instead. SoundProvider is provided for convenience if
 * you need a stable context-based API.
 */
import React, { createContext, useContext, useCallback } from "react";
import type { SoundName } from "./useSound";
import { useSound } from "./useSound";

interface SoundContextValue {
  play: (name: SoundName) => void;
}

const SoundContext = createContext<SoundContextValue>({ play: () => {} });

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const { play } = useSound();

  const stablePlay = useCallback(
    (name: SoundName) => play(name),
    [play]
  );

  return (
    <SoundContext.Provider value={{ play: stablePlay }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSoundContext(): SoundContextValue {
  return useContext(SoundContext);
}
