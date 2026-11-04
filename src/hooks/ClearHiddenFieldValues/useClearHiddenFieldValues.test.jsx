import { renderHook } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { useClearHiddenFieldValues } from "./useClearHiddenFieldValues";

const makeFields = (fieldConfigs) =>
  fieldConfigs.map(([id, showWhen, clearOnHide]) => ({
    id,
    showWhen,
    ...(clearOnHide !== undefined && { clearOnHide }),
  }));

describe("useClearHiddenFieldValues Hook", () => {
  let mockSetFormValues;

  beforeEach(() => {
    mockSetFormValues = vi.fn((updater) => {
      return updater;
    });
  });

  it("should not clear anything on initial render", () => {
    const fields = makeFields([
      ["field1", true],
      ["field2", false],
    ]);

    renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    expect(mockSetFormValues).not.toHaveBeenCalled();
  });

  it("should clear string values when a field becomes hidden", () => {
    let fields = makeFields([
      ["name", true],
      ["email", true],
    ]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([
      ["name", true],
      ["email", false],
    ]);

    rerender();

    expect(mockSetFormValues).toHaveBeenCalledTimes(1);
    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ name: "John", email: "john@test.com" });
    expect(result).toEqual({ name: "John", email: "" });
  });

  it("should clear array values to empty array", () => {
    let fields = makeFields([["caseReferenceNumber", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["caseReferenceNumber", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({
      caseReferenceNumber: [{ id: "CR-001" }, { id: "CR-002" }],
    });
    expect(result).toEqual({ caseReferenceNumber: [] });
  });

  it("should clear boolean values to false", () => {
    let fields = makeFields([["serialized", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["serialized", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ serialized: true });
    expect(result).toEqual({ serialized: false });
  });

  it("should clear number values to 0", () => {
    let fields = makeFields([["labourHours", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["labourHours", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ labourHours: 8.5 });
    expect(result).toEqual({ labourHours: 0 });
  });

  it("should clear null values to null", () => {
    let fields = makeFields([["accountRates", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["accountRates", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ accountRates: null });
    expect(result).toEqual({ accountRates: null });
  });

  it("should clear object values to null", () => {
    let fields = makeFields([["contactInfo", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["contactInfo", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ contactInfo: { name: "John", phone: "555" } });
    expect(result).toEqual({ contactInfo: null });
  });

  it("should clear multiple fields of different types at once", () => {
    let fields = makeFields([
      ["name", true],
      ["files", true],
      ["serialized", true],
      ["hours", true],
    ]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([
      ["name", false],
      ["files", false],
      ["serialized", false],
      ["hours", false],
    ]);

    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({
      name: "John",
      files: [{ id: 1 }],
      serialized: true,
      hours: 5,
    });
    expect(result).toEqual({
      name: "",
      files: [],
      serialized: false,
      hours: 0,
    });
  });

  it("should not clear fields that were already hidden", () => {
    let fields = makeFields([
      ["field1", true],
      ["field2", false],
    ]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([
      ["field1", false],
      ["field2", false],
    ]);

    rerender();

    expect(mockSetFormValues).toHaveBeenCalledTimes(1);
    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ field1: "value1", field2: "value2" });
    expect(result).toEqual({ field1: "", field2: "value2" });
  });

  it("should not clear fields that become visible", () => {
    let fields = makeFields([
      ["field1", false],
      ["field2", false],
    ]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([
      ["field1", true],
      ["field2", false],
    ]);

    rerender();

    expect(mockSetFormValues).not.toHaveBeenCalled();
  });

  it("should skip fields not present in formValues", () => {
    let fields = makeFields([["unknownField", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["unknownField", false]]);
    rerender();

    const updater = mockSetFormValues.mock.calls[0][0];
    const result = updater({ otherField: "keep" });
    expect(result).toEqual({ otherField: "keep" });
  });

  it("should handle rapid visibility toggling without stale clears", () => {
    let fields = makeFields([["toggle", true]]);

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = makeFields([["toggle", false]]);
    rerender();
    expect(mockSetFormValues).toHaveBeenCalledTimes(1);

    mockSetFormValues.mockClear();

    fields = makeFields([["toggle", true]]);
    rerender();
    expect(mockSetFormValues).not.toHaveBeenCalled();

    mockSetFormValues.mockClear();

    fields = makeFields([["toggle", false]]);
    rerender();
    expect(mockSetFormValues).toHaveBeenCalledTimes(1);
  });

  it("should handle empty fields array", () => {
    const fields = [];

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    rerender();

    expect(mockSetFormValues).not.toHaveBeenCalled();
  });

  it("should handle fields without showWhen property", () => {
    let fields = [{ id: "field1" }];

    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

    fields = [{ id: "field1", showWhen: false }];
    rerender();

    expect(mockSetFormValues).toHaveBeenCalledTimes(1);
  });

  describe("clearOnHide: false exemption (secretlyRequired fields)", () => {
    it("should not clear a field that becomes hidden when clearOnHide is false", () => {
      let fields = makeFields([["partsTable", true, false]]);

      const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

      fields = makeFields([["partsTable", false, false]]);
      rerender();

      expect(mockSetFormValues).not.toHaveBeenCalled();
    });

    it("should clear a field that becomes hidden when clearOnHide is true", () => {
      let fields = makeFields([["chargesTable", true, true]]);

      const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

      fields = makeFields([["chargesTable", false, true]]);
      rerender();

      expect(mockSetFormValues).toHaveBeenCalledTimes(1);
      const updater = mockSetFormValues.mock.calls[0][0];
      expect(updater({ chargesTable: [{ id: "c1" }] })).toEqual({ chargesTable: [] });
    });

    it("should clear a sibling field but not the secretlyRequired one when both become hidden", () => {
      let fields = makeFields([
        ["chargesTable", true],
        ["partsTable", true, false],
      ]);

      const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

      fields = makeFields([
        ["chargesTable", false],
        ["partsTable", false, false],
      ]);
      rerender();

      expect(mockSetFormValues).toHaveBeenCalledTimes(1);
      const updater = mockSetFormValues.mock.calls[0][0];
      const result = updater({ chargesTable: [{ id: "c1" }], partsTable: [{ id: "p1" }] });
      expect(result.chargesTable).toEqual([]);
      expect(result.partsTable).toEqual([{ id: "p1" }]);
    });
  });

  describe("clearRelatedOnHide", () => {
    it("clears sibling values listed on a newly hidden field", () => {
      let fields = [
        {
          id: "serialNumberOfTheGNSSReceiver",
          showWhen: true,
          clearRelatedOnHide: ["partNumber"],
        },
        { id: "partNumber", showWhen: false },
      ];

      const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

      fields = [
        {
          id: "serialNumberOfTheGNSSReceiver",
          showWhen: false,
          clearRelatedOnHide: ["partNumber"],
        },
        { id: "partNumber", showWhen: false },
      ];
      rerender();

      expect(mockSetFormValues).toHaveBeenCalledTimes(1);
      const updater = mockSetFormValues.mock.calls[0][0];
      expect(
        updater({
          serialNumberOfTheGNSSReceiver: "GNSS-1",
          partNumber: "DERIVED-PN",
        })
      ).toEqual({
        serialNumberOfTheGNSSReceiver: "",
        partNumber: "",
      });
    });

    it("does not clear related values for fields that were already hidden", () => {
      let fields = [
        {
          id: "serialNumberOfTheDataCollector",
          showWhen: false,
          clearRelatedOnHide: ["partNumber"],
        },
        { id: "partNumber", showWhen: false },
      ];

      const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSetFormValues));

      fields = [
        {
          id: "serialNumberOfTheDataCollector",
          showWhen: false,
          clearRelatedOnHide: ["partNumber"],
        },
        { id: "partNumber", showWhen: false },
      ];
      rerender();

      expect(mockSetFormValues).not.toHaveBeenCalled();
    });
  });
});

describe("getDefaultValue (tested indirectly via hook)", () => {
  it("should return correct default for every data type", () => {
    let fields = makeFields([
      ["str", true],
      ["arr", true],
      ["bool", true],
      ["num", true],
      ["obj", true],
      ["nul", true],
      ["undef", true],
    ]);

    const mockSet = vi.fn();
    const { rerender } = renderHook(() => useClearHiddenFieldValues(fields, mockSet));

    fields = makeFields([
      ["str", false],
      ["arr", false],
      ["bool", false],
      ["num", false],
      ["obj", false],
      ["nul", false],
      ["undef", false],
    ]);

    rerender();

    const updater = mockSet.mock.calls[0][0];
    const result = updater({
      str: "hello",
      arr: [1, 2, 3],
      bool: true,
      num: 42,
      obj: { key: "val" },
      nul: null,
      undef: undefined,
    });

    expect(result).toEqual({
      str: "",
      arr: [],
      bool: false,
      num: 0,
      obj: null,
      nul: null,
      undef: null,
    });
  });
});
