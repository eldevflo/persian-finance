import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockSkip = vi.fn();
vi.mock("../../api/recurringExpenses", () => ({
  skipRecurring: (...args: unknown[]) => mockSkip(...args),
}));

import DueRecurring from "./DueRecurring";
import type { DueRecurringOut } from "../../api/types";

const DUE: DueRecurringOut = {
  id: 7,
  user_id: 1,
  name: "قسط وام",
  type: "expense",
  amount: 5_000_000,
  category_id: null,
  frequency: "monthly",
  day_of_month: 1,
  next_due_on: "2026-12-01",
  due_on: "2026-12-01",
  active: true,
  created_at: "2026-11-01T00:00:00Z",
};

const money = (minor: number) => `$${minor}`;

describe("DueRecurring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSkip.mockResolvedValue({ ...DUE, next_due_on: "2027-01-01" });
  });

  it("renders nothing when there is nothing due", () => {
    const { container } = render(
      <DueRecurring due={[]} money={money} onChanged={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("lists due items with name and amount", () => {
    render(<DueRecurring due={[DUE]} money={money} onChanged={vi.fn()} />);
    expect(screen.getByText("قسط وام")).toBeInTheDocument();
    expect(screen.getByText(/\$5000000/)).toBeInTheDocument();
  });

  it("dispatches open-confirm-recurring with the item when confirmed", () => {
    const listener = vi.fn();
    window.addEventListener("open-confirm-recurring", listener);
    render(<DueRecurring due={[DUE]} money={money} onChanged={vi.fn()} />);

    fireEvent.click(screen.getByLabelText("recurring.confirm"));

    expect(listener).toHaveBeenCalledTimes(1);
    const evt = listener.mock.calls[0][0] as CustomEvent<DueRecurringOut>;
    expect(evt.detail.id).toBe(7);
    window.removeEventListener("open-confirm-recurring", listener);
  });

  it("calls skipRecurring and notifies the parent on skip", async () => {
    const onChanged = vi.fn();
    render(<DueRecurring due={[DUE]} money={money} onChanged={onChanged} />);

    fireEvent.click(screen.getByLabelText("recurring.skip"));

    await waitFor(() => expect(mockSkip).toHaveBeenCalledWith(7));
    expect(onChanged).toHaveBeenCalled();
  });
});
