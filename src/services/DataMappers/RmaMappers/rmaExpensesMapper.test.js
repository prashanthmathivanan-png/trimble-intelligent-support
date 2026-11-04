import { describe, it, expect } from "vitest";
import { mapRmaExpensesSection } from "./rmaExpensesMapper";

describe("rmaExpensesMapper", () => {
  describe("mapRmaExpensesSection", () => {
    it("should map the backend RMA Repair expense payload into read-only table rows", () => {
      const caseData = {
        currencyIsoCode: "USD",
        data: {
          serviceParts: [
            {
              partNumber: "SP-1001",
              partDescription: "Sensor assembly",
              quantity: 2,
              price: 25,
              totalPartCost: 50,
              warranty: true,
              partType: "Service Part",
            },
          ],
          labor: [
            {
              hours: 1.5,
              rate: 80,
              warranty: true,
              totalLaborCost: 120,
            },
            {
              hours: 0.5,
              rate: 80,
              warranty: false,
              totalLaborCost: 40,
            },
          ],
          totalLabor: 160,
          otherCosts: [
            {
              costCategoryType: "Freight",
              amount: 35,
            },
          ],
        },
      };

      const result = mapRmaExpensesSection(caseData.data, caseData);

      expect(result.partsTable[0]).toMatchObject({
        partNumber: "SP-1001",
        partDescription: "Sensor assembly",
        quantity: 2,
        unitPrice: 25,
        totalPartCost: 50,
        isWarrantable: true,
        partType: "Service Part",
      });

      expect(result.laborTable).toHaveLength(2);
      expect(result.laborTable[0]).toMatchObject({
        id: "labor-1",
        laborHours: "1.50",
        labourChargePerHour: 80,
        totalLaborCost: "120.00",
        isWarrantable: true,
      });
      expect(result.laborTable[1]).toMatchObject({
        id: "labor-2",
        laborHours: "0.50",
        labourChargePerHour: 80,
        totalLaborCost: "40.00",
        isWarrantable: false,
      });

      expect(result.chargesTable[0]).toMatchObject({
        expenseType: "Freight",
        total: 35,
      });

      expect(result.totalLabor).toBe(160);
      expect(result.accountRates).toEqual({
        labourRate: 80,
        currency: "USD",
        reimbursementRate: 0,
      });
    });

    it("should map warranty to isWarrantable and returnPart to partReturn", () => {
      const result = mapRmaExpensesSection(
        {
          serviceParts: [
            {
              partNumber: "SP-2000",
              warranty: false,
              returnPart: true,
            },
          ],
        },
        {}
      );

      expect(result.partsTable[0]).toMatchObject({
        isWarrantable: false,
        partReturn: "Yes",
      });
    });

    it("should return empty tables when child expense arrays are empty", () => {
      const result = mapRmaExpensesSection(
        {
          serviceParts: [],
          labor: [],
          totalLabor: 0,
          otherCosts: [],
        },
        {}
      );

      expect(result.partsTable).toEqual([]);
      expect(result.laborTable).toEqual([]);
      expect(result.chargesTable).toEqual([]);
      expect(result.totalLabor).toBe(0);
    });

    it("should omit null labor amounts from row values", () => {
      const result = mapRmaExpensesSection(
        {
          labor: [{ hours: null, rate: null, warranty: null, totalLaborCost: null }],
        },
        {}
      );

      expect(result.laborTable[0]).toMatchObject({
        laborHours: "",
        labourChargePerHour: "",
        totalLaborCost: "",
        isWarrantable: null,
      });
    });
  });
});
