import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import MiniAlert from "./MiniAlert";

describe("MiniAlert", () => {
  it("renders without crashing", () => {
    const { container } = render(<MiniAlert message="Test message" />);
    expect(container.querySelector(".mini-alert")).toBeInTheDocument();
  });

  it("renders message text", () => {
    render(<MiniAlert message="Test message" />);
    expect(screen.getByText("Test message")).toBeInTheDocument();
  });

  it("applies info type by default", () => {
    const { container } = render(<MiniAlert message="Test message" />);
    expect(container.querySelector(".mini-alert--info")).toBeInTheDocument();
  });

  it("applies success type class", () => {
    const { container } = render(
      <MiniAlert type="success" message="Success message" />,
    );
    expect(container.querySelector(".mini-alert--success")).toBeInTheDocument();
  });

  it("applies error type class", () => {
    const { container } = render(
      <MiniAlert type="error" message="Error message" />,
    );
    expect(container.querySelector(".mini-alert--error")).toBeInTheDocument();
  });

  it("applies warning type class", () => {
    const { container } = render(
      <MiniAlert type="warning" message="Warning message" />,
    );
    expect(container.querySelector(".mini-alert--warning")).toBeInTheDocument();
  });

  it("renders check_circle icon for success type", () => {
    const { container } = render(
      <MiniAlert type="success" message="Success" />,
    );
    const icon = container.querySelector('modus-wc-icon[name="check_circle"]');
    expect(icon).toBeInTheDocument();
  });

  it("renders alert icon for error type", () => {
    const { container } = render(<MiniAlert type="error" message="Error" />);
    const icon = container.querySelector('modus-wc-icon[name="alert"]');
    expect(icon).toBeInTheDocument();
  });

  it("renders warning icon for warning type", () => {
    const { container } = render(
      <MiniAlert type="warning" message="Warning" />,
    );
    const icon = container.querySelector('modus-wc-icon[name="warning"]');
    expect(icon).toBeInTheDocument();
  });

  it("renders info icon for info type", () => {
    const { container } = render(<MiniAlert type="info" message="Info" />);
    const icon = container.querySelector('modus-wc-icon[name="info"]');
    expect(icon).toBeInTheDocument();
  });

  it("uses info icon for unknown type", () => {
    const { container } = render(
      <MiniAlert type="unknown" message="Unknown" />,
    );
    const icon = container.querySelector('modus-wc-icon[name="info"]');
    expect(icon).toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = render(
      <MiniAlert message="Test" className="custom-class" />,
    );
    expect(container.querySelector(".custom-class")).toBeInTheDocument();
  });

  it("applies bold font weight by default", () => {
    const { container } = render(<MiniAlert message="Test message" />);
    const typography = container.querySelector(
      'modus-wc-typography[weight="bold"]',
    );
    expect(typography).toBeInTheDocument();
  });

  it("applies custom font weight", () => {
    const { container } = render(
      <MiniAlert message="Test message" fontWeight="normal" />,
    );
    const typography = container.querySelector(
      'modus-wc-typography[weight="normal"]',
    );
    expect(typography).toBeInTheDocument();
  });

  it("renders icon with correct size", () => {
    const { container } = render(<MiniAlert message="Test" />);
    const icon = container.querySelector('modus-wc-icon[size="xs"]');
    expect(icon).toBeInTheDocument();
  });

  it("renders icon with correct aria-label for success", () => {
    const { container } = render(<MiniAlert type="success" message="Test" />);
    const icon = container.querySelector(
      'modus-wc-icon[aria-label="success icon"]',
    );
    expect(icon).toBeInTheDocument();
  });

  it("renders icon with correct aria-label for error", () => {
    const { container } = render(<MiniAlert type="error" message="Test" />);
    const icon = container.querySelector(
      'modus-wc-icon[aria-label="error icon"]',
    );
    expect(icon).toBeInTheDocument();
  });

  it("applies mini-alert__icon class to icon", () => {
    const { container } = render(<MiniAlert message="Test" />);
    const icon = container.querySelector("modus-wc-icon.mini-alert__icon");
    expect(icon).toBeInTheDocument();
  });

  it("applies mini-alert__message class to typography", () => {
    const { container } = render(<MiniAlert message="Test" />);
    const typography = container.querySelector(
      "modus-wc-typography.mini-alert__message",
    );
    expect(typography).toBeInTheDocument();
  });

  it("renders icon wrapper with correct class", () => {
    const { container } = render(<MiniAlert message="Test" />);
    expect(
      container.querySelector(".mini-alert__icon-wrapper"),
    ).toBeInTheDocument();
  });
});
