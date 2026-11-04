import { describe, it, expect } from "vitest";
import { problemGridFields, problemSections } from "./ProblemGridFields";

describe("problemGridFields", () => {
  it("includes subject, description and attachments fields", () => {
    const ids = problemGridFields.map((f) => f.id);
    expect(ids).toContain("subject");
    expect(ids).toContain("description");
    expect(ids).toContain("files");
  });

  it("uses textarea for subject and description", () => {
    expect(problemGridFields.find((f) => f.id === "subject").type).toBe("textarea");
    expect(problemGridFields.find((f) => f.id === "description").type).toBe("textarea");
  });

  it("caps attachments at 50MB per file (PRD FR-8)", () => {
    const files = problemGridFields.find((f) => f.id === "files");
    expect(files.type).toBe("fileupload");
    expect(files.maxTotalFileSizeBytes).toBe(50 * 1024 * 1024);
    expect(files.acceptFileTypes).toBeUndefined();
    expect(files.subText).toContain("Upload up to 10 files, 50MB each");
  });

  it("does not hardcode footerText on the files field", () => {
    const files = problemGridFields.find((f) => f.id === "files");
    expect(files.footerText).toBeUndefined();
  });

  it("groups all fields into the problem section", () => {
    problemGridFields.forEach((f) => {
      expect(f.section).toBe("problem");
    });
  });

  it("provides section metadata", () => {
    expect(problemSections.problem.id).toBe("problem");
    expect(problemSections.problem.title).toBeTruthy();
  });

  it("exposes optional serialNumber, partNumber and productName fields", () => {
    const ids = problemGridFields.map((f) => f.id);
    expect(ids).toContain("serialNumber");
    expect(ids).toContain("partNumber");
    expect(ids).toContain("productName");
  });

  it("configures inventory serial fields as typeaheads", () => {
    const inventorySerialIds = [
      "serialNumber",
      "serialNumberOfTheGNSSReceiver",
      "serialNumberOfTheTotalStation",
      "serialNumberOfTheDataCollector",
    ];

    inventorySerialIds.forEach((id) => {
      const field = problemGridFields.find((f) => f.id === id);
      expect(field.type).toBe("autocomplete");
      expect(field.iconForSearch).toBe(true);
      expect(field.maxLength).toBe(255);
    });
  });

  it("clears derived partNumber when isolated serial fields hide", () => {
    const isolatedSerialIds = [
      "serialNumberOfTheGNSSReceiver",
      "serialNumberOfTheTotalStation",
      "serialNumberOfTheDataCollector",
    ];

    isolatedSerialIds.forEach((id) => {
      expect(problemGridFields.find((f) => f.id === id).clearRelatedOnHide).toEqual(["partNumber"]);
    });
  });

  it("configures partNumber as a searchable autocomplete", () => {
    const partNumber = problemGridFields.find((f) => f.id === "partNumber");
    expect(partNumber.type).toBe("autocomplete");
    expect(partNumber.iconForSearch).toBe(true);
  });

  it("configures productName as a search-to-open trigger", () => {
    const productName = problemGridFields.find((f) => f.id === "productName");
    expect(productName.iconForSearch).toBe(true);
  });
});
