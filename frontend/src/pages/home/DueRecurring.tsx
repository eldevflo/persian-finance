import { useState } from "react";
import { useTranslation } from "react-i18next";
import { skipRecurring } from "../../api/recurringExpenses";
import type { DueRecurringOut } from "../../api/types";
import DueRecurringItem from "./DueRecurringItem";

interface Props {
  due: DueRecurringOut[];
  money: (minor: number) => string;
  /** Called after a skip advances the pointer, so the parent can reload. */
  onChanged: () => void;
}

/**
 * "Due now" section: lists recurring templates whose cycle is due. Confirming
 * opens the pre-filled add sheet (via a global event the AppShell handles);
 * skipping advances the template without logging anything. Renders nothing when
 * there is nothing due.
 */
export default function DueRecurring({ due, money, onChanged }: Props) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<number | null>(null);

  if (due.length === 0) return null;

  function handleConfirm(item: DueRecurringOut) {
    window.dispatchEvent(
      new CustomEvent("open-confirm-recurring", { detail: item }),
    );
  }

  async function handleSkip(item: DueRecurringOut) {
    setBusyId(item.id);
    try {
      await skipRecurring(item.id);
      onChanged();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-foreground px-1">
        {t("recurring.due_title")}
      </h2>
      <div className="flex flex-col gap-2">
        {due.map((item) => (
          <DueRecurringItem
            key={item.id}
            item={item}
            money={money}
            onConfirm={handleConfirm}
            onSkip={handleSkip}
            busy={busyId === item.id}
          />
        ))}
      </div>
    </section>
  );
}
