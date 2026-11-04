import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSymptomFailureLookup } from "./useSymptomFailureLookup";
import failureService from "../../../../services/ProductManagementServices/failureService";

vi.mock("../../../../services/ProductManagementServices/failureService", () => ({
  default: {
    getFailuresBySymptom: vi.fn(),
  },
}));

describe("useSymptomFailureLookup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("clears stale symptom and failure when selected symptom is not in new part-driven symptom options", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    const { rerender } = renderHook(
      ({ formData, formValues, isSectionDisabled }) =>
        useSymptomFailureLookup({
          formData,
          formValues,
          setFormValues,
          clearFieldMessage,
          setFieldError,
          isSectionDisabled,
        }),
      {
        initialProps: {
          formData: {
            repairProductInfo: {
              partNumber: "PN-1",
              symptoms: ["Communication", "Power"],
              failures: ["Failure A"],
            },
          },
          formValues: { symptom: "Communication", failure: "Failure A", partNumber: "PN-1" },
        },
      }
    );

    rerender({
      formData: {
        repairProductInfo: {
          partNumber: "PN-2",
          symptoms: ["Navigation"],
          failures: ["Failure N"],
        },
      },
      formValues: { symptom: "Communication", failure: "Failure A", partNumber: "PN-2" },
    });

    await waitFor(() => {
      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
    });

    const symptomClearUpdater = setFormValues.mock.calls.find(([updater]) => {
      const next = updater({ symptom: "Communication", failure: "Failure A" });
      return next.symptom === "" && next.failure === "";
    });

    expect(symptomClearUpdater).toBeTruthy();
    expect(clearFieldMessage).toHaveBeenCalledWith("symptom");
    expect(clearFieldMessage).toHaveBeenCalledWith("failure");
  });

  it("does not hydrate draft failure when failure is not returned for selected symptom", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    failureService.getFailuresBySymptom.mockResolvedValue({
      data: [{ failureName: "Failure X" }],
    });

    const { result } = renderHook(() =>
      useSymptomFailureLookup({
        formData: {
          repairProductInfo: {
            partNumber: "PN-1",
            symptoms: ["Communication"],
          },
        },
        formValues: { symptom: "", failure: "", partNumber: "PN-1" },
        setFormValues,
        clearFieldMessage,
        setFieldError,
      })
    );

    await act(async () => {
      await result.current.hydrateDraftSymptomFailure({
        sectionKey: "repairProblem",
        draftSymptom: "Communication",
        draftFailure: "Legacy Failure",
        draftPartNumber: "PN-1",
        isCancelled: () => false,
      });
    });

    const hydrateFailureUpdater = setFormValues.mock.calls.find(([updater]) => {
      const next = updater({ symptom: "Communication", failure: "" });
      return next.failure === "Legacy Failure";
    });

    expect(hydrateFailureUpdater).toBeFalsy();
  });

  it("does not clear existing failure in case-view mode when failure options are empty", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    renderHook(() =>
      useSymptomFailureLookup({
        formData: {
          repairProductInfo: {
            partNumber: "PN-1",
            symptoms: ["Power"],
          },
        },
        formValues: { symptom: "Power", failure: "Does not power up", partNumber: "PN-1" },
        setFormValues,
        clearFieldMessage,
        setFieldError,
        isCaseData: true,
      })
    );

    const clearedFailureCall = setFormValues.mock.calls.find(([updater]) => {
      const next = updater({ symptom: "Power", failure: "Does not power up" });
      return next.failure === "";
    });

    expect(clearedFailureCall).toBeFalsy();
    expect(clearFieldMessage).not.toHaveBeenCalledWith("failure");
  });

  it("adds selected case-view failure to options when missing", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    const { result } = renderHook(() =>
      useSymptomFailureLookup({
        formData: {
          repairProductInfo: {
            partNumber: "PN-1",
            symptoms: ["Power"],
          },
        },
        formValues: { symptom: "Power", failure: "Does not power up", partNumber: "PN-1" },
        setFormValues,
        clearFieldMessage,
        setFieldError,
        isCaseData: true,
      })
    );

    await waitFor(() => {
      expect(result.current.failureItems.some((item) => item.value === "Does not power up")).toBe(
        true
      );
    });
  });

  it("clears symptom and failure when section becomes disabled", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    const { rerender } = renderHook(
      ({ formData, formValues, isSectionDisabled }) =>
        useSymptomFailureLookup({
          formData,
          formValues,
          setFormValues,
          clearFieldMessage,
          setFieldError,
          isSectionDisabled,
        }),
      {
        initialProps: {
          formData: {
            repairProductInfo: {
              partNumber: "PN-1",
              symptoms: ["Power"],
            },
          },
          formValues: { symptom: "Power", failure: "Failure A", partNumber: "PN-1" },
          isSectionDisabled: false,
        },
      }
    );

    setFormValues.mockClear();

    rerender({
      formData: {
        repairProductInfo: {
          partNumber: "PN-1",
          symptoms: ["Power"],
        },
      },
      formValues: { symptom: "Power", failure: "Failure A", partNumber: "PN-1" },
      isSectionDisabled: true,
    });

    await waitFor(() => {
      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
    });

    const clearedDependentFieldsCall = setFormValues.mock.calls.find(([updater]) => {
      const next = updater({ symptom: "Power", failure: "Failure A" });
      return next.symptom === "" && next.failure === "";
    });

    expect(clearedDependentFieldsCall).toBeTruthy();
    expect(clearFieldMessage).toHaveBeenCalledWith("symptom");
    expect(clearFieldMessage).toHaveBeenCalledWith("failure");
  });

  it("does not clear symptom and failure when serial/part are cleared without a new details lookup", async () => {
    const setFormValues = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldError = vi.fn();

    const { rerender } = renderHook(
      ({ formData, formValues, isSectionDisabled }) =>
        useSymptomFailureLookup({
          formData,
          formValues,
          setFormValues,
          clearFieldMessage,
          setFieldError,
          isSectionDisabled,
        }),
      {
        initialProps: {
          formData: {
            repairProductInfo: {
              serialNumber: "SN-1",
              partNumber: "PN-1",
            },
          },
          formValues: { symptom: "Power", failure: "Failure A", partNumber: "PN-1" },
          isSectionDisabled: false,
        },
      }
    );

    setFormValues.mockClear();

    rerender({
      formData: {
        repairProductInfo: {
          serialNumber: "",
          partNumber: "",
        },
      },
      formValues: { symptom: "Power", failure: "Failure A", partNumber: "" },
      isSectionDisabled: false,
    });

    const clearedDependentFieldsCall = setFormValues.mock.calls.find(([updater]) => {
      const next = updater({ symptom: "Power", failure: "Failure A" });
      return next.symptom === "" && next.failure === "";
    });

    expect(clearedDependentFieldsCall).toBeFalsy();
  });
});
