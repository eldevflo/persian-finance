import { useEffect, useState } from "react";

const DISMISS_KEY = "moneo.installPrompt.dismissedAt";

/** How long to wait before reminding again after a dismissal. */
export const REMIND_AFTER_DAYS = 14;

/** Small delay before the iOS instruction card appears, so it doesn't jar on load. */
const IOS_SHOW_DELAY_MS = 3000;

/** The non-standard event Chromium fires when the app is installable. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallPlatform = "native" | "ios";

export function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

export function isIOS(): boolean {
  const ua = window.navigator.userAgent;
  const iPhoneClass = /iphone|ipad|ipod/i.test(ua);
  // iPadOS 13+ masquerades as desktop Safari; fall back to touch detection.
  const iPadOS = /Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1;
  return iPhoneClass || iPadOS;
}

export function isIOSSafari(): boolean {
  const ua = window.navigator.userAgent;
  return isIOS() && /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
}

export function shouldRemind(
  dismissedAt: number | null,
  now: number,
  remindAfterDays = REMIND_AFTER_DAYS,
): boolean {
  if (dismissedAt == null) return true;
  return now - dismissedAt > remindAfterDays * 24 * 60 * 60 * 1000;
}

export function readDismissedAt(storage: Storage = localStorage): number | null {
  const raw = storage.getItem(DISMISS_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function recordDismissed(now: number, storage: Storage = localStorage): void {
  storage.setItem(DISMISS_KEY, String(now));
}

export interface InstallPromptState {
  visible: boolean;
  platform: InstallPlatform | null;
  /** Triggers the native install dialog (Chromium only). */
  install: () => void;
  /** Hides the prompt and remembers the dismissal. */
  dismiss: () => void;
}

/**
 * Decides whether to show an "add to home screen" reminder and how.
 * - Chromium: captures `beforeinstallprompt` and shows a real Install button.
 * - iOS Safari: no such event, so surfaces manual Share → Add to Home Screen steps.
 * Hidden when already installed or recently dismissed.
 */
export function useInstallPrompt(): InstallPromptState {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform | null>(null);

  useEffect(() => {
    if (isStandalone()) return;
    if (!shouldRemind(readDismissedAt(), Date.now())) return;

    if (isIOSSafari()) {
      setPlatform("ios");
      const timer = setTimeout(() => setVisible(true), IOS_SHOW_DELAY_MS);
      return () => clearTimeout(timer);
    }

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setPlatform("native");
      setVisible(true);
    }
    function onInstalled() {
      setVisible(false);
      setDeferred(null);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    setVisible(false);
    recordDismissed(Date.now());
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setVisible(false);
    setDeferred(null);
  }

  return { visible, platform, install, dismiss };
}
