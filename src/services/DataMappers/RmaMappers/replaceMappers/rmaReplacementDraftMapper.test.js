import { describe, it, expect } from "vitest";
import {
  mapRmaReplacementDraftRequest,
  mapRmaReplacementDraftResponseToFormData,
} from "./rmaReplacementDraftMapper";
import { mapRmaRepairDraftRequest } from "../repairMappers/rmaRepairDraftMapper";

describe("rmaReplacementDraftMapper", () => {
  describe("mapRmaReplacementDraftRequest", () => {
    it("maps a serialized Replace draft with a single Service Bulletin", () => {
      const formData = {
        rmaProductInformation: { partNumber: "PN-2", serialNumber: "SN-2", isSerialized: true },
        rmaCaseType: { outOfBoxFailure: true },
        rmaProblem: {
          subject: "Arrived defective",
          failureDescription: "DOA on arrival",
          symptom: "No Power",
          failure: "Battery",
          requestReason: "Service Bulletin",
          serviceBulletins: [
            {
              serviceBulletinNumber: "SB-100",
              bulletinOverview: "Replace affected battery module",
            },
          ],
          bulletinDescription: "Replace affected battery module",
        },
        rmaRequestor: {
          contact: "contact-2",
          contactInfo: "user2@example.com",
          distributionPartnerAccountId: "acct-2",
          returnAddress: { addressId: "site-2" },
        },
      };

      const result = mapRmaReplacementDraftRequest(formData);

      expect(result.serviceBulletinExternalId).toBe("SB-100");
      expect(result).not.toHaveProperty("serviceBulletinOverview");
      expect(result).not.toHaveProperty("otherServiceBulletinIds");
      expect(result).not.toHaveProperty("otherServiceBulletins");
      expect(result.isOutOfBoxFailure).toBe(true);
      expect(result).not.toHaveProperty("serviceBulletinIds");
      expect(result).not.toHaveProperty("bulletinDescription");
    });

    it("maps quantity for non-serialized Replacement drafts", () => {
      const result = mapRmaReplacementDraftRequest({
        rmaProductInformation: {
          partNumber: "PN-q",
          isSerialized: false,
          salesOrderNumber: "SO-1",
        },
        rmaCaseType: { outOfBoxFailure: true },
        rmaProblem: { requestReason: "Part Failure", quantity: 3 },
        rmaRequestor: {},
      });

      expect(result.quantity).toBe(3);
      expect(result.salesOrderNumber).toBe("SO-1");
    });

    it("omits quantity for serialized Replacement drafts", () => {
      const result = mapRmaReplacementDraftRequest({
        rmaProductInformation: {
          partNumber: "PN-q",
          serialNumber: "SN-q",
          isSerialized: true,
        },
        rmaCaseType: { outOfBoxFailure: true },
        rmaProblem: { requestReason: "Part Failure", quantity: 3 },
        rmaRequestor: {},
      });

      expect(result).not.toHaveProperty("quantity");
    });

    it("maps serialNumberForAssociatedPart for non-serialized Accidental Damage", () => {
      const result = mapRmaReplacementDraftRequest({
        productInformation: {
          partNumber: "PN-tpp",
          isSerialized: false,
          salesOrderNumber: "SO-TPP",
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          requestReason: "Accidental Damage",
          serialNumberForAssociatedPart: "TPP-SN-1",
        },
        rmaRequestor: {},
      });

      expect(result.serialNumberForAssociatedPart).toBe("TPP-SN-1");
    });

    it("omits invalid quantity values", () => {
      const result = mapRmaReplacementDraftRequest({
        rmaProductInformation: {
          partNumber: "PN-q",
          isSerialized: false,
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: { requestReason: "Part Failure", quantity: 0 },
        rmaRequestor: {},
      });

      expect(result).not.toHaveProperty("quantity");
    });

    it("matches Repair payload on shared keys for identical form data", () => {
      const formData = {
        rmaProductInformation: {
          partNumber: "PN-1",
          serialNumber: "SN-1",
          isSerialized: true,
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          subject: "Subject",
          failureDescription: "Description",
          requestReason: "Part Failure",
        },
        rmaRequestor: {
          contact: "Jane Smith",
          contactInfo: "user@example.com",
          distributionPartnerAccountId: "acct-1",
          returnAddress: { addressId: "site-1" },
        },
      };

      const repairResult = mapRmaRepairDraftRequest(formData);
      const replaceResult = mapRmaReplacementDraftRequest(formData);

      expect(replaceResult).toEqual(repairResult);
    });
  });

  describe("mapRmaReplacementDraftResponseToFormData", () => {
    it("routes fields into the four RMA sections and flags rmaProductInformation for refetch", () => {
      const draftData = {
        partNumber: "PN-1",
        serialNumber: "SN-1",
        salesOrderNumber: "SO-1",
        productDescription: "Trimble Total Station",
        quantity: 4,
        caseType: "RMA Replacement",
        isOutOfBoxFailure: true,
        failureCategory: "Part Failure",
        serialNumberForAssociatedPart: "TPP-SN-1",
        subject: "Not powering on",
        description: "Unit fails to power on",
        symptom: "No Power",
        failure: "Battery",
        stepsTakenToVerifyFailure: "Tried a new battery",
        approvalExceptionReason: "Replacement exception",
        approverName: "Jane Approver",
        otherServiceBulletins: "",
        serviceBulletinExternalId: "SB-100",
        serviceBulletinOverview: "Replace affected battery module",
        mtpCaseReferences: ["REF-1"],
        contactName: "Jane Smith",
        contactDetails: "user@example.com\n555-1234",
        distributionPartnerDetails: "Acme Dealer\n123 Main St",
        distributionPartnerID: "acct-1",
        partnerReferenceNumber: "PARTNER-1",
        partnerCRMCase: "PARTNER-1",
        returnAddressId: "site-1",
      };

      const attachments = [
        { attachmentId: "att-1", fileName: "photo.jpg", meta: { section: "rmaProblem" } },
        { attachmentId: "att-2", fileName: "other.jpg", meta: { section: "expenses" } },
      ];

      const result = mapRmaReplacementDraftResponseToFormData(draftData, attachments);

      expect(result.rmaProductInformation).toEqual({
        serialNumber: "SN-1",
        partNumber: "PN-1",
        salesOrderNumber: "SO-1",
        productDescription: "Trimble Total Station",
        pendingRefetch: true,
      });

      expect(result.rmaCaseType).toEqual({
        outOfBoxFailure: true,
        resolvedCaseType: "RMA Replacement",
      });

      expect(result.rmaProblem.requestReason).toBe("Part Failure");
      expect(result.rmaProblem.serialNumberForAssociatedPart).toBe("TPP-SN-1");
      expect(result.rmaProblem.quantity).toBe(4);
      expect(result.rmaProblem.reasonForApprovalRequest).toBe("Replacement exception");
      expect(result.rmaProblem.approverName).toBe("Jane Approver");
      expect(result.rmaProblem.serviceBulletins).toEqual([
        {
          id: "SB-100",
          serviceBulletinNumber: "SB-100",
          bulletinOverview: "Replace affected battery module",
        },
      ]);
      expect(result.rmaProblem.caseReferenceNumber).toEqual(["REF-1"]);
      expect(result.rmaProblem.files).toEqual([
        {
          attachmentId: "att-1",
          fileName: "photo.jpg",
          contentType: "",
          syncStatus: "",
          syncError: null,
          meta: { section: "rmaProblem" },
        },
      ]);

      expect(result.rmaRequestor).toEqual({
        contact: "Jane Smith",
        contactInfo: "user@example.com\n555-1234",
        distributionPartner: "Acme Dealer",
        distributionPartnerAccountId: "acct-1",
        distributionPartnerInfo: "123 Main St",
        partnerReferenceNumber: "PARTNER-1",
        returnAddress: { addressId: "site-1" },
      });
    });

    it("round-trips quantity for non-serialized Replacement drafts", () => {
      const formData = {
        rmaProductInformation: {
          partNumber: "PN-q",
          isSerialized: false,
          salesOrderNumber: "SO-9",
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          requestReason: "Part Failure",
          subject: "Subject",
          quantity: 2,
          reasonForApprovalRequest: "Out of warranty",
          approverName: "Jane Approver",
        },
        rmaRequestor: { contact: "User", contactInfo: "user@example.com" },
      };

      const requestBody = mapRmaReplacementDraftRequest(formData);
      expect(requestBody.quantity).toBe(2);
      expect(requestBody.approverName).toBe("Jane Approver");

      const roundTripped = mapRmaReplacementDraftResponseToFormData(requestBody);
      expect(roundTripped.rmaProblem.quantity).toBe(2);
      expect(roundTripped.rmaProductInformation.salesOrderNumber).toBe("SO-9");
      expect(roundTripped.rmaProblem.approverName).toBe("Jane Approver");
    });
  });
});
