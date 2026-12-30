import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { X, Plus, Pencil, Trash2 } from "lucide-react";
import {
  createRecurring,
  updateRecurring,
  deleteRecurring,
} from "../../api/recurringExpenses";
import { getMotionPreset, prefersReducedMotion } from "../../motion/presets";
import type { RecurringExpenseOut, CreateRecurringBody } from "../../api/types";
import RecurringForm from "./RecurringForm";

interface Props {
  open: boolean;
  onClose: () => void;
  templates: RecurringExpenseOut[];
  money: (minor: number) => string;
  onChanged: () => void;
}

// "new" = create form; an object = edit that template; null = list view.
type Editing = RecurringExpenseOut | "new" | null;

export default function RecurringManagerSheet({ open, onClose, templates, money, onChanged }: Props) {
  const { t } = useTranslation();
  const reduced = prefersReducedMotion();
  const preset = getMotionPreset("sheetPresent", reduced);
  const [editing, setEditing] = useState<Editing>(null);
  const [saving, setSaving] = useState(false);

  function close() {
    setEditing(null);
    onClose();
  }

  async function handleSubmit(body: CreateRecurringBody) {
    setSaving(true);
    try {
      if (editing && editing !== "new") await updateRecurring(editing.id, body);
      else await createRecurring(body);
      setEditing(null);
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    await deleteRecurring(id);
    onChanged();
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t("recurring.manage")}
            dir="rtl"
            lang="fa"
            initial={preset.initial}
            animate={preset.animate}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={preset.transition}
            className="fixed bottom-0 inset-x-0 z-50 bg-card rounded-t-3xl shadow-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted/40" />
            </div>
            <div className="px-5 pb-10 pt-2 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">
                  {editing ? t("recurring.form_title") : t("recurring.manage")}
                </h2>
                <button
                  type="button"
                  onClick={close}
                  aria-label={t("addTransaction.close")}
                  className="w-11 h-11 flex items-center justify-center rounded-full bg-muted/20 hover:bg-muted/40 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {editing ? (
                <RecurringForm
                  initial={editing === "new" ? null : editing}
                  saving={saving}
                  onSubmit={handleSubmit}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <>
                  {templates.length === 0 && (
                    <p className="text-sm text-muted text-center py-4">{t("recurring.empty")}</p>
                  )}
                  {templates.map((tpl) => (
                    <div key={tpl.id} className="glass rounded-3xl p-3 flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate">{tpl.name}</p>
                        <p className="text-xs text-muted">
                          {money(tpl.amount)} · {t("recurring.day_short", { day: tpl.day_of_month })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditing(tpl)}
                        aria-label={t("recurring.edit")}
                        className="w-10 h-10 flex items-center justify-center rounded-full bg-muted/20 hover:bg-muted/40 transition"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tpl.id)}
                        aria-label={t("recurring.delete")}
                        className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100 text-red-700 hover:bg-red-200 transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setEditing("new")}
                    className="w-full py-3 rounded-3xl font-bold text-white aurora glow flex items-center justify-center gap-2"
                  >
                    <Plus className="h-5 w-5" />
                    {t("recurring.add_new")}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
