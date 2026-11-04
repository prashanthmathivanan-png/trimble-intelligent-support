import { describe, it, expect } from "vitest";
import { generateFieldKey } from "./fieldUtils";

describe("generateFieldKey", () => {
  it("should return field ID with counter suffix for tracked field", () => {
    const field = { id: "partNumber" };
    const result = generateFieldKey(field, "partNumber", 0);
    expect(result).toBe("partNumber-0");
  });

  it("should increment counter in key for tracked field", () => {
    const field = { id: "partNumber" };
    expect(generateFieldKey(field, "partNumber", 0)).toBe("partNumber-0");
    expect(generateFieldKey(field, "partNumber", 1)).toBe("partNumber-1");
    expect(generateFieldKey(field, "partNumber", 2)).toBe("partNumber-2");
  });

  it("should return field ID without counter for non-tracked field", () => {
    const field = { id: "serialNumber" };
    const result = generateFieldKey(field, "partNumber", 5);
    expect(result).toBe("serialNumber");
  });

  it("should handle different tracked field IDs", () => {
    const serialField = { id: "serialNumber" };
    const partField = { id: "partNumber" };

    // Track partNumber
    expect(generateFieldKey(serialField, "partNumber", 3)).toBe("serialNumber");
    expect(generateFieldKey(partField, "partNumber", 3)).toBe("partNumber-3");

    // Track serialNumber instead
    expect(generateFieldKey(serialField, "serialNumber", 7)).toBe("serialNumber-7");
    expect(generateFieldKey(partField, "serialNumber", 7)).toBe("partNumber");
  });

  it("should handle counter value of 0", () => {
    const field = { id: "partNumber" };
    const result = generateFieldKey(field, "partNumber", 0);
    expect(result).toBe("partNumber-0");
  });

  it("should handle large counter values", () => {
    const field = { id: "partNumber" };
    const result = generateFieldKey(field, "partNumber", 999);
    expect(result).toBe("partNumber-999");
  });

  it("should return consistent results for same inputs", () => {
    const field = { id: "partNumber" };
    const result1 = generateFieldKey(field, "partNumber", 42);
    const result2 = generateFieldKey(field, "partNumber", 42);
    expect(result1).toBe(result2);
    expect(result1).toBe("partNumber-42");
  });

  it("should handle fields with other properties unchanged", () => {
    const field = {
      id: "partNumber",
      label: "Part Number",
      type: "autocomplete",
      required: true,
    };
    const result = generateFieldKey(field, "partNumber", 1);
    expect(result).toBe("partNumber-1");
    // Verify the original field object is not mutated
    expect(field).toEqual({
      id: "partNumber",
      label: "Part Number",
      type: "autocomplete",
      required: true,
    });
  });
});
