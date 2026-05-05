import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import SubmissionOverlay from "./SubmissionOverlay";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcLoader: ({ id, size, color }) => (
    <div data-testid={id} data-size={size} data-color={color}>
      Loader
    </div>
  ),
  ModusWcTypography: ({ id, children, customClass, size, weight }) => (
    <div
      data-testid={id}
      data-custom-class={customClass}
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
}));

describe("SubmissionOverlay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("should not render when isVisible is false", () => {
    const { container } = render(<SubmissionOverlay isVisible={false} />);

    expect(container.firstChild).toBeNull();
  });

  it("should render when isVisible is true", () => {
    const { container } = render(<SubmissionOverlay isVisible={true} />);

    expect(container.querySelector(".submission-overlay")).toBeInTheDocument();
  });

  it("should show loading state", () => {
    render(<SubmissionOverlay isVisible={true} isLoading={true} />);

    expect(
      screen.getByTestId("warranty-claim-submission-loader"),
    ).toBeInTheDocument();
  });

  it("should display custom loading text", () => {
    render(
      <SubmissionOverlay
        isVisible={true}
        isLoading={true}
        loadingText="Custom loading message"
      />,
    );

    expect(screen.getByText("Custom loading message")).toBeInTheDocument();
  });

  it("should display default loading text", () => {
    render(<SubmissionOverlay isVisible={true} isLoading={true} />);

    expect(screen.getByText("Processing your request...")).toBeInTheDocument();
  });

  it("should show success state", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    expect(
      screen.getByTestId("warranty-claim-submission-success-title"),
    ).toBeInTheDocument();
  });

  it("should display custom success title", () => {
    render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        successTitle="Custom Success"
      />,
    );

    expect(screen.getByText("Custom Success")).toBeInTheDocument();
  });

  it("should display default success title", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    expect(screen.getByText("Success!")).toBeInTheDocument();
  });

  it("should display custom success message", () => {
    render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        successMessage="Custom success message"
      />,
    );

    expect(screen.getByText("Custom success message")).toBeInTheDocument();
  });

  it("should display default success message", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    expect(
      screen.getByText("Your request has been submitted successfully."),
    ).toBeInTheDocument();
  });

  it("should render success icon SVG", () => {
    const { container } = render(
      <SubmissionOverlay isVisible={true} isSuccess={true} />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("width", "80");
    expect(svg).toHaveAttribute("height", "80");
  });

  it("should create confetti pieces on success", () => {
    const { container } = render(
      <SubmissionOverlay isVisible={true} isSuccess={true} />,
    );

    const confettiPieces = container.querySelectorAll(".confetti-piece");
    expect(confettiPieces.length).toBe(80);
  });

  it("should call onComplete after successDuration", () => {
    const mockOnComplete = vi.fn();

    render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        onComplete={mockOnComplete}
        successDuration={1000}
      />,
    );

    expect(mockOnComplete).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);

    expect(mockOnComplete).toHaveBeenCalled();
  });

  it("should use default successDuration of 3000ms", () => {
    const mockOnComplete = vi.fn();

    render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        onComplete={mockOnComplete}
      />,
    );

    vi.advanceTimersByTime(2999);
    expect(mockOnComplete).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(mockOnComplete).toHaveBeenCalled();
  });

  it("should not call onComplete if not provided", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    vi.advanceTimersByTime(3000);
  });

  it("should not call onComplete if successDuration is 0", () => {
    const mockOnComplete = vi.fn();

    render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        onComplete={mockOnComplete}
        successDuration={0}
      />,
    );

    vi.advanceTimersByTime(5000);

    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it("should clear confetti when isVisible becomes false", () => {
    const { container, rerender } = render(
      <SubmissionOverlay isVisible={true} isSuccess={true} />,
    );

    let confettiPieces = container.querySelectorAll(".confetti-piece");
    expect(confettiPieces.length).toBe(80);

    rerender(<SubmissionOverlay isVisible={false} isSuccess={true} />);

    expect(container.firstChild).toBeNull();
  });

  it("should render overlay with base class", () => {
    const { container } = render(<SubmissionOverlay isVisible={true} />);

    const overlay = container.querySelector(".submission-overlay");
    expect(overlay).toBeInTheDocument();
  });

  it("should render loader with correct props", () => {
    render(<SubmissionOverlay isVisible={true} isLoading={true} />);

    const loader = screen.getByTestId("warranty-claim-submission-loader");
    expect(loader).toHaveAttribute("data-size", "lg");
    expect(loader).toHaveAttribute("data-color", "white");
  });

  it("should render typography with correct props for loading", () => {
    render(<SubmissionOverlay isVisible={true} isLoading={true} />);

    const typography = screen.getByTestId(
      "warranty-claim-submission-loading-text",
    );
    expect(typography).toHaveAttribute(
      "data-custom-class",
      "submission-loading-text",
    );
    expect(typography).toHaveAttribute("data-size", "h3");
    expect(typography).toHaveAttribute("data-weight", "normal");
  });

  it("should render typography with correct props for success title", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    const typography = screen.getByTestId(
      "warranty-claim-submission-success-title",
    );
    expect(typography).toHaveAttribute(
      "data-custom-class",
      "submission-success-title",
    );
    expect(typography).toHaveAttribute("data-size", "h2");
    expect(typography).toHaveAttribute("data-weight", "bold");
  });

  it("should render typography with correct props for success message", () => {
    render(<SubmissionOverlay isVisible={true} isSuccess={true} />);

    const typography = screen.getByTestId(
      "warranty-claim-submission-success-message",
    );
    expect(typography).toHaveAttribute(
      "data-custom-class",
      "submission-success-message",
    );
    expect(typography).toHaveAttribute("data-size", "p");
    expect(typography).toHaveAttribute("data-weight", "normal");
  });

  it("should cleanup timer on unmount during success", () => {
    const mockOnComplete = vi.fn();

    const { unmount } = render(
      <SubmissionOverlay
        isVisible={true}
        isSuccess={true}
        onComplete={mockOnComplete}
        successDuration={1000}
      />,
    );

    unmount();

    vi.advanceTimersByTime(1000);

    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it("should cleanup timer on unmount during fade-in", () => {
    const { unmount } = render(<SubmissionOverlay isVisible={true} />);

    unmount();

    vi.advanceTimersByTime(50);
  });
});
