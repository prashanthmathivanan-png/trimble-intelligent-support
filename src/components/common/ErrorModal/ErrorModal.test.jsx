import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorModal from "./ErrorModal";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcModal: ({
    children,
    modalId,
    position,
    backdrop,
    showClose,
    ariaLabel,
    fullscreen,
    customClass,
    onKeyDown,
  }) => (
    <div
      data-testid="modus-wc-modal"
      id={modalId}
      data-position={position}
      data-backdrop={backdrop}
      data-show-close={showClose}
      aria-label={ariaLabel}
      data-fullscreen={fullscreen}
      className={customClass}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  ),
  ModusWcTypography: ({ children, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
  ModusWcButton: ({ children, size, color, ariaLabel, onClick }) => (
    <button
      data-testid="modus-wc-button"
      data-size={size}
      data-color={color}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

describe("ErrorModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.customElements = {
      whenDefined: vi.fn().mockResolvedValue(true),
    };
    global.requestAnimationFrame = vi.fn((cb) => {
      cb();
      return 1;
    });
  });

  it("renders nothing when isOpen is false", () => {
    const { container } = render(
      <ErrorModal isOpen={false} onClose={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders modal when isOpen is true", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId("modus-wc-modal")).toBeInTheDocument();
  });

  it("renders default title", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText("Something went wrong!")).toBeInTheDocument();
  });

  it("renders custom title", () => {
    render(
      <ErrorModal isOpen={true} onClose={vi.fn()} title="Custom Error Title" />,
    );
    expect(screen.getByText("Custom Error Title")).toBeInTheDocument();
  });

  it("renders default description", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    expect(
      screen.getByText("An unexpected error occurred. Please try again."),
    ).toBeInTheDocument();
  });

  it("renders custom description", () => {
    render(
      <ErrorModal
        isOpen={true}
        onClose={vi.fn()}
        description="Custom error description"
      />,
    );
    expect(screen.getByText("Custom error description")).toBeInTheDocument();
  });

  it("renders default primary button text", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText("Okay")).toBeInTheDocument();
  });

  it("renders custom primary button text", () => {
    render(
      <ErrorModal isOpen={true} onClose={vi.fn()} primaryButtonText="Close" />,
    );
    expect(screen.getByText("Close")).toBeInTheDocument();
  });

  it("calls onClose when primary button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    render(<ErrorModal isOpen={true} onClose={mockOnClose} />);

    const button = screen.getByTestId("modus-wc-button");
    await user.click(button);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape key is pressed", () => {
    const mockOnClose = vi.fn();
    render(<ErrorModal isOpen={true} onClose={mockOnClose} />);

    const modal = screen.getByTestId("modus-wc-modal");
    fireEvent.keyDown(modal, { key: "Escape", code: "Escape" });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("applies correct modal properties", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("data-position", "center");
    expect(modal).toHaveAttribute("data-backdrop", "static");
    expect(modal).toHaveAttribute("data-show-close", "false");
    expect(modal).toHaveAttribute("data-fullscreen", "false");
  });

  it("applies error-modal custom class", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveClass("error-modal");
  });

  it("sets modal id correctly", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("id", "error-modal");
  });

  it("waits for modal definition before open flow", async () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(customElements.whenDefined).toHaveBeenCalledWith("modus-wc-modal");
      expect(requestAnimationFrame).toHaveBeenCalled();
    });
  });

  it("sets aria-label from title", () => {
    render(<ErrorModal isOpen={true} onClose={vi.fn()} title="Error Title" />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("aria-label", "Error Title");
  });
});
