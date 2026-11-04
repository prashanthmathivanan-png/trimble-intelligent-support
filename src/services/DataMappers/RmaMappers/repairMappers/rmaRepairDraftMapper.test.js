import { describe, it, expect } from "vitest";
import {
  mapRmaRepairDraftRequest,
  mapRmaRepairDraftResponseToFormData,
} from "./rmaRepairDraftMapper";

describe("rmaRepairDraftMapper", () => {
  describe("mapRmaRepairDraftRequest", () => {
    it("maps a serialized Repair draft with Part Failure and minimal fields", () => {
      const formData = {
        rmaProductInformation: {
          partNumber: "PN-1",
          serialNumber: "SN-1",
          isSerialized: true,
          productName: "Total Station",
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          subject: "Not powering on",
          failureDescription: "Unit fails to power on",
          symptom: "No Power",
          failure: "Battery",
          requestReason: "Part Failure",
        },
        rmaRequestor: {
          contact: "Jane Smith",
          contactInfo: "user@example.com\n555-1234",
          distributionPartnerAccountId: "acct-1",
          returnAddress: { addressId: "site-1" },
        },
      };

      const result = mapRmaRepairDraftRequest(formData);

      expect(result).toEqual({
        workflowType: "Return Material Authorization",
        subject: "Not powering on",
        description: "Unit fails to power on",
        partNumber: "PN-1",
        serialNumber: "SN-1",
        contactName: "Jane Smith",
        contactDetails: "user@example.com\n555-1234",
        contactEmail: "user@example.com",
        distributionPartnerID: "acct-1",
        failureCategory: "Part Failure",
        symptom: "No Power",
        failure: "Battery",
        isOutOfBoxFailure: false,
        returnAddressId: "site-1",
        returnAddress: { saveToAccountProfile: false },
      });
      expect(result.returnAddress).not.toHaveProperty("addressId");
      expect(result).not.toHaveProperty("productKind");
      expect(result).not.toHaveProperty("isSerialized");
      expect(result).not.toHaveProperty("productName");
      expect(result).not.toHaveProperty("requestReason");
      expect(result).not.toHaveProperty("outOfBoxFailure");
    });

    it("maps a non-serialized Accidental Damage draft with a sales order number and no serialNumber", () => {
      const formData = {
        rmaProductInformation: {
          partNumber: "PN-3",
          serialNumber: "should-be-omitted",
          isSerialized: false,
          salesOrderNumber: "SO-999",
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          subject: "Damaged in transit",
          failureDescription: "Cracked housing",
          symptom: "Physical Damage",
          failure: "Housing",
          requestReason: "Accidental Damage",
          serialNumberForAssociatedPart: "TPP-SN-1",
          files: [{ attachmentId: "att-1", fileName: "photo.jpg" }],
        },
        rmaRequestor: {
          contact: "contact-3",
          contactInfo: "user3@example.com",
          distributionPartnerAccountId: "acct-3",
          returnAddress: { addressId: "site-3" },
        },
      };

      const result = mapRmaRepairDraftRequest(formData);

      expect(result).not.toHaveProperty("isSerialized");
      expect(result.serialNumber).toBeUndefined();
      expect(result.salesOrderNumber).toBe("SO-999");
      expect(result.serialNumberForAssociatedPart).toBe("TPP-SN-1");
    });

    it("maps a new manual return address to the returnAddress object", () => {
      const formData = {
        rmaProductInformation: { partNumber: "PN-4", isSerialized: true },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: { requestReason: "Part Failure" },
        rmaRequestor: {
          returnAddress: {
            recipientName: "Jane Doe",
            addressLine1: "123 Main St",
            addressLine2: "Suite 4",
            city: "Denver",
            state: "CO",
            countryName: "USA",
            postalCode: "80202",
            saveToAccountProfile: true,
          },
        },
      };

      const result = mapRmaRepairDraftRequest(formData);

      expect(result.returnAddress).toEqual({
        recipientName: "Jane Doe",
        addressLine1: "123 Main St",
        addressLine2: "Suite 4",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: true,
      });
      expect(result.returnAddressId).toBeUndefined();
    });

    it("maps an existing site return address to returnAddressId and the returnAddress object", () => {
      const existingSiteResult = mapRmaRepairDraftRequest({
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {
          returnAddress: {
            addressId: "site-9",
            recipientName: "Warehouse",
            addressLine1: "123 Main St",
            addressLine2: "Suite 1",
            city: "Denver",
            state: "CO",
            countryName: "USA",
            postalCode: "80202",
          },
        },
      });

      expect(existingSiteResult.returnAddressId).toBe("site-9");
      expect(existingSiteResult.returnAddress).toEqual({
        recipientName: "Warehouse",
        addressLine1: "123 Main St",
        addressLine2: "Suite 1",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
      expect(existingSiteResult.returnAddress).not.toHaveProperty("addressId");
    });

    it("never emits failureVerified", () => {
      const result = mapRmaRepairDraftRequest({
        rmaProductInformation: {},
        rmaCaseType: { outOfBoxFailure: true, failureVerified: true },
        rmaProblem: {},
        rmaRequestor: {},
      });

      expect(result).not.toHaveProperty("failureVerified");
    });

    it("omits isOutOfBoxFailure when unanswered to avoid persisting false negatives", () => {
      const result = mapRmaRepairDraftRequest({
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });

      expect(result.isOutOfBoxFailure).toBeUndefined();
    });

    it("maps approverName onto the wire payload", () => {
      const result = mapRmaRepairDraftRequest({
        rmaProductInformation: { partNumber: "PN-1", isSerialized: true },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          requestReason: "Part Failure",
          reasonForApprovalRequest: "Out of warranty exception",
          approverName: "Jane Approver",
        },
        rmaRequestor: {},
      });

      expect(result.approvalExceptionReason).toBe("Out of warranty exception");
      expect(result.approverName).toBe("Jane Approver");
    });

    it("maps contactName, distributionPartnerDetails, partnerCRMCase, and mtpCaseReferences", () => {
      const result = mapRmaRepairDraftRequest({
        rmaProductInformation: { partNumber: "PN-1", isSerialized: true },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: {
          requestReason: "Part Failure",
          caseReferenceNumber: ["REF-1", { caseReference: "REF-2" }],
        },
        rmaRequestor: {
          contactName: "Jane Smith",
          contactInfo: "jane@example.com",
          distributionPartner: "Acme Dealer",
          distributionPartnerInfo: "123 Main St\nDenver, CO",
          distributionPartnerAccountId: "acct-1",
          partnerReferenceNumber: "PARTNER-1",
          returnAddress: { addressId: "site-1" },
        },
      });

      expect(result.contactName).toBe("Jane Smith");
      expect(result.distributionPartnerDetails).toBe("Acme Dealer\n123 Main St\nDenver, CO");
      expect(result.distributionPartnerID).toBe("acct-1");
      expect(result).not.toHaveProperty("partnerReferenceNumber");
      expect(result.partnerCRMCase).toBe("PARTNER-1");
      expect(result.mtpCaseReferences).toEqual(["REF-1", "REF-2"]);
      expect(result.failureCategory).toBe("Part Failure");
      expect(result.workflowType).toBe("Return Material Authorization");
    });

    it("does not emit quantity even when present on rmaProblem for Repair drafts", () => {
      const result = mapRmaRepairDraftRequest({
        rmaProductInformation: {
          partNumber: "PN-q",
          isSerialized: false,
          salesOrderNumber: "SO-1",
        },
        rmaCaseType: { outOfBoxFailure: false },
        rmaProblem: { requestReason: "Part Failure", quantity: 5 },
        rmaRequestor: {},
      });

      expect(result).not.toHaveProperty("quantity");
    });
  });

  describe("mapRmaRepairDraftResponseToFormData", () => {
    it("returns empty sections when draftData is missing", () => {
      expect(mapRmaRepairDraftResponseToFormData(null)).toEqual({
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      });
    });

    it("falls back to legacy wire field names on load", () => {
      const result = mapRmaRepairDraftResponseToFormData({
        failureCategory: "Service Bulletin",
        requestReason: "ignored when failureCategory is present",
        serviceBulletinIds: ["SB-legacy"],
        caseReferenceNumbers: ["LEGACY-REF"],
        distributionPartnerId: "acct-legacy",
        partnerCRMCase: "CRM-LEGACY",
        approvalExceptionReason: "Approved",
        approverName: "Jane Approver",
        otherServiceBulletins: "Legacy bulletin text",
        outOfBoxFailure: false,
      });

      expect(result.rmaProblem.requestReason).toBe("Service Bulletin");
      expect(result.rmaProblem.serviceBulletins).toEqual([
        {
          id: "SB-legacy",
          serviceBulletinNumber: "SB-legacy",
          bulletinOverview: "",
        },
      ]);
      expect(result.rmaProblem.caseReferenceNumber).toEqual(["LEGACY-REF"]);
      expect(result.rmaProblem.reasonForApprovalRequest).toBe("Approved");
      expect(result.rmaProblem.approverName).toBe("Jane Approver");
      expect(result.rmaProblem.bulletinDescription).toBe("Legacy bulletin text");
      expect(result.rmaRequestor.distributionPartnerAccountId).toBe("acct-legacy");
      expect(result.rmaRequestor.partnerReferenceNumber).toBe("CRM-LEGACY");
      expect(result.rmaCaseType.outOfBoxFailure).toBe(false);
    });

    it("hydrates approverName onto rmaProblem on draft load", () => {
      const result = mapRmaRepairDraftResponseToFormData({
        approverName: "John Approver",
      });

      expect(result.rmaProblem.approverName).toBe("John Approver");
    });

    it("prefers partnerReferenceNumber over partnerCRMCase on load", () => {
      const result = mapRmaRepairDraftResponseToFormData({
        partnerCRMCase: "CRM-CANONICAL",
        partnerReferenceNumber: "LEGACY-PARTNER",
      });

      expect(result.rmaRequestor.partnerReferenceNumber).toBe("LEGACY-PARTNER");
    });

    it("falls back to partnerCRMCase when partnerReferenceNumber is absent", () => {
      const result = mapRmaRepairDraftResponseToFormData({
        partnerCRMCase: "CRM-FALLBACK",
      });

      expect(result.rmaRequestor.partnerReferenceNumber).toBe("CRM-FALLBACK");
    });

    it("passes mtpCaseReferences through to caseReferenceNumber as returned by the API", () => {
      const mtpCaseReferences = ["REF-1", { caseReference: "REF-2" }, { id: "REF-3" }];
      const result = mapRmaRepairDraftResponseToFormData({ mtpCaseReferences });

      expect(result.rmaProblem.caseReferenceNumber).toEqual(mtpCaseReferences);
    });

    it("rebuilds an existing site return address from returnAddressId and returnAddress fields", () => {
      const draftData = {
        returnAddressId: "site-1",
        returnAddress: {
          recipientName: "Warehouse",
          addressLine1: "123 Main St",
          city: "Denver",
          state: "CO",
          countryName: "USA",
          postalCode: "80202",
        },
      };

      const result = mapRmaRepairDraftResponseToFormData(draftData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        addressId: "site-1",
        recipientName: "Warehouse",
        addressLine1: "123 Main St",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
    });

    it("rebuilds an existing site return address from legacy nested addressId", () => {
      const draftData = {
        returnAddress: {
          addressId: "site-1",
          recipientName: "Warehouse",
          addressLine1: "123 Main St",
          city: "Denver",
          state: "CO",
          countryName: "USA",
          postalCode: "80202",
        },
      };

      const result = mapRmaRepairDraftResponseToFormData(draftData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        addressId: "site-1",
        recipientName: "Warehouse",
        addressLine1: "123 Main St",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
    });

    it("falls back to legacy returnAddressId when only the id is persisted", () => {
      const result = mapRmaRepairDraftResponseToFormData({ returnAddressId: "site-legacy" });

      expect(result.rmaRequestor.returnAddress).toEqual({ addressId: "site-legacy" });
    });

    it("falls back to returnAddressId when returnAddress is an empty placeholder object", () => {
      const result = mapRmaRepairDraftResponseToFormData({
        returnAddress: {},
        returnAddressId: "site-existing",
      });

      expect(result.rmaRequestor.returnAddress).toEqual({ addressId: "site-existing" });
    });

    it("rebuilds a new manual return address from the returnAddress object", () => {
      const draftData = {
        returnAddress: {
          recipientName: "Jane Doe",
          addressLine1: "123 Main St",
          city: "Denver",
          state: "CO",
          countryName: "USA",
          postalCode: "80202",
          saveToAccountProfile: true,
        },
      };

      const result = mapRmaRepairDraftResponseToFormData(draftData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        addressId: "",
        recipientName: "Jane Doe",
        addressLine1: "123 Main St",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: true,
      });
    });

    it("rebuilds a legacy manual return address on load", () => {
      const draftData = {
        returnAddressSource: "manual",
        manualReturnAddress: {
          name: "Jane Doe",
          addressLine1: "123 Main St",
          city: "Denver",
          state: "CO",
          country: "USA",
          postalCode: "80202",
        },
      };

      const result = mapRmaRepairDraftResponseToFormData(draftData);

      expect(result.rmaRequestor.returnAddress).toEqual({
        recipientName: "Jane Doe",
        addressLine1: "123 Main St",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
    });

    it("round-trips form -> request -> response -> form", () => {
      const formData = {
        rmaProductInformation: {
          partNumber: "PN-5",
          serialNumber: "SN-5",
          isSerialized: true,
          productDescription: "Product desc",
        },
        rmaCaseType: { outOfBoxFailure: true },
        rmaProblem: {
          requestReason: "Part Failure",
          subject: "Subject",
          failureDescription: "Description",
          symptom: "Symptom",
          failure: "Failure",
          reasonForApprovalRequest: "Exception approved",
          approverName: "Jane Approver",
          caseReferenceNumber: ["REF-5", { caseReference: "REF-6" }],
        },
        rmaRequestor: {
          contact: "John Doe",
          contactInfo: "user5@example.com",
          distributionPartner: "Partner Five",
          distributionPartnerInfo: "Partner address",
          distributionPartnerAccountId: "acct-5",
          partnerReferenceNumber: "REF-5",
          returnAddress: {
            addressId: "site-5",
            recipientName: "Warehouse",
            addressLine1: "123 Main St",
            city: "Denver",
            state: "CO",
            countryName: "USA",
            postalCode: "80202",
          },
        },
      };

      const requestBody = mapRmaRepairDraftRequest(formData);
      expect(requestBody.partnerCRMCase).toBe("REF-5");
      expect(requestBody.mtpCaseReferences).toEqual(["REF-5", "REF-6"]);
      const roundTripped = mapRmaRepairDraftResponseToFormData(requestBody);

      expect(roundTripped.rmaCaseType.outOfBoxFailure).toBe(true);
      expect(roundTripped.rmaProblem.requestReason).toBe("Part Failure");
      expect(roundTripped.rmaProblem.subject).toBe("Subject");
      expect(roundTripped.rmaProblem.reasonForApprovalRequest).toBe("Exception approved");
      expect(roundTripped.rmaProblem.approverName).toBe("Jane Approver");
      expect(roundTripped.rmaProblem.caseReferenceNumber).toEqual(["REF-5", "REF-6"]);
      expect(roundTripped.rmaRequestor.contact).toBe("John Doe");
      expect(roundTripped.rmaRequestor.distributionPartner).toBe("Partner Five");
      expect(roundTripped.rmaRequestor.distributionPartnerInfo).toBe("Partner address");
      expect(roundTripped.rmaRequestor.partnerReferenceNumber).toBe("REF-5");
      expect(roundTripped.rmaRequestor.returnAddress).toEqual({
        addressId: "site-5",
        recipientName: "Warehouse",
        addressLine1: "123 Main St",
        addressLine2: "",
        city: "Denver",
        state: "CO",
        countryName: "USA",
        postalCode: "80202",
        saveToAccountProfile: false,
      });
      expect(roundTripped.rmaProductInformation.partNumber).toBe("PN-5");
      expect(roundTripped.rmaProductInformation.serialNumber).toBe("SN-5");
      expect(roundTripped.rmaProductInformation.productDescription).toBe("Product desc");
    });
  });
});
