import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders_app_title_in_persian", () => {
    render(<App />);
    // Assert Persian app title appears
    expect(screen.getByText(/مدیریت مالی/)).toBeInTheDocument();
    // Assert document/root direction is rtl
    expect(document.documentElement.dir).toBe("rtl");
  });
});
