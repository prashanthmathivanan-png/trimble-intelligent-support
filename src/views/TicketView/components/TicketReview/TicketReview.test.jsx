import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketReview from "./TicketReview";
import { expectAllSectionsRendered, expectAllSectionsHaveProps } from "../../../../test-utils";
import { CASE_TYPES } from "../../../../enums/caseTypes";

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

vi.mock("../../../../components/ticketsegments/ProductInformation/ProductInformation", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="product-information"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      product-information
    </div>
  ),
}));

vi.mock("../../../../components/ticketsegments/ProblemDescription/ProblemDescription", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="problem-description"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      problem-description
    </div>
  ),
}));

vi.mock("../../../../components/ticketsegments/Requestor/Requestor", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="requestor"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      requestor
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
      expenses
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaProductInformation/RmaProductInformation", () => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid="rma-product-information"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      rma-product-information
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaCaseType/RmaCaseType", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-case-type"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-case-type
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaProblemDescription/RmaProblemDescription", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-problem-description"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-problem-description
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaMisshipmentProblem/RmaMisshipmentProblem", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-misshipment-problem"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-misshipment-problem
    </div>
  ),
}));

vi.mock(
  "../../../../components/rmasegments/UpgradeProblemDescription/UpgradeProblemDescription",
  () => ({
    default: ({ send, isDisabled, machineState, isDraft }) => (
      <div
        data-testid="rma-upgrade-problem"
        data-disabled={isDisabled}
        data-has-send={!!send}
        data-has-state={!!machineState}
        data-is-draft={!!isDraft}
      >
        rma-upgrade-problem
      </div>
    ),
  })
);

vi.mock("../../../../components/rmasegments/RmaSalesReturnProblem/RmaSalesReturnProblem", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-sales-return-problem"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-sales-return-problem
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaRequestor/RmaRequestor", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-requestor"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-requestor
    </div>
  ),
}));

vi.mock("../../../../components/rmasegments/RmaExpenses/RmaExpenses", () => ({
  default: ({ send, isDisabled, machineState, isDraft }) => (
    <div
      data-testid="rma-expenses"
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
      data-is-draft={!!isDraft}
    >
      rma-expenses
    </div>
  ),
}));

