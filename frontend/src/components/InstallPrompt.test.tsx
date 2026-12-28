import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type React from "react";
import type { InstallPromptState } from "../lib/install";

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const state: InstallPromptState = {
  visible: true,
  platform: "native",
  install: vi.fn(),
  dismiss: vi.fn(),
};

vi.mock("../lib/install", () => ({
  useInstallPrompt: () => state,
}));

import InstallPrompt from "./InstallPrompt";

describe("InstallPrompt", () => {
  beforeEach(() => {
    state.visible = true;
    state.platform = "native";
    state.install = vi.fn();
    state.dismiss = vi.fn();
  });

  it("renders nothing when not visible", () => {
    state.visible = false;
    const { container } = render(<InstallPrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the install button on the native platform and triggers install", () => {
    render(<InstallPrompt />);
    fireEvent.click(screen.getByTestId("install-accept"));
    expect(state.install).toHaveBeenCalledOnce();
  });

  it("shows the Share instructions on iOS instead of an install button", () => {
    state.platform = "ios";
    render(<InstallPrompt />);
    expect(screen.queryByTestId("install-accept")).toBeNull();
    expect(screen.getByTestId("install-ios-steps")).toBeInTheDocument();
  });

  it("dismisses when the close button is clicked", () => {
    render(<InstallPrompt />);
    fireEvent.click(screen.getByTestId("install-dismiss"));
    expect(state.dismiss).toHaveBeenCalledOnce();
  });
});
