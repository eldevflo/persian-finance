import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { listCategoryCatalog } from "../../api/categories";
import { postOnboarding } from "../../api/onboarding";
import { toMinor, CURRENCIES } from "../../lib/currency";
import type { CategoryOut, CategoryKind, CreateCategoryBody } from "../../api/types";
import { Input } from "../../components/Input";
import { Combobox } from "../../components/Combobox";
import { COLOR_KEYS, IMAGE_KEYS, COLOR_MAP } from "../categories/presets";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizePersian(s: string): string {
  return s.replace(/[۰-۹]/g, (ch) =>
    String(ch.charCodeAt(0) - "۰".charCodeAt(0)),
  );
}

// ─── Custom-category form state ───────────────────────────────────────────────

interface CustomFormState {
  name: string;
  image_key: string;
  color_key: string;
  kind: CategoryKind;
}

const EMPTY_CUSTOM: CustomFormState = {
  name: "",
  image_key: "other",
  color_key: "blue",
  kind: "expense",
};

// ─── Component ────────────────────────────────────────────────────────────────

type Step = 1 | 2;

export default function OnboardingWizard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  // ── Step state ──────────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>(1);

  // ── Step 1: income ──────────────────────────────────────────────────────────
  const [incomeStr, setIncomeStr] = useState("");
  // minor-unit income; null means skipped / blank
  const [incomeMinor, setIncomeMinor] = useState<number | null>(null);

  // ── Step 2: catalog ─────────────────────────────────────────────────────────
  const [catalog, setCatalog] = useState<CategoryOut[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // ── Step 2: custom categories ───────────────────────────────────────────────
  const [customCategories, setCustomCategories] = useState<CreateCategoryBody[]>([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customForm, setCustomForm] = useState<CustomFormState>(EMPTY_CUSTOM);
  const [customFormError, setCustomFormError] = useState<string | null>(null);

  // ── Finish state ─────────────────────────────────────────────────────────────
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  // Fetch catalog when entering step 2
  useEffect(() => {
    if (step !== 2) return;
    setCatalogLoading(true);
    listCategoryCatalog()
      .then((items) => {
        setCatalog(items);
        // Pre-select all catalog entries
        setSelectedIds(new Set(items.map((c) => c.id)));
      })
      .catch(() => {
        // non-blocking — empty catalog is fine
      })
      .finally(() => setCatalogLoading(false));
  }, [step]);

  // ── Step 1 actions ───────────────────────────────────────────────────────────

  function handleSkip() {
    setIncomeMinor(null);
    setStep(2);
  }

  function handleNext() {
    const normalized = normalizePersian(incomeStr.trim());
    const parsed = parseFloat(normalized);
    if (normalized !== "" && !isNaN(parsed) && parsed > 0 && user?.currency) {
      let minor: number | null = null;
      try {
        const result = toMinor(normalized, user.currency);
        minor = Number.isFinite(result) ? result : null;
      } catch {
        minor = null;
      }
      setIncomeMinor(minor);
    } else {
      setIncomeMinor(null);
    }
    setStep(2);
  }

  // ── Step 2 actions ───────────────────────────────────────────────────────────

  function toggleCatalogItem(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleAddCustom() {
    if (!customForm.name.trim()) {
      setCustomFormError(t("settings.categories.name_required"));
      return;
    }
    setCustomCategories((prev) => [
      ...prev,
      {
        name: customForm.name.trim(),
        image_key: customForm.image_key,
        color_key: customForm.color_key,
        kind: customForm.kind,
      },
    ]);
    setCustomForm(EMPTY_CUSTOM);
    setCustomFormError(null);
    setShowCustomForm(false);
  }

  function cancelCustomForm() {
    setCustomForm(EMPTY_CUSTOM);
    setCustomFormError(null);
    setShowCustomForm(false);
  }

  async function handleFinish() {
    setFinishing(true);
    setFinishError(null);
    try {
      await postOnboarding({
        monthly_income: incomeMinor,
        catalog_ids: Array.from(selectedIds),
        custom_categories: customCategories,
      });
      await refreshUser();
      navigate("/");
    } catch (err: unknown) {
      setFinishError(
        err instanceof Error ? err.message : t("onboarding.error_generic"),
      );
    } finally {
      setFinishing(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen bg-background flex items-center justify-center px-4 overflow-hidden"
      data-testid="onboarding-wizard"
    >
      <div className="app-glow" aria-hidden="true" />

      {/* ── Step 1 ── */}
      {step === 1 && (
        <div
          className="glass relative z-10 w-full max-w-sm rounded-3xl p-8 flex flex-col gap-6"
          data-testid="step-1"
        >
          {/* Logo */}
          <div className="flex flex-col items-center gap-2">
            <div className="aurora glow h-14 w-14 rounded-3xl" aria-hidden="true" />
            <span className="text-lg font-bold text-foreground">دخل و خرج</span>
          </div>

          {/* Title */}
          <h1 className="text-xl font-bold text-foreground text-center">
            {t("onboarding.step1.title")}
          </h1>

          {/* Income amount input */}
          <div className="flex flex-col gap-2">
            <label htmlFor="income-input" className="text-sm text-muted">
              {t("onboarding.step1.income_label")}
            </label>
            <div className="relative">
              <input
                id="income-input"
                data-testid="income-input"
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={incomeStr}
                onChange={(e) => setIncomeStr(e.target.value)}
                placeholder={t("onboarding.step1.income_placeholder")}
                className="text-2xl font-bold text-foreground bg-card border border-border rounded-3xl ps-20 pe-4 py-3 outline-none focus:ring-2 focus:ring-accent placeholder:text-muted/40 text-center w-full"
                autoComplete="off"
              />
              <span
                data-testid="income-currency"
                className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-sm font-medium text-muted"
              >
                {CURRENCIES[user?.currency ?? "IRR"].label}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              data-testid="skip-btn"
              onClick={handleSkip}
              className="flex-1 py-3 rounded-3xl border border-border text-sm text-muted font-medium hover:bg-muted/10 transition"
            >
              {t("onboarding.step1.skip")}
            </button>
            <button
              type="button"
              data-testid="next-btn"
              onClick={handleNext}
              className="flex-1 py-3 rounded-3xl aurora glow text-white text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition"
            >
              {t("onboarding.step1.next")}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 2 ── */}
      {step === 2 && (
        <div
          className="glass relative z-10 w-full max-w-sm rounded-3xl p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto"
          data-testid="step-2"
        >
          {/* Title */}
          <h1 className="text-xl font-bold text-foreground text-center">
            {t("onboarding.step2.title")}
          </h1>
          <p className="text-sm text-muted text-center -mt-4">
            {t("onboarding.step2.heading")}
          </p>

          {/* Catalog toggle grid */}
          {catalogLoading ? (
            <div className="flex justify-center py-4">
              <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2" data-testid="catalog-grid">
              {catalog.map((cat) => {
                const selected = selectedIds.has(cat.id);
                const bg = COLOR_MAP[cat.color_key] ?? "#6B7280";
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`catalog-item-${cat.id}`}
                    aria-pressed={selected}
                    onClick={() => toggleCatalogItem(cat.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-medium transition-all border-2 ${
                      selected
                        ? "border-accent bg-accent/10 text-foreground"
                        : "border-transparent bg-background/60 text-muted"
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full"
                      style={{ backgroundColor: bg }}
                      aria-hidden="true"
                    />
                    <span className="text-center leading-tight">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Custom categories already added */}
          {customCategories.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted">
                {t("onboarding.step2.custom_added")}
              </h3>
              {customCategories.map((cc, i) => {
                const bg = COLOR_MAP[cc.color_key] ?? "#6B7280";
                return (
                  <div
                    key={i}
                    className="glass flex items-center gap-3 rounded-xl px-3 py-2"
                  >
                    <span
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: bg }}
                    />
                    <span className="flex-1 text-sm text-foreground">{cc.name}</span>
                    <button
                      type="button"
                      className="text-xs text-negative"
                      onClick={() =>
                        setCustomCategories((prev) => prev.filter((_, j) => j !== i))
                      }
                    >
                      {t("settings.categories.delete")}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add custom category form */}
          {showCustomForm ? (
            <div className="glass flex flex-col gap-3 rounded-3xl p-4">
              <h3 className="font-semibold text-foreground text-sm">
                {t("onboarding.step2.add_custom_title")}
              </h3>

              {/* Name */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-muted">
                  {t("settings.categories.name_label")}
                </label>
                <Input
                  className="text-sm"
                  value={customForm.name}
                  onChange={(e) =>
                    setCustomForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder={t("settings.categories.name_placeholder")}
                  dir="rtl"
                />
              </div>

              {/* Kind toggle */}
              <div className="flex gap-2">
                {(["expense", "income"] as CategoryKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCustomForm((f) => ({ ...f, kind: k }))}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium border ${
                      customForm.kind === k
                        ? "aurora text-white border-transparent"
                        : "bg-background/60 text-muted border-border"
                    }`}
                  >
                    {k === "expense"
                      ? t("settings.categories.expense")
                      : t("settings.categories.income")}
                  </button>
                ))}
              </div>

              {/* Color picker */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-muted">
                  {t("settings.categories.color_label")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_KEYS.map((ck) => (
                    <button
                      key={ck}
                      type="button"
                      onClick={() =>
                        setCustomForm((f) => ({ ...f, color_key: ck }))
                      }
                      className={`w-7 h-7 rounded-full border-2 ${
                        customForm.color_key === ck
                          ? "border-foreground"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: COLOR_MAP[ck] ?? "#6B7280" }}
                      title={ck}
                    />
                  ))}
                </div>
              </div>

              {/* Image/icon picker */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-muted">
                  {t("settings.categories.image_label")}
                </label>
                <Combobox
                  value={customForm.image_key}
                  onChange={(v) =>
                    setCustomForm((f) => ({ ...f, image_key: v }))
                  }
                  strict
                  options={IMAGE_KEYS.map((ik) => ({
                    value: ik,
                    label: t(`settings.categories.image_${ik}`),
                  }))}
                />
              </div>

              {customFormError && (
                <p className="text-negative text-sm">{customFormError}</p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddCustom}
                  className="aurora glow flex-1 py-2 rounded-xl text-white text-sm font-semibold"
                >
                  {t("settings.categories.save")}
                </button>
                <button
                  type="button"
                  onClick={cancelCustomForm}
                  className="flex-1 py-2 rounded-xl border border-border text-sm text-muted"
                >
                  {t("settings.categories.cancel")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="add-custom-btn"
              onClick={() => setShowCustomForm(true)}
              className="self-start text-sm text-accent hover:underline font-medium"
            >
              {t("onboarding.step2.add_custom")}
            </button>
          )}

          {/* Error */}
          {finishError && (
            <p className="text-negative text-sm text-center" role="alert">
              {finishError}
            </p>
          )}

          {/* Back / Finish */}
          <div className="flex gap-3">
            <button
              type="button"
              data-testid="back-btn"
              onClick={() => setStep(1)}
              className="flex-1 py-3 rounded-3xl border border-border text-sm text-muted font-medium hover:bg-muted/10 transition"
            >
              {t("onboarding.step2.back")}
            </button>
            <button
              type="button"
              data-testid="finish-btn"
              disabled={finishing}
              onClick={handleFinish}
              className="flex-1 py-3 rounded-3xl aurora glow text-white text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition disabled:opacity-50"
            >
              {finishing ? t("onboarding.step2.finishing") : t("onboarding.step2.finish")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
