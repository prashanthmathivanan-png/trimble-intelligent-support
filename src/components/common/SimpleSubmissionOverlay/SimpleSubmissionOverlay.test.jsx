import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SimpleSubmissionOverlay from "./SimpleSubmissionOverlay";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcLoader: ({ id, size, color }) => (
    <div
      data-testid="modus-wc-loader"
      id={id}
      data-size={size}
      data-color={color}
    >
      Loading...
    </div>
  ),
  ModusWcTypography: ({ children, customClass, id, size, weight }) => (
    <div
      data-testid="modus-wc-typography"
      className={customClass}
      id={id}
      data-size={size}
      data-weight={weight}
    >
      {children}
    </div>
  ),
  ModusWcButton: ({ children, customClass, id, buttonStyle, onClick }) => (
    <button
      data-testid="modus-wc-button"
      className={customClass}
      id={id}
      data-button-style={buttonStyle}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

describe("SimpleSubmissionOverlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when isVisible is false", () => {
    const { container } = render(<SimpleSubmissionOverlay isVisible={false} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders overlay when isVisible is true", () => {
    render(<SimpleSubmissionOverlay isVisible={true} />);
    expect(
      document.querySelector(".simple-submission-overlay"),
    ).toBeInTheDocument();
  });

  it("shows loading state with loader and loading text", () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isLoading={true}
        loadingText="Saving draft"
      />,
    );
    expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
    expect(screen.getByText("Saving draft")).toBeInTheDocument();
  });

  it("shows success state with icon, title, and message", async () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        successTitle="We've got this!"
        successMessage="Your warranty claim has been submitted"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("We've got this!")).toBeInTheDocument();
      expect(
        screen.getByText("Your warranty claim has been submitted"),
      ).toBeInTheDocument();
    });
  });

  it("renders success icon by default", async () => {
    const { container } = render(
      <SimpleSubmissionOverlay isVisible={true} isSuccess={true} />,
    );

    await waitFor(() => {
      const successIcon = container.querySelector(".simple-success-icon svg");
      expect(successIcon).toBeInTheDocument();
      expect(
        successIcon.querySelector('path[fill="#349C44"]'),
      ).toBeInTheDocument();
    });
  });

  it("renders error icon when iconType is error", async () => {
    const { container } = render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        iconType="error"
      />,
    );

    await waitFor(() => {
      const errorIcon = container.querySelector(".simple-success-icon svg");
      expect(errorIcon).toBeInTheDocument();
      expect(
        errorIcon.querySelector('circle[stroke="#da212c"]'),
      ).toBeInTheDocument();
    });
  });

  it("renders info icon when iconType is info", async () => {
    const { container } = render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        iconType="info"
      />,
    );

    await waitFor(() => {
      const infoIcon = container.querySelector(".simple-success-icon svg");
      expect(infoIcon).toBeInTheDocument();
      expect(
        infoIcon.querySelector('circle[stroke="#019aeb"]'),
      ).toBeInTheDocument();
    });
  });

  it("renders button when onButtonClick is provided", async () => {
    const mockOnButtonClick = vi.fn();
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        buttonText="Done"
        onButtonClick={mockOnButtonClick}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("modus-wc-button")).toBeInTheDocument();
      expect(screen.getByText("Done")).toBeInTheDocument();
    });
  });

  it("does not render button when onButtonClick is null", async () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        onButtonClick={null}
      />,
    );

    await waitFor(() => {
      expect(screen.queryByTestId("modus-wc-button")).not.toBeInTheDocument();
    });
  });

  it("calls onButtonClick when button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnButtonClick = vi.fn();
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        buttonText="Done"
        onButtonClick={mockOnButtonClick}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("modus-wc-button")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("modus-wc-button"));
    expect(mockOnButtonClick).toHaveBeenCalledTimes(1);
  });

  it("applies visible class after delay when isVisible becomes true", async () => {
    const { container, rerender } = render(
      <SimpleSubmissionOverlay isVisible={false} />,
    );

    rerender(<SimpleSubmissionOverlay isVisible={true} />);

    await waitFor(
      () => {
        expect(
          container.querySelector(".simple-submission-overlay.visible"),
        ).toBeInTheDocument();
      },
      { timeout: 200 },
    );
  });

  it("uses default props when not provided", () => {
    render(<SimpleSubmissionOverlay isVisible={true} isLoading={true} />);
    expect(screen.getByText("Processing your request...")).toBeInTheDocument();
  });

  it("renders custom loading text", () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isLoading={true}
        loadingText="Custom loading message"
      />,
    );
    expect(screen.getByText("Custom loading message")).toBeInTheDocument();
  });

  it("renders custom success title and message", async () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        successTitle="Custom Title"
        successMessage="Custom Message"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Custom Title")).toBeInTheDocument();
      expect(screen.getByText("Custom Message")).toBeInTheDocument();
    });
  });

  it("renders custom button text", async () => {
    render(
      <SimpleSubmissionOverlay
        isVisible={true}
        isSuccess={true}
        buttonText="Custom Button"
        onButtonClick={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Custom Button")).toBeInTheDocument();
    });
  });

  it("cleans up timeout on unmount", () => {
    const { unmount } = render(<SimpleSubmissionOverlay isVisible={true} />);
    unmount();
  });
});
