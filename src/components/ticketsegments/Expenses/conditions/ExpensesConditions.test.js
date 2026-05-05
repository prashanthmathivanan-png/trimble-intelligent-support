import { describe, it, expect } from "vitest";
import { expensesConditionMatrix } from "./ExpensesConditions";

describe("ExpensesConditions", () => {
  describe("expensesConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(expensesConditionMatrix)).toBe(true);
      expect(expensesConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe(
        "Parts table always required, other tables optional",
      );
    });

    it("should require partsTable field", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule.then.require).toContain("partsTable");
      expect(baseRule.then.require.length).toBe(1);
    });

    it("should have empty when condition for base requirements", () => {
      const baseRule = expensesConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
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
});
