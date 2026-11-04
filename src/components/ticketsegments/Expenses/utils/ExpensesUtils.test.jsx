import { describe, it, expect } from "vitest";
import {
  calculatePartsTotals,
  calculateChargesTotals,
  calculateLaborTotals,
  calculateAllExpensesTotals,
} from "./ExpensesUtils";

describe("ExpensesUtils", () => {
  describe("calculatePartsTotals", () => {
    it("should calculate totals for service parts", () => {
      const partsData = [
        { partType: "Service Part", quantity: 2, unitPrice: 50 },
        { partType: "Service Part", quantity: 1, unitPrice: 100 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(200);
      expect(result.totalAmount).toBe(200);
      expect(result.additionalReimbursement).toBe(0);
    });

    it("should calculate totals with reimbursement rate", () => {
      const partsData = [{ partType: "Service Part", quantity: 1, unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 10);

      expect(result.partsSubTotal).toBe(100);
      expect(result.partsReimbursementRate).toBe(10);
      expect(result.additionalReimbursement).toBe(10);
      expect(result.totalAmount).toBe(110);
    });

    it("should exclude non-service-part types from partsSubTotal but include in partsAndAccessoriesSubTotal", () => {
      const partsData = [
        {
          partType: "Service Accessory",
          quantity: 2,
          unitPrice: 25,
        },
        {
          partType: "Service Accessory",
          quantity: 1,
          unitPrice: 50,
        },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(0);
      expect(result.partsAndAccessoriesSubTotal).toBe(100);
      expect(result.totalAmount).toBe(100);
    });

    it("should include all part types in partsAndAccessoriesSubTotal but only Service Part in partsSubTotal", () => {
      const partsData = [
        { partType: "Service Part", quantity: 1, unitPrice: 100 },
        {
          partType: "Service Accessory",
          quantity: 2,
          unitPrice: 25,
        },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(100);
      expect(result.partsAndAccessoriesSubTotal).toBe(150);
      expect(result.totalAmount).toBe(150);
    });

    it("should handle empty parts array", () => {
      const result = calculatePartsTotals([], 10);

      expect(result.partsSubTotal).toBe(0);
      expect(result.totalAmount).toBe(0);
      expect(result.additionalReimbursement).toBe(0);
    });

    it("should handle parts with no partType (defaults to service part)", () => {
      const partsData = [
        { quantity: 1, unitPrice: 50 },
        { quantity: 2, unitPrice: 30 },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(110);
      expect(result.partsAndAccessoriesSubTotal).toBe(110);
    });

    it("should handle missing quantity (defaults to 1)", () => {
      const partsData = [{ partType: "Service Part", unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(100);
    });

    it("should not coerce zero quantity to 1", () => {
      const partsData = [{ partType: "Service Part", quantity: 0, unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(0);
      expect(result.partsAndAccessoriesSubTotal).toBe(0);
      expect(result.totalAmount).toBe(0);
    });

    it("should handle missing unitPrice (defaults to 0)", () => {
      const partsData = [{ partType: "Service Part", quantity: 5 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(0);
    });

    it("should handle string numbers", () => {
      const partsData = [
        {
          partType: "Service Part",
          quantity: "2",
          unitPrice: "50.5",
        },
      ];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsSubTotal).toBe(101);
    });

    it("should calculate discount correctly", () => {
      const partsData = [{ partType: "Service Part", quantity: 1, unitPrice: 100 }];

      const result = calculatePartsTotals(partsData, 0);

      expect(result.partsDiscount).toBe(0);
      expect(result.beforeDiscount).toBe(100);
      expect(result.afterDiscount).toBe(100);
    });

    it("should use additionalReimbursementAmount from parts when isCaseData is true", () => {
      const partsData = [
        {
          partType: "Service Part",
          quantity: 1,
          totalPartCost: 100,
          additionalReimbursementAmount: 15,
        },
        {
          partType: "Service Part",
          quantity: 1,
          totalPartCost: 200,
          additionalReimbursementAmount: 25,
        },
      ];

      const result = calculatePartsTotals(partsData, 10, true);

      expect(result.partsSubTotal).toBe(300);
      expect(result.additionalReimbursement).toBe(40);
      expect(result.totalAmount).toBe(340);
    });

    it("should use reimbursement rate calculation when isCaseData is false", () => {
      const partsData = [
        {
          partType: "Service Part",
          quantity: 1,
          unitPrice: 100,
          additionalReimbursementAmount: 15,
        },
      ];

      const result = calculatePartsTotals(partsData, 10, false);

      expect(result.partsSubTotal).toBe(100);
      expect(result.additionalReimbursement).toBe(10);
      expect(result.totalAmount).toBe(110);
    });

    it("should derive partsReimbursementRate from data when isCaseData is true", () => {
      const partsData = [
        {
          partType: "Service Part",
          quantity: 1,
          totalPartCost: 200,
          additionalReimbursementAmount: 20,
        },
      ];

      const result = calculatePartsTotals(partsData, 0, true);

      expect(result.partsReimbursementRate).toBe(10);
      expect(result.additionalReimbursement).toBe(20);
      expect(result.totalAmount).toBe(220);
    });

    it("should use provided reimbursementRate as partsReimbursementRate when isCaseData is false", () => {
      const partsData = [
        {
          partType: "Service Part",
          quantity: 1,
          unitPrice: 200,
        },
      ];

      const result = calculatePartsTotals(partsData, 15, false);

      expect(result.partsReimbursementRate).toBe(15);
    });

    it("should handle missing additionalReimbursementAmount when isCaseData is true", () => {
      const partsData = [{ partType: "Service Part", quantity: 1, totalPartCost: 100 }];

      const result = calculatePartsTotals(partsData, 10, true);

      expect(result.partsSubTotal).toBe(100);
      expect(result.additionalReimbursement).toBe(0);
      expect(result.totalAmount).toBe(100);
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
      const laborData = [{ requestedLabourHours: "4", labourChargePerHour: "50.5" }];

      const result = calculateLaborTotals(laborData);

      expect(result.totalAmount).toBe(202);
    });

    it("should handle zero adjustedAmount", () => {
      const laborData = [{ requestedLabourHours: 5, labourChargePerHour: 60, adjustedAmount: 0 }];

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
        partsTable: [{ partType: "Service Part", quantity: 1, unitPrice: 100 }],
        laborTable: [{ requestedLabourHours: 2, labourChargePerHour: 50 }],
        chargesTable: [{ quantity: 1, price: 50 }],
        accountRates: {
          reimbursementRate: 10,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.parts.totalAmount).toBe(110);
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
        partsTable: [{ partType: "Service Part", quantity: 1, unitPrice: 100 }],
        accountRates: {},
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.parts.totalAmount).toBe(100);
      expect(result.parts.additionalReimbursement).toBe(0);
    });

    it("should calculate grand total correctly", () => {
      const formValues = {
        partsTable: [{ partType: "Service Part", quantity: 2, unitPrice: 50 }],
        laborTable: [{ requestedLabourHours: 3, labourChargePerHour: 40 }],
        chargesTable: [{ quantity: 2, price: 25 }],
        accountRates: {
          reimbursementRate: 0,
        },
      };

      const result = calculateAllExpensesTotals(formValues);

      expect(result.grandTotal).toBe(270);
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

    it("should include all part types in totals when isCaseData is true", () => {
      const formValues = {
        partsTable: [
          {
            partType: "Service Part",
            quantity: 1,
            totalPartCost: 100,
            additionalReimbursementAmount: 10,
          },
          {
            partType: "Replacement",
            quantity: 2,
            totalPartCost: 21,
            additionalReimbursementAmount: 2,
          },
        ],
        laborTable: [],
        chargesTable: [],
        accountRates: {},
      };

      const result = calculateAllExpensesTotals(formValues, true);

      expect(result.parts.partsSubTotal).toBe(100);
      expect(result.parts.partsAndAccessoriesSubTotal).toBe(121);
      expect(result.parts.additionalReimbursement).toBe(12);
      expect(result.parts.totalAmount).toBe(133);
      expect(result.partsTotal).toBe(133);
    });

    it("should pass isCaseData to calculatePartsTotals", () => {
      const formValues = {
        partsTable: [
          {
            partType: "Service Part",
            quantity: 1,
            unitPrice: 100,
            totalPartCost: 100,
            additionalReimbursementAmount: 20,
          },
        ],
        laborTable: [],
        chargesTable: [],
        accountRates: {
          reimbursementRate: 10,
        },
      };

      const resultWithCaseData = calculateAllExpensesTotals(formValues, true);
      const resultWithoutCaseData = calculateAllExpensesTotals(formValues, false);

      expect(resultWithCaseData.parts.additionalReimbursement).toBe(20);
      expect(resultWithCaseData.partsTotal).toBe(120);

      expect(resultWithoutCaseData.parts.additionalReimbursement).toBe(10);
      expect(resultWithoutCaseData.partsTotal).toBe(110);
    });
  });
});
