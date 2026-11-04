import { describe, it, expect } from "vitest";
import {
  mapServicePartsSupportFormToRequest,
  mapServicePartsSupportResponseToForm,
} from "./servicePartsSupportDraftMapper";

describe("servicePartsSupportDraftMapper", () => {
  describe("mapServicePartsSupportFormToRequest", () => {
    it("maps request type, contact, and problem sections to request body", () => {
      const formData = {
        servicePartsRequestType: {
          reason: "Service Part Inquiry",
        },
        serviceContact: {
          contact: "Jane Smith",
          contactInfo: "jane@test.com\n555-1234",
          distributionPartner: "Partner Co",
          distributionPartnerAccountId: "PART123",
          distributionPartnerInfo: "123 Main St\nCity, State",
        },
        servicePartsSupportProblem: {
          orderReferenceType: "salesOrder",
          orderReferenceNumber: "SO-100",
          serviceParts: [
            { id: "SP-1", partNumber: "SP-1" },
            { id: "SP-2", partNumber: "SP-2" },
          ],
          subject: "Need part",
          description: "Looking for availability",
        },
      };

      const result = mapServicePartsSupportFormToRequest(formData);

      expect(result.reason).toBe("Service Part Inquiry");
      expect(result.orderReferenceType).toBe("salesOrder");
      expect(result.orderReferenceNumber).toBe("SO-100");
      expect(result.serviceParts).toEqual(["SP-1", "SP-2"]);
      expect(result.subject).toBe("Need part");
      expect(result.description).toBe("Looking for availability");
      expect(result.contactName).toBe("Jane Smith");
      expect(result.contactEmail).toBe("jane@test.com");
      expect(result.distributionPartnerID).toBe("PART123");
    });

    it("removes empty values from result", () => {
      const formData = {
        servicePartsRequestType: { reason: "Service Part Order Status" },
        serviceContact: {},
        servicePartsSupportProblem: {
          subject: "Status check",
          description: "",
          orderReferenceNumber: "",
        },
      };

      const result = mapServicePartsSupportFormToRequest(formData);

      expect(result.reason).toBe("Service Part Order Status");
      expect(result.subject).toBe("Status check");
      expect(result.description).toBeUndefined();
      expect(result.orderReferenceNumber).toBeUndefined();
    });

    it("returns empty object for null formData", () => {
      expect(mapServicePartsSupportFormToRequest(null)).toEqual({});
    });
  });

  describe("mapServicePartsSupportResponseToForm", () => {
    it("maps draft response back into form sections", () => {
      const draftData = {
        reason: "Service Price Inquiry",
        orderReferenceType: "purchaseOrder",
        orderReferenceNumber: "PO-9",
        serviceParts: "SP-22",
        subject: "Price question",
        description: "Need quote",
        contactName: "Alex",
        contactDetails: "Alex\nalex@test.com",
        distributionPartnerDetails: "Acme\n1 Road",
        distributionPartnerID: "ACC-1",
      };

      const result = mapServicePartsSupportResponseToForm(draftData, [
        {
          attachmentId: "a1",
          fileName: "note.pdf",
          contentType: "application/pdf",
          meta: { section: "servicePartsSupportProblem" },
        },
      ]);

      expect(result.servicePartsRequestType.reason).toBe("Service Price Inquiry");
      expect(result.serviceContact.contact).toBe("Alex");
      expect(result.serviceContact.distributionPartnerAccountId).toBe("ACC-1");
      expect(result.servicePartsSupportProblem.orderReferenceType).toBe("purchaseOrder");
      expect(result.servicePartsSupportProblem.orderReferenceNumber).toBe("PO-9");
      expect(result.servicePartsSupportProblem.serviceParts).toEqual([
        { id: "SP-22", partNumber: "SP-22" },
      ]);
      expect(result.servicePartsSupportProblem.files).toHaveLength(1);
      expect(result.servicePartsSupportProblem.files[0].fileName).toBe("note.pdf");
    });

    it("returns empty sections for null draftData", () => {
      expect(mapServicePartsSupportResponseToForm(null)).toEqual({
        servicePartsRequestType: {},
        serviceContact: {},
        servicePartsSupportProblem: {},
      });
    });
  });
});
