import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Input, Label, Field } from "./Input";

describe("Input", () => {
  it("renders a text input and forwards props", () => {
    render(<Input data-testid="in" placeholder="سلام" defaultValue="x" />);
    const el = screen.getByTestId("in") as HTMLInputElement;
    expect(el.tagName).toBe("INPUT");
    expect(el).toHaveValue("x");
    expect(el).toHaveAttribute("placeholder", "سلام");
  });

  it("shows an error message and marks the field invalid", () => {
    render(<Input data-testid="in" error="الزامی است" />);
    expect(screen.getByTestId("in")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("الزامی است")).toBeInTheDocument();
  });

  it("renders start and end addons alongside the input", () => {
    render(
      <Input data-testid="in" dir="ltr" startAddon="+۹۸" endAddon="تومان" />,
    );
    expect(screen.getByText("+۹۸")).toBeInTheDocument();
    expect(screen.getByText("تومان")).toBeInTheDocument();
    expect(screen.getByTestId("in").tagName).toBe("INPUT");
  });

  it("associates a Field label with its control via htmlFor", () => {
    render(
      <Field label="ایمیل" htmlFor="email" hint="اختیاری">
        <Input id="email" data-testid="in" />
      </Field>,
    );
    expect(screen.getByLabelText("ایمیل")).toBe(screen.getByTestId("in"));
    expect(screen.getByText("اختیاری")).toBeInTheDocument();
  });

  it("Label renders a <label> element", () => {
    render(<Label htmlFor="x">برچسب</Label>);
    const label = screen.getByText("برچسب");
    expect(label.tagName).toBe("LABEL");
    expect(label).toHaveAttribute("for", "x");
  });
});
