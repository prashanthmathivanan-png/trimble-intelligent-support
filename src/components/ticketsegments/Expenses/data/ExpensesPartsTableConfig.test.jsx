import { describe, it, expect } from "vitest";
import {
  getPartsTableColumns,
  getChargesTableColumns,
  getLaborTableColumns,
  transformPartsFromModal,
  partsModalColumns,
  getDefaultChargeRow,
} from "./ExpensesPartsTableConfig";

describe("ExpensesPartsTableConfig", () => {
  describe("getPartsTableColumns", () => {
    it("should return an array of column definitions", () => {
      const columns = getPartsTableColumns();
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBeGreaterThan(0);
    });

    it("should have correct column accessors", () => {
      const columns = getPartsTableColumns();
      const accessors = columns.map((col) => col.accessor);
      expect(accessors).toContain("partNumber");
      expect(accessors).toContain("partDescription");
      expect(accessors).toContain("quantity");
      expect(accessors).toContain("unitPrice");
      expect(accessors).toContain("requestedTotalAmount");
    });

    it("should render no currency symbol by default", () => {
      const columns = getPartsTableColumns();
      const priceColumn = columns.find((col) => col.accessor === "unitPrice");
      const result = priceColumn.render(10.5, {});
      expect(result).toBe("10.50");
    });

    it("should use USD currency symbol when specified", () => {
      const columns = getPartsTableColumns("USD");
      const priceColumn = columns.find((col) => col.accessor === "unitPrice");
      const result = priceColumn.render(10.5, {});
      expect(result).toContain("$");
    });

    it("should have quantity column as editable", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      expect(quantityColumn.editable).toBe(true);
      expect(quantityColumn.inputType).toBe("number");
    });

    it("should have quantity column with min value of 1", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      expect(quantityColumn.min).toBe(1);
    });

    it("should validate negative quantity", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage(-5);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should validate zero quantity", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage(0);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should validate empty quantity (null)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage(null);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should validate empty quantity (undefined)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage(undefined);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should validate empty quantity (empty string)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage("");
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should validate invalid numeric input (e)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage("e");
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be a valid number");
    });

    it("should validate invalid numeric input (abc)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage("abc");
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be a valid number");
    });

    it("should validate invalid numeric input (1abc)", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage("1abc");
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be a valid number");
    });

    it("should validate whitespace-only input", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage("   ");
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
      expect(validation.text).toBe("Quantity must be greater than 0");
    });

    it("should allow positive quantity", () => {
      const columns = getPartsTableColumns();
      const quantityColumn = columns.find((col) => col.accessor === "quantity");
      const validation = quantityColumn.fieldMessage(5);
      expect(validation).toBeNull();
    });

    it("should calculate requested total amount correctly", () => {
      const columns = getPartsTableColumns();
      const totalColumn = columns.find((col) => col.accessor === "requestedTotalAmount");
      const result = totalColumn.render(null, { quantity: 3, unitPrice: 10.5 });
      expect(result).toContain("31.50");
    });

    it("should not coerce zero quantity to one in requested total amount", () => {
      const columns = getPartsTableColumns();
      const totalColumn = columns.find((col) => col.accessor === "requestedTotalAmount");
      const result = totalColumn.render(null, { quantity: 0, unitPrice: 10.5 });
      expect(result).toContain("0.00");
    });
  });

  describe("getChargesTableColumns", () => {
    it("should return an array of column definitions", () => {
      const columns = getChargesTableColumns();
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBeGreaterThan(0);
    });

    it("should have expense type as select with options", () => {
      const columns = getChargesTableColumns();
      const typeColumn = columns.find((col) => col.accessor === "expenseType");
      expect(typeColumn.editable).toBe(true);
      expect(typeColumn.inputType).toBe("select");
      expect(typeColumn.options.length).toBeGreaterThan(0);
    });

    it("should have Freight, Duty, and Other as expense types", () => {
      const columns = getChargesTableColumns();
      const typeColumn = columns.find((col) => col.accessor === "expenseType");
      const values = typeColumn.options.map((opt) => opt.value);
      expect(values).toContain("Freight");
      expect(values).toContain("Duty");
      expect(values).toContain("Other");
    });

    it("should validate negative price", () => {
      const columns = getChargesTableColumns();
      const priceColumn = columns.find((col) => col.accessor === "price");
      const validation = priceColumn.fieldMessage(-10, {
        expenseType: "Freight",
      });
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
    });

    it("should validate freight allowance", () => {
      const machineState = {
        context: {
          formData: {
            expenses: {
              accountRates: {
                maxFreightAllowance: 100,
              },
            },
          },
        },
      };
      const columns = getChargesTableColumns("EUR", machineState);
      const priceColumn = columns.find((col) => col.accessor === "price");
      const validation = priceColumn.fieldMessage(150, {
        expenseType: "Freight",
        quantity: 1,
      });
      expect(validation).toBeDefined();
      expect(validation.type).toBe("warning");
    });

    it("should calculate total correctly", () => {
      const columns = getChargesTableColumns();
      const totalColumn = columns.find((col) => col.accessor === "total");
      const result = totalColumn.render(null, { quantity: 2, price: 15.5 });
      expect(result).toBe("31.00");
    });
  });

  describe("getLaborTableColumns", () => {
    it("should return an array of column definitions", () => {
      const columns = getLaborTableColumns();
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBeGreaterThan(0);
    });

    it("should have requested labour hours as editable", () => {
      const columns = getLaborTableColumns();
      const hoursColumn = columns.find((col) => col.accessor === "requestedLabourHours");
      expect(hoursColumn.editable).toBe(true);
      expect(hoursColumn.inputType).toBe("number");
    });

    it("should validate negative labour hours", () => {
      const columns = getLaborTableColumns();
      const hoursColumn = columns.find((col) => col.accessor === "requestedLabourHours");
      const validation = hoursColumn.fieldMessage(-5);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("error");
    });

    it("should validate max labour hours", () => {
      const machineState = {
        context: {
          formData: {
            productInformation: {
              partDetails: {
                maxLabourHours: 10,
              },
            },
          },
        },
      };
      const columns = getLaborTableColumns("EUR", machineState);
      const hoursColumn = columns.find((col) => col.accessor === "requestedLabourHours");
      const validation = hoursColumn.fieldMessage(15);
      expect(validation).toBeDefined();
      expect(validation.type).toBe("warning");
    });

    it("should calculate adjusted amount correctly", () => {
      const columns = getLaborTableColumns();
      const adjustedColumn = columns.find((col) => col.accessor === "adjustedAmount");
      const result = adjustedColumn.render(null, {
        requestedLabourHours: 5,
        labourChargePerHour: 20,
      });
      expect(result).toContain("100.00");
    });
  });

  describe("transformPartsFromModal", () => {
    it("should transform selected parts to table format", () => {
      const selectedParts = [
        {
          partNumber: "PN123",
          partDescription: "Test Part",
          partReturn: "Yes",
          partLabourHours: 2,
          partType: "Standard",
        },
      ];

      const result = transformPartsFromModal(selectedParts);
      expect(result.length).toBe(1);
      expect(result[0].partNumber).toBe("PN123");
      expect(result[0].partDescription).toBe("Test Part");
      expect(result[0].quantity).toBe(1);
      expect(result[0].partLabourHours).toBe(2);
    });

    it("should handle empty parts array", () => {
      const result = transformPartsFromModal([]);
      expect(result).toEqual([]);
    });

    it("should set default values for missing fields", () => {
      const selectedParts = [{ partNumber: "PN123" }];
      const result = transformPartsFromModal(selectedParts);
      expect(result[0].quantity).toBe(1);
      expect(result[0].unitPrice).toBe(0);
      expect(result[0].partReturn).toBe("N/A");
    });

    it("should preserve unset partReturn as N/A and normalize known values", () => {
      const selectedParts = [
        { partNumber: "PN1", partReturn: null },
        { partNumber: "PN2", partReturn: "N/A" },
        { partNumber: "PN3", partReturn: "Yes" },
        { partNumber: "PN4", partReturn: "No" },
      ];
      const result = transformPartsFromModal(selectedParts);
      expect(result[0].partReturn).toBe("N/A");
      expect(result[1].partReturn).toBe("N/A");
      expect(result[2].partReturn).toBe("Yes");
      expect(result[3].partReturn).toBe("No");
    });

    it("should generate unique IDs for parts", () => {
      const selectedParts = [{ partNumber: "PN123" }, { partNumber: "PN456" }];
      const result = transformPartsFromModal(selectedParts);
      expect(result[0].id).toBeDefined();
      expect(result[1].id).toBeDefined();
      expect(result[0].id).not.toBe(result[1].id);
    });
  });

  describe("partsModalColumns", () => {
    it("should export an array of column definitions", () => {
      expect(Array.isArray(partsModalColumns)).toBe(true);
      expect(partsModalColumns.length).toBeGreaterThan(0);
    });

    it("should have all required column properties", () => {
      partsModalColumns.forEach((col) => {
        expect(col).toHaveProperty("id");
        expect(col).toHaveProperty("header");
        expect(col).toHaveProperty("accessor");
      });
    });

    it("should include partNumber and partDescription columns", () => {
      const ids = partsModalColumns.map((col) => col.id);
      expect(ids).toContain("partNumber");
      expect(ids).toContain("partDescription");
    });
  });

  describe("getDefaultChargeRow", () => {
    it("should return a default charge row object", () => {
      const row = getDefaultChargeRow();
      expect(row).toBeDefined();
      expect(row).toHaveProperty("id");
      expect(row).toHaveProperty("expenseType");
      expect(row).toHaveProperty("price");
    });

    it("should have default values", () => {
      const row = getDefaultChargeRow();
      expect(row.expenseType).toBe("");
      expect(row.price).toBe(0);
      expect(row.quantity).toBe(1);
      expect(row.total).toBe(0);
    });

    it("should generate unique IDs", () => {
      const row1 = getDefaultChargeRow();
      const row2 = getDefaultChargeRow();
      expect(row1.id).not.toBe(row2.id);
    });
  });
});
