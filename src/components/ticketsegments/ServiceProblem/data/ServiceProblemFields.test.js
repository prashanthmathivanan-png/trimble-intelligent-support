import { describe, it, expect } from "vitest";
import { serviceProblemGridFields } from "./ServiceProblemFields";

describe("ServiceProblemFields", () => {
  it("uses combined part number label for admin flow", () => {
    const partNumberField = serviceProblemGridFields.find((field) => field.id === "partNumber");

    expect(partNumberField).toBeDefined();
    expect(partNumberField.label).toBe("Part Number/Service Part Number");
  });
});