describe("TicketReview", () => {
  const mockState = { context: { formData: {} } };
  const mockSend = vi.fn();

  const sectionTestIds = ["product-information", "problem-description", "requestor", "expenses"];

  const renderTicketReview = (loading = false) => {
    return render(<TicketReview state={mockState} send={mockSend} loading={loading} />);
  };

  describe("Loading State", () => {
    it("should render loading state", () => {
      renderTicketReview(true);
      expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
    });

    it("should render loader with correct props", () => {
      renderTicketReview(true);

      const loader = screen.getByTestId("modus-wc-loader");
      expect(loader).toHaveAttribute("data-size", "lg");
      expect(loader).toHaveAttribute("data-color", "accent");
      expect(loader).toHaveAttribute("data-variant", "spinner");
      expect(loader).toHaveAttribute("data-slot", "icon");
      expect(loader).toHaveAttribute("aria-label", "Loading case data");
    });

    it("should not render sections when loading", () => {
      renderTicketReview(true);

      sectionTestIds.forEach((testId) => {
        expect(screen.queryByTestId(testId)).not.toBeInTheDocument();
      });
    });
  });

  describe("Sections Rendering", () => {
    it("should render all sections when not loading", () => {
      renderTicketReview(false);
      expectAllSectionsRendered(sectionTestIds);
    });

    it("should pass isDisabled=true to all sections", () => {
      renderTicketReview(false);
      expectAllSectionsHaveProps(sectionTestIds, { disabled: "true" });
    });

    it("should pass state to all sections", () => {
      renderTicketReview(false);
      expectAllSectionsHaveProps(sectionTestIds, { "has-state": "true" });
    });

    it("should pass send function to all sections", () => {
      renderTicketReview(false);
      expectAllSectionsHaveProps(sectionTestIds, { "has-send": "true" });
    });
  });

  describe("Container Structure", () => {
    it("should render container structure", () => {
      const { container } = renderTicketReview(false);

      expect(container.querySelector(".ticket-review-container")).toBeInTheDocument();
      expect(container.querySelector(".ticket-review-sections-container")).toBeInTheDocument();
    });

    it("should render four section containers", () => {
      const { container } = renderTicketReview(false);

      const sections = container.querySelectorAll(".ticket-review-section");
      expect(sections).toHaveLength(4);
    });
  });

  describe("RMA family sections", () => {
    const rmaSectionTestIds = [
      "rma-product-information",
      "rma-case-type",
      "rma-problem-description",
      "rma-requestor",
    ];
    const rmaSections = ["rmaProductInformation", "rmaCaseType", "rmaProblem", "rmaRequestor"];

    const renderRmaTicketReview = () =>
      render(
        <TicketReview
          state={mockState}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

    it("should render the RMA family sections (not the warranty fallback) for the shared filterKey", () => {
      renderRmaTicketReview();
      expectAllSectionsRendered(rmaSectionTestIds);

      expect(screen.queryByTestId("problem-description")).not.toBeInTheDocument();
      expect(screen.queryByTestId("requestor")).not.toBeInTheDocument();
    });

    it("should render RMA sections as disabled with no isDraft (no live re-fetch triggers)", () => {
      renderRmaTicketReview();

      rmaSectionTestIds.forEach((testId) => {
        const el = screen.getByTestId(testId);
        expect(el).toHaveAttribute("data-disabled", "true");
      });

      expect(screen.getByTestId("rma-case-type")).toHaveAttribute("data-is-draft", "false");
      expect(screen.getByTestId("rma-problem-description")).toHaveAttribute(
        "data-is-draft",
        "false"
      );
      expect(screen.getByTestId("rma-requestor")).toHaveAttribute("data-is-draft", "false");
    });

    it("should render misshipment Problem for a misshipment case", () => {
      render(
        <TicketReview
          state={{
            context: {
              formData: {
                rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
              },
            },
          }}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-misshipment-problem")).toBeInTheDocument();
      expect(screen.getByTestId("rma-misshipment-problem")).toHaveAttribute(
        "data-disabled",
        "true"
      );
      expect(screen.queryByTestId("rma-problem-description")).not.toBeInTheDocument();
    });

    it("should render sales-return Problem for a sales return case", () => {
      render(
        <TicketReview
          state={{
            context: {
              formData: {
                rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN },
              },
            },
          }}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-sales-return-problem")).toBeInTheDocument();
      expect(screen.queryByTestId("rma-problem-description")).not.toBeInTheDocument();
      expect(screen.queryByTestId("rma-misshipment-problem")).not.toBeInTheDocument();
    });

    it("should render upgrade Problem for an upgrade case", () => {
      render(
        <TicketReview
          state={{
            context: {
              formData: {
                rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
              },
            },
          }}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-upgrade-problem")).toBeInTheDocument();
      expect(screen.queryByTestId("rma-problem-description")).not.toBeInTheDocument();
    });

    it("should remount the Problem section when classification changes", () => {
      const { rerender } = render(
        <TicketReview
          state={{
            context: {
              formData: { rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_REPAIR } },
            },
          }}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-problem-description")).toBeInTheDocument();

      rerender(
        <TicketReview
          state={{
            context: {
              formData: { rmaCaseType: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT } },
            },
          }}
          send={mockSend}
          loading={false}
          sections={rmaSections}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-misshipment-problem")).toBeInTheDocument();
      expect(screen.queryByTestId("rma-problem-description")).not.toBeInTheDocument();
    });

    it("should render the RMA Repair expense section when included in viewSections", () => {
      render(
        <TicketReview
          state={mockState}
          send={mockSend}
          loading={false}
          sections={[
            "rmaProductInformation",
            "rmaCaseType",
            "rmaProblem",
            "rmaRequestor",
            "rmaExpenses",
          ]}
          caseTypeKey="rmaDefectivePart"
        />
      );

      expect(screen.getByTestId("rma-expenses")).toHaveAttribute("data-disabled", "true");
      expect(screen.queryByTestId("expenses")).not.toBeInTheDocument();
    });
  });
});
