import { fireEvent, render, screen } from "@testing-library/react";
import FormSectionInfoCard from "./FormSectionInfoCard";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcAlert: ({
    variant,
    alertTitle,
    alertDescription,
    icon,
    dismissible,
    role,
    onDismissClick,
  }) => (
    <div
      data-testid="modus-wc-alert"
      data-variant={variant}
      data-icon={icon}
      data-dismissible={String(dismissible)}
      role={role}
    >
      {alertTitle && <h3>{alertTitle}</h3>}
      {alertDescription && <p>{alertDescription}</p>}
      {dismissible && (
        <button type="button" aria-label="Dismiss alert" onClick={onDismissClick}>
          Dismiss
        </button>
      )}
    </div>
  ),
}));

describe("FormSectionInfoCard", () => {
  const defaultProps = {
    title: "Eligible for replacement",
    description: "Our policy allows a 30-day replacement for devices that have defects.",
  };

  it("renders without crashing", () => {
    render(<FormSectionInfoCard {...defaultProps} />);

    expect(screen.getByTestId("form-section-info-card")).toBeInTheDocument();
    expect(screen.getByText(defaultProps.title)).toBeInTheDocument();
    expect(screen.getByText(defaultProps.description)).toBeInTheDocument();
  });

  it("defaults to the info variant and status role", () => {
    render(<FormSectionInfoCard {...defaultProps} />);

    const alert = screen.getByTestId("modus-wc-alert");
    expect(alert).toHaveAttribute("data-variant", "info");
    expect(alert).toHaveAttribute("role", "status");
    expect(alert).toHaveAttribute("data-dismissible", "false");
  });

  it("applies the selected variant", () => {
    render(<FormSectionInfoCard {...defaultProps} variant="success" />);

    expect(screen.getByTestId("modus-wc-alert")).toHaveAttribute("data-variant", "success");
  });

  it("passes a custom icon when provided", () => {
    render(<FormSectionInfoCard {...defaultProps} icon="check_circle" />);

    expect(screen.getByTestId("modus-wc-alert")).toHaveAttribute("data-icon", "check_circle");
  });

  it("does not render without a title or description", () => {
    const { container } = render(<FormSectionInfoCard />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByTestId("form-section-info-card")).not.toBeInTheDocument();
  });

  it("renders when only a title is provided", () => {
    render(<FormSectionInfoCard title="Eligible for replacement" />);

    expect(screen.getByTestId("form-section-info-card")).toBeInTheDocument();
    expect(screen.getByText("Eligible for replacement")).toBeInTheDocument();
  });

  it("applies a custom class", () => {
    render(<FormSectionInfoCard {...defaultProps} customClass="rma-eligibility-card" />);

    expect(screen.getByTestId("form-section-info-card")).toHaveClass("rma-eligibility-card");
  });

  it("calls onDismiss when the dismiss control is activated", () => {
    const handleDismiss = vi.fn();

    render(<FormSectionInfoCard {...defaultProps} dismissible onDismiss={handleDismiss} />);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss alert" }));

    expect(handleDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not throw when dismissed without onDismiss", () => {
    render(<FormSectionInfoCard {...defaultProps} dismissible />);

    expect(() => {
      fireEvent.click(screen.getByRole("button", { name: "Dismiss alert" }));
    }).not.toThrow();
  });
});
