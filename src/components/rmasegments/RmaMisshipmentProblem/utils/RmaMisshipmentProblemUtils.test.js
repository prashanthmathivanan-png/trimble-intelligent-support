import { renderHook, act } from "@testing-library/react";
import { useRmaMisshipmentProblemForm } from "./RmaMisshipmentProblemUtils";

describe("useRmaMisshipmentProblemForm", () => {
  let setFormValues;
  let send;
  let validationHelpers;

  beforeEach(() => {
    vi.clearAllMocks();
    setFormValues = vi.fn();
    send = vi.fn();
    validationHelpers = { setFieldValid: vi.fn(), setFieldError: vi.fn() };
  });

  const renderFormHook = () =>
    renderHook(() =>
      useRmaMisshipmentProblemForm(
        { formValues: { problemType: "Damaged Shipment", files: [] }, problemTypeItems: [] },
        { setFormValues },
        { context: { formData: {} } },
        send,
        [],
        validationHelpers
      )
    );

  it("clears misshipment detail fields when problem type changes", () => {
    const { result } = renderFormHook();

    act(() => {
      result.current.handlers.handleProblemTypeSelect({
        detail: { target: { value: "Duplicate shipment" } },
      });
    });

    const updater = setFormValues.mock.calls[0][0];
    const next = updater({
      problemType: "Damaged Shipment",
      subject: "Old",
      description: "Old desc",
      deliveryShipNumber: "SHIP-1",
      quantity: "4",
      caseReferenceNumber: [{ id: "ref1" }],
      files: [{ name: "file.pdf" }],
    });

    expect(next.problemType).toBe("Duplicate shipment");
    expect(next.subject).toBe("");
    expect(next.description).toBe("");
    expect(next.deliveryShipNumber).toBe("");
    expect(next.quantity).toBe("1");
    expect(next.caseReferenceNumber).toEqual([]);
    expect(next.files).toEqual([]);
  });
});
