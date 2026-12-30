import { useTranslation } from "react-i18next";
import { Plus, Repeat } from "lucide-react";

interface Props {
  onAdd: () => void;
  onManageRecurring: () => void;
}

export default function QuickActions({ onAdd, onManageRecurring }: Props) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onAdd}
          className="glass rounded-3xl py-3 flex items-center justify-center gap-2 text-foreground font-semibold active:scale-[0.98] transition"
        >
          <Plus className="h-5 w-5 text-negative" />
          {t("home.expense")}
        </button>
        <button
          type="button"
          onClick={onAdd}
          className="glass rounded-3xl py-3 flex items-center justify-center gap-2 text-foreground font-semibold active:scale-[0.98] transition"
        >
          <Plus className="h-5 w-5 text-positive" />
          {t("home.income")}
        </button>
      </div>
      <button
        type="button"
        onClick={onManageRecurring}
        className="glass rounded-3xl py-3 flex items-center justify-center gap-2 text-foreground font-semibold active:scale-[0.98] transition"
      >
        <Repeat className="h-5 w-5 text-accent" />
        {t("recurring.manage")}
      </button>
    </div>
  );
}
