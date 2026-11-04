import { describe, it, expect } from "vitest";
import { requestorConditionMatrix } from "./RequestorConditions";

describe("RequestorConditions", () => {
  describe("requestorConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(requestorConditionMatrix)).toBe(true);
      expect(requestorConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should include shared DP and Contact required rules", () => {
      const dpRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Distribution Partner is required"
      );
      const contactRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Contact is required"
      );

      expect(dpRule).toBeDefined();
      expect(dpRule.then.require).toContain("distributionPartner");
      expect(contactRule).toBeDefined();
      expect(contactRule.then.require).toContain("contact");
    });

    it("should have requestor base requirements rule for technician fields", () => {
      const baseRule = requestorConditionMatrix.find(
        (rule) => rule.ruleName === "Requestor Base Requirements"
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.then.require).toContain("contactInfo");
      expect(baseRule.then.require).toContain("technicianName");
      expect(baseRule.then.require).toContain("technicianEmail");
    });

    it("should require all core requestor fields across shared + specific rules", () => {
      const allRequired = requestorConditionMatrix
        .filter((rule) => rule.then?.require)
        .flatMap((rule) => rule.then.require);

      const expectedRequiredFields = [
        "distributionPartner",
        "contact",
        "contactInfo",
        "technicianName",
        "technicianEmail",
      ];

      expectedRequiredFields.forEach((field) => {
        expect(allRequired).toContain(field);
      });
    });

    it("should have all required properties for each rule", () => {
      requestorConditionMatrix.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
      });
    });
  });
});
