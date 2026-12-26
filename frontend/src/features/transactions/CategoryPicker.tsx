import type { CategoryOut, CategoryKind } from "../../api/types";

/** Map image_key to a simple emoji placeholder. */
const IMAGE_KEY_EMOJI: Record<string, string> = {
  food: "🍔",
  salary: "💰",
  transport: "🚌",
  health: "💊",
  entertainment: "🎮",
  shopping: "🛍️",
  home: "🏠",
  education: "📚",
  gift: "🎁",
  travel: "✈️",
  sport: "⚽",
  beauty: "💄",
  tech: "💻",
  investment: "📈",
  other: "📌",
};

/** Map color_key to a Tailwind background color class. */
const COLOR_KEY_CLASS: Record<string, string> = {
  green: "bg-green-100 text-green-700",
  blue: "bg-blue-100 text-blue-700",
  red: "bg-red-100 text-red-700",
  yellow: "bg-yellow-100 text-yellow-700",
  purple: "bg-purple-100 text-purple-700",
  orange: "bg-orange-100 text-orange-700",
  pink: "bg-pink-100 text-pink-700",
  teal: "bg-teal-100 text-teal-700",
  gray: "bg-gray-100 text-gray-700",
};

interface CategoryPickerProps {
  categories: CategoryOut[];
  kind: CategoryKind;
  selectedId: number | null;
  onSelect: (categoryId: number) => void;
}

export default function CategoryPicker({
  categories,
  kind,
  selectedId,
  onSelect,
}: CategoryPickerProps) {
  const filtered = categories.filter((c) => c.kind === kind);

  if (filtered.length === 0) {
    return (
      <p className="text-muted text-sm text-center py-4">
        دسته‌بندی موجود نیست
      </p>
    );
  }

  return (
    <div
      className="grid grid-cols-4 gap-3"
      role="listbox"
      aria-label="انتخاب دسته‌بندی"
    >
      {filtered.map((cat) => {
        const emoji = IMAGE_KEY_EMOJI[cat.image_key] ?? "📌";
        const colorClass =
          COLOR_KEY_CLASS[cat.color_key] ?? "bg-gray-100 text-gray-700";
        const isSelected = cat.id === selectedId;

        return (
          <button
            key={cat.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            data-testid={`category-${cat.id}`}
            onClick={() => onSelect(cat.id)}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-3xl transition-all ${
              isSelected
                ? "ring-2 ring-accent shadow-md scale-105"
                : "hover:scale-105 active:scale-95"
            }`}
          >
            <span
              className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colorClass} shadow-sm`}
            >
              {emoji}
            </span>
            <span className="text-xs text-foreground font-medium text-center leading-tight">
              {cat.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
