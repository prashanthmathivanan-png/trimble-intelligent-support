import { describe, it, expect } from "vitest";
import {
  productInformationGridFields,
  productInformationSections,
} from "./ProductInformationGridFields";

describe("ProductInformationGridFields", () => {
  describe("productInformationGridFields", () => {
    it("should export an array of field definitions", () => {
      expect(Array.isArray(productInformationGridFields)).toBe(true);
      expect(productInformationGridFields.length).toBeGreaterThan(0);
    });

    it("should have all required properties for each field", () => {
      productInformationGridFields.forEach((field) => {
        expect(field).toHaveProperty("id");
        expect(field).toHaveProperty("label");
        expect(field).toHaveProperty("type");
        expect(field).toHaveProperty("section");
      });
    });

    it("should contain serialNumber field in search section", () => {
      const serialNumberField = productInformationGridFields.find(
        (f) => f.id === "serialNumber",
      );
      expect(serialNumberField).toBeDefined();
      expect(serialNumberField.type).toBe("text");
      expect(serialNumberField.section).toBe("search");
      expect(serialNumberField.label).toBe("Serial Number");
    });

    it("should contain partNumber field in search section", () => {
      const partNumberField = productInformationGridFields.find(
        (f) => f.id === "partNumber",
      );
      expect(partNumberField).toBeDefined();
      expect(partNumberField.type).toBe("autocomplete");
      expect(partNumberField.section).toBe("search");
      expect(partNumberField.iconForSearch).toBe(true);
    });

    it("should contain product detail fields", () => {
      const detailFields = productInformationGridFields.filter(
        (f) => f.section === "details",
      );
      expect(detailFields.length).toBeGreaterThan(0);

      const expectedDetailFields = [
        "productName",
        "productDescription",
        "salesOrder",
        "businessArea",
      ];
      expectedDetailFields.forEach((fieldId) => {
        const field = detailFields.find((f) => f.id === fieldId);
        expect(field).toBeDefined();
        expect(field.type).toBe("info");
        expect(field.disabled).toBe(true);
      });
    });

    it("should contain warranty information fields", () => {
      const warrantyFields = productInformationGridFields.filter(
        (f) => f.section === "warranty",
      );
      expect(warrantyFields.length).toBeGreaterThan(0);

      const contractTypeField = warrantyFields.find(
        (f) => f.id === "contractType",
      );
      expect(contractTypeField).toBeDefined();
      expect(contractTypeField.type).toBe("info");

      const policyTypeField = warrantyFields.find((f) => f.id === "policyType");
      expect(policyTypeField).toBeDefined();
      expect(policyTypeField.type).toBe("policybadge");
      expect(policyTypeField.startDateField).toBe("warrantyStartDate");
      expect(policyTypeField.endDateField).toBe("warrantyEndDate");
    });
  });

  describe("productInformationSections", () => {
    it("should export section metadata object", () => {
      expect(productInformationSections).toBeDefined();
      expect(typeof productInformationSections).toBe("object");
    });

    it("should contain search section metadata", () => {
      expect(productInformationSections.search).toBeDefined();
      expect(productInformationSections.search.id).toBe("search");
      expect(productInformationSections.search.title).toBe(
        "Help us find your device on our database",
      );
    });

    it("should contain details section metadata with status badges flag", () => {
      expect(productInformationSections.details).toBeDefined();
      expect(productInformationSections.details.id).toBe("details");
      expect(productInformationSections.details.title).toBe(
        "Product Information",
      );
      expect(productInformationSections.details.showStatusBadges).toBe(true);
    });

    it("should contain warranty section metadata", () => {
      expect(productInformationSections.warranty).toBeDefined();
      expect(productInformationSections.warranty.id).toBe("warranty");
      expect(productInformationSections.warranty.title).toBe(
        "Warranty Information",
      );
    });
  });
});
