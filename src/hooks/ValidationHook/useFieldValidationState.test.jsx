import { renderHook, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import useFieldValidationState from "./useFieldValidationState";

describe("useFieldValidationState Hook", () => {
  // Mock the XState send function
  const mockSend = vi.fn();

  // Mock fields array for testing
  const mockFields = [
    { id: "field1", required: true, label: "Field 1" },
    { id: "field2", required: true, label: "Field 2" },
    { id: "field3", required: false, label: "Optional Field" },
  ];

  // Section name for testing
  const section = "testSection";

  // Default setup for most tests
  const defaultSetup = {
    fields: mockFields,
    section,
    send: mockSend,
    formValues: {},
  };

  beforeEach(() => {
    mockSend.mockClear();
  });

  it("should initialize with all required fields marked invalid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    expect(result.current.validationState).toEqual({
      field1: false,
      field2: false,
    });
    expect(result.current.isFormValid).toBe(false);
  });

  it("should extract required field IDs correctly", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    expect(result.current.requiredFieldIds).toEqual(["field1", "field2"]);
  });

  it("should mark a field as valid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    act(() => {
      result.current.setFieldValid("field1");
    });

    expect(result.current.validationState.field1).toBe(true);
    expect(result.current.validationState.field2).toBe(false);
    expect(result.current.isFormValid).toBe(false);
  });

  it("should mark a field as invalid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // First make both fields valid
    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    // Then mark one as invalid
    act(() => {
      result.current.setFieldInvalid("field1");
    });

    expect(result.current.validationState.field1).toBe(false);
    expect(result.current.validationState.field2).toBe(true);
    expect(result.current.isFormValid).toBe(false);
  });

  it("should reset validation state to initial (all invalid)", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // First make fields valid
    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    // Verify both are valid
    expect(result.current.isFormValid).toBe(true);

    // Reset validation
    act(() => {
      result.current.resetValidation();
    });

    // Verify all are invalid again
    expect(result.current.validationState).toEqual({
      field1: false,
      field2: false,
    });
    expect(result.current.isFormValid).toBe(false);
  });

  it("should consider form valid when all required fields are valid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    expect(result.current.isFormValid).toBe(true);
  });

  it("should consider form valid when there are no required fields", () => {
    const noRequiredFields = {
      fields: [
        { id: "field1", required: false },
        { id: "field2", required: false },
      ],
      section,
      send: mockSend,
    };

    const { result } = renderHook(() => useFieldValidationState(noRequiredFields));

    expect(result.current.isFormValid).toBe(true);
  });

  it("should send SECTION_VALID event when form becomes valid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    expect(mockSend).toHaveBeenCalledWith({
      type: "TEST_SECTION_VALID",
      section,
      data: defaultSetup.formValues,
    });
  });

  it("should send SECTION_INVALID event when form becomes invalid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // First make all fields valid
    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    // Then make one invalid
    act(() => {
      result.current.setFieldInvalid("field1");
    });

    // Should be called on initial render (invalid) and when made invalid again
    expect(mockSend).toHaveBeenLastCalledWith({
      type: "TEST_SECTION_INVALID",
      section,
      data: defaultSetup.formValues,
    });
  });

  it("should check if a specific field is valid", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    expect(result.current.isFieldValid("field1")).toBe(false);

    act(() => {
      result.current.setFieldValid("field1");
    });

    expect(result.current.isFieldValid("field1")).toBe(true);
  });

  it("should format section name correctly for event types", () => {
    const camelCaseSection = {
      fields: mockFields,
      section: "testCamelCase",
      send: mockSend,
    };

    renderHook(() => useFieldValidationState(camelCaseSection));

    // Should initially send the INVALID event with correctly formatted section
    expect(mockSend).toHaveBeenCalledWith({
      type: "TEST_CAMEL_CASE_INVALID",
      section: "testCamelCase",
      data: {},
    });
  });

  it("should do nothing if a non-existent field ID is used", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // Get the current validation state
    const initialState = { ...result.current.validationState };

    // Try to set a non-existent field as valid
    act(() => {
      result.current.setFieldValid("nonExistentField");
    });

    // Validation state should remain unchanged
    expect(result.current.validationState).toEqual(initialState);
  });

  it("should not send events if send function is not provided", () => {
    const setupWithoutSend = {
      fields: mockFields,
      section,
      // No send function
    };

    const { result } = renderHook(() => useFieldValidationState(setupWithoutSend));

    // Make form valid
    act(() => {
      result.current.setFieldValid("field1");
      result.current.setFieldValid("field2");
    });

    // No error should occur
    expect(result.current.isFormValid).toBe(true);
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("should set and clear field messages with different types", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // Set error message
    act(() => {
      result.current.setFieldError("field1", "This is an error");
    });

    expect(result.current.fieldMessages.field1).toEqual({
      type: "error",
      text: "This is an error",
    });
    expect(result.current.validationState.field1).toBe(false);

    // Set info message
    act(() => {
      result.current.setFieldInfo("field2", "This is info");
    });

    expect(result.current.fieldMessages.field2).toEqual({
      type: "info",
      text: "This is info",
    });

    // Set success message
    act(() => {
      result.current.setFieldSuccess("field1", "Success message");
    });

    expect(result.current.fieldMessages.field1).toEqual({
      type: "success",
      text: "Success message",
    });

    // Set warning message
    act(() => {
      result.current.setFieldWarning("field2", "Warning message");
    });

    expect(result.current.fieldMessages.field2).toEqual({
      type: "warning",
      text: "Warning message",
    });

    // Clear message
    act(() => {
      result.current.clearFieldMessage("field1");
    });

    expect(result.current.fieldMessages.field1).toEqual({
      type: null,
      text: null,
    });

    // Test backward compatibility function
    act(() => {
      result.current.setFieldError("field2", "New error");
      result.current.clearFieldError("field2");
    });

    expect(result.current.fieldMessages.field2).toEqual({
      type: null,
      text: null,
    });
  });

  it("does not update fieldMessages when clearing an already-cleared message", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    act(() => {
      result.current.clearFieldMessage("field1");
    });

    const messagesAfterFirstClear = result.current.fieldMessages;

    act(() => {
      result.current.clearFieldMessage("field1");
    });

    expect(result.current.fieldMessages).toBe(messagesAfterFirstClear);
  });

  it("should get field messages correctly", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // Set various messages
    act(() => {
      result.current.setFieldError("field1", "Error message");
      result.current.setFieldInfo("field2", "Info message");
    });

    // Test getFieldMessage function
    expect(result.current.getFieldMessage("field1")).toEqual({
      type: "error",
      text: "Error message",
    });

    expect(result.current.getFieldMessage("field2")).toEqual({
      type: "info",
      text: "Info message",
    });

    // Test getFieldMessage for non-existent field
    expect(result.current.getFieldMessage("nonExistentField")).toEqual({
      type: null,
      text: null,
    });

    // Test getFieldError function (backward compatibility)
    expect(result.current.getFieldError("field1")).toBe("Error message");
    expect(result.current.getFieldError("field2")).toBeNull(); // Not an error type

    // Test getFieldError for non-existent field
    expect(result.current.getFieldError("nonExistentField")).toBeNull();
  });

  it("should handle setFieldMessage with different types", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // Set message with explicit error type
    act(() => {
      result.current.setFieldMessage("field1", "Custom error", "error");
    });

    expect(result.current.fieldMessages.field1).toEqual({
      type: "error",
      text: "Custom error",
    });
    expect(result.current.validationState.field1).toBe(false); // Should be invalid for error type

    // Set message with non-error type
    act(() => {
      result.current.setFieldMessage("field2", "Custom info", "info");
    });

    expect(result.current.fieldMessages.field2).toEqual({
      type: "info",
      text: "Custom info",
    });
    expect(result.current.validationState.field2).toBe(false); // Should remain unchanged

    // Set message with empty text (should clear)
    act(() => {
      result.current.setFieldMessage("field1", "", "error");
    });

    expect(result.current.fieldMessages.field1).toEqual({
      type: "error",
      text: "",
    });
  });

  it("should handle setFieldValidation directly", () => {
    const { result } = renderHook(() => useFieldValidationState(defaultSetup));

    // Set validation directly to true
    act(() => {
      result.current.setFieldValidation("field1", true);
    });

    expect(result.current.validationState.field1).toBe(true);

    // Set validation directly to false
    act(() => {
      result.current.setFieldValidation("field1", false);
    });

    expect(result.current.validationState.field1).toBe(false);

    // Try with non-existent field
    act(() => {
      result.current.setFieldValidation("nonExistentField", true);
    });

    // Should not add the field to validationState
    expect(result.current.validationState.nonExistentField).toBeUndefined();
  });

  it("treats boolean false as an answered value when initializing required fields", () => {
    const { result } = renderHook(() =>
      useFieldValidationState({
        fields: [{ id: "outOfBoxFailure", required: true }],
        section: "rmaCaseType",
        send: mockSend,
        formValues: { outOfBoxFailure: false },
      })
    );

    expect(result.current.validationState.outOfBoxFailure).toBe(true);
    expect(result.current.isFormValid).toBe(true);
  });

  it("upserts a newly required field when setFieldValid runs before sync settles", () => {
    const { result, rerender } = renderHook(
      ({ fields, formValues }) =>
        useFieldValidationState({
          fields,
          section: "rmaCaseType",
          send: mockSend,
          formValues,
        }),
      {
        initialProps: {
          fields: [{ id: "selectedCaseType", required: true }],
          formValues: { selectedCaseType: "RMA Replacement" },
        },
      }
    );

    expect(result.current.validationState.outOfBoxFailure).toBeUndefined();

    // Case Type hydrate: OOB becomes required in the same update cycle as setFieldValid.
    rerender({
      fields: [
        { id: "selectedCaseType", required: true },
        { id: "outOfBoxFailure", required: true },
      ],
      formValues: {
        selectedCaseType: "RMA Replacement",
        outOfBoxFailure: false,
      },
    });

    act(() => {
      result.current.setFieldValid("selectedCaseType");
      result.current.setFieldValid("outOfBoxFailure");
    });

    expect(result.current.validationState.outOfBoxFailure).toBe(true);
    expect(result.current.isFormValid).toBe(true);
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "RMA_CASE_TYPE_VALID",
        section: "rmaCaseType",
      })
    );
  });
});
