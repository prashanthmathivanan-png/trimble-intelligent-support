import { describe, it, expect } from "vitest";
import { warrantyExceptionOverrideRules } from "./WarrantyExceptionOverrides";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";

describe("WarrantyExceptionOverrides", () => {
  describe("warrantyExceptionOverrideRules generation", () => {
    it("should export an array of override rules", () => {
      expect(Array.isArray(warrantyExceptionOverrideRules)).toBe(true);
      expect(warrantyExceptionOverrideRules.length).toBeGreaterThan(0);
    });

    it("should generate a rule for each warranty exception", () => {
      const ruleNames = warrantyExceptionOverrideRules.map((r) => r.ruleName);

      expect(ruleNames).toContain(`Warranty Exception: ${REQUEST_REASONS.SERVICE_BULLETIN}`);
      expect(ruleNames).toContain(
        `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION}`
      );
      expect(ruleNames).toContain(
        `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT}`
      );
      expect(ruleNames).toContain(`Warranty Exception: ${REQUEST_REASONS.PREVIOUS_REPAIR}`);
      expect(ruleNames).toContain(
        `Warranty Exception: ${REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART}`
      );
      expect(ruleNames).toContain(
        `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_SERVICE_PROVIDED_WITHIN_WARRANTY}`
      );
    });

    it("should have required properties for each generated rule", () => {
      warrantyExceptionOverrideRules.forEach((rule) => {
        expect(rule).toHaveProperty("ruleName");
        expect(rule).toHaveProperty("description");
        expect(rule).toHaveProperty("when");
        expect(rule).toHaveProperty("then");
        expect(typeof rule.when.isCaseData).toBe("function");
      });
    });

    it("should use the same config for Discretionary Reimbursement and Customer Satisfaction", () => {
      const csRule = warrantyExceptionOverrideRules.find(
        (r) =>
          r.ruleName ===
          `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION}`
      );
      const drRule = warrantyExceptionOverrideRules.find(
        (r) =>
          r.ruleName ===
          `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT}`
      );

      expect(csRule.then).toEqual(drRule.then);
    });
  });

  describe("when predicate", () => {
    const findRule = (name) =>
      warrantyExceptionOverrideRules.find((r) => r.ruleName.includes(name));

    it("should match when isCaseData is true and warrantyException matches", () => {
      const sbRule = findRule(REQUEST_REASONS.SERVICE_BULLETIN);
      const formData = {
        isCaseData: true,
        problemDescription: { warrantyException: REQUEST_REASONS.SERVICE_BULLETIN },
      };

      expect(sbRule.when.isCaseData(undefined, undefined, formData)).toBe(true);
    });

    it("should not match when isCaseData is false", () => {
      const sbRule = findRule(REQUEST_REASONS.SERVICE_BULLETIN);
      const formData = {
        isCaseData: false,
        problemDescription: { warrantyException: REQUEST_REASONS.SERVICE_BULLETIN },
      };

      expect(sbRule.when.isCaseData(undefined, undefined, formData)).toBe(false);
    });

    it("should not match when warrantyException differs", () => {
      const sbRule = findRule(REQUEST_REASONS.SERVICE_BULLETIN);
      const formData = {
        isCaseData: true,
        problemDescription: {
          warrantyException: REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION,
        },
      };

      expect(sbRule.when.isCaseData(undefined, undefined, formData)).toBe(false);
    });

    it("should not match when warrantyException is absent", () => {
      const sbRule = findRule(REQUEST_REASONS.SERVICE_BULLETIN);
      const formData = {
        isCaseData: true,
        problemDescription: {},
      };

      expect(sbRule.when.isCaseData(undefined, undefined, formData)).toBe(false);
    });
  });

  describe("Service Bulletin field config", () => {
    const rule = warrantyExceptionOverrideRules.find((r) =>
      r.ruleName.includes(REQUEST_REASONS.SERVICE_BULLETIN)
    );

    it("should require service bulletin specific fields", () => {
      expect(rule.then.require).toContain("serviceBulletin");
      expect(rule.then.require).toContain("subject");
      expect(rule.then.require).toContain("failureDescription");
      expect(rule.then.require).toContain("symptom");
      expect(rule.then.require).toContain("failure");
    });

    it("should make atlasCaseNumber and dateDelivered optional", () => {
      expect(rule.then.optional).toContain("atlasCaseNumber");
      expect(rule.then.optional).toContain("dateDelivered");
    });

    it("should hide repairedProductPartNumber and caseReferenceNumber", () => {
      expect(rule.then.hide).toContain("repairedProductPartNumber");
      expect(rule.then.hide).toContain("caseReferenceNumber");
    });
  });

  describe("Customer Satisfaction field config", () => {
    const rule = warrantyExceptionOverrideRules.find(
      (r) =>
        r.ruleName ===
        `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_CUSTOMER_SATISFACTION}`
    );

    it("should require reasonForApprovalRequest and approverName", () => {
      expect(rule.then.require).toContain("reasonForApprovalRequest");
      expect(rule.then.require).toContain("approverName");
      expect(rule.then.require).toContain("failureDescription");
    });

    it("should show caseReferenceNumber", () => {
      expect(rule.then.show).toContain("caseReferenceNumber");
    });

    it("should hide repairedProductPartNumber", () => {
      expect(rule.then.hide).toContain("repairedProductPartNumber");
    });
  });

  describe("Previous Repair field config", () => {
    const rule = warrantyExceptionOverrideRules.find((r) =>
      r.ruleName.includes(REQUEST_REASONS.PREVIOUS_REPAIR)
    );

    it("should require datePreviousRepair and files", () => {
      expect(rule.then.require).toContain("datePreviousRepair");
      expect(rule.then.require).toContain("files");
    });

    it("should show previousAtlasNumber and caseReferenceNumber", () => {
      expect(rule.then.show).toContain("previousAtlasNumber");
      expect(rule.then.show).toContain("caseReferenceNumber");
    });
  });

  describe("Service provided within Warranty field config", () => {
    const rule = warrantyExceptionOverrideRules.find(
      (r) =>
        r.ruleName ===
        `Warranty Exception: ${REQUEST_REASONS.WARRANTY_EXCEPTION_SERVICE_PROVIDED_WITHIN_WARRANTY}`
    );

    it("should show reasonForApprovalRequest", () => {
      expect(rule.then.show).toContain("reasonForApprovalRequest");
    });
  });

  describe("New Defective Service Part field config", () => {
    const rule = warrantyExceptionOverrideRules.find((r) =>
      r.ruleName.includes(REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART)
    );

    it("should require repairedProductPartNumber", () => {
      expect(rule.then.require).toContain("repairedProductPartNumber");
      expect(rule.then.require).toContain("repairedProductDescription");
    });

    it("should hide dateReceived, symptom, failure", () => {
      expect(rule.then.hide).toContain("dateReceived");
      expect(rule.then.hide).toContain("symptom");
      expect(rule.then.hide).toContain("failure");
    });

    it("should show files", () => {
      expect(rule.then.show).toContain("files");
    });
  });
});
