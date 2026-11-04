import { renderHook, act } from "@testing-library/react";
import { vi } from "vitest";
import { useUpgradeProblemDescriptionForm } from "./UpgradeProblemDescriptionUtils";
import failureService from "../../../../services/ProductManagementServices/failureService";

vi.mock("../../../../services/ProductManagementServices/failureService", () => ({
  default: {
    getFailuresBySymptom: vi.fn(),
  },
}));

describe("UpgradeProblemDescriptionUtils", () => {
  it("preserves draft failure value when symptom is rehydrated", async () => {
    failureService.getFailuresBySymptom.mockResolvedValueOnce({
      data: ["Connector Failure"],
    });

    const setFormValues = vi.fn();
    const setFailureItems = vi.fn();
    const setLoadingStates = vi.fn();
    const clearFieldMessage = vi.fn();
    const send = vi.fn();

    const { result } = renderHook(() =>
      useUpgradeProblemDescriptionForm(
        {
          formValues: {
            symptom: "Power",
            failure: "Bad Battery",
            caseReferenceNumber: [],
            files: [],
          },
          symptomItems: [{ label: "Power", value: "Power" }],
          failureItems: [],
          loadingStates: { failure: false },
        },
        { setFormValues, setFailureItems, setLoadingStates },
        { context: { formData: { rmaProductInformation: { partNumber: "115000-50" } } } },
        send,
        [],
        { clearFieldMessage, setFieldError: vi.fn() }
      )
    );

    await act(async () => {
      await result.current.handlers.handleSymptomSelect(
        { detail: { target: { value: "Power" } } },
        { preserveFailureValue: "Bad Battery" }
      );
    });

    const firstUpdate = setFormValues.mock.calls[0]?.[0]?.({
      symptom: "",
      failure: "",
    });
    expect(firstUpdate).toEqual({
      symptom: "Power",
      failure: "Bad Battery",
    });

    const finalFailureItemsCall = setFailureItems.mock.calls.at(-1)?.[0] || [];
    expect(finalFailureItemsCall).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: "" }),
        expect.objectContaining({ value: "Bad Battery" }),
        expect.objectContaining({ value: "Connector Failure" }),
      ])
    );
    expect(clearFieldMessage).toHaveBeenCalledWith("symptom");
  });
});
