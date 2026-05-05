import { describe, it, expect } from "vitest";
import { problemDescriptionConditionMatrix } from "./ProblemDescriptionConditions";

describe("ProblemDescriptionConditions", () => {
  describe("problemDescriptionConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(problemDescriptionConditionMatrix)).toBe(true);
      expect(problemDescriptionConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe(
        "Fields always required regardless of other conditions",
      );
    });

    it("should require all base fields", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      const expectedRequiredFields = ["requestReason"];

      expectedRequiredFields.forEach((field) => {
        expect(baseRule.then.require).toContain(field);
      });
    });

    it("should hide caseReferenceNumber by default in base requirements", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule.then.hide).toContain("caseReferenceNumber");
    });

    it("should hide caseReferenceNumber, approverName, and serialNumberForAssociatedPart by default", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule.then.hide).toContain("approverName");
      expect(baseRule.then.hide).toContain("serialNumberForAssociatedPart");
      expect(baseRule.then.hide).toContain("repairedProductPartNumber");
      expect(baseRule.then.hide).toContain("repairedProductDescription");
    });

    it("should have hide attachment section rule", () => {
      const hideRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Hide Attachment Section",
      );

      expect(hideRule).toBeDefined();
      expect(hideRule.description).toBe(
        "When the case view is on, hide attachment section",
      );
    });

    it("should hide files field when hideAttachmentSection is true", () => {
      const hideRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Hide Attachment Section",
      );

      expect(hideRule.when.hideAttachmentSection).toBe(true);
      expect(hideRule.then.hide).toContain("files");
    });

    it("should have all required properties for each rule", () => {
      problemDescriptionConditionMatrix.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("description");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
      });
    });

    it("should have empty when condition for base requirements", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements",
      );

      expect(baseRule.when).toEqual({});
    });

    it("should have part failure rule", () => {
      const partFailureRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Part Failure",
      );

      expect(partFailureRule).toBeDefined();
    });

    it('should have "Date Repaired older than 60 days" rule', () => {
      const sixtyDayRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Date Repaired older than 60 days",
      );

      expect(sixtyDayRule).toBeDefined();
      expect(sixtyDayRule.description).toBeDefined();
      expect(sixtyDayRule.then.require).toContain("reasonForApprovalRequest");
    });
  });
});
