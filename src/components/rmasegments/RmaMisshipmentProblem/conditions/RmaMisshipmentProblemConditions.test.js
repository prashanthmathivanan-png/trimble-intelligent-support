import { evaluateConditionMatrix } from "../../../../utils/ConditionMatrixUtils/conditionMatrixUtils";
import {
  isApplicableMisshipmentType,
  rmaMisshipmentProblemConditionMatrix,
} from "./RmaMisshipmentProblemConditions";
import { PROBLEM_TYPES } from "../../../../enums/problemTypes";

const evaluate = (formValues, formData = {}) =>
  evaluateConditionMatrix(rmaMisshipmentProblemConditionMatrix, formValues, formData, {
    accumulate: true,
  });

describe("rmaMisshipmentProblemConditionMatrix", () => {
  it("requires only Problem Type until a value is selected", () => {
    const behaviors = evaluate({});

    expect(behaviors.problemType.required).toBe(true);
    expect(behaviors.subject.visible).toBe(false);
    expect(behaviors.description.visible).toBe(false);
    expect(behaviors.deliveryShipNumber.visible).toBe(false);
    expect(behaviors.quantity.visible).toBe(false);
  });

  it("requires subject, description, and delivery number for an applicable type", () => {
    const behaviors = evaluate(
      { problemType: "Delivery to wrong address" },
      { rmaProductInformation: { isSerialized: true } }
    );

    expect(behaviors.subject).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.description).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.deliveryShipNumber).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.quantity.visible).toBe(false);
    expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
  });

  it("requires quantity for non-serialized discrepancy types", () => {
    const behaviors = evaluate(
      { problemType: "Duplicate shipment" },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(behaviors.quantity).toEqual(expect.objectContaining({ visible: true, required: true }));
  });

  it("makes quantity optional for other non-serialized types", () => {
    const behaviors = evaluate(
      { problemType: "Shipped early" },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(behaviors.quantity).toEqual(expect.objectContaining({ visible: true, required: false }));
  });

  it("requires attachments for Damaged Shipment on both flows", () => {
    const serialized = evaluate(
      { problemType: "Damaged Shipment" },
      { rmaProductInformation: { isSerialized: true } }
    );
    const nonSerialized = evaluate(
      { problemType: "Damaged Shipment" },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(serialized.files).toEqual(expect.objectContaining({ required: true }));
    expect(nonSerialized.files).toEqual(expect.objectContaining({ required: true }));
    expect(nonSerialized.quantity).toEqual(expect.objectContaining({ required: false }));
  });

  it("hides detail fields for wrong serial number on the non-serialized flow", () => {
    const behaviors = evaluate(
      { problemType: 'Misshipment "Wrong Serial#"' },
      { rmaProductInformation: { isSerialized: false } }
    );

    expect(behaviors.subject.visible).toBe(false);
    expect(behaviors.deliveryShipNumber.visible).toBe(false);
    expect(behaviors.files.visible).toBe(false);
    expect(
      isApplicableMisshipmentType('Misshipment "Wrong Serial#"', {
        rmaProductInformation: { isSerialized: false },
      })
    ).toBe(false);
  });

  it("requires common fields for wrong serial number on the serialized flow", () => {
    const behaviors = evaluate(
      { problemType: 'Misshipment "Wrong Serial#"' },
      { rmaProductInformation: { isSerialized: true } }
    );

    expect(behaviors.subject).toEqual(expect.objectContaining({ visible: true, required: true }));
    expect(behaviors.description).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.deliveryShipNumber).toEqual(
      expect.objectContaining({ visible: true, required: true })
    );
    expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
    expect(behaviors.quantity.visible).toBe(false);
  });

  it("hides attachments in case view", () => {
    const behaviors = evaluate(
      { problemType: "Damaged Shipment", hideAttachmentSection: true },
      { rmaProductInformation: { isSerialized: true } }
    );

    expect(behaviors.files.visible).toBe(false);
  });

  describe("unhandled problem type case view fallback", () => {
    it("shows misshipment detail fields when problem type is missing in case view", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          subject: "Wrong address on packing slip",
          description: "Delivered to the warehouse next door",
        },
        { isCaseData: true }
      );

      expect(behaviors.problemType).toEqual(
        expect.objectContaining({ visible: true, required: true })
      );
      expect(behaviors.subject).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.description).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.deliveryShipNumber).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.caseReferenceNumber).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
      expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
      expect(behaviors.quantity?.visible ?? false).toBe(false);
    });

    it("hides quantity when problem type is missing and case data has no quantity", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          subject: "Wrong address on packing slip",
        },
        { isCaseData: true, rmaProblem: { subject: "Wrong address on packing slip" } }
      );

      expect(behaviors.subject.visible).toBe(true);
      expect(behaviors.files.visible).toBe(true);
      expect(behaviors.quantity?.visible ?? false).toBe(false);
    });

    it("shows quantity when problem type is missing and case data includes quantity", () => {
      const behaviorsFromFormValues = evaluate(
        {
          isCaseData: true,
          subject: "Wrong address on packing slip",
          quantity: "3",
        },
        { isCaseData: true }
      );

      expect(behaviorsFromFormValues.quantity).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );

      const behaviorsFromRmaProblem = evaluate(
        {
          isCaseData: true,
          subject: "Wrong address on packing slip",
        },
        {
          isCaseData: true,
          rmaProblem: { subject: "Wrong address on packing slip", quantity: "2" },
        }
      );

      expect(behaviorsFromRmaProblem.quantity).toEqual(
        expect.objectContaining({ visible: true, required: false })
      );
    });

    it("shows attachments from rmaProblem when problem type is missing in case view", () => {
      const behaviors = evaluate(
        { isCaseData: true, subject: "Wrong address on packing slip" },
        {
          isCaseData: true,
          rmaProblem: {
            files: [{ attachmentId: "ATT-1" }],
          },
        }
      );

      expect(behaviors.files.visible).toBe(true);
      expect(behaviors.problemType).toEqual(
        expect.objectContaining({ visible: true, required: true })
      );
    });

    it("does not apply the fallback for a known problem type", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          problemType: PROBLEM_TYPES.DELIVERY_TO_WRONG_ADDRESS.aliases[0],
          subject: "Wrong address on packing slip",
          files: [{ attachmentId: "ATT-1" }],
        },
        { isCaseData: true, rmaProductInformation: { isSerialized: true } }
      );

      expect(behaviors.subject).toEqual(expect.objectContaining({ required: true }));
      expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: false }));
    });

    it("keeps known Damaged Shipment behavior when the problem type is recognized", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          problemType: PROBLEM_TYPES.DAMAGED_SHIPMENT.aliases[0],
          files: [{ attachmentId: "ATT-1" }],
        },
        { isCaseData: true, rmaProductInformation: { isSerialized: true } }
      );

      expect(behaviors.files).toEqual(expect.objectContaining({ visible: true, required: true }));
    });

    it("keeps default fields visible for an unrecognized problem type in case view", () => {
      const behaviors = evaluate(
        {
          isCaseData: true,
          problemType: "Future Legacy Problem Type",
          subject: "Wrong address on packing slip",
        },
        { isCaseData: true }
      );

      expect(behaviors.subject.visible).toBe(true);
      expect(behaviors.description.visible).toBe(true);
      expect(behaviors.deliveryShipNumber.visible).toBe(true);
      expect(behaviors.subject.required).toBe(true);
    });

    it("does not apply the fallback outside case view", () => {
      const behaviors = evaluate({ subject: "Should stay hidden" });

      expect(behaviors.problemType.required).toBe(true);
      expect(behaviors.subject.visible).toBe(false);
      expect(behaviors.description.visible).toBe(false);
    });
  });
});
