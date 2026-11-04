import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useServicePartsSupportProblemValidation } from "./useServicePartsSupportProblemValidation";

const buildValidationHelpers = (fieldMessages = {}) => ({
  fieldMessages,
  requiredFieldIds: ["orderReferenceNumber"],
  setFieldValid: vi.fn(),
  setFieldInvalid: vi.fn(),
  setFieldMessage: vi.fn(),
});

const baseFormValues = {
  orderReferenceNumber: "248050247",
  orderReferenceType: "salesOrder",
  subject: "s",
  description: "d",
};

describe("useServicePartsSupportProblemValidation", () => {
  it("marks orderReferenceNumber valid when non-empty and no handler error is set", () => {
    const validationHelpers = buildValidationHelpers();

    renderHook(() =>
      useServicePartsSupportProblemValidation({
        formValues: baseFormValues,
        shouldHighlight: false,
        isDisabled: false,
        isOrderStatusReason: true,
        validationHelpers,
        send: vi.fn(),
        sectionKey: "servicePartsSupportProblem",
      })
    );

    expect(validationHelpers.setFieldValid).toHaveBeenCalledWith("orderReferenceNumber");
  });

  it("keeps orderReferenceNumber invalid while a not-found lookup error is showing", () => {
    const validationHelpers = buildValidationHelpers({
      orderReferenceNumber: { type: "error", text: "Sales order number could not be found" },
    });

    renderHook(() =>
      useServicePartsSupportProblemValidation({
        formValues: baseFormValues,
        shouldHighlight: false,
        isDisabled: false,
        isOrderStatusReason: true,
        validationHelpers,
        send: vi.fn(),
        sectionKey: "servicePartsSupportProblem",
      })
    );

    expect(validationHelpers.setFieldValid).not.toHaveBeenCalledWith("orderReferenceNumber");
    expect(validationHelpers.setFieldInvalid).toHaveBeenCalledWith("orderReferenceNumber");
  });
});
