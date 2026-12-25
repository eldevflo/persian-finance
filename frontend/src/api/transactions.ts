import { apiClient } from "./client";
import type {
  TransactionOut,
  CreateTransactionBody,
  UpdateTransactionBody,
  ListTransactionsQuery,
  ListTransactionsResponse,
} from "./types";

/** Build a URL query string from an object, omitting undefined values. */
function toQueryString(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null
  ) as [string, string | number][];
  if (entries.length === 0) return "";
  return "?" + entries.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
}

/** Create a new transaction. */
export function createTransaction(body: CreateTransactionBody): Promise<TransactionOut> {
  return apiClient<TransactionOut>("/transactions", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** List transactions with optional filters and pagination. */
export function listTransactions(
  query: ListTransactionsQuery = {}
): Promise<ListTransactionsResponse> {
  const qs = toQueryString(query as Record<string, string | number | undefined>);
  return apiClient<ListTransactionsResponse>(`/transactions${qs}`);
}

/** Update an existing transaction by id. */
export function updateTransaction(
  id: string,
  body: UpdateTransactionBody
): Promise<TransactionOut> {
  return apiClient<TransactionOut>(`/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/** Delete a transaction by id. The backend returns 204 (no body). */
export function deleteTransaction(id: string): Promise<void> {
  return apiClient<void>(`/transactions/${id}`, {
    method: "DELETE",
  });
}
