import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AccountSummary from "./AccountSummary";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, weight, customClass }) => (
    <div
      data-testid="modus-wc-typography"
      data-weight={weight}
      data-custom-class={customClass}
    >
      {children}
    </div>
  ),
}));

describe("AccountSummary", () => {
  it("should render the component with title", () => {
    render(<AccountSummary />);

    expect(screen.getByText("Total Expense Summary")).toBeInTheDocument();
  });

  it("should display all summary items", () => {
    render(
      <AccountSummary
        partsTotal={100}
        labourTotal={50}
        otherTotal={25}
        currency="USD"
      />,
    );

    expect(
      screen.getByText("Total Parts and Accessories Amount"),
    ).toBeInTheDocument();
    expect(screen.getByText("Total Labour Amount")).toBeInTheDocument();
    expect(screen.getByText("Total Other Amount")).toBeInTheDocument();
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
  });

  it("should format USD currency correctly", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={100.5}
        labourTotal={50.25}
        otherTotal={25.75}
        currency="USD"
      />,
    );

    expect(container.textContent).toContain("$100.50");
    expect(container.textContent).toContain("$50.25");
    expect(container.textContent).toContain("$25.75");
    expect(container.textContent).toContain("$176.50");
  });

  it("should format EUR currency correctly", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={100}
        labourTotal={50}
        otherTotal={25}
        currency="EUR"
      />,
    );

    expect(container.textContent).toContain("€100.00");
    expect(container.textContent).toContain("€50.00");
    expect(container.textContent).toContain("€25.00");
    expect(container.textContent).toContain("€175.00");
  });

  it("should calculate total amount correctly", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={150}
        labourTotal={75}
        otherTotal={50}
        currency="USD"
      />,
    );

    expect(container.textContent).toContain("$275.00");
  });

  it("should handle zero values", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={0}
        labourTotal={0}
        otherTotal={0}
        currency="USD"
      />,
    );

    expect(container.textContent).toContain("$0.00");
  });

  it("should use default values when props not provided", () => {
    const { container } = render(<AccountSummary />);

    const summaryRows = container.querySelectorAll(".expenses-summary-row");
    expect(summaryRows).toHaveLength(4);
  });

  it("should apply total row class to total amount", () => {
    const { container } = render(
      <AccountSummary partsTotal={100} currency="USD" />,
    );

    const totalRows = container.querySelectorAll(".expenses-summary-total");
    expect(totalRows).toHaveLength(1);
  });

  it("should render with semibold typography", () => {
    render(<AccountSummary />);

    const typography = screen.getByTestId("modus-wc-typography");
    expect(typography).toHaveAttribute("data-weight", "semibold");
  });

  it("should apply custom class to typography", () => {
    render(<AccountSummary />);

    const typography = screen.getByTestId("modus-wc-typography");
    expect(typography).toHaveAttribute(
      "data-custom-class",
      "table-wizard-text-size",
    );
  });

  it("should handle negative values", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={-50}
        labourTotal={100}
        otherTotal={25}
        currency="USD"
      />,
    );

    expect(container.textContent).toContain("$-50.00");
    expect(container.textContent).toContain("$75.00");
  });

  it("should handle decimal precision", () => {
    const { container } = render(
      <AccountSummary
        partsTotal={99.999}
        labourTotal={50.001}
        otherTotal={25.5}
        currency="USD"
      />,
    );

    expect(container.textContent).toContain("$100.00");
    expect(container.textContent).toContain("$50.00");
    expect(container.textContent).toContain("$25.50");
  });
});
