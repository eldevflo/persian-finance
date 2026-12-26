import { apiClient } from "./client";
import type { CategoryOut, CreateCategoryBody, UpdateCategoryBody } from "./types";

/** List all categories for the authenticated user. */
export function listCategories(): Promise<CategoryOut[]> {
  return apiClient<CategoryOut[]>("/categories");
}

/** List the system default category catalog for the authenticated user — the onboarding pick-list. */
export function listCategoryCatalog(): Promise<CategoryOut[]> {
  return apiClient<CategoryOut[]>("/categories/catalog");
}

/** Create a new category. Returns 201 body. */
export function createCategory(body: CreateCategoryBody): Promise<CategoryOut> {
  return apiClient<CategoryOut>("/categories", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Update an existing category by id. */
export function updateCategory(
  id: number,
  body: UpdateCategoryBody
): Promise<CategoryOut> {
  return apiClient<CategoryOut>(`/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

/** Delete a category by id. The backend returns 204 (no body). */
export function deleteCategory(id: number): Promise<void> {
  return apiClient<void>(`/categories/${id}`, {
    method: "DELETE",
  });
}
