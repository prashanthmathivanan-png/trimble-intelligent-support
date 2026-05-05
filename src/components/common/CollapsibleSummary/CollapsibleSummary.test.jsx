import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CollapsibleSummary from "./CollapsibleSummary";

describe("CollapsibleSummary", () => {
  it("renders without crashing", () => {
    const { container } = render(<CollapsibleSummary />);
    expect(container.querySelector(".collapsible-summary")).toBeInTheDocument();
  });

  it("renders default total label", () => {
    render(<CollapsibleSummary />);
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
  });

  it("renders custom total label", () => {
    render(<CollapsibleSummary totalLabel="Grand Total" />);
    expect(screen.getByText("Grand Total")).toBeInTheDocument();
  });

  it("renders default total amount", () => {
    render(<CollapsibleSummary />);
    expect(screen.getByText("$0.00")).toBeInTheDocument();
  });

  it("renders custom total amount", () => {
    render(<CollapsibleSummary totalAmount="$1,234.56" />);
    expect(screen.getByText("$1,234.56")).toBeInTheDocument();
  });

  it("renders total amount as number", () => {
    render(<CollapsibleSummary totalAmount={1234.56} />);
    expect(screen.getByText("1234.56")).toBeInTheDocument();
  });

  it("starts collapsed by default", () => {
    const { container } = render(<CollapsibleSummary />);
    const content = container.querySelector(".collapsible-summary-content");
    expect(content).not.toHaveClass("expanded");
  });

  it("starts expanded when defaultExpanded is true", () => {
    const { container } = render(<CollapsibleSummary defaultExpanded={true} />);
    const content = container.querySelector(".collapsible-summary-content");
    expect(content).toHaveClass("expanded");
  });

  it("toggles expanded state when header is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(<CollapsibleSummary />);

    const header = container.querySelector(".collapsible-summary-header");
    const content = container.querySelector(".collapsible-summary-content");

    expect(content).not.toHaveClass("expanded");

    await user.click(header);
    expect(content).toHaveClass("expanded");

    await user.click(header);
    expect(content).not.toHaveClass("expanded");
  });

  it("applies expanded class to arrow when expanded", async () => {
    const user = userEvent.setup();
    const { container } = render(<CollapsibleSummary />);

    const header = container.querySelector(".collapsible-summary-header");
    const arrow = container.querySelector(".collapsible-summary-arrow");

    expect(arrow).not.toHaveClass("expanded");

    await user.click(header);
    expect(arrow).toHaveClass("expanded");
  });

  it("renders details when renderDetails function is provided", () => {
    const renderDetails = () => (
      <div data-testid="custom-details">Detailed breakdown</div>
    );
    render(
      <CollapsibleSummary
        renderDetails={renderDetails}
        defaultExpanded={true}
      />,
    );
    expect(screen.getByTestId("custom-details")).toBeInTheDocument();
    expect(screen.getByText("Detailed breakdown")).toBeInTheDocument();
  });

  it("does not render details when renderDetails is not provided", () => {
    const { container } = render(<CollapsibleSummary defaultExpanded={true} />);
    const details = container.querySelector(".collapsible-summary-details");
    expect(details).toBeEmptyDOMElement();
  });

  it("applies custom class to container", () => {
    const { container } = render(
      <CollapsibleSummary customClass="custom-summary" />,
    );
    expect(container.querySelector(".custom-summary")).toBeInTheDocument();
  });

  it("renders arrow icon", () => {
    const { container } = render(<CollapsibleSummary />);
    const arrow = container.querySelector(".collapsible-summary-arrow");
    expect(arrow).toBeInTheDocument();
  });

  it("renders header with left and right sections", () => {
    const { container } = render(<CollapsibleSummary />);
    expect(
      container.querySelector(".collapsible-summary-header-left"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".collapsible-summary-header-right"),
    ).toBeInTheDocument();
  });

  it("renders label in header left section", () => {
    const { container } = render(
      <CollapsibleSummary totalLabel="Test Label" />,
    );
    const label = container.querySelector(".collapsible-summary-label");
    expect(label).toHaveTextContent("Test Label");
  });

  it("renders total in header right section", () => {
    const { container } = render(<CollapsibleSummary totalAmount="$500.00" />);
    const total = container.querySelector(".collapsible-summary-total");
    expect(total).toHaveTextContent("$500.00");
  });

  it("calls renderDetails function when expanded", async () => {
    const user = userEvent.setup();
    const mockRenderDetails = vi.fn(() => <div>Details</div>);
    const { container } = render(
      <CollapsibleSummary renderDetails={mockRenderDetails} />,
    );

    const header = container.querySelector(".collapsible-summary-header");
    await user.click(header);

    expect(mockRenderDetails).toHaveBeenCalled();
  });
});
