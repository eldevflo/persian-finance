import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import type { CategoryOut } from "../../api/types";
import CategoryPicker from "./CategoryPicker";

const CATS: CategoryOut[] = [
  { id: 1, user_id: null, name: "رستوران و کافه", image_key: "fork_and_knife", color_key: "orange", kind: "expense" },
  { id: 2, user_id: null, name: "مسکن", image_key: "house_key", color_key: "brown", kind: "expense" },
];

describe("CategoryPicker", () => {
  it("renders each category's real icon, not the fallback pin", () => {
    render(<CategoryPicker categories={CATS} kind="expense" selectedId={null} onSelect={() => {}} />);
    const restaurant = screen.getByTestId("category-1");
    expect(restaurant).toHaveTextContent("🍴");
    expect(restaurant).not.toHaveTextContent("📌");
    expect(screen.getByTestId("category-2")).toHaveTextContent("🏠");
  });
});
