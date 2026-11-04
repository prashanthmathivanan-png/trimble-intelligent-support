import { renderHook, act } from "@testing-library/react";
import { isPositiveInteger, useRmaSalesReturnProblemForm } from "./RmaSalesReturnProblemUtils";

describe("isPositiveInteger", () => {
  it("accepts whole numbers greater than zero", () => {
    expect(isPositiveInteger("1")).toBe(true);
    expect(isPositiveInteger(3)).toBe(true);
  });

  it("rejects empty, decimal, and non-positive values", () => {
    expect(isPositiveInteger("")).toBe(false);
    expect(isPositiveInteger("0")).toBe(false);
    expect(isPositiveInteger("1.5")).toBe(false);
    expect(isPositiveInteger("-2")).toBe(false);
  });
});

describe("useRmaSalesReturnProblemForm", () => {
  let setFormValues;
  let send;
  let validationHelpers;

  beforeEach(() => {
    vi.clearAllMocks();
    setFormValues = vi.fn();
    send = vi.fn();
    validationHelpers = {
      setFieldValid: vi.fn(),
      setFieldError: vi.fn(),
      clearFieldMessage: vi.fn(),
    };
  });

  const renderFormHook = (isSerialized = false) =>
    renderHook(() =>
      useRmaSalesReturnProblemForm(
        { formValues: { quantity: "1", files: [] } },
        { setFormValues },
        { context: { formData: { rmaProductInformation: { isSerialized } } } },
        send,
        [{ id: "quantity" }],
        validationHelpers
      )
    );

  it("rejects non-integer quantity on the non-serialized flow", () => {
    const { result } = renderFormHook(false);

    act(() => {
      result.current.handlers.handleQuantityChange({ target: { value: "1.5" } });
    });

    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "quantity",
      "Quantity must be a whole number greater than zero."
    );
  });

  it("forces quantity to 1 on the serialized flow", () => {
    const { result } = renderFormHook(true);

    act(() => {
      result.current.handlers.handleQuantityChange({ target: { value: "4" } });
    });

    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ quantity: "4" })).toEqual({ quantity: "1" });
  });
});
