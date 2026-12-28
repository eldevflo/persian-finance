import { useTranslation } from "react-i18next";
import { toPersianDigits } from "../../lib/dates";
import mascotOnTrack from "../../assets/mascot/moneo-on-track-cutout.png";
import mascotSaving from "../../assets/mascot/moneo-saving-cutout.png";
import mascotOverspent from "../../assets/mascot/moneo-overspent-cutout.png";
import mascotEmptyWallet from "../../assets/mascot/moneo-empty-wallet-cutout.png";

export type MascotTone = "positive" | "caution" | "danger" | "neutral";
export type MascotState =
  | "new_month"
  | "over_budget"
  | "overspent"
  | "managing"
  | "on_track";

export interface MascotStatus {
  state: MascotState;
  src: string;
  ratio: number;
  tone: MascotTone;
}

/** Pick the mascot mood, progress ratio and colour tone from the month's totals. */
export function getMascotStatus(income: number, expense: number): MascotStatus {
  const ratio = income > 0 ? Math.min(expense / income, 1) : expense > 0 ? 1 : 0;

  if (income === 0 && expense === 0)
    return { state: "new_month", src: mascotOnTrack, ratio: 0, tone: "neutral" };
  if (expense >= income && income > 0)
    return { state: "over_budget", src: mascotEmptyWallet, ratio: 1, tone: "danger" };
  if (ratio > 0.8)
    return { state: "overspent", src: mascotOverspent, ratio, tone: "danger" };
  if (ratio > 0.5)
    return { state: "managing", src: mascotSaving, ratio, tone: "caution" };
  return { state: "on_track", src: mascotOnTrack, ratio, tone: "positive" };
}

const TONE_COLOR: Record<MascotTone, string> = {
  positive: "var(--color-positive)",
  caution: "var(--color-accent-yellow)",
  danger: "var(--color-negative)",
  neutral: "var(--color-accent)",
};

interface Props {
  income: number;
  expense: number;
}

export default function MascotCard({ income, expense }: Props) {
  const { t } = useTranslation();
  const status = getMascotStatus(income, expense);
  const color = TONE_COLOR[status.tone];
  const pct = Math.round(status.ratio * 100);
  const base = `home.mascot.${status.state}`;

  return (
    <div className="glass relative overflow-hidden rounded-3xl px-4 py-4 flex items-center gap-3">
      {/* soft mood wash, pooled toward the mascot */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(130% 140% at 86% 50%, color-mix(in srgb, ${color} 14%, transparent), transparent 62%)`,
        }}
      />

      {/* floating, background-less mascot — glow + soft shadow, no box */}
      <div className="relative z-10 flex-shrink-0 w-24 h-24 flex items-end justify-center">
        <span className="mascot-glow" style={{ background: color }} aria-hidden="true" />
        <img
          src={status.src}
          alt={t(`${base}.alt`)}
          className="mascot-float relative z-10 h-24 w-auto max-w-none object-contain"
        />
        <span className="mascot-shadow" aria-hidden="true" />
      </div>

      {/* status + progress */}
      <div className="relative z-10 flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground leading-tight">
          {t(`${base}.title`)}
        </p>
        <p className="text-xs text-muted mt-0.5">{t(`${base}.body`)}</p>
        {income > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-border/60 overflow-hidden">
              <div
                data-testid="mascot-bar-fill"
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, color-mix(in srgb, ${color} 65%, transparent), ${color})`,
                }}
              />
            </div>
            <span
              data-testid="mascot-percent"
              className="text-[11px] font-bold tabular-nums"
              style={{ color }}
            >
              {toPersianDigits(String(pct))}٪
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
