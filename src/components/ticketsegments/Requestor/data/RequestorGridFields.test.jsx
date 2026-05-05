import { describe, it, expect } from "vitest";
import { requestorGridFields, requestorSections } from "./RequestorGridFields";

describe("RequestorGridFields", () => {
  describe("requestorGridFields", () => {
    it("should export an array of field definitions", () => {
      expect(Array.isArray(requestorGridFields)).toBe(true);
      expect(requestorGridFields.length).toBeGreaterThan(0);
    });

    it("should have all required properties for each field", () => {
      requestorGridFields.forEach((field) => {
        expect(field).toHaveProperty("id");
        expect(field).toHaveProperty("type");
        expect(field).toHaveProperty("section");
      });
    });

    it("should contain requestor section fields", () => {
      const requestorFields = requestorGridFields.filter(
        (f) => f.section === "requestor",
      );
      expect(requestorFields.length).toBeGreaterThan(0);

      const expectedFields = [
        "distributionPartner",
        "distributionPartnerInfo",
        "contact",
        "contactInfo",
        "technicianName",
        "technicianEmail",
      ];
      expectedFields.forEach((fieldId) => {
        const field = requestorFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
      });
    });

    it("should have distributionPartner field with search icon", () => {
      const field = requestorGridFields.find(
        (f) => f.id === "distributionPartner",
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("text");
      expect(field.iconForSearch).toBe(true);
      expect(field.section).toBe("requestor");
    });

    it("should have contact field with search icon", () => {
      const field = requestorGridFields.find((f) => f.id === "contact");
      expect(field).toBeDefined();
      expect(field.type).toBe("text");
      expect(field.iconForSearch).toBe(true);
      expect(field.section).toBe("requestor");
    });

    it("should have info fields for distribution partner and contact", () => {
      const distributionPartnerInfo = requestorGridFields.find(
        (f) => f.id === "distributionPartnerInfo",
      );
      expect(distributionPartnerInfo).toBeDefined();
      expect(distributionPartnerInfo.type).toBe("info");
      expect(distributionPartnerInfo.label).toBe("");

      const contactInfo = requestorGridFields.find(
        (f) => f.id === "contactInfo",
      );
      expect(contactInfo).toBeDefined();
      expect(contactInfo.type).toBe("info");
      expect(contactInfo.label).toBe("");
    });

    it("should have technician fields with correct types", () => {
      const technicianName = requestorGridFields.find(
        (f) => f.id === "technicianName",
      );
      expect(technicianName).toBeDefined();
      expect(technicianName.type).toBe("text");
      expect(technicianName.iconForSearch).toBe(true);

      const technicianEmail = requestorGridFields.find(
        (f) => f.id === "technicianEmail",
      );
      expect(technicianEmail).toBeDefined();
      expect(technicianEmail.type).toBe("info");
    });

    it("should contain customer section fields", () => {
      const customerFields = requestorGridFields.filter(
        (f) => f.section === "customer",
      );
      expect(customerFields.length).toBeGreaterThan(0);

      const expectedFields = ["customerName", "partnerReferenceNumber"];
      expectedFields.forEach((fieldId) => {
        const field = customerFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
        expect(field.type).toBe("text");
      });
    });

    it("should not contain caseReferenceNumber (moved to ProblemDescription)", () => {
      const field = requestorGridFields.find(
        (f) => f.id === "caseReferenceNumber",
      );
      expect(field).toBeUndefined();
    });

    it("should have correct number of fields in each section", () => {
      const requestorFields = requestorGridFields.filter(
        (f) => f.section === "requestor",
      );
      const customerFields = requestorGridFields.filter(
        (f) => f.section === "customer",
      );

      expect(requestorFields.length).toBe(6);
      expect(customerFields.length).toBe(2);
    });
  });

  describe("requestorSections", () => {
    it("should export section metadata object", () => {
      expect(requestorSections).toBeDefined();
      expect(typeof requestorSections).toBe("object");
    });

    it("should contain requestor section metadata", () => {
      expect(requestorSections.requestor).toBeDefined();
      expect(requestorSections.requestor.id).toBe("requestor");
      expect(requestorSections.requestor.title).toBe("Requestor");
    });

    it("should contain customer section metadata", () => {
      expect(requestorSections.customer).toBeDefined();
      expect(requestorSections.customer.id).toBe("customer");
      expect(requestorSections.customer.title).toBe("Customer");
    });

    it("should have all sections with required properties", () => {
      Object.values(requestorSections).forEach((section) => {
        expect(section).toHaveProperty("id");
        expect(section).toHaveProperty("title");
      });
    });
  });
});
