import { describe, it, expect } from "vitest";
import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import { rmaProblemDescriptionConditionMatrix } from "./RmaProblemDescriptionConditions";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";
import { CASE_TYPES } from "../../../../enums/caseTypes";
import { POLICY_TYPES } from "../../../../enums/constants";

const evaluate = (formValues, formData = {}) =>
  evaluateConditionMatrix(rmaProblemDescriptionConditionMatrix, formValues, formData, {
    accumulate: true,
  });

const expectBaseRequiredFields = (behaviors) => {
  expect(behaviors.requestReason).toEqual(expect.objectContaining({ required: true }));
  expect(behaviors.subject).toEqual(expect.objectContaining({ required: true }));
  expect(behaviors.failureDescription).toEqual(expect.objectContaining({ required: true }));
  expect(behaviors.symptom).toEqual(expect.objectContaining({ required: true }));
  expect(behaviors.failure).toEqual(expect.objectContaining({ required: true }));
  expect(behaviors.stepsTakenToVerifyFailure).toEqual(
    expect.objectContaining({ visible: true, required: true })
  );
};

const expectDefaultOptionalFields = (behaviors) => {
  expect(behaviors.caseReferenceNumber).toEqual(
    expect.objectContaining({ visible: true, required: false })
  );
  expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
};

const inWarrantyProduct = {
  isSerialized: true,
  policyType: POLICY_TYPES.FACTORY_WARRANTY,
  warrantyStartDate: "2020-01-01",
  warrantyEndDate: "2030-01-01",
  warranties: [
    {
      policyType: POLICY_TYPES.FACTORY_WARRANTY,
      warrantyStartDate: "2020-01-01",
      warrantyEndDate: "2030-01-01",
    },
  ],
};

