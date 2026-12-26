import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";

interface Props {
  onAdd: () => void;
}

export default function QuickActions({ onAdd }: Props) {
  const { t } = useTranslation();

  return (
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
  );
}
