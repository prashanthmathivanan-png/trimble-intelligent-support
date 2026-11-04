import { describe, it, expect } from "vitest";
import { expensesConditionMatrix } from "./ExpensesConditions";
import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";

describe("ExpensesConditions", () => {
  describe("expensesConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(expensesConditionMatrix)).toBe(true);
      expect(expensesConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe("Parts table always required, other tables optional");
    });

    it("should require partsTable field", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.then.require).toContain("partsTable");
      expect(baseRule.then.require.length).toBe(1);
    });

    it("should have empty when condition for base requirements", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.when).toEqual({});
    });

    it("should have all required properties for each rule", () => {
      expensesConditionMatrix.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("description");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
      });
    });
  });

  describe("Field Service Job behavior", () => {
    it("should hide partsTable, keep it required, and clear it on hide when Field Service Job is yes", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        { isFieldServiceJob: "yes" },
        {},
        { accumulate: true }
      );

      expect(behaviors.partsTable.visible).toBe(false);
      expect(behaviors.partsTable.required).toBe(true);
      expect(behaviors.partsTable.clearOnHide).toBe(true);
    });

    it("should keep partsTable visible and required when Field Service Job is no", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        { isFieldServiceJob: "no" },
        {},
        { accumulate: true }
      );

      expect(behaviors.partsTable.visible).toBe(true);
      expect(behaviors.partsTable.required).toBe(true);
      expect(behaviors.partsTable.clearOnHide).not.toBe(true);
    });
  });

  describe("Case data branching paths", () => {
    it("should hide parts and show field service radio for case data discretionary field service jobs", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        {
          requestReason: REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT,
          isFieldServiceJob: "yes",
        },
        {
          isCaseData: true,
          productInformation: { fieldServiceLabourHours: 8 },
        },
        { accumulate: true }
      );

      expect(behaviors.partsTable.visible).toBe(false);
      expect(behaviors.partsTable.required).toBe(true);
      expect(behaviors.partsTable.clearOnHide).toBe(true);
      expect(behaviors.isFieldServiceJob.visible).toBe(true);
    });

    it("should not apply discretionary-only field service behavior for case data non-discretionary claims", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        {
          requestReason: REQUEST_REASONS.PART_FAILURE,
          isFieldServiceJob: "yes",
        },
        {
          isCaseData: true,
          productInformation: { fieldServiceLabourHours: 8 },
        },
        { accumulate: true }
      );

      expect(behaviors.partsTable.visible).toBe(true);
      expect(behaviors.partsTable.required).toBe(true);
      expect(behaviors.partsTable.clearOnHide).not.toBe(true);
      expect(behaviors.isFieldServiceJob).toBeUndefined();
    });

    it("should show field service radio for non-case discretionary claims when labor hours are greater than zero", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        {
          requestReason: REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT,
          isFieldServiceJob: "no",
        },
        {
          isCaseData: false,
          productInformation: { fieldServiceLabourHours: 2 },
        },
        { accumulate: true }
      );

      expect(behaviors.isFieldServiceJob.visible).toBe(true);
    });

    it("should not show field service radio for non-case discretionary claims when labor hours are zero", () => {
      const behaviors = evaluateConditionMatrix(
        expensesConditionMatrix,
        {
          requestReason: REQUEST_REASONS.DISCRETIONARY_REIMBURSEMENT,
          isFieldServiceJob: "no",
        },
        {
          isCaseData: false,
          productInformation: { fieldServiceLabourHours: 0 },
        },
        { accumulate: true }
      );

      expect(behaviors.isFieldServiceJob).toBeUndefined();
    });
  });
});
