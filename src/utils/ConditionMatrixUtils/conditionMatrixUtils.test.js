import { describe, it, expect } from "vitest";
import {
  evaluateConditionMatrix,
  isFieldValueProvided,
  getMatrixStats,
} from "./conditionMatrixUtils";

describe("isFieldValueProvided", () => {
  it("returns false for empty, whitespace, null, and undefined values", () => {
    expect(isFieldValueProvided("")).toBe(false);
    expect(isFieldValueProvided("   ")).toBe(false);
    expect(isFieldValueProvided(null)).toBe(false);
    expect(isFieldValueProvided(undefined)).toBe(false);
  });

  it("returns false for empty arrays and true for arrays with items", () => {
    expect(isFieldValueProvided([])).toBe(false);
    expect(isFieldValueProvided(["SN-1"])).toBe(true);
  });

  it("returns true for non-empty strings and numeric zero", () => {
    expect(isFieldValueProvided("Caterpillar")).toBe(true);
    expect(isFieldValueProvided(0)).toBe(true);
    expect(isFieldValueProvided(false)).toBe(true);
  });
});

describe("evaluateConditionMatrix showIfProvided", () => {
  const matrix = [
    {
      ruleName: "Show populated fields",
      when: { isCaseData: true },
      then: {
        showIfProvided: ["machineManufacturer", "machineModel", "trimbleSerialNumbers"],
      },
    },
  ];

  it("shows fields that have a non-empty value", () => {
    const behaviors = evaluateConditionMatrix(
      matrix,
      { isCaseData: true, machineManufacturer: "Caterpillar", machineModel: "" },
      {}
    );

    expect(behaviors.machineManufacturer.visible).toBe(true);
    expect(behaviors.machineModel.visible).toBe(false);
  });

  it("hides fields whose values are empty arrays or whitespace", () => {
    const behaviors = evaluateConditionMatrix(
      matrix,
      {
        isCaseData: true,
        machineManufacturer: "  ",
        trimbleSerialNumbers: [],
      },
      {}
    );

    expect(behaviors.machineManufacturer.visible).toBe(false);
    expect(behaviors.trimbleSerialNumbers.visible).toBe(false);
  });

  it("reads the field value from formData.problem when it is missing on formValues", () => {
    const behaviors = evaluateConditionMatrix(
      matrix,
      { isCaseData: true },
      {
        problem: { machineManufacturer: "Volvo" },
      }
    );

    expect(behaviors.machineManufacturer.visible).toBe(true);
  });

  it("reads the field value from formData.rmaProblem when it is missing on formValues", () => {
    const behaviors = evaluateConditionMatrix(
      matrix,
      { isCaseData: true },
      {
        rmaProblem: { machineManufacturer: "Trimble" },
      }
    );

    expect(behaviors.machineManufacturer.visible).toBe(true);
  });

  it("does not apply showIfProvided when the rule does not match", () => {
    const behaviors = evaluateConditionMatrix(
      matrix,
      { isCaseData: false, machineManufacturer: "Caterpillar" },
      {}
    );

    expect(behaviors.machineManufacturer).toBeUndefined();
  });
});

describe("getMatrixStats", () => {
  it("counts fields listed in showIfProvided", () => {
    const stats = getMatrixStats([
      { when: {}, then: { showIfProvided: ["machineManufacturer", "machineModel"] } },
    ]);

    expect(stats.totalFields).toBe(2);
  });
});