describe("rmaProblemDescriptionConditionMatrix", () => {
  it("requires the base fields and hides reason-specific fields by default", () => {
    const behaviors = evaluate({});

    expectBaseRequiredFields(behaviors);
    expectDefaultOptionalFields(behaviors);

    expect(behaviors.serviceBulletins.visible).toBe(false);
    expect(behaviors.bulletinDescription.visible).toBe(false);
    expect(behaviors.quantity.visible).toBe(false);
    expect(behaviors.serialNumberForAssociatedPart.visible).toBe(false);
    expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    expect(behaviors.approverName.visible).toBe(false);
  });

  it("does not require outOfBoxFailure (owned by the rmaCaseType section)", () => {
    const behaviors = evaluate({});
    expect(behaviors.outOfBoxFailure).toBeUndefined();
  });

  it("keeps Part Failure on the shared default field set", () => {
    const behaviors = evaluate({ requestReason: REQUEST_REASONS.PART_FAILURE });

    expectBaseRequiredFields(behaviors);
    expectDefaultOptionalFields(behaviors);
    expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    expect(behaviors.serviceBulletins.visible).toBe(false);
  });

  it("does not add extras for Preventive Maintenance", () => {
    const behaviors = evaluate({ requestReason: REQUEST_REASONS.PREVENTIVE_MAINTENANCE });

    expectBaseRequiredFields(behaviors);
    expectDefaultOptionalFields(behaviors);
    expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
  });

  it.each([CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPAIR])(
    "makes symptom and failure optional for non-serialized %s products",
    (resolvedCaseType) => {
      const behaviors = evaluate(
        { requestReason: REQUEST_REASONS.PART_FAILURE },
        { rmaProductInformation: { isSerialized: false, resolvedCaseType } }
      );
      expect(behaviors.symptom).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.failure).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
    }
  );

  it("keeps symptom and failure required for serialized products", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        },
      }
    );
    expect(behaviors.symptom).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.failure).toEqual(expect.objectContaining({ visible: true, required: true }));
  });

  it("requires the approval justification for Discretionary Approval/ Customer Satisfaction", () => {
    const behaviors = evaluate({
      requestReason: REQUEST_REASONS.DISCRETIONARY_APPROVAL_CUSTOMER_SATISFACTION,
    });

    expect(behaviors.reasonForApprovalRequest).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.approverName.visible).toBe(true);
    expectDefaultOptionalFields(behaviors);
  });

  it("requires a single service bulletin selection for Service Bulletin", () => {
    const behaviors = evaluate({ requestReason: REQUEST_REASONS.SERVICE_BULLETIN });

    expect(behaviors.serviceBulletins).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.bulletinDescription.visible).toBe(false);
    expect(behaviors.bulletinDescription.required ?? false).toBe(false);
    expectDefaultOptionalFields(behaviors);
  });

  it("requires quantity for non-serialized RMA Replacement products", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          isSerialized: false,
        },
      }
    );

    expect(behaviors.quantity).toEqual(expect.objectContaining({ visible: true, required: true }));
  });

  it("does not require quantity for serialized RMA Replacement products", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          ...inWarrantyProduct,
        },
      }
    );

    expect(behaviors.quantity?.visible ?? false).toBe(false);
    expect(behaviors.quantity?.required ?? false).toBe(false);
  });

  it("makes steps taken to verify failure optional for Accidental Damage", () => {
    const behaviors = evaluate({ requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE });

    expect(behaviors.stepsTakenToVerifyFailure).toEqual(
      expect.objectContaining({ visible: true, required: false })
    );
  });

  it("requires an attachment and TPP serial for non-serialized Accidental Damage", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.serialNumberForAssociatedPart).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.caseReferenceNumber).toEqual(
      expect.objectContaining({ visible: true, required: false })
    );
  });

  it("does not require an attachment or TPP serial for serialized Accidental Damage", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE },
      { rmaProductInformation: { isSerialized: true } }
    );

    expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
    expect(behaviors.serialNumberForAssociatedPart?.visible ?? false).toBe(false);
  });

  it("requires reason for approval when serialized RMA Replacement product has expired warranty", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          hasExpiredWarranty: true,
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        },
      }
    );

    expect(behaviors.reasonForApprovalRequest).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.approverName).toEqual(
      expect.objectContaining({ visible: true, required: false })
    );
  });

  it("requires reason for approval when serialized RMA Replacement has null warranties", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          warranties: null,
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        },
      }
    );

    expect(behaviors.reasonForApprovalRequest).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
  });

  it("requires reason for approval when serialized RMA Replacement has empty warranties", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          warranties: [],
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        },
      }
    );

    expect(behaviors.reasonForApprovalRequest).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
  });

  it("requires reason for approval when serialized RMA Replacement policyType is Out Of Warranty", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          policyType: POLICY_TYPES.OUT_OF_WARRANTY,
          warranties: [{ policyType: POLICY_TYPES.OUT_OF_WARRANTY }],
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        },
      }
    );

    expect(behaviors.reasonForApprovalRequest).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
  });

  it("does not require reason for approval for serialized out-of-warranty RMA Repair with Part Failure", () => {
    const behaviors = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: true,
          hasExpiredWarranty: true,
          resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        },
      }
    );

    expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
    expect(behaviors.approverName.visible).toBe(false);
  });

  it("hides the files field when hideAttachmentSection is true", () => {
    const hideRule = rmaProblemDescriptionConditionMatrix.find(
      (rule) => rule.ruleName === "Hide Attachment Section"
    );

    expect(hideRule).toBeDefined();
    expect(hideRule.when.hideAttachmentSection).toBe(true);
    expect(hideRule.then.hide).toContain("files");

    const behaviors = evaluate(
      {
        requestReason: REQUEST_REASONS.ACCIDENTAL_DAMAGE,
        hideAttachmentSection: true,
      },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(behaviors.files.visible).toBe(false);
    expect(behaviors.files.required).toBe(false);
  });

  it("does not require reason for approval for in-warranty or non-serialized products", () => {
    const inWarranty = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      { rmaProductInformation: inWarrantyProduct }
    );
    const nonSerialized = evaluate(
      { requestReason: REQUEST_REASONS.PART_FAILURE },
      {
        rmaProductInformation: {
          isSerialized: false,
          hasExpiredWarranty: true,
          warranties: null,
        },
      }
    );

    expect(inWarranty.reasonForApprovalRequest.visible).toBe(false);
    expect(nonSerialized.reasonForApprovalRequest.visible).toBe(false);
  });

  describe("unhandled request reason case view fallback", () => {
    it("shows populated reason-specific fields for an unrecognized request reason", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          requestReason: "Future Legacy Reason",
          subject: "Unit failed",
          reasonForApprovalRequest: "Manager approved",
          serviceBulletins: [{ id: "SB-100", serviceBulletinNumber: "SB-100" }],
        },
        { isCaseData: true }
      );

      expect(behaviors.subject).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.reasonForApprovalRequest.visible).toBe(true);
      expect(behaviors.serviceBulletins.visible).toBe(true);
      expect(behaviors.approverName.visible).toBe(false);
    });

    it("hides empty reason-specific fields for an unrecognized request reason", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          requestReason: "Future Legacy Reason",
          subject: "Unit failed",
        },
        { isCaseData: true }
      );

      expect(behaviors.subject.visible).toBe(true);
      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
      expect(behaviors.serviceBulletins.visible).toBe(false);
      expect(behaviors.quantity.visible).toBe(false);
    });

    it("shows populated extras when request reason is missing in case view", () => {
      const behaviors = evaluate(
        { isCaseData: true, subject: "Unit failed" },
        {
          isCaseData: true,
          rmaProblem: {
            serviceBulletins: [{ id: "SB-200", serviceBulletinNumber: "SB-200" }],
          },
        }
      );

      expect(behaviors.serviceBulletins.visible).toBe(true);
      expect(behaviors.requestReason).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
    });

    it("does not apply the fallback for a known request reason", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          requestReason: REQUEST_REASONS.PART_FAILURE,
          subject: "Unit failed",
          reasonForApprovalRequest: "Should stay hidden",
        },
        { isCaseData: true, rmaProductInformation: inWarrantyProduct }
      );

      expect(behaviors.reasonForApprovalRequest.visible).toBe(false);
      expect(behaviors.subject).toEqual(expect.objectContaining({ required: true }));
    });

    it("keeps known Service Bulletin behavior when the request reason is recognized", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          requestReason: REQUEST_REASONS.SERVICE_BULLETIN,
          serviceBulletins: [{ id: "SB-300", serviceBulletinNumber: "SB-300" }],
        },
        { isCaseData: true }
      );

      expect(behaviors.serviceBulletins).toEqual(
        expect.objectContaining({ visible: true, required: true })
      );
    });

    it("keeps default fields visible when API values are missing", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          requestReason: "Future Legacy Reason",
          subject: "Unit failed",
        },
        { isCaseData: true }
      );

      expect(behaviors.failureDescription.visible).toBe(true);
      expect(behaviors.symptom.visible).toBe(true);
      expect(behaviors.failure.visible).toBe(true);
      expect(behaviors.stepsTakenToVerifyFailure.visible).toBe(true);
      expect(behaviors.symptom.required).toBe(false);
    });
  });
});
