// Re-export CurrencyCode from the currency utility so callers can import it
// from one place (api/types) or directly from lib/currency — both work.
export type { CurrencyCode } from "../lib/currency";

// ─── Auth ──────────────────────────────────────────────────────────────────

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface RegisterBody {
  password: string;
  email?: string;
  phone?: string;
  display_name?: string;
}

export interface LoginBody {
  identifier: string;
  password: string;
}

export interface RefreshBody {
  refresh_token: string;
}

export interface OtpRequestBody {
  phone: string;
}

export interface OtpVerifyBody {
  phone: string;
  code: string;
}

export interface OtpRequestResponse {
  detail: string;
}

// ─── Profile ───────────────────────────────────────────────────────────────

export type Theme = "light" | "dark" | "system";

export interface UserOut {
  id: number;
  email: string | null;
  phone: string | null;
  display_name: string | null;
  currency: import("../lib/currency").CurrencyCode;
  theme: Theme;
  monthly_income: number | null;
  onboarding_completed: boolean;
}

export interface PatchMeBody {
  display_name?: string;
  currency?: import("../lib/currency").CurrencyCode;
  theme?: Theme;
}

// ─── Categories ────────────────────────────────────────────────────────────

export type CategoryKind = "income" | "expense";

export interface CategoryOut {
  id: number;
  user_id: number | null;
  name: string;
  image_key: string;
  color_key: string;
  kind: CategoryKind;
}

export interface CreateCategoryBody {
  name: string;
  image_key: string;
  color_key: string;
  kind: CategoryKind;
}

export interface UpdateCategoryBody {
  name?: string;
  image_key?: string;
  color_key?: string;
  kind?: CategoryKind;
}

// ─── Onboarding ────────────────────────────────────────────────────────────

export interface OnboardingBody {
  monthly_income: number | null;
  catalog_ids: number[];
  custom_categories: CreateCategoryBody[];
}

export interface IncomeSyncBody {
  month_key: string;
  occurred_on: string;
}

// ─── Transactions ──────────────────────────────────────────────────────────

export interface TransactionOut {
  id: number;
  user_id: number;
  type: CategoryKind;
  amount: number; // positive integer (minor units)
  category_id: number | null;
  occurred_on: string; // ISO date string YYYY-MM-DD
  note: string | null;
  recurring_expense_id?: number | null;
  created_at: string; // ISO datetime string
}

export interface CreateTransactionBody {
  type: CategoryKind;
  amount: number;
  occurred_on: string;
  category_id?: number | null;
  note?: string;
}

export interface UpdateTransactionBody {
  type?: CategoryKind;
  amount?: number;
  occurred_on?: string;
  category_id?: number | null;
  note?: string;
}

export interface ListTransactionsQuery {
  from?: string;
  to?: string;
  category_id?: number;
  type?: CategoryKind;
  limit?: number;
  offset?: number;
}

export interface ListTransactionsResponse {
  items: TransactionOut[];
  total: number;
}

// ─── Recurring expenses ──────────────────────────────────────────────────────

export interface RecurringExpenseOut {
  id: number;
  user_id: number;
  name: string;
  type: CategoryKind;
  amount: number; // minor units
  category_id: number | null;
  frequency: string; // "monthly" for now
  day_of_month: number; // 1–31
  next_due_on: string; // ISO date YYYY-MM-DD
  active: boolean;
  created_at: string;
}

/** A template whose cycle is due; `due_on` mirrors `next_due_on`. */
export interface DueRecurringOut extends RecurringExpenseOut {
  due_on: string;
}

export interface CreateRecurringBody {
  name: string;
  type?: CategoryKind;
  amount: number;
  category_id?: number | null;
  day_of_month: number;
  next_due_on?: string;
}

export interface UpdateRecurringBody {
  name?: string;
  type?: CategoryKind;
  amount?: number;
  category_id?: number | null;
  day_of_month?: number;
  next_due_on?: string;
  active?: boolean;
}

/** Overrides applied when confirming a due cycle; all default to the template. */
export interface ConfirmRecurringBody {
  amount?: number;
  category_id?: number | null;
  occurred_on?: string;
  note?: string;
}

// ─── Summary ───────────────────────────────────────────────────────────────

export interface SummaryByCategory {
  category_id: number | null;
  name: string;
  image_key: string;
  color_key: string;
  amount: number;
}

export interface SummaryByDay {
  day: string; // YYYY-MM-DD
  income: number;
  expense: number;
}

export interface SummaryOut {
  income: number;
  expense: number;
  net: number;
  by_category: SummaryByCategory[];
  by_day: SummaryByDay[];
}
