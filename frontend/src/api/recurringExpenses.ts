import { apiClient } from "./client";
import type {
  RecurringExpenseOut,
  DueRecurringOut,
  CreateRecurringBody,
  UpdateRecurringBody,
  ConfirmRecurringBody,
  TransactionOut,
} from "./types";

/** List the caller's recurring templates. */
export function listRecurring(): Promise<RecurringExpenseOut[]> {
  return apiClient<RecurringExpenseOut[]>("/recurring-expenses");
}

/** List templates whose cycle is due (next_due_on <= today). */
export function listDueRecurring(): Promise<DueRecurringOut[]> {
  return apiClient<DueRecurringOut[]>("/recurring-expenses/due");
}

/** Create a new template. */
export function createRecurring(
  body: CreateRecurringBody,
): Promise<RecurringExpenseOut> {
  return apiClient<RecurringExpenseOut>("/recurring-expenses", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Update a template by id. */
export function updateRecurring(
  id: number,
  body: UpdateRecurringBody,
): Promise<RecurringExpenseOut> {
  return apiClient<RecurringExpenseOut>(`/recurring-expenses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/** Delete a template by id. The backend returns 204 (no body). */
export function deleteRecurring(id: number): Promise<void> {
  return apiClient<void>(`/recurring-expenses/${id}`, { method: "DELETE" });
}

/** Confirm a due cycle: creates a transaction and advances the pointer. */
export function confirmRecurring(
  id: number,
  body: ConfirmRecurringBody,
): Promise<TransactionOut> {
  return apiClient<TransactionOut>(`/recurring-expenses/${id}/confirm`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Skip a due cycle: advances the pointer without creating a transaction. */
export function skipRecurring(id: number): Promise<RecurringExpenseOut> {
  return apiClient<RecurringExpenseOut>(`/recurring-expenses/${id}/skip`, {
    method: "POST",
  });
}
