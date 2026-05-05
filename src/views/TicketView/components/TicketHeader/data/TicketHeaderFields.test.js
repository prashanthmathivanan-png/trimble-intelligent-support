import { describe, it, expect } from "vitest";
import { ticketHeaderFields, ticketHeaderSections } from "./TicketHeaderFields";

describe("TicketHeaderFields", () => {
  describe("ticketHeaderFields", () => {
    it("should export an array of field definitions", () => {
      expect(Array.isArray(ticketHeaderFields)).toBe(true);
      expect(ticketHeaderFields.length).toBeGreaterThan(0);
    });

    it("should have all required properties for each field", () => {
      ticketHeaderFields.forEach((field) => {
        expect(field).toHaveProperty("id");
        expect(field).toHaveProperty("label");
        expect(field).toHaveProperty("type");
        expect(field).toHaveProperty("section");
        expect(field).toHaveProperty("subsection");
      });
    });

    it("should contain resolution section fields", () => {
      const resolutionFields = ticketHeaderFields.filter(
        (f) => f.section === "resolution",
      );
      expect(resolutionFields.length).toBeGreaterThan(0);

      const dateField = resolutionFields.find(
        (f) => f.id === "dateApprovedAndClosed",
      );
      expect(dateField).toBeDefined();
      expect(dateField.subsection).toBe("dateInfo");
      expect(dateField.readonly).toBe(true);

      const commentsField = resolutionFields.find(
        (f) => f.id === "additionalComments",
      );
      expect(commentsField).toBeDefined();
      expect(commentsField.subsection).toBe("repairDetails");
      expect(commentsField.fullWidth).toBe(true);
    });

    it("should contain expense section fields", () => {
      const expenseFields = ticketHeaderFields.filter(
        (f) => f.section === "expense",
      );
      expect(expenseFields.length).toBeGreaterThan(0);

      const expectedFields = [
        "totalParts",
        "totalOtherCosts",
        "totalLabor",
        "totalAmount",
      ];
      expectedFields.forEach((fieldId) => {
        const field = expenseFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
        expect(field.subsection).toBe("afterDiscount");
        expect(field.type).toBe("info");
      });
    });

    it("should have all expense fields as full width and adjacent", () => {
      const expenseFields = ticketHeaderFields.filter(
        (f) => f.section === "expense",
      );
      expenseFields.forEach((field) => {
        expect(field.fullWidth).toBe(true);
        expect(field.adjacent).toBe(true);
      });
    });

    it("should have totalLabor with custom class", () => {
      const totalLaborField = ticketHeaderFields.find(
        (f) => f.id === "totalLabor",
      );
      expect(totalLaborField.customClass).toBe("total-labor-row");
    });

    it("should have totalAmount with adjacent class", () => {
      const totalAmountField = ticketHeaderFields.find(
        (f) => f.id === "totalAmount",
      );
      expect(totalAmountField.adjacentClass).toBe("total-amount-row");
    });

    it("should have all fields as info type", () => {
      ticketHeaderFields.forEach((field) => {
        expect(field.type).toBe("info");
      });
    });
  });

  describe("ticketHeaderSections", () => {
    it("should export section metadata object", () => {
      expect(ticketHeaderSections).toBeDefined();
      expect(typeof ticketHeaderSections).toBe("object");
    });

    it("should contain resolution section with subsections", () => {
      expect(ticketHeaderSections.resolution).toBeDefined();
      expect(ticketHeaderSections.resolution.title).toBe("Resolution");
      expect(ticketHeaderSections.resolution.subsections).toBeDefined();
      expect(
        ticketHeaderSections.resolution.subsections.dateInfo,
      ).toBeDefined();
      expect(
        ticketHeaderSections.resolution.subsections.repairDetails,
      ).toBeDefined();
    });

    it("should contain expense section with subsections", () => {
      expect(ticketHeaderSections.expense).toBeDefined();
      expect(ticketHeaderSections.expense.title).toBe("Repair Expense");
      expect(ticketHeaderSections.expense.subsections).toBeDefined();
      expect(
        ticketHeaderSections.expense.subsections.afterDiscount,
      ).toBeDefined();
      expect(ticketHeaderSections.expense.subsections.afterDiscount.title).toBe(
        "Amount Summary",
      );
    });

    it("should have all subsections with titles", () => {
      Object.values(ticketHeaderSections).forEach((section) => {
        expect(section).toHaveProperty("title");
        if (section.subsections) {
          Object.values(section.subsections).forEach((subsection) => {
            expect(subsection).toHaveProperty("title");
          });
        }
      });
    });
  });
});
