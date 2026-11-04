import { describe, it, expect } from "vitest";
import {
  mapServiceSupportFormToRequest,
  mapServiceSupportResponseToForm,
} from "./serviceSupportDraftMapper";

describe("serviceSupportDraftMapper", () => {
  describe("mapServiceSupportFormToRequest", () => {
    it("should map serviceProblem fields to request body", () => {
      const formData = {
        serviceProblem: {
          subject: "Test Subject",
          description: "Test Description",
          stepsToVerify: "Steps taken",
          serialNumber: "SN123",
          partNumber: "PN456",
          caseReferenceNumber: ["CASE1", "CASE2"],
        },
        serviceContact: {},
      };

      const result = mapServiceSupportFormToRequest(formData, "Service Support Case", {
        recordType: "Administrative Assistance",
      });

      expect(result.routeType).toBe("Administrative Assistance");
      expect(result.subject).toBe("Test Subject");
      expect(result.description).toBe("Test Description");
      expect(result.stepsTakenToVerifyFailure).toBe("Steps taken");
      expect(result.serialNumber).toBe("SN123");
      expect(result.partNumber).toBe("PN456");
      expect(result.caseReferenceNumber).toEqual(["CASE1", "CASE2"]);
    });

    it("should map serviceContact fields to request body", () => {
      const formData = {
        serviceProblem: {},
        serviceContact: {
          contact: "Jane Smith",
          contactInfo: "jane@test.com\n555-1234",
          distributionPartner: "Partner Co",
          distributionPartnerAccountId: "PART123",
          distributionPartnerInfo: "123 Main St\nCity, State",
        },
      };

      const result = mapServiceSupportFormToRequest(formData);

      expect(result.contactName).toBe("Jane Smith");
      expect(result.contactEmail).toBe("jane@test.com");
      expect(result.distributionPartnerID).toBe("PART123");
      expect(result.contactDetails).toBe("Jane Smith\njane@test.com\n555-1234");
      expect(result.distributionPartnerDetails).toBe("Partner Co\n123 Main St\nCity, State");
    });

    it("should handle caseReferenceNumber with object refs", () => {
      const formData = {
        serviceProblem: {
          caseReferenceNumber: [{ caseReference: "REF1", id: "1" }, "REF2"],
        },
        serviceContact: {},
      };

      const result = mapServiceSupportFormToRequest(formData);

      expect(result.caseReferenceNumber).toEqual(["REF1", "REF2"]);
    });

    it("should remove empty values from result", () => {
      const formData = {
        serviceProblem: {
          subject: "Test",
          description: "",
          serialNumber: "",
        },
        serviceContact: {},
      };

      const result = mapServiceSupportFormToRequest(formData);

      expect(result.subject).toBe("Test");
      expect(result).not.toHaveProperty("description");
      expect(result).not.toHaveProperty("serialNumber");
    });

    it("should handle null formData gracefully", () => {
      const result = mapServiceSupportFormToRequest(null);
      expect(result).toBeDefined();
    });

    it("should handle empty formData", () => {
      const result = mapServiceSupportFormToRequest({});
      expect(result).toBeDefined();
    });

    it("should extract email from contactInfo", () => {
      const formData = {
        serviceProblem: {},
        serviceContact: {
          contactInfo: "user@example.com\n555-1234\nExtra",
        },
      };

      const result = mapServiceSupportFormToRequest(formData);

      expect(result.contactEmail).toBe("user@example.com");
    });

    it("should map repair sections for Repair Assistance contract", () => {
      const formData = {
        repairProductInfo: {
          serialNumber: "SN-123456",
          partNumber: "PN-987654",
          productDescription: "GNSS receiver",
          caseReferenceNumber: ["CS-20001"],
        },
        repairProblem: {
          subject: "Receiver not powering on",
          description: "Device fails to boot after firmware update.",
          stepsToVerify: "Tried known good battery and charger",
          symptom: "No power",
          failure: "Boot failure",
          atlasCase: "ATLAS-4451",
        },
        serviceContact: {
          contact: "Jane Smith",
          contactInfo: "aborg@seilerinst.com\nCall before return shipment",
          distributionPartnerAccountId: "300000023966483",
          distributionPartner: "Dealer XYZ",
        },
      };

      const result = mapServiceSupportFormToRequest(formData, "Service Support Case", {
        recordType: "Repair Assistance",
      });

      expect(result.routeType).toBe("Repair Assistance");
      expect(result.caseReferenceNumber).toEqual(["CS-20001"]);
      expect(result.symptom).toBe("No power");
      expect(result.failure).toBe("Boot failure");
      expect(result.atlasCaseNumber).toBe("ATLAS-4451");
      expect(result.serialNumber).toBe("SN-123456");
      expect(result.partNumber).toBe("PN-987654");
    });

    it("does not fall back to stale problem serial/part when repairProductInfo clears them", () => {
      const formData = {
        repairProductInfo: {
          serialNumber: "",
          partNumber: "",
          productDescription: "GNSS receiver",
        },
        repairProblem: {
          subject: "Receiver issue",
          description: "Intermittent behavior",
          serialNumber: "STALE-SN",
          partNumber: "STALE-PN",
        },
        serviceContact: {
          distributionPartnerAccountId: "300000023966483",
          contact: "Jane Smith",
          contactInfo: "jane@company.com",
        },
      };

      const result = mapServiceSupportFormToRequest(formData, "Service Support Case", {
        recordType: "Repair Assistance",
      });

      expect(result).not.toHaveProperty("serialNumber");
      expect(result).not.toHaveProperty("partNumber");
    });
  });

  describe("mapServiceSupportResponseToForm", () => {
    it("should return empty structure when draftData is null", () => {
      const result = mapServiceSupportResponseToForm(null);

      expect(result).toEqual({
        serviceProblem: {},
        serviceContact: {},
        repairProblem: {},
        repairProductInfo: {},
      });
    });

    it("should map basic serviceProblem fields", () => {
      const draftData = {
        subject: "Test Subject",
        description: "Test Description",
        stepsTakenToVerifyFailure: "Steps taken",
        serialNumber: "SN123",
        partNumber: "PN456",
        caseReferenceNumber: ["CASE1", "CASE2"],
      };

      const result = mapServiceSupportResponseToForm(draftData);

      expect(result.serviceProblem.subject).toBe("Test Subject");
      expect(result.serviceProblem.description).toBe("Test Description");
      expect(result.serviceProblem.stepsToVerify).toBe("Steps taken");
      expect(result.serviceProblem.serialNumber).toBe("SN123");
      expect(result.serviceProblem.partNumber).toBe("PN456");
      expect(result.serviceProblem.caseReferenceNumber).toEqual(["CASE1", "CASE2"]);
    });

    it("should map serviceContact fields", () => {
      const draftData = {
        contactEmail: "jane@test.com",
        contactDetails: "Jane Smith\njane@test.com\n555-1234",
        distributionPartnerName: "Partner Co",
        distributionPartnerDetails: "Partner Co\n123 Main St\nCity, State",
        distributionPartnerId: "PART123",
      };

      const result = mapServiceSupportResponseToForm(draftData);

      expect(result.serviceContact.contact).toBe("Jane Smith");
      expect(result.serviceContact.contactInfo).toBe("jane@test.com\n555-1234");
      expect(result.serviceContact.distributionPartner).toBe("Partner Co");
      expect(result.serviceContact.distributionPartnerAccountId).toBe("PART123");
      expect(result.serviceContact.distributionPartnerInfo).toBe("123 Main St\nCity, State");
    });

    it("should parse distributionPartnerDetails when no distributionPartnerName", () => {
      const draftData = {
        distributionPartnerDetails: "Partner Name\n123 Main St\nCity",
      };

      const result = mapServiceSupportResponseToForm(draftData);

      expect(result.serviceContact.distributionPartner).toBe("Partner Name");
      expect(result.serviceContact.distributionPartnerInfo).toBe("123 Main St\nCity");
    });

    it("should filter attachments for serviceProblem section", () => {
      const draftData = {};
      const attachments = [
        {
          attachmentId: "ATT1",
          fileName: "file1.pdf",
          contentType: "application/pdf",
          syncStatus: "synced",
          meta: { section: "serviceProblem" },
        },
        {
          attachmentId: "ATT2",
          fileName: "file2.pdf",
          meta: { section: "attachments" },
        },
        {
          attachmentId: "ATT3",
          fileName: "file3.pdf",
          meta: { section: "problemDescription" },
        },
      ];

      const result = mapServiceSupportResponseToForm(draftData, attachments);

      expect(result.serviceProblem.files).toHaveLength(2);
      expect(result.serviceProblem.files[0].attachmentId).toBe("ATT1");
      expect(result.serviceProblem.files[1].attachmentId).toBe("ATT2");
    });

    it("should handle null attachments", () => {
      const draftData = { subject: "Test" };
      const result = mapServiceSupportResponseToForm(draftData, null);
      expect(result.serviceProblem.files).toEqual([]);
    });

    it("should handle caseReferenceNumber as string", () => {
      const draftData = {
        caseReferenceNumber: "CASE123",
      };

      const result = mapServiceSupportResponseToForm(draftData);

      expect(result.serviceProblem.caseReferenceNumber).toEqual(["CASE123"]);
    });

    it("should handle empty distributionPartnerDetails", () => {
      const draftData = {
        distributionPartnerDetails: "",
      };

      const result = mapServiceSupportResponseToForm(draftData);

      expect(result.serviceContact.distributionPartner).toBe("");
      expect(result.serviceContact.distributionPartnerInfo).toBe("");
    });

    it("preserves contact display name round-trip via contactDetails", () => {
      const formData = {
        serviceProblem: {
          subject: "Test",
        },
        serviceContact: {
          contact: "Jane Smith",
          contactInfo: "jane@company.com\n555-1111",
        },
      };

      const request = mapServiceSupportFormToRequest(formData, "Service Support Case", {
        recordType: "Administrative Assistance",
      });
      const response = mapServiceSupportResponseToForm(request);

      expect(response.serviceContact.contact).toBe("Jane Smith");
      expect(response.serviceContact.contactInfo).toBe("jane@company.com\n555-1111");
    });

    it("does not treat email local-part prefix as persisted contact name", () => {
      const formData = {
        serviceProblem: {
          subject: "Prefix test",
        },
        serviceContact: {
          contact: "Jane",
          contactInfo: "jane.smith@company.com\n555-1111",
        },
      };

      const request = mapServiceSupportFormToRequest(formData, "Service Support Case", {
        recordType: "Administrative Assistance",
      });
      const response = mapServiceSupportResponseToForm(request);

      expect(request.contactDetails).toBe("Jane\njane.smith@company.com\n555-1111");
      expect(request.contactEmail).toBe("jane.smith@company.com");
      expect(response.serviceContact.contact).toBe("Jane");
      expect(response.serviceContact.contactInfo).toBe("jane.smith@company.com\n555-1111");
    });
  });
});
