import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PartsSummary from "./PartsSummary";
import * as ExpensesUtils from "../../utils/ExpensesUtils";

vi.mock("../../../../common/CollapsibleSummary/CollapsibleSummary", () => ({
  default: ({ totalLabel, totalAmount, renderDetails, defaultExpanded, customClass }) => (
    <div data-testid="collapsible-summary" data-custom-class={customClass}>
      <div data-testid="total-label">{totalLabel}</div>
      <div data-testid="total-amount">{totalAmount}</div>
      <div data-testid="expanded">{defaultExpanded ? "true" : "false"}</div>
      <div data-testid="details">{renderDetails()}</div>
    </div>
  ),
}));

vi.spyOn(ExpensesUtils, "calculatePartsTotals");

describe("PartsSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render with default props", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 0,
      partsSubTotal: 0,
      partsReimbursementRate: 0,
      additionalReimbursement: 0,
      totalAmount: 0,
    });

    render(<PartsSummary />);

    expect(screen.getByTestId("collapsible-summary")).toBeInTheDocument();
    expect(screen.getByTestId("total-label")).toHaveTextContent("Total Amount");
  });

  it("should call calculatePartsTotals with partsData, reimbursementRate, and isCaseData", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 10,
      additionalReimbursement: 10,
      totalAmount: 110,
    });

    const partsData = [{ partType: "Service Part", quantity: 1, unitPrice: 100 }];

    render(<PartsSummary partsData={partsData} reimbursementRate={10} isCaseData={false} />);

    expect(ExpensesUtils.calculatePartsTotals).toHaveBeenCalledWith(partsData, 10, false);
  });

  it("should pass isCaseData=true to calculatePartsTotals when prop is true", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 10,
      additionalReimbursement: 20,
      totalAmount: 120,
    });

    const partsData = [{ type: "Part", quantity: 1, unitPrice: 100 }];

    render(<PartsSummary partsData={partsData} reimbursementRate={10} isCaseData={true} />);

    expect(ExpensesUtils.calculatePartsTotals).toHaveBeenCalledWith(partsData, 10, true);
  });

  it("should format total amount correctly", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 0,
      additionalReimbursement: 0,
      totalAmount: 100.5,
    });

    render(<PartsSummary partsData={[]} />);

    expect(screen.getByTestId("total-amount")).toHaveTextContent("100.50");
  });

  it("should render detailed breakdown table", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 5,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 95,
      partsReimbursementRate: 10,
      additionalReimbursement: 9.5,
      totalAmount: 104.5,
    });

    render(<PartsSummary partsData={[]} />);

    expect(screen.getByText("Discount")).toBeInTheDocument();
    expect(screen.getByText("Before Discount")).toBeInTheDocument();
    expect(screen.getByText("After Discount")).toBeInTheDocument();
    expect(screen.getByText("Parts Discount")).toBeInTheDocument();
    const subTotalElements = screen.getAllByText("Parts and Accessories Sub Total");
    expect(subTotalElements).toHaveLength(2);
    expect(screen.getByText("Parts Reimbursement")).toBeInTheDocument();
    expect(screen.getByText("Additional Reimbursement")).toBeInTheDocument();
    const totalAmountElements = screen.getAllByText("Total Amount");
    expect(totalAmountElements.length).toBeGreaterThan(0);
  });

  it("should display formatted currency values in breakdown", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 10.5,
      partsAndAccessoriesSubTotal: 200.75,
      partsSubTotal: 190.25,
      partsReimbursementRate: 15,
      additionalReimbursement: 28.54,
      totalAmount: 218.79,
    });

    const { container } = render(<PartsSummary partsData={[]} />);

    expect(container.textContent).toContain("10.50");
    expect(container.textContent).toContain("200.75");
    expect(container.textContent).toContain("190.25");
    expect(container.textContent).toContain("28.54");
    expect(container.textContent).toContain("218.79");
  });

  it("should display formatted percentage for reimbursement rate", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 12.5,
      additionalReimbursement: 12.5,
      totalAmount: 112.5,
    });

    const { container } = render(<PartsSummary partsData={[]} />);

    expect(container.textContent).toContain("12.50%");
  });

  it("should set defaultExpanded to false", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 0,
      partsSubTotal: 0,
      partsReimbursementRate: 0,
      additionalReimbursement: 0,
      totalAmount: 0,
    });

    render(<PartsSummary />);

    expect(screen.getByTestId("expanded")).toHaveTextContent("false");
  });

  it("should apply custom class", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 0,
      partsSubTotal: 0,
      partsReimbursementRate: 0,
      additionalReimbursement: 0,
      totalAmount: 0,
    });

    render(<PartsSummary />);

    const summary = screen.getByTestId("collapsible-summary");
    expect(summary).toHaveAttribute("data-custom-class", "parts-summary");
  });

  it("should handle zero reimbursement rate", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 0,
      additionalReimbursement: 0,
      totalAmount: 100,
    });

    const { container } = render(<PartsSummary partsData={[]} reimbursementRate={0} />);

    expect(container.textContent).toContain("0.00%");
  });

  it("should render table structure correctly", () => {
    ExpensesUtils.calculatePartsTotals.mockReturnValue({
      partsDiscount: 0,
      partsAndAccessoriesSubTotal: 100,
      partsSubTotal: 100,
      partsReimbursementRate: 10,
      additionalReimbursement: 10,
      totalAmount: 110,
    });

    const { container } = render(<PartsSummary partsData={[]} />);

    const table = container.querySelector(".parts-summary-table");
    expect(table).toBeInTheDocument();

    const thead = table.querySelector("thead");
    expect(thead).toBeInTheDocument();

    const tbody = table.querySelector("tbody");
    expect(tbody).toBeInTheDocument();

    const rows = tbody.querySelectorAll("tr");
    expect(rows).toHaveLength(3);
  });
});
