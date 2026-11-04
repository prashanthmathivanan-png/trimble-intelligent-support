import {
  mapRmaUpgradeDraftRequest,
  mapRmaUpgradeDraftResponseToFormData,
} from "./rmaUpgradeDraftMapper";
import { CASE_TYPES } from "../../../../enums/caseTypes";

describe("rmaUpgradeDraftMapper", () => {
  describe("mapRmaUpgradeDraftRequest", () => {
    it("maps Upgrade fields and omits Repair-only keys", () => {
      const result = mapRmaUpgradeDraftRequest({
        rmaProductInformation: {
          isSerialized: true,
          serialNumber: "SN-UP-1",
          partNumber: "PN-UP-1",
          productDescription: "Receiver",
          resolvedRequestReasons: ["Part Failure"],
        },
        rmaCaseType: {
          outOfBoxFailure: true,
        },
        rmaProblem: {
          subject: "Need newer model",
          failureDescription: "Customer eligible for Tech Assurance upgrade",
          symptom: "N/A",
          failure: "Upgrade",
          caseReferenceNumber: ["REF-UP-1"],
          requestReason: "Part Failure",
          stepsTakenToVerifyFailure: "should not send",
          reasonForApprovalRequest: "should not send",
          serviceBulletins: [{ id: "SB-1", serviceBulletinNumber: "SB-1" }],
        },
        rmaRequestor: {
          contact: "Alex",
          contactInfo: "alex@dealer.com",
          distributionPartner: "Dealer Co",
          distributionPartnerAccountId: "ACC-1",
          partnerReferenceNumber: "CRM-9",
          returnAddress: {
            addressId: "ADDR-1",
            recipientName: "Alex",
            addressLine1: "1 Main",
            city: "Denver",
            state: "CO",
            countryName: "USA",
            postalCode: "80202",
          },
        },
      });

      expect(result.workflowType).toBe("Return Material Authorization");
      expect(result.subject).toBe("Need newer model");
      expect(result.description).toBe("Customer eligible for Tech Assurance upgrade");
      expect(result.serialNumber).toBe("SN-UP-1");
      expect(result.symptom).toBe("N/A");
      expect(result.failure).toBe("Upgrade");
      expect(result.isOutOfBoxFailure).toBe(true);
      expect(result.mtpCaseReferences).toEqual(["REF-UP-1"]);
      expect(result.partnerCRMCase).toBe("CRM-9");
      expect(result.returnAddressId).toBe("ADDR-1");
      expect(result.returnAddress).toEqual(
        expect.objectContaining({
          addressLine1: "1 Main",
          city: "Denver",
        })
      );
      expect(result).not.toHaveProperty("failureCategory");
      expect(result).not.toHaveProperty("applicableFailureCategories");
      expect(result).not.toHaveProperty("problemType");
      expect(result).not.toHaveProperty("deliveryShipNumber");
      expect(result).not.toHaveProperty("stepsTakenToVerifyFailure");
      expect(result).not.toHaveProperty("approvalExceptionReason");
      expect(result).not.toHaveProperty("serviceBulletinExternalId");
    });

    it("omits isOutOfBoxFailure when OOB is unanswered", () => {
      const result = mapRmaUpgradeDraftRequest({
        rmaProductInformation: {
          isSerialized: true,
          serialNumber: "SN-2",
          partNumber: "PN-2",
        },
        rmaCaseType: { outOfBoxFailure: null },
        rmaProblem: {
          subject: "Upgrade",
          failureDescription: "TA eligible",
        },
        rmaRequestor: { contact: "Alex", contactInfo: "alex@dealer.com" },
      });

      expect(result).not.toHaveProperty("isOutOfBoxFailure");
    });
  });

  describe("mapRmaUpgradeDraftResponseToFormData", () => {
    it("hydrates Upgrade case type, OOB, and problem fields", () => {
      const result = mapRmaUpgradeDraftResponseToFormData({
        caseType: "RMA Upgrade",
        subject: "Need newer model",
        description: "TA upgrade",
        symptom: "Battery",
        failure: "Capacity",
        isOutOfBoxFailure: false,
        partNumber: "PN-1",
        serialNumber: "SN-1",
      });

      expect(result.rmaCaseType.selectedCaseType).toBe(CASE_TYPES.RMA_UPGRADE);
      expect(result.rmaCaseType.resolvedCaseType).toBe(CASE_TYPES.RMA_UPGRADE);
      expect(result.rmaCaseType.outOfBoxFailure).toBe(false);
      expect(result.rmaProductInformation.resolvedCaseType).toBe(CASE_TYPES.RMA_UPGRADE);
      expect(result.rmaProductInformation.resolvedRequestReasons).toEqual([]);
      expect(result.rmaProblem.subject).toBe("Need newer model");
      expect(result.rmaProblem.failureDescription).toBe("TA upgrade");
      expect(result.rmaProblem.symptom).toBe("Battery");
      expect(result.rmaProblem.failure).toBe("Capacity");
    });
  });
});
