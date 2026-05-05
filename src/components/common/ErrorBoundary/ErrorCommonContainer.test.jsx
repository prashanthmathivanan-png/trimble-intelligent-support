import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ErrorCommonContainer from "./ErrorCommonContainer";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
  ModusWcButton: ({ children, variant, onClick }) => (
    <button
      data-testid="modus-wc-button"
      data-variant={variant}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

describe("ErrorCommonContainer", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the shared error message and action button", () => {
    render(<ErrorCommonContainer />);

    expect(screen.getByTestId("modus-wc-typography")).toHaveTextContent(
      "Oops, Something went wrong",
    );
    expect(screen.getByTestId("modus-wc-typography")).toHaveAttribute(
      "data-size",
      "5xl",
    );
    expect(screen.getByTestId("modus-wc-typography")).toHaveAttribute(
      "data-weight",
      "light",
    );
    expect(screen.getByRole("button", { name: "Go to Home" })).toHaveAttribute(
      "data-variant",
      "borderless",
    );
  });

  it("calls fallbackNavigate when the button is clicked", () => {
    const fallbackNavigate = vi.fn();
    render(<ErrorCommonContainer fallbackNavigate={fallbackNavigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Go to Home" }));

    expect(fallbackNavigate).toHaveBeenCalledTimes(1);
  });
});
