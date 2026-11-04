import { describe, it, expect } from "vitest";
import { basicInformationGridFields, basicInformationSections } from "./BasicInformationGridFields";

describe("basicInformationGridFields", () => {
  it("defines the PRD base + Geospatial fields", () => {
    const ids = basicInformationGridFields.map((f) => f.id);
    expect(ids).toEqual(["businessSector", "coreApplication"]);
  });

  it("uses selects for businessSector and coreApplication", () => {
    const businessSector = basicInformationGridFields.find((f) => f.id === "businessSector");
    const coreApplication = basicInformationGridFields.find((f) => f.id === "coreApplication");
    expect(businessSector.type).toBe("select");
    expect(coreApplication.type).toBe("select");
  });

  it("groups all fields into the basic section", () => {
    basicInformationGridFields.forEach((f) => {
      expect(f.section).toBe("basic");
    });
  });

  it("provides section metadata", () => {
    expect(basicInformationSections.basic.id).toBe("basic");
    expect(basicInformationSections.basic.title).toBeTruthy();
  });
});
