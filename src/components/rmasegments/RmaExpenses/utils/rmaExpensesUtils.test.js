import { describe, it, expect } from "vitest";
import { calculateRmaExpensesSummary, calculateRmaExpensesTotals } from "./rmaExpensesUtils";

describe("rmaExpensesUtils", () => {
  describe("calculateRmaExpensesTotals", () => {
    it("should sum parts and other totals from table rows and use totalLabor directly", () => {
      const totals = calculateRmaExpensesTotals({
        partsTable: [{ totalPartCost: 50 }],
        laborTable: [{ totalLaborCost: "120.00" }, { totalLaborCost: "40.00" }],
        chargesTable: [{ total: 35 }],
        totalLabor: 160,
      });

      expect(totals).toEqual({
        partsTotal: 50,
        laborTotal: 160,
        chargesTotal: 35,
        grandTotal: 245,
      });
    });

    it("should default labor total to zero when totalLabor is missing", () => {
      const totals = calculateRmaExpensesTotals({
        partsTable: [],
        laborTable: [],
        chargesTable: [],
      });

      expect(totals.laborTotal).toBe(0);
    });
  });

  describe("calculateRmaExpensesSummary", () => {
    it("should calculate summary totals from API expense line items", () => {
      const totals = calculateRmaExpensesSummary({
        serviceParts: [{ totalPartCost: 100 }],
        otherCosts: [{ amount: 25 }],
        totalLabor: 50,
      });

      expect(totals).toEqual({
        totalParts: 100,
        totalOtherCosts: 25,
        totalLabor: 50,
        grandTotal: 175,
      });
    });

    it("should fall back to labor row totalLaborCost when totalLabor is absent", () => {
      const totals = calculateRmaExpensesSummary({
        serviceParts: [],
        otherCosts: [],
        labor: [{ totalLaborCost: 30 }, { totalLaborCost: 20 }],
      });

      expect(totals.totalLabor).toBe(50);
      expect(totals.grandTotal).toBe(50);
    });

    it("should return zero totals when expense arrays are empty", () => {
      const totals = calculateRmaExpensesSummary({});

      expect(totals).toEqual({
        totalParts: 0,
        totalOtherCosts: 0,
        totalLabor: 0,
        grandTotal: 0,
      });
    });
  });
});
