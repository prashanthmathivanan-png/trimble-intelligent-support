import { describe, it, expect } from "vitest";
import { repairProductInfoGridFields, repairProductInfoSections } from "./RepairProductInfoFields";

describe("RepairProductInfoFields", () => {
  it("includes only search, details, and warranty sections", () => {
    const sections = new Set(repairProductInfoGridFields.map((field) => field.section));

    expect(sections).toEqual(new Set(["search", "details", "warranty"]));
  });

  it("includes details sales order field but not standalone sales order input section", () => {
    const fieldIds = new Set(repairProductInfoGridFields.map((field) => field.id));

    expect(fieldIds.has("salesOrder")).toBe(true);
    expect(fieldIds.has("salesOrderNumber")).toBe(false);
  });

  it("retains required repair detail fields", () => {
    const fieldIds = new Set(repairProductInfoGridFields.map((field) => field.id));

    expect(fieldIds.has("productName")).toBe(true);
    expect(fieldIds.has("productDescription")).toBe(true);
    expect(fieldIds.has("businessArea")).toBe(true);
  });

  it("exposes section titles", () => {
    expect(repairProductInfoSections.search.title).toBe(
      "Please provide either a Serial Number or a Part Number to continue"
    );
    expect(repairProductInfoSections.details.title).toBe("Product Information");
    expect(repairProductInfoSections.warranty.title).toBe("Warranty Information");
  });
});
