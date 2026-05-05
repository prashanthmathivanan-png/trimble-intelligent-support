import { describe, it, expect } from "vitest";
import {
  calculatePartsTotals,
  calculateChargesTotals,
  calculateLaborTotals,
  calculateAllExpensesTotals,
} from "./ExpensesUtils";

describe("ExpensesUtils", () => {
  describe("calculatePartsTotals", () => {
    it("should calculate totals for parts only", () => {
      const partsData = [
        { type: "Part", quantity: 2, unitPrice: 50 },
        { type: "Part", quantity: 1, unitPrice: 100 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(200);
      expect(result.totalAmount).toBe(200);
      expect(result.additionalReimbursement).toBe(0);
    });

    it("should calculate totals with reimbursement rate", () => {
      const partsData = [{ type: "Part", quantity: 1, unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 10);

      expect(result.partsSubTotal).toBe(100);
      expect(result.partsReimbursementRate).toBe(10);
      expect(result.additionalReimbursement).toBe(10);
      expect(result.totalAmount).toBe(110);
    });

    it("should calculate accessories subtotal", () => {
      const partsData = [
        { type: "Accessory", quantity: 2, unitPrice: 25 },
        { type: "Accessory", quantity: 1, unitPrice: 50 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.accessoriesSubTotal).toBe(100);
      expect(result.totalAmount).toBe(100);
    });

    it("should handle mixed parts and accessories", () => {
      const partsData = [
        { type: "Part", quantity: 1, unitPrice: 100 },
        { type: "Accessory", quantity: 2, unitPrice: 25 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(100);
      expect(result.accessoriesSubTotal).toBe(50);
      expect(result.partsAndAccessoriesSubTotal).toBe(150);
      expect(result.totalAmount).toBe(150);
    });

    it("should handle empty parts array", () => {
      const result = calculatePartsTotals([], 10);

      expect(result.partsSubTotal).toBe(0);
      expect(result.accessoriesSubTotal).toBe(0);
      expect(result.totalAmount).toBe(0);
      expect(result.additionalReimbursement).toBe(0);
    });

    it("should handle parts with no type", () => {
      const partsData = [
        { quantity: 1, unitPrice: 50 },
        { quantity: 2, unitPrice: 30 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(110);
      expect(result.accessoriesSubTotal).toBe(110);
    });

    it("should handle missing quantity (defaults to 1)", () => {
      const partsData = [{ type: "Part", unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(100);
    });

    it("should handle missing unitPrice (defaults to 0)", () => {
      const partsData = [{ type: "Part", quantity: 5 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(0);
    });

    it("should handle string numbers", () => {
      const partsData = [{ type: "Part", quantity: "2", unitPrice: "50.5" }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(101);
    });

    it("should calculate discount correctly", () => {
      const partsData = [{ type: "Part", quantity: 1, unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsDiscount).toBe(0);
      expect(result.beforeDiscount).toBe(100);
      expect(result.afterDiscount).toBe(100);
    });
  });

  describe("calculateChargesTotals", () => {
    it("should calculate total from quantity and price", () => {
      const chargesData = [
        { quantity: 2, price: 50 },
        { quantity: 1, price: 100 },
      ];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(200);
    });

    it("should use adjustedAmount when provided", () => {
      const chargesData = [{ quantity: 2, price: 50, adjustedAmount: 75 }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(75);
    });

    it("should handle empty charges array", () => {
      const result = calculateChargesTotals([]);

      expect(result.totalAmount).toBe(0);
    });

    it("should handle missing quantity (defaults to 1)", () => {
      const chargesData = [{ price: 100 }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(100);
    });

    it("should handle missing price (defaults to 0)", () => {
      const chargesData = [{ quantity: 5 }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(0);
    });

    it("should handle string numbers", () => {
      const chargesData = [{ quantity: "3", price: "25.5" }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(76.5);
    });

    it("should prefer adjustedAmount over calculated total", () => {
      const chargesData = [{ quantity: 10, price: 50, adjustedAmount: 100 }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(100);
    });

    it("should handle zero adjustedAmount", () => {
      const chargesData = [{ quantity: 2, price: 50, adjustedAmount: 0 }];

      const result = calculateChargesTotals(chargesData);

      expect(result.totalAmount).toBe(100);
    });
  });

  describe("calculateLaborTotals", () => {
    it("should calculate total from requested hours and rate", () => {
      const laborData = [{ requestedLabourHours: 5, labourChargePerHour: 60 }];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(300);
    });

    it("should use adjustedAmount when provided and non-zero", () => {
      const laborData = [
        {
          requestedLabourHours: 5,
          labourChargePerHour: 60,
          adjustedAmount: 250,
        },
      ];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(250);
    });

    it("should handle empty labor array", () => {
      const result = calculateLaborTotals([]);

      expect(result.totalAmount).toBe(0);
    });

    it("should handle missing requestedLabourHours (defaults to 0)", () => {
      const laborData = [{ labourChargePerHour: 60 }];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(0);
    });

    it("should handle missing labourChargePerHour (defaults to 0)", () => {
      const laborData = [{ requestedLabourHours: 5 }];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(0);
    });

    it("should handle string numbers", () => {
      const laborData = [
        { requestedLabourHours: "4", labourChargePerHour: "50.5" },
      ];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(202);
    });

    it("should handle zero adjustedAmount", () => {
      const laborData = [
        { requestedLabourHours: 5, labourChargePerHour: 60, adjustedAmount: 0 },
      ];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(300);
    });

    it("should sum multiple labor entries", () => {
      const laborData = [
        { requestedLabourHours: 3, labourChargePerHour: 50 },
        { requestedLabourHours: 2, labourChargePerHour: 60 },
      ];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(270);
    });
  });

  describe("calculateAllExpensesTotals", () => {
    it("should calculate combined totals from all expense types", () => {
      const formValues = {
        partsTable: [{ type: "Part", quantity: 1, unitPrice: 100 }],
        laborTable: [{ requestedLabourHours: 2, labourChargePerHour: 50 }],
        chargesTable: [{ quantity: 1, price: 50 }],
        accountRates: {
          reimbursementRate: 10,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.parts.totalAmount).toBe(110); // 100 + 10% reimbursement
      expect(result.labor.totalAmount).toBe(100);
      expect(result.charges.totalAmount).toBe(50);
      expect(result.partsTotal).toBe(110);
      expect(result.laborTotal).toBe(100);
      expect(result.chargesTotal).toBe(50);
      expect(result.grandTotal).toBe(260);
    });

    it("should handle empty form values", () => {
      const result = calculateAllExpensesTotals({});

      expect(result.parts.totalAmount).toBe(0);
      expect(result.labor.totalAmount).toBe(0);
      expect(result.charges.totalAmount).toBe(0);
      expect(result.grandTotal).toBe(0);
    });

    it("should handle missing tables", () => {
      const formValues = {
        accountRates: {
          reimbursementRate: 0,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.parts.totalAmount).toBe(0);
      expect(result.labor.totalAmount).toBe(0);
      expect(result.charges.totalAmount).toBe(0);
      expect(result.grandTotal).toBe(0);
    });

    it("should handle missing reimbursement rate", () => {
      const formValues = {
        partsTable: [{ type: "Part", quantity: 1, unitPrice: 100 }],
        accountRates: {},
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.parts.totalAmount).toBe(100);
      expect(result.parts.additionalReimbursement).toBe(0);
    });

    it("should calculate grand total correctly", () => {
      const formValues = {
        partsTable: [{ type: "Part", quantity: 2, unitPrice: 50 }],
        laborTable: [{ requestedLabourHours: 3, labourChargePerHour: 40 }],
        chargesTable: [{ quantity: 2, price: 25 }],
        accountRates: {
          reimbursementRate: 0,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.grandTotal).toBe(270); // 100 + 120 + 50
    });

    it("should handle all empty tables", () => {
      const formValues = {
        partsTable: [],
        laborTable: [],
        chargesTable: [],
        accountRates: {
          reimbursementRate: 0,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.grandTotal).toBe(0);
    });
  });
});
