import { describe, it, expect } from "vitest";
import { productInformationConditionMatrix } from "./ProductInformationConditions";

describe("ProductInformationConditions", () => {
  describe("productInformationConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(productInformationConditionMatrix)).toBe(true);
      expect(productInformationConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe("Part Number always required");
    });

    it("should require partNumber field", () => {
      const baseRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.then.require).toContain("partNumber");
      expect(baseRule.then.require).toHaveLength(1);
      expect(baseRule.then.require).not.toContain("serialNumber");
    });

    it("should hide dateReceived by default in base requirements", () => {
      const baseRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.then.hide).toContain("dateReceived");
    });

    it("should have empty when condition for base requirements", () => {
      const baseRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.when).toEqual({});
    });

    it("should have all required properties for each rule", () => {
      productInformationConditionMatrix.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("description");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
      });
    });
  });

  describe("Expired Warranty Grace Period Rule", () => {
    it("should have an expired warranty grace period rule", () => {
      const expiredWarrantyRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Expired Warranty Grace Period"
      );

      expect(expiredWarrantyRule).toBeDefined();
    });

    it("should trigger when hasExpiredWarranty is true", () => {
      const expiredWarrantyRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Expired Warranty Grace Period"
      );

      expect(expiredWarrantyRule.when.hasExpiredWarranty).toBe(true);
    });

    it("should show dateReceived when active", () => {
      const expiredWarrantyRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Expired Warranty Grace Period"
      );

      expect(expiredWarrantyRule.then.show).toContain("dateReceived");
    });

    it("should require dateReceived when expired warranty is active", () => {
      const expiredWarrantyRule = productInformationConditionMatrix.find(
        (rule) => rule.ruleName === "Expired Warranty Grace Period"
      );

      expect(expiredWarrantyRule.then.require).toContain("dateReceived");
    });
  });
});
