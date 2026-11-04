import { describe, it, expect } from "vitest";
import { expensesGridFields } from "./ExpensesGridFields";

describe("ExpensesGridFields", () => {
  it("should export an array of field definitions", () => {
    expect(Array.isArray(expensesGridFields)).toBe(true);
    expect(expensesGridFields.length).toBe(4);
  });

  it("should have all required properties for each field", () => {
    expensesGridFields.forEach((field) => {
      expect(field).toHaveProperty("id");
      expect(field).toHaveProperty("label");
      expect(field).toHaveProperty("type");
    });
  });

  describe("partsTable field", () => {
    const partsTable = expensesGridFields.find((f) => f.id === "partsTable");

    it("should have correct configuration", () => {
      expect(partsTable).toBeDefined();
      expect(partsTable.type).toBe("tablewizard");
      expect(partsTable.label).toBe("Parts");
      expect(partsTable.fullWidth).toBe(true);
    });

    it("should have modal configuration", () => {
      expect(partsTable.useModal).toBe(true);
      expect(partsTable.addButtonText).toBe("Add Parts");
      expect(partsTable.showAddButton).toBe(true);
    });

    it("should have table features enabled", () => {
      expect(partsTable.showRowNumbers).toBe(true);
      expect(partsTable.allowDelete).toBe(true);
      expect(partsTable.alwaysEditable).toBe(true);
    });

    it("should have correct row limits", () => {
      expect(partsTable.minRows).toBe(0);
      expect(partsTable.maxRows).toBeNull();
    });

    it("should have custom class", () => {
      expect(partsTable.customClass).toBe("expenses-parts-table");
    });

    it("should hide required indicator", () => {
      expect(partsTable.hideRequiredIndicator).toBe(true);
    });
  });

  describe("chargesTable field", () => {
    const chargesTable = expensesGridFields.find((f) => f.id === "chargesTable");

    it("should have correct configuration", () => {
      expect(chargesTable).toBeDefined();
      expect(chargesTable.type).toBe("tablewizard");
      expect(chargesTable.label).toBe("Other Expenses");
      expect(chargesTable.fullWidth).toBe(true);
    });

    it("should not use modal", () => {
      expect(chargesTable.useModal).toBe(false);
      expect(chargesTable.addButtonText).toBe("Add Other Charges");
    });

    it("should be optional", () => {
      expect(chargesTable.required).toBe(false);
    });

    it("should have max rows limit", () => {
      expect(chargesTable.maxRows).toBe(10);
      expect(chargesTable.minRows).toBe(0);
    });

    it("should have custom class", () => {
      expect(chargesTable.customClass).toBe("expenses-charges-table");
    });
  });

  describe("isFieldServiceJob field", () => {
    const isFieldServiceJob = expensesGridFields.find((f) => f.id === "isFieldServiceJob");

    it("should have correct configuration", () => {
      expect(isFieldServiceJob).toBeDefined();
      expect(isFieldServiceJob.type).toBe("radio");
      expect(isFieldServiceJob.label).toBe("Is this a Field Service Job?");
    });

    it("should default to hidden", () => {
      expect(isFieldServiceJob.showWhen).toBe(false);
    });

    it("should have yes and no options", () => {
      expect(isFieldServiceJob.options).toEqual([
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ]);
    });
  });

  describe("laborTable field", () => {
    const laborTable = expensesGridFields.find((f) => f.id === "laborTable");

    it("should have correct configuration", () => {
      expect(laborTable).toBeDefined();
      expect(laborTable.type).toBe("tablewizard");
      expect(laborTable.label).toBe("Labor Expenses");
      expect(laborTable.fullWidth).toBe(true);
    });

    it("should not have add button", () => {
      expect(laborTable.showAddButton).toBe(false);
    });

    it("should not show row numbers", () => {
      expect(laborTable.showRowNumbers).toBe(false);
    });

    it("should not allow delete", () => {
      expect(laborTable.allowDelete).toBe(false);
    });

    it("should be always editable", () => {
      expect(laborTable.alwaysEditable).toBe(true);
    });

    it("should be optional", () => {
      expect(laborTable.required).toBe(false);
    });

    it("should have custom class", () => {
      expect(laborTable.customClass).toBe("expenses-labor-table");
    });
  });
});
