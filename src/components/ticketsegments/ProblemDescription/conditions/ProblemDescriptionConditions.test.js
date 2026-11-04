import { describe, it, expect } from "vitest";
import {
  problemDescriptionConditionMatrix,
  isCaseDataWithMissingReasonAndException,
} from "./ProblemDescriptionConditions";
import { checkWarrantyStatus, checkDateThreshold } from "../utils/approvalReasonUtils";
import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import {
  EMPTY_FIELD_PLACEHOLDER,
  EMPTY_FIELD_PLACEHOLDER_SHORT,
  POLICY_TYPES,
} from "../../../../enums/constants";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";

describe("ProblemDescriptionConditions", () => {
  describe("problemDescriptionConditionMatrix", () => {
    it("should export an array of condition rules", () => {
      expect(Array.isArray(problemDescriptionConditionMatrix)).toBe(true);
      expect(problemDescriptionConditionMatrix.length).toBeGreaterThan(0);
    });

    it("should have base requirements rule", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule).toBeDefined();
      expect(baseRule.description).toBe("Fields always required regardless of other conditions");
    });

    it("should require all base fields", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      const expectedRequiredFields = ["requestReason"];

      expectedRequiredFields.forEach((field) => {
        expect(baseRule.then.require).toContain(field);
      });
    });

    it("should hide caseReferenceNumber by default in base requirements", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.then.hide).toContain("caseReferenceNumber");
    });

    it("should hide caseReferenceNumber, approverName, and serialNumberForAssociatedPart by default", () => {
      const baseRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.then.hide).toContain("approverName");
      expect(baseRule.then.hide).toContain("serialNumberForAssociatedPart");
      expect(baseRule.then.hide).toContain("repairedProductPartNumber");
      expect(baseRule.then.hide).toContain("repairedProductDescription");
    });

    it("should have hide attachment section rule", () => {
      const hideRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Hide Attachment Section"
      );

      expect(hideRule).toBeDefined();
      expect(hideRule.description).toBe("When the case view is on, hide attachment section");
    });

    it("should hide files field when hideAttachmentSection is true", () => {
      const hideRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Hide Attachment Section"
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
        (rule) => rule.ruleName === "Base Requirements"
      );

      expect(baseRule.when).toEqual({});
    });

    it("should have part failure rule", () => {
      const partFailureRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Part Failure"
      );

      expect(partFailureRule).toBeDefined();
    });

    it("should show but not require caseReferenceNumber for accidental damage", () => {
      const rule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Accidental Damage"
      );

      expect(rule).toBeDefined();
      expect(rule.then.require).not.toContain("caseReferenceNumber");
      expect(rule.then.show).toContain("caseReferenceNumber");
    });

    it("should show but not require caseReferenceNumber for accidental damage + not serialized", () => {
      const rule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Accidental Damage + Not Serialized"
      );

      expect(rule).toBeDefined();
      expect(rule.then.require).not.toContain("caseReferenceNumber");
      expect(rule.then.show).toContain("caseReferenceNumber");
    });

    it('should have "Date Repaired older than 60 days" rule', () => {
      const sixtyDayRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Date Repaired older than 60 days"
      );

      expect(sixtyDayRule).toBeDefined();
      expect(sixtyDayRule.description).toBeDefined();
      expect(sixtyDayRule.then.require).toContain("reasonForApprovalRequest");
    });

    it("should hide reasonForApprovalRequest by default in Shipping/Duties rule (per PRD)", () => {
      const shippingRule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Shipping, Duties and Taxes"
      );

      expect(shippingRule).toBeDefined();
      expect(shippingRule.then.hide).toContain("reasonForApprovalRequest");
    });

    it("should not have a separate Approval Reason on Case View rule", () => {
      const rule = problemDescriptionConditionMatrix.find(
        (rule) => rule.ruleName === "Approval Reason on Case View"
      );

      expect(rule).toBeUndefined();
    });
  });

  describe("Rule 4: Warranty/60-day check", () => {
    const rule4 = problemDescriptionConditionMatrix.find(
      (rule) => rule.ruleName === "Date Repaired older than 60 days"
    );
    const whenFn = rule4.when.dateRepaired;

    it("should trigger for serialized product with absent policyType (standard OOW)", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: EMPTY_FIELD_PLACEHOLDER,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should trigger for serialized product with empty policyType", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: "",
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should trigger for serialized product with null policyType", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: null,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should NOT trigger for non-serialized product with 'Out Of Warranty' policyType", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "",
          serialized: false,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(false);
    });

    it("should NOT trigger for serialized product with 'Factory Warranty' policyType", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(false);
    });

    it("should NOT trigger for serialized product with 'Trimble Protection Plan' policyType", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.TRIMBLE_PROTECTION_PLAN,
          warrantyEndDate: "2028-01-01",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(false);
    });

    it("should trigger for serialized product with 'Out Of Warranty' policyType (Salesforce edge case)", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "6031F00455",
          serialized: true,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: "2024-07-12",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should trigger when dateRepaired is older than 60 days (Create Case, uses today)", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 90);
      const dateStr = pastDate.toISOString().split("T")[0];

      const formValues = { dateRepaired: dateStr };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn(dateStr, formValues, formData);
      expect(result).toBe(true);
    });

    it("should NOT trigger when dateRepaired is within 60 days (Create Case, uses today)", () => {
      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 30);
      const dateStr = recentDate.toISOString().split("T")[0];

      const formValues = { dateRepaired: dateStr };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn(dateStr, formValues, formData);
      expect(result).toBe(false);
    });

    it("should trigger on View Case when submittedAt - dateRepaired > 60 days", () => {
      const formValues = { dateRepaired: "2026-01-10" };
      const formData = {
        isCaseData: true,
        submittedAt: "2026-04-15T12:00:00Z",
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn("2026-01-10", formValues, formData);
      expect(result).toBe(true);
    });

    it("should NOT trigger on View Case when submittedAt - dateRepaired <= 60 days", () => {
      const formValues = { dateRepaired: "2026-03-20" };
      const formData = {
        isCaseData: true,
        submittedAt: "2026-04-15T12:00:00Z",
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn("2026-03-20", formValues, formData);
      expect(result).toBe(false);
    });

    it("should use today for 60-day check on View Case when submittedAt is absent", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 90);
      const dateStr = pastDate.toISOString().split("T")[0];

      const formValues = { dateRepaired: dateStr };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const result = whenFn(dateStr, formValues, formData);
      expect(result).toBe(true);
    });

    it("should trigger via Create Case warrantyStartDate check when warranty is expired", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2022-01-01",
          warrantyEndDate: "2023-01-01",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should derive serialized from serialNumber when serialized flag is not set", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          policyType: EMPTY_FIELD_PLACEHOLDER,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should NOT trigger for re-evaluated expired flow when policy is active warranty", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          lastConfirmedDateReceived: "2025-06-15",
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2025-01-01",
          warrantyEndDate: "2025-12-31",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(false);
    });

    it("should still trigger for re-evaluated expired flow when policy is out of warranty", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyStartDate: "-",
          warrantyEndDate: "-",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });

    it("should trigger for expired flow when flags are true but no confirmed Date Received", () => {
      const formValues = { dateRepaired: "" };
      const formData = {
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          lastConfirmedDateReceived: "",
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2025-01-01",
          warrantyEndDate: "2025-12-31",
        },
      };

      const result = whenFn("", formValues, formData);
      expect(result).toBe(true);
    });
  });

  describe("Rule 4: Serialized 'Out Of Warranty' handling (replaces Rule 7)", () => {
    it("should show reasonForApprovalRequest via Rule 4 for serialized + OOW policyType (no Rule 7 needed)", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "6031F00455",
          serialized: true,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: "2024-07-12",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
    });

    it("should NOT show reasonForApprovalRequest for serialized + active warranty", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "6031F00455",
          serialized: true,
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    });

    it("should NOT show reasonForApprovalRequest for non-serialized + OOW policyType", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "",
          serialized: false,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    });
  });

  describe("Integration: Case 06227122 (Shipping/Duties, Salesforce edge case)", () => {
    it("should show reasonForApprovalRequest for case 06227122 on View Case", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
        serialized: true,
        hideAttachmentSection: true,
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "6031F00455",
          serialized: true,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: "2024-07-12",
        },
        problemDescription: {
          reasonForApprovalRequest:
            "Approval requested due to exception window (>60 days from repair date or out-of-warranty) for SN 6031F00455, SO 1144270.",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
    });

    it("should show reasonForApprovalRequest for standard serialized OOW Part Failure on View Case", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.PART_FAILURE,
        dateRepaired: "2026-04-01",
        serialized: true,
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: EMPTY_FIELD_PLACEHOLDER,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
        problemDescription: {
          reasonForApprovalRequest: "Out of warranty approval needed",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
      expect(behaviors.reasonForApprovalRequest.required).toBe(true);
    });

    it("should keep reasonForApprovalRequest hidden for non-serialized Shipping/Duties with no value", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
        serialized: false,
      };
      const formData = {
        isCaseData: true,
        productInformation: {
          serialNumber: "",
          serialized: false,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        },
        problemDescription: {
          reasonForApprovalRequest: "",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    });
  });

  describe("checkWarrantyStatus", () => {
    it("should return true when policyType is absent (placeholder)", () => {
      expect(
        checkWarrantyStatus({
          policyType: EMPTY_FIELD_PLACEHOLDER,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        })
      ).toBe(true);
    });

    it("should return true when policyType is null", () => {
      expect(
        checkWarrantyStatus({
          policyType: null,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER,
        })
      ).toBe(true);
    });

    it("should return true when policyType is 'Out Of Warranty'", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warrantyEndDate: "2024-07-12",
        })
      ).toBe(true);
    });

    it("should return true when policyType is 'Out of Warranty' with placeholder dates", () => {
      expect(
        checkWarrantyStatus({
          policyType: "Out of Warranty",
          warrantyStartDate: "-",
          warrantyEndDate: "-",
        })
      ).toBe(true);
    });

    it("should return false when policyType is active warranty and no date range", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyEndDate: "2027-01-01",
        })
      ).toBe(false);
    });

    it("should return true when warranty date range is expired", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2022-01-01",
          warrantyEndDate: "2023-01-01",
        })
      ).toBe(true);
    });

    it("should return false when warranty date range is active", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2020-01-01",
          warrantyEndDate: "2030-01-01",
        })
      ).toBe(false);
    });

    it("should return false for re-evaluated dateReceived within historical active range", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          lastConfirmedDateReceived: "2025-06-15",
          warrantyStartDate: "2025-01-01",
          warrantyEndDate: "2025-12-31",
        })
      ).toBe(false);
    });

    it("should ignore warrantyStartDate in re-evaluated flow and only check warrantyEndDate", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          lastConfirmedDateReceived: "2025-06-15",
          warrantyStartDate: "2025-12-01",
          warrantyEndDate: "2025-12-31",
        })
      ).toBe(false);
    });

    it("should return true for expired flow when re-evaluation date is invalid", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          hasExpiredWarranty: true,
          dateReceivedApiCompleted: true,
          warrantyEvaluated: true,
          lastConfirmedDateReceived: "not-a-date",
          warrantyStartDate: "2025-01-01",
          warrantyEndDate: "2025-12-31",
        })
      ).toBe(true);
    });

    it("should return false when warrantyStartDate is single-dash placeholder", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "-",
          warrantyEndDate: "2030-01-01",
        })
      ).toBe(false);
    });

    it("should return false when warrantyEndDate is single-dash placeholder", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "2020-01-01",
          warrantyEndDate: "-",
        })
      ).toBe(false);
    });

    it("should return false when warranty dates parse to Invalid Date", () => {
      expect(
        checkWarrantyStatus({
          policyType: POLICY_TYPES.FACTORY_WARRANTY,
          warrantyStartDate: "not-a-date",
          warrantyEndDate: "also-invalid",
        })
      ).toBe(false);
    });

    it("should return true when policyType is single-dash placeholder (Create Case shape)", () => {
      expect(
        checkWarrantyStatus({
          policyType: EMPTY_FIELD_PLACEHOLDER_SHORT,
          warrantyStartDate: EMPTY_FIELD_PLACEHOLDER_SHORT,
          warrantyEndDate: EMPTY_FIELD_PLACEHOLDER_SHORT,
        })
      ).toBe(true);
    });

    it("should return true for Create Case mapProductDataToGridFormat no-warranty shape", () => {
      const createCaseProductInfo = {
        policyType: "-",
        warrantyStartDate: "-",
        warrantyEndDate: "-",
        serialNumber: "SN123",
        serialized: true,
      };

      expect(checkWarrantyStatus(createCaseProductInfo)).toBe(true);
    });
  });

  describe("checkDateThreshold", () => {
    it("should return true when date exceeds threshold (Create Case)", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 90);
      const dateStr = pastDate.toISOString().split("T")[0];

      expect(checkDateThreshold(dateStr, {})).toBe(true);
    });

    it("should return false when date is within threshold (Create Case)", () => {
      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 30);
      const dateStr = recentDate.toISOString().split("T")[0];

      expect(checkDateThreshold(dateStr, {})).toBe(false);
    });

    it("should use submittedAt for View Case", () => {
      expect(
        checkDateThreshold("2026-01-10", {
          isCaseData: true,
          submittedAt: "2026-04-15T12:00:00Z",
        })
      ).toBe(true);
    });

    it("should return false when View Case submittedAt - dateRepaired <= 60", () => {
      expect(
        checkDateThreshold("2026-03-20", {
          isCaseData: true,
          submittedAt: "2026-04-15T12:00:00Z",
        })
      ).toBe(false);
    });
  });

  describe("Rule 4: Early returns", () => {
    const rule4 = problemDescriptionConditionMatrix.find(
      (rule) => rule.ruleName === "Date Repaired older than 60 days"
    );
    const whenFn = rule4.when.dateRepaired;

    it("should return false when productInformation is missing", () => {
      expect(whenFn("", {}, {})).toBe(false);
      expect(whenFn("", {}, { productInformation: undefined })).toBe(false);
    });

    it("should return false for non-serialized with no dateRepaired", () => {
      const formData = {
        productInformation: {
          serialNumber: "",
          serialized: false,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
        },
      };
      expect(whenFn("", {}, formData)).toBe(false);
    });
  });
  describe("Warranty Exception Overrides (integration)", () => {
    const makeFormData = (warrantyException, requestReason) => ({
      formValues: { requestReason: requestReason || "", dateRepaired: "" },
      formData: {
        isCaseData: true,
        problemDescription: { warrantyException },
        productInformation: {
          serialNumber: "SN123",
          serialized: true,
          policyType: "Factory Warranty",
          warrantyEndDate: "2027-01-01",
        },
      },
    });

    describe("Service Bulletin over Part Failure", () => {
      const { formValues, formData } = makeFormData(
        REQUEST_REASONS.SERVICE_BULLETIN,
        REQUEST_REASONS.PART_FAILURE
      );
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      it("should make serviceBulletin visible and required", () => {
        expect(behaviors.serviceBulletin.visible).toBe(true);
        expect(behaviors.serviceBulletin.required).toBe(true);
      });

      it("should make atlasCaseNumber not required (neutralized from Part Failure)", () => {
        expect(behaviors.atlasCaseNumber.required).toBe(false);
      });

      it("should hide repairedProductPartNumber", () => {
        expect(behaviors.repairedProductPartNumber.visible).toBe(false);
      });

      it("should keep subject required", () => {
        expect(behaviors.subject.visible).toBe(true);
        expect(behaviors.subject.required).toBe(true);
      });
    });

    describe("Customer Satisfaction over Part Failure", () => {
      const { formValues, formData } = makeFormData(
        "Customer Satisfaction",
        REQUEST_REASONS.PART_FAILURE
      );
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      it("should make reasonForApprovalRequest visible and required", () => {
        expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
        expect(behaviors.reasonForApprovalRequest.required).toBe(true);
      });

      it("should make approverName visible and required", () => {
        expect(behaviors.approverName.visible).toBe(true);
        expect(behaviors.approverName.required).toBe(true);
      });

      it("should make caseReferenceNumber visible", () => {
        expect(behaviors.caseReferenceNumber.visible).toBe(true);
      });

      it("should make atlasCaseNumber not required", () => {
        expect(behaviors.atlasCaseNumber.required).toBe(false);
      });

      it("should hide repairedProductPartNumber", () => {
        expect(behaviors.repairedProductPartNumber.visible).toBe(false);
      });
    });

    describe("Discretionary Reimbursement should match Customer Satisfaction", () => {
      const cs = makeFormData("Customer Satisfaction", REQUEST_REASONS.PART_FAILURE);
      const dr = makeFormData(
        REQUEST_REASONS.WARRANTY_EXCEPTION_DISCRETIONARY_REIMBURSEMENT,
        REQUEST_REASONS.PART_FAILURE
      );
      const csBehaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        cs.formValues,
        cs.formData
      );
      const drBehaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        dr.formValues,
        dr.formData
      );

      it("should produce identical behaviors for CS and DR", () => {
        expect(drBehaviors.reasonForApprovalRequest).toEqual(csBehaviors.reasonForApprovalRequest);
        expect(drBehaviors.approverName).toEqual(csBehaviors.approverName);
        expect(drBehaviors.caseReferenceNumber).toEqual(csBehaviors.caseReferenceNumber);
      });
    });

    describe("Previous Repair over Shipping/Duties", () => {
      const { formValues, formData } = makeFormData(
        REQUEST_REASONS.PREVIOUS_REPAIR,
        REQUEST_REASONS.SHIPPING_DUTIES_TAXES
      );
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      it("should make datePreviousRepair visible and required", () => {
        expect(behaviors.datePreviousRepair.visible).toBe(true);
        expect(behaviors.datePreviousRepair.required).toBe(true);
      });

      it("should make previousAtlasNumber visible", () => {
        expect(behaviors.previousAtlasNumber.visible).toBe(true);
      });

      it("should make caseReferenceNumber visible", () => {
        expect(behaviors.caseReferenceNumber.visible).toBe(true);
      });

      it("should make reasonForApprovalRequest visible and required", () => {
        expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
        expect(behaviors.reasonForApprovalRequest.required).toBe(true);
      });
    });

    describe("New Defective Service Part over Part Failure", () => {
      const { formValues, formData } = makeFormData(
        REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART,
        REQUEST_REASONS.PART_FAILURE
      );
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      it("should make repairedProductPartNumber visible and required", () => {
        expect(behaviors.repairedProductPartNumber.visible).toBe(true);
        expect(behaviors.repairedProductPartNumber.required).toBe(true);
      });

      it("should hide dateReceived, symptom, failure", () => {
        expect(behaviors.dateReceived.visible).toBe(false);
        expect(behaviors.symptom.visible).toBe(false);
        expect(behaviors.failure.visible).toBe(false);
      });

      it("should show files", () => {
        expect(behaviors.files.visible).toBe(true);
      });
    });

    describe("No warranty exception — unchanged behavior", () => {
      it("should not alter Part Failure behavior when warrantyException is absent", () => {
        const formValues = { requestReason: REQUEST_REASONS.PART_FAILURE, dateRepaired: "" };
        const formData = {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
          productInformation: {
            serialNumber: "SN123",
            serialized: true,
            policyType: "Factory Warranty",
            warrantyEndDate: "2027-01-01",
          },
        };

        const behaviors = evaluateConditionMatrix(
          problemDescriptionConditionMatrix,
          formValues,
          formData
        );

        expect(behaviors.atlasCaseNumber.required).toBe(true);
        expect(behaviors.serviceBulletin?.visible ?? false).toBe(false);
        expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
      });
    });

    describe("Warranty exception with no request reason", () => {
      it("should still apply Service Bulletin override when requestReason is empty", () => {
        const formValues = { requestReason: "", dateRepaired: "" };
        const formData = {
          isCaseData: true,
          problemDescription: { warrantyException: REQUEST_REASONS.SERVICE_BULLETIN },
          productInformation: {
            serialNumber: "SN123",
            serialized: true,
            policyType: "Factory Warranty",
            warrantyEndDate: "2027-01-01",
          },
        };

        const behaviors = evaluateConditionMatrix(
          problemDescriptionConditionMatrix,
          formValues,
          formData
        );

        expect(behaviors.serviceBulletin.visible).toBe(true);
        expect(behaviors.serviceBulletin.required).toBe(true);
        expect(behaviors.subject.required).toBe(true);
      });
    });
  });

  describe("isCaseDataWithMissingReasonAndException", () => {
    it("returns true when case view has no request reason and warranty exception is absent", () => {
      expect(
        isCaseDataWithMissingReasonAndException(
          undefined,
          { requestReason: "" },
          {
            isCaseData: true,
            problemDescription: { warrantyException: EMPTY_FIELD_PLACEHOLDER },
          }
        )
      ).toBe(true);
    });

    it("returns false when request reason is provided", () => {
      expect(
        isCaseDataWithMissingReasonAndException(
          undefined,
          { requestReason: REQUEST_REASONS.PART_FAILURE },
          { isCaseData: true, problemDescription: { warrantyException: "--" } }
        )
      ).toBe(false);
    });

    it("returns false when a supported warranty exception is provided", () => {
      expect(
        isCaseDataWithMissingReasonAndException(
          undefined,
          { requestReason: "" },
          {
            isCaseData: true,
            problemDescription: { warrantyException: REQUEST_REASONS.SERVICE_BULLETIN },
          }
        )
      ).toBe(false);
    });

    it("returns false when not in case view", () => {
      expect(
        isCaseDataWithMissingReasonAndException(
          undefined,
          { requestReason: "" },
          {
            isCaseData: false,
            problemDescription: { warrantyException: "--" },
          }
        )
      ).toBe(false);
    });
  });

  describe("Missing reason and warranty exception fallback (integration)", () => {
    const fallbackRuleName =
      "Show populated fields when request reason and warranty exception are missing in case view";

    it("should define the fallback rule on the matrix", () => {
      const rule = problemDescriptionConditionMatrix.find((r) => r.ruleName === fallbackRuleName);
      expect(rule).toBeDefined();
      expect(rule.then.optional).toContain("subject");
      expect(rule.then.showIfProvided).toContain("atlasCaseNumber");
      expect(rule.then.showIfProvided).toContain("caseReferenceNumber");
      expect(rule.then.showIfProvided).not.toContain("repairedProductDescription");
    });

    it("should make base problem fields optional when both reason and exception are missing", () => {
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        { requestReason: "", subject: "Legacy case" },
        {
          isCaseData: true,
          problemDescription: { warrantyException: EMPTY_FIELD_PLACEHOLDER },
        }
      );

      expect(behaviors.subject).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.requestReason).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.failureDescription.visible).toBe(true);
      expect(behaviors.failureDescription.required).toBe(false);
    });

    it("should show atlasCaseNumber only when provided", () => {
      const withoutAtlas = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        { requestReason: "" },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );
      const withAtlas = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        { requestReason: "", atlasCaseNumber: "ATLAS-9" },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );

      expect(withoutAtlas.atlasCaseNumber?.visible ?? false).toBe(false);
      expect(withAtlas.atlasCaseNumber.visible).toBe(true);
    });

    it("should show reasonForApprovalRequest via showIfProvided when value is on formValues", () => {
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        {
          requestReason: "",
          reasonForApprovalRequest: "Manager approved",
        },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
    });

    it("should show caseReferenceNumber via showIfProvided when value is on formValues", () => {
      const withoutRefs = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        { requestReason: "", caseReferenceNumber: [] },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );
      const withRefs = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        {
          requestReason: "",
          caseReferenceNumber: [{ caseReference: "CR-100" }],
        },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );

      expect(withoutRefs.caseReferenceNumber?.visible ?? false).toBe(false);
      expect(withRefs.caseReferenceNumber.visible).toBe(true);
      expect(withRefs.caseReferenceNumber.required).toBe(false);
    });

    it("should show previous repair fields via showIfProvided when values are on formValues", () => {
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        {
          requestReason: "",
          datePreviousRepair: "2024-06-01",
          previousAtlasNumber: "ATLAS-PREV-1",
        },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
        }
      );

      expect(behaviors.datePreviousRepair.visible).toBe(true);
      expect(behaviors.previousAtlasNumber.visible).toBe(true);
    });

    it("should not apply fallback when request reason is set", () => {
      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        {
          requestReason: REQUEST_REASONS.PART_FAILURE,
          reasonForApprovalRequest: "Should stay hidden",
        },
        {
          isCaseData: true,
          problemDescription: { warrantyException: "--" },
          productInformation: {
            serialNumber: "SN123",
            serialized: true,
            policyType: "Factory Warranty",
            warrantyEndDate: "2027-01-01",
          },
        }
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
      expect(behaviors.subject.required).toBe(true);
    });
  });

  describe("Expired Warranty - Hide dateReceived Rule", () => {
    it("should have an expired warranty rule that hides dateReceived", () => {
      const rule = problemDescriptionConditionMatrix.find(
        (r) => r.ruleName === "Expired Warranty - Hide Date Received"
      );

      expect(rule).toBeDefined();
      expect(rule.then.hide).toContain("dateReceived");
    });

    it("should hide dateReceived when hasExpiredWarranty is true in productInformation", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.PART_FAILURE,
        dateRepaired: "",
      };
      const formData = {
        productInformation: {
          hasExpiredWarranty: true,
          serialNumber: "SN123",
          serialized: true,
          policyType: "Out of Warranty",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.dateReceived.visible).toBe(false);
    });

    it("should keep dateReceived visible when hasExpiredWarranty is false", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.PART_FAILURE,
        dateRepaired: "",
      };
      const formData = {
        productInformation: {
          hasExpiredWarranty: false,
          serialNumber: "SN123",
          serialized: true,
          policyType: "Factory Warranty",
          warrantyEndDate: "2027-01-01",
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.dateReceived.required).toBe(true);
      expect(behaviors.dateReceived.visible).toBe(true);
    });

    it("should keep dateReceived hidden for Shipping/Duties regardless of hasExpiredWarranty", () => {
      const formValues = {
        requestReason: REQUEST_REASONS.SHIPPING_DUTIES_TAXES,
        dateRepaired: "",
      };
      const formData = {
        productInformation: {
          hasExpiredWarranty: false,
          serialNumber: "SN123",
          serialized: true,
        },
      };

      const behaviors = evaluateConditionMatrix(
        problemDescriptionConditionMatrix,
        formValues,
        formData
      );

      expect(behaviors.dateReceived.visible).toBe(false);
    });
  });
});
