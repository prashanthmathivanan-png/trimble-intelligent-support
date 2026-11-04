import { describe, it, expect, vi } from "vitest";
import { createPartErrorHandler, createPartSuccessHandler } from "./serviceProblemUtils";

describe("createPartSuccessHandler", () => {
  it("overrides serialNumber from product details on success", () => {
    const clearFieldMessage = vi.fn();
    const setPartValid = vi.fn();
    const setFormValues = vi.fn();

    const handler = createPartSuccessHandler({
      clearFieldMessage,
      setPartValid,
      setFormValues,
    });

    handler({ serialNumber: " API-SN " }, "PN-1");

    expect(setFormValues).toHaveBeenCalledTimes(1);
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ serialNumber: "user-sn" })).toEqual({ serialNumber: "API-SN" });
    expect(setPartValid).toHaveBeenCalledWith(true);
    expect(clearFieldMessage).toHaveBeenCalledWith("partNumber");
  });

  it("clears serialNumber when product details returns a blank canonical serial", () => {
    const setFormValues = vi.fn();
    const handler = createPartSuccessHandler({
      clearFieldMessage: vi.fn(),
      setPartValid: vi.fn(),
      setFormValues,
    });

    handler({ serialNumber: "   " }, "PN-1");

    expect(setFormValues).toHaveBeenCalledTimes(1);
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({ serialNumber: "USER-SN" })).toEqual({ serialNumber: "" });
  });

  it("does not override serial when product details omits serialNumber", () => {
    const setFormValues = vi.fn();
    const handler = createPartSuccessHandler({
      clearFieldMessage: vi.fn(),
      setPartValid: vi.fn(),
      setFormValues,
    });

    handler({ partName: "Widget" }, "PN-1");

    expect(setFormValues).not.toHaveBeenCalled();
  });

  it("does not override serial for service-part fallback payloads", () => {
    const setFormValues = vi.fn();
    const handler = createPartSuccessHandler({
      clearFieldMessage: vi.fn(),
      setPartValid: vi.fn(),
      setFormValues,
    });

    handler({ serialNumber: "SHOULD-NOT-APPLY" }, "SP-1", { isServicePart: true });

    expect(setFormValues).not.toHaveBeenCalled();
  });
});

describe("createPartErrorHandler", () => {
  it("displays the backend message for a 400 response", () => {
    const setFieldError = vi.fn();
    const setPartValid = vi.fn();
    const handler = createPartErrorHandler({ setFieldError, setPartValid });

    handler({ statusCode: 400, message: "Backend validation message" }, "PN-1");

    expect(setPartValid).toHaveBeenCalledWith(false);
    expect(setFieldError).toHaveBeenCalledWith("partNumber", "Backend validation message");
  });
});
