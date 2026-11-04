import { render, screen } from "@testing-library/react";
import RmaExpenses from "./RmaExpenses";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div data-testid="typography">{children}</div>,
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name, description }) => (
    <div data-testid="form-section-header" data-number={number} data-description={description}>
      {name}
    </div>
  ),
}));

vi.mock("../../ticketsegments/Expenses/components/AccountSummary/AccountSummary", () => ({
  default: ({ partsTotal, labourTotal, otherTotal, currency }) => (
    <div
      data-testid="account-summary"
      data-parts-total={partsTotal}
      data-labour-total={labourTotal}
      data-other-total={otherTotal}
      data-currency={currency}
    >
      Account Summary
    </div>
  ),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: [{ fields }],
    getGridRowClassName: () => "grid-row",
    getFieldClassName: () => "grid-field",
  }),
  renderField: ({ field, isDisabled }) => (
    <div data-testid={`rendered-field-${field.id}`} data-disabled={isDisabled}>
      {field.label}
    </div>
  ),
}));

describe("RmaExpenses", () => {
  const buildMachineState = (rmaExpenses = {}) => ({
    context: {
      formData: {
        isCaseData: true,
        rmaExpenses,
      },
    },
  });

  it("renders the RMA expense section as read-only view-case content", () => {
    render(
      <RmaExpenses
        isDisabled={false}
        machineState={buildMachineState({
          sectionNumber: "5",
          customExpensesTitle: "Expense Details",
          partsTable: [{ id: "part-1", partNumber: "PN-1", totalPartCost: 100 }],
          laborTable: [
            { id: "labor-1", totalLaborCost: "120.00" },
            { id: "labor-2", totalLaborCost: "40.00" },
          ],
          chargesTable: [{ id: "charge-1", total: 35 }],
          totalLabor: 160,
          accountRates: { currency: "USD", reimbursementRate: 0 },
        })}
      />
    );

    expect(screen.getByTestId("rma-expenses")).toBeInTheDocument();
    expect(screen.getByTestId("form-section-header")).toHaveAttribute("data-number", "5");
    expect(screen.getByTestId("rendered-field-partsTable")).toHaveAttribute(
      "data-disabled",
      "true"
    );
    expect(screen.getByTestId("account-summary")).toHaveAttribute("data-currency", "USD");
    expect(screen.getByTestId("account-summary")).toHaveAttribute("data-parts-total", "100");
    expect(screen.getByTestId("account-summary")).toHaveAttribute("data-labour-total", "160");
    expect(screen.getByTestId("account-summary")).toHaveAttribute("data-other-total", "35");
  });
});
