import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import PartsSummary, { calculatePartsTotals } from "./PartsSummary";

// Mock CollapsibleSummary component
vi.mock(
  "../../../../../../components/common/CollapsibleSummary/CollapsibleSummary",
  () => ({
    default: vi.fn(
      ({
        totalLabel,
        totalAmount,
        renderDetails,
        defaultExpanded,
        customClass,
      }) => (
        <div data-testid="collapsible-summary" className={customClass}>
          <div data-testid="total-label">{totalLabel}</div>
          <div data-testid="total-amount">{totalAmount}</div>
          <div data-testid="details">{renderDetails && renderDetails()}</div>
        </div>
      ),
    ),
  }),
);

describe("PartsSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<PartsSummary partsData={[]} />);
    expect(screen.getByTestId("collapsible-summary")).toBeInTheDocument();
  });

  it("displays correct total label", () => {
    render(<PartsSummary partsData={[]} />);
    expect(screen.getByTestId("total-label")).toHaveTextContent("Total Amount");
  });

  it("displays total amount for empty data", () => {
    render(<PartsSummary partsData={[]} />);
    expect(screen.getByTestId("total-amount")).toHaveTextContent("0.00");
  });

  it("calculates total for parts without accessories", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
      { partNumber: "PART-002", quantity: 1, unitPrice: 20, accessory: "None" },
    ];
    render(<PartsSummary partsData={partsData} />);
    expect(screen.getByTestId("total-amount")).toHaveTextContent("40.00");
  });

  it("calculates total for parts with accessories", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
      {
        partNumber: "ACC-001",
        quantity: 1,
        unitPrice: 5,
        accessory: "Accessory",
      },
    ];
    render(<PartsSummary partsData={partsData} />);
    expect(screen.getByTestId("total-amount")).toHaveTextContent("25.00");
  });

  it("applies custom class", () => {
    render(<PartsSummary partsData={[]} />);
    expect(screen.getByTestId("collapsible-summary")).toHaveClass(
      "parts-summary",
    );
  });

  it("renders details section", () => {
    render(<PartsSummary partsData={[]} />);
    expect(screen.getByTestId("details")).toBeInTheDocument();
  });

  it("handles missing partsData prop", () => {
    render(<PartsSummary />);
    expect(screen.getByTestId("total-amount")).toHaveTextContent("0.00");
  });
});

describe("calculatePartsTotals", () => {
  it("returns zero totals for empty data", () => {
    const totals = calculatePartsTotals([]);
    expect(totals.totalAmount).toBe(0);
    expect(totals.partsSubTotal).toBe(0);
    expect(totals.accessoriesSubTotal).toBe(0);
  });

  it("calculates parts subtotal correctly", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
      { partNumber: "PART-002", quantity: 1, unitPrice: 20, accessory: "None" },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(40);
  });

  it("calculates accessories subtotal correctly", () => {
    const partsData = [
      {
        partNumber: "ACC-001",
        quantity: 2,
        unitPrice: 5,
        accessory: "Accessory",
      },
      {
        partNumber: "ACC-002",
        quantity: 1,
        unitPrice: 10,
        accessory: "Accessory",
      },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.accessoriesSubTotal).toBe(20);
  });

  it("separates parts and accessories correctly", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
      {
        partNumber: "ACC-001",
        quantity: 1,
        unitPrice: 5,
        accessory: "Accessory",
      },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(20);
    expect(totals.accessoriesSubTotal).toBe(5);
    expect(totals.partsAndAccessoriesSubTotal).toBe(25);
  });

  it("handles missing quantity field", () => {
    const partsData = [
      { partNumber: "PART-001", unitPrice: 10, accessory: "None" },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(10); // Default quantity is 1
  });

  it("handles missing unitPrice field", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, accessory: "None" },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(0); // Default unitPrice is 0
  });

  it("handles missing accessory field", () => {
    const partsData = [{ partNumber: "PART-001", quantity: 2, unitPrice: 10 }];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(20); // Treated as non-accessory
  });

  it("calculates discount correctly", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsDiscount).toBe(0); // Currently placeholder
    expect(totals.beforeDiscount).toBe(20);
    expect(totals.afterDiscount).toBe(20);
  });

  it("calculates total amount correctly", () => {
    const partsData = [
      { partNumber: "PART-001", quantity: 2, unitPrice: 10, accessory: "None" },
      {
        partNumber: "ACC-001",
        quantity: 1,
        unitPrice: 5,
        accessory: "Accessory",
      },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.totalAmount).toBe(25);
  });

  it("handles string numbers correctly", () => {
    const partsData = [
      {
        partNumber: "PART-001",
        quantity: "2",
        unitPrice: "10.50",
        accessory: "None",
      },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(21);
  });

  it("handles invalid numbers correctly", () => {
    const partsData = [
      {
        partNumber: "PART-001",
        quantity: "invalid",
        unitPrice: "invalid",
        accessory: "None",
      },
    ];
    const totals = calculatePartsTotals(partsData);
    expect(totals.partsSubTotal).toBe(0);
  });
});
