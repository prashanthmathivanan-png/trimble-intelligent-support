import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketReview from "./TicketReview";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcLoader: ({ size, color, variant, slot, "aria-label": ariaLabel }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
      data-slot={slot}
      aria-label={ariaLabel}
    >
      Loading
    </div>
  ),
}));

vi.mock(
  "../../../../components/ticketsegments/ProductInformation/ProductInformation",
  () => ({
    default: ({ send, isDisabled, machineState }) => (
      <div
        data-testid="product-information"
        data-disabled={isDisabled}
        data-has-send={!!send}
        data-has-state={!!machineState}
      >
        ProductInformation
      </div>
    ),
  }),
);

vi.mock(
  "../../../../components/ticketsegments/ProblemDescription/ProblemDescription",
  () => ({
    default: ({ send, isDisabled, machineState }) => (
      <div
        data-testid="problem-description"
        data-disabled={isDisabled}
        data-has-send={!!send}
        data-has-state={!!machineState}
      >
        ProblemDescription
      </div>
    ),
  }),
);

vi.mock("../../../../components/ticketsegments/Requestor/Requestor", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="requestor"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      Requestor
    </div>
  ),
}));

vi.mock("../../../../components/ticketsegments/Expenses/Expenses", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="expenses"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      Expenses
    </div>
  ),
}));

describe("TicketReview", () => {
  const mockState = { context: { formData: {} } };
  const mockSend = vi.fn();

  it("should render loading state", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={true} />);

    expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
  });

  it("should render loader with correct props", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={true} />);

    const loader = screen.getByTestId("modus-wc-loader");
    expect(loader).toHaveAttribute("data-size", "lg");
    expect(loader).toHaveAttribute("data-color", "accent");
    expect(loader).toHaveAttribute("data-variant", "spinner");
    expect(loader).toHaveAttribute("data-slot", "icon");
    expect(loader).toHaveAttribute("aria-label", "Loading case data");
  });

  it("should not render sections when loading", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={true} />);

    expect(screen.queryByTestId("product-information")).not.toBeInTheDocument();
    expect(screen.queryByTestId("problem-description")).not.toBeInTheDocument();
    expect(screen.queryByTestId("requestor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("expenses")).not.toBeInTheDocument();
  });

  it("should render all sections when not loading", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={false} />);

    expect(screen.getByTestId("product-information")).toBeInTheDocument();
    expect(screen.getByTestId("problem-description")).toBeInTheDocument();
    expect(screen.getByTestId("requestor")).toBeInTheDocument();
    expect(screen.getByTestId("expenses")).toBeInTheDocument();
  });

  it("should pass isDisabled=true to all sections", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={false} />);

    expect(screen.getByTestId("product-information")).toHaveAttribute(
      "data-disabled",
      "true",
    );
    expect(screen.getByTestId("problem-description")).toHaveAttribute(
      "data-disabled",
      "true",
    );
    expect(screen.getByTestId("requestor")).toHaveAttribute(
      "data-disabled",
      "true",
    );
    expect(screen.getByTestId("expenses")).toHaveAttribute(
      "data-disabled",
      "true",
    );
  });

  it("should pass state to all sections", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={false} />);

    expect(screen.getByTestId("product-information")).toHaveAttribute(
      "data-has-state",
      "true",
    );
    expect(screen.getByTestId("problem-description")).toHaveAttribute(
      "data-has-state",
      "true",
    );
    expect(screen.getByTestId("requestor")).toHaveAttribute(
      "data-has-state",
      "true",
    );
    expect(screen.getByTestId("expenses")).toHaveAttribute(
      "data-has-state",
      "true",
    );
  });

  it("should pass send function to all sections", () => {
    render(<TicketReview state={mockState} send={mockSend} loading={false} />);

    expect(screen.getByTestId("product-information")).toHaveAttribute(
      "data-has-send",
      "true",
    );
    expect(screen.getByTestId("problem-description")).toHaveAttribute(
      "data-has-send",
      "true",
    );
    expect(screen.getByTestId("requestor")).toHaveAttribute(
      "data-has-send",
      "true",
    );
    expect(screen.getByTestId("expenses")).toHaveAttribute(
      "data-has-send",
      "true",
    );
  });

  it("should render container structure", () => {
    const { container } = render(
      <TicketReview state={mockState} send={mockSend} loading={false} />,
    );

    expect(
      container.querySelector(".ticket-review-container"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".ticket-review-sections-container"),
    ).toBeInTheDocument();
  });

  it("should render four section containers", () => {
    const { container } = render(
      <TicketReview state={mockState} send={mockSend} loading={false} />,
    );

    const sections = container.querySelectorAll(".ticket-review-section");
    expect(sections).toHaveLength(4);
  });
});
