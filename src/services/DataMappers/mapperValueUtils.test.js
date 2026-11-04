import { describe, it, expect } from "vitest";
import {
  removeEmptyValues,
  extractEmail,
  buildDistributionPartnerDetails,
  buildContactDetails,
  parseContactDetails,
} from "./mapperValueUtils";

describe("mapperValueUtils", () => {
  describe("removeEmptyValues", () => {
    it("strips empty strings and empty nested objects", () => {
      expect(
        removeEmptyValues({
          keep: "value",
          drop: "  ",
          nested: { empty: "" },
        })
      ).toEqual({ keep: "value" });
    });
  });

  describe("extractEmail", () => {
    it("extracts the first email from contact details", () => {
      expect(extractEmail("Jane Doe\njane@example.com\n555-0100")).toBe("jane@example.com");
    });

    it("returns empty string when no email is present", () => {
      expect(extractEmail("Jane Doe")).toBe("");
      expect(extractEmail("")).toBe("");
    });
  });

  describe("buildDistributionPartnerDetails", () => {
    it("joins partner name and info", () => {
      expect(
        buildDistributionPartnerDetails({
          distributionPartner: "Acme",
          distributionPartnerInfo: "1 Road",
        })
      ).toBe("Acme\n1 Road");
    });
  });

  describe("buildContactDetails", () => {
    it("prefixes contact name when missing from info", () => {
      expect(
        buildContactDetails({
          contact: "Alex",
          contactInfo: "alex@test.com",
        })
      ).toBe("Alex\nalex@test.com");
    });

    it("does not duplicate name header", () => {
      expect(
        buildContactDetails({
          contact: "Alex",
          contactInfo: "Alex\nalex@test.com",
        })
      ).toBe("Alex\nalex@test.com");
    });
  });

  describe("parseContactDetails", () => {
    it("parses name and remaining lines", () => {
      expect(parseContactDetails("Alex\nalex@test.com")).toEqual({
        contactName: "Alex",
        contactInfo: "alex@test.com",
      });
    });

    it("treats email-first blobs as contact info only", () => {
      expect(parseContactDetails("alex@test.com")).toEqual({
        contactName: "",
        contactInfo: "alex@test.com",
      });
    });
  });
});
