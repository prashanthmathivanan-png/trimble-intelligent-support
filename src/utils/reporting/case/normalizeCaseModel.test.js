import { describe, it, expect } from "vitest";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { normalizeFromTicketData } from "./normalizeCaseModel";

describe("normalizeCaseModel", () => {
  describe("normalizeFromTicketData", () => {
    it("builds a case export model from ticketData without comments or emails", () => {
      const ticketData = {
        caseNumber: "CASE-100",
        caseType: CASE_TYPES.DEALER_WARRANTY_CLAIM,
        externalCaseStatus: "Open",
        origin: "SEP",
        mtpCaseNumber: "",
        submittedAt: "2026-01-15",
        productInformation: { serialNumber: "SN-1", partNumber: "PN-1" },
        problemDescription: { subject: "Failed unit" },
        requestor: { technicianEmail: "tech@example.com" },
        expenses: { partsTable: [] },
        resolution: { totalAmount: "100" },
        attachments: [{ fileName: "photo.jpg" }],
      };

      const model = normalizeFromTicketData(ticketData, CASE_TYPES.DEALER_WARRANTY_CLAIM);

      expect(model.source).toBe("case");
      expect(model.documentId).toBe("CASE-100");
      expect(model.title).toContain("CASE-100");
      expect(model.statusLabel).toBe("Open");
      expect(model.sections.productInformation.serialNumber).toBe("SN-1");
      expect(model.sections.resolution.totalAmount).toBe("100");
      expect(model).not.toHaveProperty("attachments");
      expect(model).not.toHaveProperty("comments");
      expect(model).not.toHaveProperty("emails");
    });

    it("uses viewSections for RMA repair including expenses", () => {
      const ticketData = {
        caseNumber: "RMA-1",
        rmaProductInformation: { serialNumber: "S1" },
        rmaCaseType: { requestReason: "Repair" },
        rmaProblem: { subject: "Broken" },
        rmaRequestor: { contact: "A" },
        rmaExpenses: { partsTable: [{ partNumber: "P1" }] },
      };

      const model = normalizeFromTicketData(ticketData, CASE_TYPES.RMA_REPAIR);

      expect(model.sections.rmaProductInformation).toBeDefined();
      expect(model.sections.rmaExpenses.partsTable).toHaveLength(1);
    });

    it("filters RMA resolution fields to the case-type headerFields allowlist", () => {
      const ticketData = {
        caseNumber: "RMA-2",
        rmaProductInformation: { serialNumber: "S1" },
        resolution: {
          dateApprovedAndClosed: "1 Jan - 2 Jan",
          poNumber: "PO-1",
          totalAmount: "$30.00",
          replacementSalesOrder: "SO-999",
          orderBookedAndClosed: "N/A - N/A",
        },
      };

      const model = normalizeFromTicketData(ticketData, CASE_TYPES.RMA_REPAIR);

      expect(model.sections.resolution.dateApprovedAndClosed).toBe("1 Jan - 2 Jan");
      expect(model.sections.resolution.poNumber).toBe("PO-1");
      expect(model.sections.resolution.totalAmount).toBe("$30.00");
      expect(model.sections.resolution.replacementSalesOrder).toBeUndefined();
      expect(model.sections.resolution.orderBookedAndClosed).toBeUndefined();
    });

    it("always surfaces currency expense sections when present even if omitted from section config", () => {
      const ticketData = {
        caseNumber: "CASE-3",
        basicInformation: { subject: "Help" },
        expenses: { partsTable: [{ partNumber: "P-9" }] },
      };

      const model = normalizeFromTicketData(ticketData, CASE_TYPES.SUPPORT_TICKET);

      expect(model.sections.expenses.partsTable[0].partNumber).toBe("P-9");
    });
  });
});
