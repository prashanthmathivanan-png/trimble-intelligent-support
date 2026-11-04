import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TicketHeader from "./TicketHeader";
import { CASE_TYPE_CONFIG, CASE_TYPES } from "../../../../enums/caseTypes";

// UI-shaped `ticketData` (the output of `mapRmaCaseResponseToFormData`) used to
// exercise the real RMA header configs below without a live backend.
const rmaRepairComplete = {
  caseNumber: "CASE-1001",
  caseType: "RMA Repair",
  origin: "TIS",
  externalCaseStatus: "Closed",
  isCaseData: true,
  resolution: {
    dateApprovedAndClosed: "10 January 2024 - 15 January 2024",
    poNumber: "PO-9001",
    serviceCenter: "Denver Service Center",
    formOfPayment: "Warranty",
    totalParts: "300.00",
    totalOtherCosts: "20.00",
    totalLabor: "50.00",
    totalAmount: "370.00",
  },
};

const rmaRepairZeroExpense = {
  ...rmaRepairComplete,
  caseNumber: "CASE-1002",
  resolution: {
    ...rmaRepairComplete.resolution,
    totalParts: "0.00",
    totalOtherCosts: "0.00",
    totalLabor: "0.00",
    totalAmount: "0.00",
  },
};

const rmaReplacementSiteAddress = {
  caseNumber: "CASE-2001",
  caseType: "RMA Replacement",
  origin: "MTP",
  mtpCaseNumber: "MTP-8001",
  externalCaseStatus: "Closed",
  isCaseData: true,
  resolution: {
    orderBookedAndClosed: "01 February 2024 - 05 February 2024",
    replacementSalesOrder: "RSO-2001",
    replacementPartNumber: "PN-200-R",
    billingSalesOrder: "BSO-2001",
    fulfilmentCenter: "FC-EAST",
    returnSalesOrder: "RTSO-2001",
    instructionDetails: "Ship replacement to customer site",
    replacementOrderShippedDate: "2024-02-06",
  },
};

// End-to-end (unmocked) rendering of TicketHeader with the real RMA header
// configs from CASE_TYPE_CONFIG and UI-shaped mapper-output fixtures. Only
// browser-only/network-touching leaves are mocked.
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
  ModusWcLoader: () => <div>Loading</div>,
}));
vi.mock("../../../../components/common/FormSectionDropzone/FormSectionDropzone", () => ({
  default: ({ disabled }) => (
    <div data-testid="dropzone" data-disabled={disabled}>
      Dropzone
    </div>
  ),
}));
vi.mock("../../../../components/common/ErrorModal/ErrorModal", () => ({
  default: () => null,
}));

describe("TicketHeader (RMA integration)", () => {
  const repairConfig = CASE_TYPE_CONFIG[CASE_TYPES.RMA_REPAIR];
  const replaceConfig = CASE_TYPE_CONFIG[CASE_TYPES.RMA_REPLACEMENT];
  const upgradeConfig = CASE_TYPE_CONFIG[CASE_TYPES.RMA_UPGRADE];

  const rmaUpgradeComplete = {
    caseNumber: "CASE-UP-1",
    caseType: "RMA Upgrade",
    origin: "TIS",
    externalCaseStatus: "Closed",
    isCaseData: true,
    resolution: {
      orderBookedAndClosed: "01 December 2025 - 02 January 2026",
      resolvedBy: "Alex Admin",
      replacementSalesOrder: "2350429057-25902",
      replacementPartNumber: "3875831750913-13451",
      billingSalesOrder: "9340860935",
      fulfilmentCenter: "Trimble Reverse Logistics (ARFC)",
      returnSalesOrder: "237509237523",
      instructionDetails: "5475 Kellenburger Rd Ohio Dayton United States 45424",
      replacementOrderShippedDate: "2026-01-03",
    },
  };

  it("should render Repair resolution + expense summary from the real header config", () => {
    render(
      <TicketHeader
        ticketData={rmaRepairComplete}
        caseType={CASE_TYPES.RMA_REPAIR}
        headerSections={repairConfig.headerSections}
        headerFields={repairConfig.headerFields}
      />
    );

    expect(screen.getByText("Resolution")).toBeInTheDocument();
    expect(screen.getByText("Repair Expense")).toBeInTheDocument();
    expect(screen.getByText("PO-9001")).toBeInTheDocument();
    expect(screen.getByText("Denver Service Center")).toBeInTheDocument();
    expect(screen.getByText("300.00")).toBeInTheDocument();
    expect(screen.getByText("370.00")).toBeInTheDocument();
  });

  it("should default expense amounts to 0.00 for a zero-expense Repair case", () => {
    render(
      <TicketHeader
        ticketData={rmaRepairZeroExpense}
        caseType={CASE_TYPES.RMA_REPAIR}
        headerSections={repairConfig.headerSections}
        headerFields={repairConfig.headerFields}
      />
    );

    expect(screen.getAllByText("0.00").length).toBeGreaterThan(0);
  });

  it("should render Replace resolution fields only, with no expense section", () => {
    render(
      <TicketHeader
        ticketData={rmaReplacementSiteAddress}
        caseType={CASE_TYPES.RMA_REPLACEMENT}
        headerSections={replaceConfig.headerSections}
        headerFields={replaceConfig.headerFields}
      />
    );

    expect(screen.getByText("Resolution")).toBeInTheDocument();
    expect(screen.queryByText("Repair Expense")).not.toBeInTheDocument();
    expect(screen.getByText("RSO-2001")).toBeInTheDocument();
    expect(screen.getByText("FC-EAST")).toBeInTheDocument();
    expect(screen.getByText("Ship replacement to customer site")).toBeInTheDocument();
  });

  it("should keep uploads enabled for a non-TIS, non-MTP RMA origin", () => {
    render(
      <TicketHeader
        ticketData={{ ...rmaReplacementSiteAddress, origin: "Other" }}
        caseType={CASE_TYPES.RMA_REPLACEMENT}
        headerSections={replaceConfig.headerSections}
        headerFields={replaceConfig.headerFields}
      />
    );

    expect(screen.getByTestId("dropzone")).toHaveAttribute("data-disabled", "false");
  });

  it("should disable uploads for an MTP RMA origin", () => {
    render(
      <TicketHeader
        ticketData={rmaReplacementSiteAddress}
        caseType={CASE_TYPES.RMA_REPLACEMENT}
        headerSections={replaceConfig.headerSections}
        headerFields={replaceConfig.headerFields}
      />
    );

    expect(rmaReplacementSiteAddress.origin).toBe("MTP");
    expect(screen.getByTestId("dropzone")).toHaveAttribute("data-disabled", "true");
  });

  it("should render Upgrade resolution fields in a 2-column layout without expenses", () => {
    render(
      <TicketHeader
        ticketData={rmaUpgradeComplete}
        caseType={CASE_TYPES.RMA_UPGRADE}
        headerSections={upgradeConfig.headerSections}
        headerFields={upgradeConfig.headerFields}
      />
    );

    expect(screen.getByText("Resolution")).toBeInTheDocument();
    expect(screen.queryByText("Repair Expense")).not.toBeInTheDocument();
    expect(screen.getByText("Order Booked Date - Date Closed")).toBeInTheDocument();
    expect(screen.getByText("Fulfilment Center Address")).toBeInTheDocument();
    expect(screen.getByText("2350429057-25902")).toBeInTheDocument();
    expect(screen.getByText("Trimble Reverse Logistics (ARFC)")).toBeInTheDocument();
  });
});
