/**
 * Maps a category `image_key` to a display emoji.
 *
 * Keys must stay in sync with the backend seed (`backend/app/seed.py`
 * DEFAULT_CATEGORIES) — those descriptive keys (e.g. "fork_and_knife") are what
 * the API actually returns. Shorter legacy/user keys (e.g. "food") are kept too
 * so user-created categories and older data still render a real icon.
 */
export const CATEGORY_EMOJI: Record<string, string> = {
  // ── Backend seed keys ──
  cart_groceries: "🛒",
  fork_and_knife: "🍴",
  bus_and_metro: "🚌",
  house_key: "🏠",
  lightning_bolt: "⚡",
  shopping_bag: "🛍️",
  stethoscope: "🩺",
  popcorn_movie: "🍿",
  money_briefcase: "💼",
  gift_box: "🎁",
  question_mark: "❓",

  // ── Short / user-preset keys ──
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
  work: "💼",
  other: "📌",
};

/** Fallback used when an image_key is unknown. */
export const FALLBACK_CATEGORY_EMOJI = "📌";

/** Resolve a category image_key to an emoji, falling back to a pin. */
export function categoryEmoji(imageKey: string | null | undefined): string {
  if (!imageKey) return FALLBACK_CATEGORY_EMOJI;
  return CATEGORY_EMOJI[imageKey] ?? FALLBACK_CATEGORY_EMOJI;
}
