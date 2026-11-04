import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfirmationModal from "./ConfirmationModal";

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
    <div data-testid="modus-wc-typography" data-size={size} data-weight={weight}>
      {children}
    </div>
  ),
  ModusWcButton: ({ children, size, color, ariaLabel, onClick, buttonStyle }) => (
    <button
      data-testid="modus-wc-button"
      data-size={size}
      data-color={color}
      data-button-style={buttonStyle}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

describe("ConfirmationModal", () => {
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
      <ConfirmationModal isOpen={false} onClose={vi.fn()} onConfirm={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders modal when isOpen is true", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByTestId("modus-wc-modal")).toBeInTheDocument();
  });

  it("renders default title", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Confirm Action")).toBeInTheDocument();
  });

  it("renders custom title", () => {
    render(
      <ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} title="Delete Draft" />
    );
    expect(screen.getByText("Delete Draft")).toBeInTheDocument();
  });

  it("renders default description", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Are you sure you want to proceed?")).toBeInTheDocument();
  });

  it("renders custom description", () => {
    render(
      <ConfirmationModal
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        description="This action cannot be undone."
      />
    );
    expect(screen.getByText("This action cannot be undone.")).toBeInTheDocument();
  });

  it("renders default button text", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Confirm")).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
  });

  it("renders custom button text", () => {
    render(
      <ConfirmationModal
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        confirmButtonText="Delete"
        cancelButtonText="Go Back"
      />
    );
    expect(screen.getByText("Delete")).toBeInTheDocument();
    expect(screen.getByText("Go Back")).toBeInTheDocument();
  });

  it("calls onClose when cancel button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const mockOnConfirm = vi.fn();
    render(
      <ConfirmationModal
        isOpen={true}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        cancelButtonText="Cancel"
      />
    );

    const buttons = screen.getAllByTestId("modus-wc-button");
    const cancelButton = buttons.find((btn) => btn.textContent === "Cancel");
    await user.click(cancelButton);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnConfirm).not.toHaveBeenCalled();
  });

  it("calls onConfirm when confirm button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const mockOnConfirm = vi.fn();
    render(
      <ConfirmationModal
        isOpen={true}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        confirmButtonText="Confirm"
      />
    );

    const buttons = screen.getAllByTestId("modus-wc-button");
    const confirmButton = buttons.find((btn) => btn.textContent === "Confirm");
    await user.click(confirmButton);
    expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("calls onClose when Escape key is pressed", () => {
    const mockOnClose = vi.fn();
    const mockOnConfirm = vi.fn();
    render(<ConfirmationModal isOpen={true} onClose={mockOnClose} onConfirm={mockOnConfirm} />);

    const modal = screen.getByTestId("modus-wc-modal");
    fireEvent.keyDown(modal, { key: "Escape", code: "Escape" });
    expect(mockOnClose).toHaveBeenCalled();
    expect(mockOnConfirm).not.toHaveBeenCalled();
  });

  it("applies correct modal properties", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("data-position", "center");
    expect(modal).toHaveAttribute("data-backdrop", "static");
    expect(modal).toHaveAttribute("data-show-close", "false");
    expect(modal).toHaveAttribute("data-fullscreen", "false");
  });

  it("applies confirmation-modal custom class", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveClass("confirmation-modal");
  });

  it("sets modal id correctly", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("id", "confirmation-modal");
  });

  it("waits for modal definition before open flow", async () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);

    await waitFor(() => {
      expect(customElements.whenDefined).toHaveBeenCalledWith("modus-wc-modal");
      expect(requestAnimationFrame).toHaveBeenCalled();
    });
  });

  it("sets aria-label from title", () => {
    render(
      <ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} title="Delete Draft" />
    );
    const modal = screen.getByTestId("modus-wc-modal");
    expect(modal).toHaveAttribute("aria-label", "Delete Draft");
  });

  it("renders confirm button with danger color by default", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const buttons = screen.getAllByTestId("modus-wc-button");
    const confirmButton = buttons.find((btn) => btn.textContent === "Confirm");
    expect(confirmButton).toHaveAttribute("data-color", "danger");
  });

  it("renders confirm button with custom color", () => {
    render(
      <ConfirmationModal
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        confirmButtonColor="primary"
      />
    );
    const buttons = screen.getAllByTestId("modus-wc-button");
    const confirmButton = buttons.find((btn) => btn.textContent === "Confirm");
    expect(confirmButton).toHaveAttribute("data-color", "primary");
  });

  it("renders cancel button with outline style", () => {
    render(<ConfirmationModal isOpen={true} onClose={vi.fn()} onConfirm={vi.fn()} />);
    const buttons = screen.getAllByTestId("modus-wc-button");
    const cancelButton = buttons.find((btn) => btn.textContent === "Cancel");
    expect(cancelButton).toHaveAttribute("data-button-style", "outline");
  });
});
