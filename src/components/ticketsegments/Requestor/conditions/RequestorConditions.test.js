import { describe, it, expect } from "vitest";
import { requestorConditionMatrix } from "./RequestorConditions";

describe("RequestorConditions", () => {
  describe("requestorConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(requestorConditionMatrix)).toBe(true);
      expect(requestorConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe(
        "Core requestor fields always required",
      );
    });

    it("should require all core requestor fields", () => {
      const baseRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      const expectedRequiredFields = [
        "distributionPartner",
        "contact",
        "contactInfo",
        "technicianName",
        "technicianEmail",
      ];

      expectedRequiredFields.forEach((field) => {
        expect(baseRule.then.require).toContain(field);
      });
      expect(baseRule.then.require.length).toBe(5);
    });

    it("should have empty when condition for base requirements", () => {
      const baseRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule.when).toEqual({});
    });

    it("should have all required properties for each rule", () => {
      requestorConditionMatrix.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("description");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
      });
    });
  });
});
