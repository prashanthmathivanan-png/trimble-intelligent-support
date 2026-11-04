import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getProductDetailsSerialOverride,
  mapProductDataToGridFormat,
  partNumberMatchesOption,
} from "./ProductInformationUtils";

describe("ProductInformationUtils", () => {
  describe("getProductDetailsSerialOverride", () => {
    it("returns trimmed serial when the API includes serialNumber", () => {
      expect(getProductDetailsSerialOverride({ serialNumber: "  SN-1  " })).toBe("SN-1");
    });

    it("returns empty string when the API serial is empty", () => {
      expect(getProductDetailsSerialOverride({ serialNumber: "" })).toBe("");
    });

    it("returns empty string when the API serial is whitespace-only", () => {
      expect(getProductDetailsSerialOverride({ serialNumber: "   " })).toBe("");
    });

    it("returns null when serialNumber is omitted", () => {
      expect(getProductDetailsSerialOverride({ partNumber: "PN-1" })).toBeNull();
      expect(getProductDetailsSerialOverride(null)).toBeNull();
    });
  });

  describe("mapProductDataToGridFormat", () => {
    let originalDate;

    beforeEach(() => {
      originalDate = global.Date;
    });

    afterEach(() => {
      global.Date = originalDate;
    });

    it("should map complete product data correctly", () => {
      const data = {
        serialNumber: "SN123",
        partNumber: "PN456",
        salesOrderNumber: "SO789",
        serialNumberStatus: "Active",
        partDetails: {
          businessArea: "Construction",
          partName: "Widget Pro",
          partDescription: "High-quality widget",
          maxLabourHours: 10,
        },
        warrantyInfo: {
          contractType: "Standard",
          planType: "Basic",
          policyType: "Full Coverage",
          registrationStatus: "Registered",
          warrantyStartDate: "2024-01-01",
          warrantyEndDate: "2025-01-01",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.serialNumber).toBe("SN123");
      expect(result.partNumber).toBe("PN456");
      expect(result.salesOrder).toBe("SO789");
      expect(result.serialNumberStatus).toBe("Active");
      expect(result.businessArea).toBe("Construction");
      expect(result.productName).toBe("Widget Pro");
      expect(result.productDescription).toBe("High-quality widget");
      expect(result.maxLabourHours).toBe(10);
      expect(result.contractType).toBe("Standard");
      expect(result.planType).toBe("Basic");
      expect(result.policyType).toBe("Full Coverage");
      expect(result.registrationStatus).toBe("Registered");
      expect(result.warrantyStartDate).toBe("2024-01-01");
      expect(result.warrantyEndDate).toBe("2025-01-01");
    });

    it("should handle null data", () => {
      const result = mapProductDataToGridFormat(null);

      expect(result).toEqual({});
    });

    it("should handle undefined data", () => {
      const result = mapProductDataToGridFormat(undefined);

      expect(result).toEqual({});
    });

    it("should use default values for missing direct properties", () => {
      const data = {};

      const result = mapProductDataToGridFormat(data);

      expect(result.serialNumber).toBe("");
      expect(result.partNumber).toBe("-");
      expect(result.salesOrder).toBe("-");
      expect(result.serialNumberStatus).toBe("-");
    });

    it("should use default values for missing partDetails", () => {
      const data = {
        serialNumber: "SN123",
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.businessArea).toBe("-");
      expect(result.productName).toBe("-");
      expect(result.productDescription).toBe("-");
      expect(result.maxLabourHours).toBe("-");
    });

    it("should use default values for missing warrantyInfo", () => {
      const data = {
        serialNumber: "SN123",
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("-");
      expect(result.planType).toBe("-");
      expect(result.policyType).toBe("-");
      expect(result.registrationStatus).toBe("-");
      expect(result.warrantyStartDate).toBe("-");
      expect(result.warrantyEndDate).toBe("-");
    });

    it("should handle partial partDetails", () => {
      const data = {
        partDetails: {
          businessArea: "Construction",
          partName: "Widget",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.businessArea).toBe("Construction");
      expect(result.productName).toBe("Widget");
      expect(result.productDescription).toBe("-");
      expect(result.maxLabourHours).toBe("-");
    });

    it("should handle partial warrantyInfo", () => {
      const data = {
        warrantyInfo: {
          contractType: "Premium",
          warrantyStartDate: "2024-01-01",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("Premium");
      expect(result.warrantyStartDate).toBe("2024-01-01");
      expect(result.planType).toBe("-");
      expect(result.policyType).toBe("-");
      expect(result.registrationStatus).toBe("-");
      expect(result.warrantyEndDate).toBe("-");
    });

    it("should handle empty partDetails object", () => {
      const data = {
        partDetails: {},
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.businessArea).toBe("-");
      expect(result.productName).toBe("-");
      expect(result.productDescription).toBe("-");
      expect(result.maxLabourHours).toBe("-");
    });

    it("should handle empty warrantyInfo object", () => {
      const data = {
        warrantyInfo: {},
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("-");
      expect(result.planType).toBe("-");
      expect(result.policyType).toBe("-");
      expect(result.registrationStatus).toBe("-");
      expect(result.warrantyStartDate).toBe("-");
      expect(result.warrantyEndDate).toBe("-");
    });

    it("should handle zero values", () => {
      const data = {
        partDetails: {
          maxLabourHours: 0,
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.maxLabourHours).toBe("-");
    });

    it("should handle empty strings", () => {
      const data = {
        serialNumber: "",
        partNumber: "",
        salesOrderNumber: "",
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.serialNumber).toBe("");
      expect(result.partNumber).toBe("-");
      expect(result.salesOrder).toBe("-");
    });

    it("should map salesOrderNumber to salesOrder", () => {
      const data = {
        salesOrderNumber: "SO123",
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.salesOrder).toBe("SO123");
    });

    it("should map partName to productName", () => {
      const data = {
        partDetails: {
          partName: "Test Product",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.productName).toBe("Test Product");
    });

    it("should map partDescription to productDescription", () => {
      const data = {
        partDetails: {
          partDescription: "Test Description",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.productDescription).toBe("Test Description");
    });

    it("should handle null partDetails", () => {
      const data = {
        partDetails: null,
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.businessArea).toBe("-");
      expect(result.productName).toBe("-");
      expect(result.productDescription).toBe("-");
      expect(result.maxLabourHours).toBe("-");
    });

    it("should handle null warrantyInfo", () => {
      const data = {
        warrantyInfo: null,
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("-");
      expect(result.planType).toBe("-");
      expect(result.policyType).toBe("-");
      expect(result.registrationStatus).toBe("-");
      expect(result.warrantyStartDate).toBe("-");
      expect(result.warrantyEndDate).toBe("-");
    });

    it("should handle mixed present and missing fields", () => {
      const data = {
        serialNumber: "SN123",
        partDetails: {
          businessArea: "Construction",
        },
        warrantyInfo: {
          contractType: "Premium",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.serialNumber).toBe("SN123");
      expect(result.partNumber).toBe("-");
      expect(result.businessArea).toBe("Construction");
      expect(result.productName).toBe("-");
      expect(result.contractType).toBe("Premium");
      expect(result.planType).toBe("-");
    });

    it("should select active warranty from warranties array", () => {
      const mockToday = new Date("2024-06-15T10:00:00Z");
      global.Date = class extends originalDate {
        constructor(...args) {
          if (args.length === 0) {
            return mockToday;
          }
          return new originalDate(...args);
        }
        static now() {
          return mockToday.getTime();
        }
      };

      const data = {
        warranties: [
          {
            contractType: "Expired",
            planType: "Old Plan",
            warrantyStartDate: "2023-01-01",
            warrantyEndDate: "2023-12-31",
          },
          {
            contractType: "Active",
            planType: "Current Plan",
            policyType: "Premium",
            registrationStatus: "Active",
            warrantyStartDate: "2024-01-01",
            warrantyEndDate: "2024-12-31",
          },
          {
            contractType: "Future",
            planType: "Next Plan",
            warrantyStartDate: "2025-01-01",
            warrantyEndDate: "2025-12-31",
          },
        ],
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("Active");
      expect(result.planType).toBe("Current Plan");
      expect(result.policyType).toBe("Premium");
      expect(result.registrationStatus).toBe("Active");
      expect(result.warrantyStartDate).toBe("2024-01-01");
      expect(result.warrantyEndDate).toBe("2024-12-31");
    });

    it("should fallback to first warranty when no active warranty found", () => {
      const mockToday = new Date("2025-06-15T10:00:00Z");
      global.Date = class extends originalDate {
        constructor(...args) {
          if (args.length === 0) {
            return mockToday;
          }
          return new originalDate(...args);
        }
        static now() {
          return mockToday.getTime();
        }
      };

      const data = {
        warranties: [
          {
            contractType: "Expired",
            planType: "Old Plan",
            warrantyStartDate: "2023-01-01",
            warrantyEndDate: "2023-12-31",
          },
          {
            contractType: "Also Expired",
            planType: "Another Old Plan",
            warrantyStartDate: "2022-01-01",
            warrantyEndDate: "2022-12-31",
          },
        ],
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("Expired");
      expect(result.planType).toBe("Old Plan");
    });

    it("should handle empty warranties array", () => {
      const data = {
        warranties: [],
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("-");
      expect(result.planType).toBe("-");
      expect(result.policyType).toBe("-");
      expect(result.registrationStatus).toBe("-");
      expect(result.warrantyStartDate).toBe("-");
      expect(result.warrantyEndDate).toBe("-");
    });

    it("should handle warranties with missing date fields", () => {
      const data = {
        warranties: [
          {
            contractType: "Invalid",
            planType: "No Dates",
          },
          {
            contractType: "Valid",
            planType: "Has Dates",
            warrantyStartDate: "2024-01-01",
            warrantyEndDate: "2024-12-31",
          },
        ],
      };

      const mockToday = new Date("2024-06-15T10:00:00Z");
      global.Date = class extends originalDate {
        constructor(...args) {
          if (args.length === 0) {
            return mockToday;
          }
          return new originalDate(...args);
        }
        static now() {
          return mockToday.getTime();
        }
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("Valid");
      expect(result.planType).toBe("Has Dates");
    });

    it("should prefer warranties array over warrantyInfo when both exist", () => {
      const mockToday = new Date("2024-06-15T10:00:00Z");
      global.Date = class extends originalDate {
        constructor(...args) {
          if (args.length === 0) {
            return mockToday;
          }
          return new originalDate(...args);
        }
        static now() {
          return mockToday.getTime();
        }
      };

      const data = {
        warranties: [
          {
            contractType: "From Array",
            planType: "Array Plan",
            warrantyStartDate: "2024-01-01",
            warrantyEndDate: "2024-12-31",
          },
        ],
        warrantyInfo: {
          contractType: "From Info",
          planType: "Info Plan",
          warrantyStartDate: "2024-01-01",
          warrantyEndDate: "2024-12-31",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("From Array");
      expect(result.planType).toBe("Array Plan");
    });

    it("should use warrantyInfo when warranties array is not present", () => {
      const data = {
        warrantyInfo: {
          contractType: "Direct",
          planType: "Direct Plan",
          warrantyStartDate: "2024-01-01",
          warrantyEndDate: "2024-12-31",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.contractType).toBe("Direct");
      expect(result.planType).toBe("Direct Plan");
    });

    it("should prefer partDetails.partNumber over top-level partNumber", () => {
      const data = {
        partNumber: "pn456",
        partDetails: {
          partNumber: "PN456",
          partName: "Widget",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.partNumber).toBe("PN456");
    });

    it("should fall back to top-level partNumber when partDetails.partNumber is missing", () => {
      const data = {
        partNumber: "PN789",
        partDetails: {
          partName: "Widget",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.partNumber).toBe("PN789");
    });

    it("should use partDetails.partNumber when top-level partNumber is absent", () => {
      const data = {
        partDetails: {
          partNumber: "PN-CANONICAL",
          partName: "Widget",
        },
      };

      const result = mapProductDataToGridFormat(data);

      expect(result.partNumber).toBe("PN-CANONICAL");
    });
  });

  describe("partNumberMatchesOption", () => {
    const options = [{ value: "PN-123" }, { value: "ABC-456" }];

    it("should match exact case", () => {
      expect(partNumberMatchesOption(options, "PN-123")).toBe(true);
    });

    it("should match different case", () => {
      expect(partNumberMatchesOption(options, "pn-123")).toBe(true);
      expect(partNumberMatchesOption(options, "Pn-123")).toBe(true);
    });

    it("should return false for non-matching value", () => {
      expect(partNumberMatchesOption(options, "XYZ-999")).toBe(false);
    });

    it("should handle null/undefined partNumber", () => {
      expect(partNumberMatchesOption(options, null)).toBe(false);
      expect(partNumberMatchesOption(options, undefined)).toBe(false);
    });

    it("should handle empty options array", () => {
      expect(partNumberMatchesOption([], "PN-123")).toBe(false);
    });

    it("should handle options with null values", () => {
      const optionsWithNull = [{ value: null }, { value: "PN-123" }];
      expect(partNumberMatchesOption(optionsWithNull, "PN-123")).toBe(true);
      expect(partNumberMatchesOption(optionsWithNull, null)).toBe(false);
    });
  });
});
