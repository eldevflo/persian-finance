import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import RequireOnboarded from "./RequireOnboarded";

function setup() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<RequireOnboarded />}>
          <Route path="/" element={<div>Protected Content</div>} />
        </Route>
        <Route path="/onboarding" element={<div>Onboarding Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("RequireOnboarded", () => {
  it("passes_through_to_protected_content_even_when_onboarding_not_completed", () => {
    // Sign-in flow: existing users must never be redirected to the onboarding
    // wizard (salary question). Onboarding is triggered only by the register
    // flow, which navigates directly to /onboarding.
    setup();
    expect(screen.getByText("Protected Content")).toBeInTheDocument();
    expect(screen.queryByText("Onboarding Page")).not.toBeInTheDocument();
  });

  it("renders_children_when_onboarding_completed", () => {
    setup();
    expect(screen.getByText("Protected Content")).toBeInTheDocument();
    expect(screen.queryByText("Onboarding Page")).not.toBeInTheDocument();
  });
});
