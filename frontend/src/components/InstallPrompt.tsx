import { motion, AnimatePresence } from "framer-motion";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useInstallPrompt } from "../lib/install";

/**
 * A dismissible "add to home screen" reminder.
 * Shows a real install button on Chromium, or Share → Add to Home Screen
 * steps on iOS Safari. Driven entirely by {@link useInstallPrompt}.
 */
export default function InstallPrompt() {
  const { t } = useTranslation();
  const { visible, platform, install, dismiss } = useInstallPrompt();

  return (
    <AnimatePresence>
      {visible && platform && (
        <motion.div
          key="install-prompt"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="glass glow fixed inset-x-4 bottom-24 z-40 rounded-3xl p-4 md:inset-x-auto md:bottom-6 md:right-6 md:w-96"
          role="dialog"
          aria-label={t("installPrompt.title")}
        >
          <button
            type="button"
            onClick={dismiss}
            aria-label={t("installPrompt.close")}
            data-testid="install-dismiss"
            className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-border hover:text-foreground"
          >
            <X size={16} />
          </button>

          <div className="flex items-start gap-3 pe-6">
            <div className="aurora flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl text-white">
              <Download size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight text-foreground">
                {t("installPrompt.title")}
              </p>

              {platform === "native" ? (
                <>
                  <p className="mt-1 text-xs text-muted">{t("installPrompt.body")}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={install}
                      data-testid="install-accept"
                      className="aurora glow rounded-full px-4 py-2 text-xs font-bold text-white transition-transform active:scale-95"
                    >
                      {t("installPrompt.install")}
                    </button>
                    <button
                      type="button"
                      onClick={dismiss}
                      className="rounded-full px-4 py-2 text-xs font-medium text-muted transition-colors hover:text-foreground"
                    >
                      {t("installPrompt.later")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-xs text-muted">{t("installPrompt.ios_body")}</p>
                  <ol data-testid="install-ios-steps" className="mt-3 space-y-2">
                    <li className="flex items-center gap-2 text-xs text-foreground">
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-border/60 text-accent">
                        <Share size={15} />
                      </span>
                      <span className="leading-tight">{t("installPrompt.ios_step_share")}</span>
                    </li>
                    <li className="flex items-center gap-2 text-xs text-foreground">
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-border/60 text-accent">
                        <SquarePlus size={15} />
                      </span>
                      <span className="leading-tight">{t("installPrompt.ios_step_add")}</span>
                    </li>
                  </ol>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
