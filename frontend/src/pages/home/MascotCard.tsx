import mascotOnTrack from "../../assets/mascot/mascot-on-track.png";
import mascotSaving from "../../assets/mascot/mascot-saving.png";
import mascotOverspent from "../../assets/mascot/mascot-overspent.png";
import mascotEmptyWallet from "../../assets/mascot/mascot-empty-wallet.png";

interface MascotStatus {
  src: string;
  alt: string;
  title: string;
  body: string;
  ratio: number;
}

function getMascotStatus(income: number, expense: number): MascotStatus {
  const ratio = income > 0 ? Math.min(expense / income, 1) : expense > 0 ? 1 : 0;

  if (income === 0 && expense === 0)
    return { src: mascotOnTrack, alt: "داینو آرام", title: "ماه تازه‌ای شروع شد!", body: "اولین تراکنش ماهت رو ثبت کن.", ratio: 0 };
  if (expense >= income && income > 0)
    return { src: mascotEmptyWallet, alt: "داینو کیف پول خالی", title: "بودجه ماه تموم شد!", body: "وقت مرور هزینه‌هاست.", ratio: 1 };
  if (ratio > 0.8)
    return { src: mascotOverspent, alt: "داینو نگران", title: "مراقب باش 🧾", body: "هزینه‌ها داره زیاد می‌شه.", ratio };
  if (ratio > 0.5)
    return { src: mascotSaving, alt: "داینو در حال پس‌انداز", title: "داری خوب مدیریت می‌کنی", body: "نیمی از بودجه مصرف شده.", ratio };
  return { src: mascotOnTrack, alt: "داینو روی ریل", title: "روی ریلی! 🎯", body: "عالی پیش می‌ری این ماه.", ratio };
}

const barColor = (ratio: number) =>
  ratio > 0.8 ? "var(--color-negative)" : ratio > 0.5 ? "var(--color-accent-yellow)" : "var(--color-positive)";

interface Props {
  income: number;
  expense: number;
}

export default function MascotCard({ income, expense }: Props) {
  const status = getMascotStatus(income, expense);

  return (
    <div className="glass rounded-3xl p-4 flex items-center gap-4">
      <div className="relative w-16 h-16 flex-shrink-0 rounded-full overflow-hidden bg-background">
        <img
          src={status.src}
          alt={status.alt}
          className="absolute inset-0  w-auto object-cover rounded-full" 
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground leading-tight">{status.title}</p>
        <p className="text-xs text-muted mt-0.5">{status.body}</p>
        {income > 0 && (
          <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.round(status.ratio * 100)}%`, background: barColor(status.ratio) }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
