import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCategories } from "./useCategories";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../api/categories";
import type { CategoryOut, CategoryKind } from "../../api/types";

// Preset color keys the user can pick from
const COLOR_KEYS = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "gray",
];

// Preset image/icon keys
const IMAGE_KEYS = [
  "food",
  "transport",
  "health",
  "shopping",
  "home",
  "education",
  "entertainment",
  "work",
  "other",
];

const COLOR_MAP: Record<string, string> = {
  red: "#EF4444",
  orange: "#F97316",
  yellow: "#EAB308",
  green: "#22C55E",
  blue: "#3B82F6",
  purple: "#A855F7",
  pink: "#EC4899",
  gray: "#6B7280",
};

interface CategoryFormState {
  name: string;
  image_key: string;
  color_key: string;
  kind: CategoryKind;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  image_key: "other",
  color_key: "blue",
  kind: "expense",
};

export default function ManageCategories() {
  const { t } = useTranslation();
  const { categories, loading, error, reload } = useCategories();

  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Split into user-owned vs system categories
  const userCategories = categories.filter((c) => c.user_id !== null);
  const systemCategories = categories.filter((c) => c.user_id === null);

  function openAddForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
    setShowForm(true);
  }

  function openEditForm(cat: CategoryOut) {
    setForm({
      name: cat.name,
      image_key: cat.image_key,
      color_key: cat.color_key,
      kind: cat.kind,
    });
    setEditingId(cat.id);
    setFormError(null);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setFormError(t("settings.categories.name_required"));
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingId !== null) {
        await updateCategory(editingId, form);
      } else {
        await createCategory(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      reload();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : t("settings.categories.error_save"),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(t("settings.categories.confirm_delete"))) return;
    try {
      await deleteCategory(id);
      reload();
    } catch {
      // non-blocking — could show a toast in future
    }
  }

  return (
    <div className="flex flex-col gap-4" data-testid="manage-categories">
      {/* Add button */}
      {!showForm && (
        <button
          className="aurora glow self-start px-4 py-2 rounded-xl text-white text-sm font-medium"
          onClick={openAddForm}
          data-testid="add-category-btn"
        >
          {t("settings.categories.add")}
        </button>
      )}

      {/* Form */}
      {showForm && (
        <div
          className="glass flex flex-col gap-3 rounded-3xl p-4"
          data-testid="category-form"
        >
          <h3 className="font-semibold text-foreground">
            {editingId !== null
              ? t("settings.categories.edit_title")
              : t("settings.categories.add_title")}
          </h3>

          {/* Name */}
          <div className="flex flex-col gap-1">
            <label className="text-sm text-muted">
              {t("settings.categories.name_label")}
            </label>
            <input
              className="border border-border rounded-xl px-3 py-2 bg-background/60 text-foreground text-sm"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              data-testid="category-name-input"
              placeholder={t("settings.categories.name_placeholder")}
              dir="rtl"
            />
          </div>

          {/* Kind */}
          <div className="flex gap-2">
            {(["expense", "income"] as CategoryKind[]).map((k) => (
              <button
                key={k}
                onClick={() => setForm((f) => ({ ...f, kind: k }))}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border ${
                  form.kind === k
                    ? "aurora text-white border-transparent"
                    : "bg-background/60 text-muted border-border"
                }`}
                data-testid={`category-kind-${k}`}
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
                  onClick={() => setForm((f) => ({ ...f, color_key: ck }))}
                  className={`w-7 h-7 rounded-full border-2 ${
                    form.color_key === ck
                      ? "border-foreground"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: COLOR_MAP[ck] ?? "#6B7280" }}
                  data-testid={`color-${ck}`}
                  title={ck}
                />
              ))}
            </div>
          </div>

          {/* Image key */}
          <div className="flex flex-col gap-1">
            <label className="text-sm text-muted">
              {t("settings.categories.image_label")}
            </label>
            <select
              className="border border-border rounded-xl px-3 py-2 bg-background/60 text-foreground text-sm"
              value={form.image_key}
              onChange={(e) =>
                setForm((f) => ({ ...f, image_key: e.target.value }))
              }
              data-testid="category-image-select"
            >
              {IMAGE_KEYS.map((ik) => (
                <option key={ik} value={ik}>
                  {t(`settings.categories.image_${ik}`)}
                </option>
              ))}
            </select>
          </div>

          {formError && (
            <p
              className="text-negative text-sm"
              data-testid="category-form-error"
            >
              {formError}
            </p>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="aurora glow flex-1 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50"
              data-testid="category-save-btn"
            >
              {saving
                ? t("settings.categories.saving")
                : t("settings.categories.save")}
            </button>
            <button
              onClick={cancelForm}
              className="flex-1 py-2 rounded-xl border border-border text-sm text-muted"
              data-testid="category-cancel-btn"
            >
              {t("settings.categories.cancel")}
            </button>
          </div>
        </div>
      )}

      {/* Loading / error */}
      {loading && (
        <p className="text-muted text-sm">{t("settings.categories.loading")}</p>
      )}
      {error && <p className="text-negative text-sm">{error}</p>}

      {/* User categories */}
      {userCategories.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">
            {t("settings.categories.my_categories")}
          </h4>
          {userCategories.map((cat) => (
            <CategoryRow
              key={cat.id}
              cat={cat}
              onEdit={() => openEditForm(cat)}
              onDelete={() => handleDelete(cat.id)}
            />
          ))}
        </div>
      )}

      {/* System categories (read-only) */}
      {systemCategories.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">
            {t("settings.categories.system_categories")}
          </h4>
          {systemCategories.map((cat) => (
            <CategoryRow key={cat.id} cat={cat} readOnly />
          ))}
        </div>
      )}
    </div>
  );
}

interface CategoryRowProps {
  cat: CategoryOut;
  readOnly?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

function CategoryRow({ cat, readOnly, onEdit, onDelete }: CategoryRowProps) {
  const { t } = useTranslation();
  const bgColor = COLOR_MAP[cat.color_key] ?? "#6B7280";

  return (
    <div
      className="glass flex items-center gap-3 rounded-xl px-3 py-2"
      data-testid={`category-row-${cat.id}`}
    >
      <span
        className="w-4 h-4 rounded-full flex-shrink-0"
        style={{ backgroundColor: bgColor }}
      />
      <span className="flex-1 text-sm text-foreground">{cat.name}</span>
      <span className="text-xs text-muted px-2 py-0.5 rounded-full border border-border">
        {cat.kind === "expense"
          ? t("settings.categories.expense")
          : t("settings.categories.income")}
      </span>
      {readOnly && (
        <span className="text-xs text-muted opacity-60">
          {t("settings.categories.system_badge")}
        </span>
      )}
      {!readOnly && (
        <>
          <button
            onClick={onEdit}
            className="text-xs text-accent"
            data-testid={`edit-category-${cat.id}`}
          >
            {t("settings.categories.edit")}
          </button>
          <button
            onClick={onDelete}
            className="text-xs text-negative"
            data-testid={`delete-category-${cat.id}`}
          >
            {t("settings.categories.delete")}
          </button>
        </>
      )}
    </div>
  );
}
