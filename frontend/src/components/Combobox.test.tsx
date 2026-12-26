import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Combobox } from "./Combobox";

const OPTIONS = [
  { value: "USD", label: "دلار" },
  { value: "EUR", label: "یورو" },
  { value: "IRR", label: "ریال" },
];

describe("Combobox", () => {
  it("shows the selected option's label (not its value)", () => {
    render(<Combobox options={OPTIONS} value="EUR" onChange={() => {}} />);
    expect(screen.getByRole("combobox")).toHaveValue("یورو");
  });

  it("opens and lists all options on focus", () => {
    render(<Combobox options={OPTIONS} value="" onChange={() => {}} />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("filters options by label as the user types", () => {
    render(<Combobox options={OPTIONS} value="" onChange={() => {}} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "یور" } });
    const opts = screen.getAllByRole("option");
    expect(opts).toHaveLength(1);
    expect(opts[0]).toHaveTextContent("یورو");
  });

  it("emits the option's value (not its label) when picked", () => {
    const onChange = vi.fn();
    render(<Combobox options={OPTIONS} value="" onChange={onChange} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.mouseDown(screen.getByText("ریال"));
    expect(onChange).toHaveBeenCalledWith("IRR");
  });

  it("shows emptyText when nothing matches", () => {
    render(
      <Combobox options={OPTIONS} value="" onChange={() => {}} emptyText="چیزی نیست" />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "xyz" } });
    expect(screen.getByText("چیزی نیست")).toBeInTheDocument();
  });

  it("passes through id and data-testid", () => {
    render(
      <Combobox
        options={OPTIONS}
        value=""
        onChange={() => {}}
        id="currency"
        data-testid="currency-select"
      />,
    );
    const input = screen.getByTestId("currency-select");
    expect(input).toHaveAttribute("id", "currency");
  });
});
