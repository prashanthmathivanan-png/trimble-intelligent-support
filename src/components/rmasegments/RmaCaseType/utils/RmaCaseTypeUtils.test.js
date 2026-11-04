import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  getClassificationLabel,
  getEligibilityLabel,
  getEligibilityDescription,
  buildCaseTypeSelectOptions,
  buildResolverContext,
  didFlipToReplacement,
  isDoaConvertedDraft,
  shouldSkipDoaResolution,
  isDoaWindowExpired,
  applyResolvedClassification,
  useRmaCaseTypeForm,
} from "./RmaCaseTypeUtils";
import { resolveRequestReasons } from "../../../../services/ProductManagementServices/doaResolverService";
import { getProblemTypes } from "../../../../services/ProductManagementServices/problemTypeService";
import { CASE_TYPES } from "../../../../enums/caseTypes";

vi.mock("../../../../services/ProductManagementServices/doaResolverService", () => ({
  resolveRequestReasons: vi.fn(),
}));

vi.mock("../../../../services/ProductManagementServices/problemTypeService", () => ({
  getProblemTypes: vi.fn(),
}));

describe("RmaCaseTypeUtils", () => {
  describe("getClassificationLabel", () => {
    it("maps RMA Repair to 'Repair'", () => {
      expect(getClassificationLabel(CASE_TYPES.RMA_REPAIR)).toBe("Repair");
    });

    it("maps RMA Replacement to 'Replace'", () => {
      expect(getClassificationLabel(CASE_TYPES.RMA_REPLACEMENT)).toBe("Replace");
    });

    it("returns an empty string for an unresolved classification", () => {
      expect(getClassificationLabel("")).toBe("");
      expect(getClassificationLabel(undefined)).toBe("");
    });
  });

  describe("getEligibilityLabel", () => {
    it("maps RMA Repair to 'Repair Eligible'", () => {
      expect(getEligibilityLabel(CASE_TYPES.RMA_REPAIR)).toBe("Repair Eligible");
    });

    it("maps RMA Replacement to 'Replace Eligible'", () => {
      expect(getEligibilityLabel(CASE_TYPES.RMA_REPLACEMENT)).toBe("Replace Eligible");
    });

    it("returns an empty string for an unresolved classification", () => {
      expect(getEligibilityLabel("")).toBe("");
      expect(getEligibilityLabel(undefined)).toBe("");
    });
  });

  describe("getEligibilityDescription", () => {
    it("maps RMA Repair to the service eligibility description", () => {
      expect(getEligibilityDescription(CASE_TYPES.RMA_REPAIR)).toBe(
        "Your device meets the initial criteria for service."
      );
    });

    it("maps RMA Replacement to the replacement eligibility description", () => {
      expect(getEligibilityDescription(CASE_TYPES.RMA_REPLACEMENT)).toBe(
        "Your device meets the initial criteria for replacement."
      );
    });

    it("returns an empty string for an unresolved classification", () => {
      expect(getEligibilityDescription("")).toBe("");
      expect(getEligibilityDescription(undefined)).toBe("");
    });
  });

  describe("buildResolverContext", () => {
    it("maps rmaProductInformation fields into the resolver request context", () => {
      const rmaProductInformation = {
        partServiceType: "Repair",
        isSerialized: true,
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        warranties: [{ policyType: "Factory Warranty" }],
      };

      expect(buildResolverContext(rmaProductInformation, true)).toEqual({
        serviceType: "Repair",
        isSerialized: true,
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        outOfBoxFailure: true,
        warranties: [{ policyType: "Factory Warranty" }],
      });
    });

    it("defaults missing fields to safe values", () => {
      expect(buildResolverContext(undefined, false)).toEqual({
        serviceType: null,
        isSerialized: false,
        registrationStatus: null,
        shipDate: null,
        outOfBoxFailure: false,
        warranties: [],
      });
    });
  });

  describe("didFlipToReplacement", () => {
    it("returns true when base was Repair and resolved is Replacement", () => {
      expect(didFlipToReplacement(CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPLACEMENT)).toBe(true);
    });

    it("returns false when base and resolved classification are the same", () => {
      expect(didFlipToReplacement(CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPAIR)).toBe(false);
    });

    it("returns false when base was already Replacement", () => {
      expect(didFlipToReplacement(CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPLACEMENT)).toBe(
        false
      );
    });
  });

  describe("buildCaseTypeSelectOptions", () => {
    it("builds one option per Product Details case type", () => {
      const options = buildCaseTypeSelectOptions([
        { caseType: CASE_TYPES.RMA_REPAIR },
        { caseType: CASE_TYPES.RMA_MISSHIPMENT },
        { caseType: CASE_TYPES.RMA_UPGRADE },
        { caseType: "RMA Sales Return" },
      ]);

      const values = options.map((option) => option.value);
      expect(values.filter(Boolean)).toEqual([
        CASE_TYPES.RMA_REPAIR,
        CASE_TYPES.RMA_MISSHIPMENT,
        CASE_TYPES.RMA_UPGRADE,
        "RMA Sales Return",
      ]);
      expect(options.find((option) => option.value === CASE_TYPES.RMA_UPGRADE)?.disabled).toBe(
        false
      );
      expect(options.find((option) => option.value === "RMA Sales Return")?.disabled).toBe(false);
    });
  });

  describe("isDoaConvertedDraft", () => {
    it("returns true when product is Repair and draft is Replacement", () => {
      expect(isDoaConvertedDraft(CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPLACEMENT)).toBe(true);
    });

    it("returns false when product and draft are both Repair", () => {
      expect(isDoaConvertedDraft(CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPAIR)).toBe(false);
    });

    it("returns false when product is Replacement", () => {
      expect(isDoaConvertedDraft(CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPLACEMENT)).toBe(
        false
      );
    });
  });

  describe("shouldSkipDoaResolution", () => {
    it("returns true when Product Details is Replacement so the resolve API is never called", () => {
      expect(shouldSkipDoaResolution(CASE_TYPES.RMA_REPLACEMENT)).toBe(true);
    });

    it("returns true when the product is non-serialized", () => {
      expect(shouldSkipDoaResolution(CASE_TYPES.RMA_REPAIR, { isSerialized: false })).toBe(true);
      expect(shouldSkipDoaResolution("", { isSerialized: false })).toBe(true);
    });

    it("returns false when Product Details case type is Repair and serialized", () => {
      expect(shouldSkipDoaResolution(CASE_TYPES.RMA_REPAIR, { isSerialized: true })).toBe(false);
    });

    it("returns false for empty or unknown case types when serialized", () => {
      expect(shouldSkipDoaResolution("")).toBe(false);
      expect(shouldSkipDoaResolution("", { isSerialized: true })).toBe(false);
    });
  });

  describe("isDoaWindowExpired", () => {
    it("returns true when draft is Replacement and resolver returns Repair", () => {
      expect(isDoaWindowExpired(CASE_TYPES.RMA_REPAIR, CASE_TYPES.RMA_REPLACEMENT)).toBe(true);
    });

    it("returns false when draft and resolver both remain Replacement", () => {
      expect(isDoaWindowExpired(CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPLACEMENT)).toBe(
        false
      );
    });

    it("returns false when resolver upgrades Repair draft to Replacement", () => {
      expect(isDoaWindowExpired(CASE_TYPES.RMA_REPLACEMENT, CASE_TYPES.RMA_REPAIR)).toBe(false);
    });
  });

  describe("applyResolvedClassification", () => {
    it("updates rmaCaseType form values and rmaProductInformation in machine state", () => {
      const send = vi.fn();
      const setFormValues = vi.fn((updater) =>
        updater({ outOfBoxFailure: true, resolvedCaseType: "", doaFlipped: false })
      );

      applyResolvedClassification(send, setFormValues, {
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        resolvedRequestReasons: ["Part Failure"],
        doaFlipped: true,
      });

      expect(setFormValues).toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          resolvedRequestReasons: ["Part Failure"],
          doaReconciled: true,
        },
      });
    });
  });

  describe("useRmaCaseTypeForm", () => {
    let setFormValues;
    let send;

    beforeEach(() => {
      vi.clearAllMocks();
      setFormValues = vi.fn();
      send = vi.fn();
    });

    const buildComponentState = (overrides = {}) => ({
      formValues: {
        baseCaseType: CASE_TYPES.RMA_REPAIR,
        ...overrides.formValues,
      },
      machineState: {
        context: {
          formData: {
            rmaProductInformation: {
              resolvedCaseType: CASE_TYPES.RMA_REPAIR,
              partServiceType: "Repair",
              isSerialized: true,
              registrationStatus: "Registered",
              shipDate: "2026-07-10T00:00:00Z",
              warranties: [],
              ...overrides.rmaProductInformation,
            },
            rmaProblem: { requestReason: "", ...overrides.rmaProblem },
          },
        },
      },
    });

    it("uses the selected case type as an option when Product Details has none", () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
            rmaProductInformation: { availableCaseTypes: [] },
          }),
          { setFormValues },
          send,
          [{ id: "selectedCaseType", options: [] }]
        )
      );

      expect(result.current.fields[0].options.map((option) => option.value)).toContain(
        CASE_TYPES.RMA_MISSHIPMENT
      );
    });

    it("persists the resolved classification/request reasons on rmaProductInformation and sets doaFlipped on a DOA flip", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPLACEMENT,
        requestReasons: ["Part Failure"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { doaReconciled: false },
      });

      expect(resolveRequestReasons).toHaveBeenCalledWith(
        expect.objectContaining({ outOfBoxFailure: true })
      );

      // Immediate optimistic update of the OOB value.
      expect(setFormValues.mock.calls[0][0]({})).toEqual(
        expect.objectContaining({ outOfBoxFailure: true })
      );

      // Final update carries the resolved classification + doaFlipped flag.
      const finalUpdate = setFormValues.mock.calls[setFormValues.mock.calls.length - 1][0]({});
      expect(finalUpdate).toEqual({
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        doaFlipped: true,
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          resolvedRequestReasons: ["Part Failure"],
          doaReconciled: true,
        },
      });
    });

    it("skips the DOA API for non-serialized products and keeps the Product Details classification", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            rmaProductInformation: {
              isSerialized: false,
              resolvedRequestReasons: ["Accidental Damage"],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(resolveRequestReasons).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPAIR,
          resolvedRequestReasons: ["Accidental Damage"],
          doaReconciled: true,
        },
      });
    });

    it("skips the DOA API when Product Details is already Replacement", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { baseCaseType: CASE_TYPES.RMA_REPLACEMENT },
            rmaProductInformation: {
              resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
              resolvedRequestReasons: ["Part Failure"],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(resolveRequestReasons).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          resolvedRequestReasons: ["Part Failure"],
          doaReconciled: true,
        },
      });
    });

    it("re-calls the DOA resolver after a Repair-to-Replacement flip when OOB changes again", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPAIR,
        requestReasons: ["Part Failure"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { baseCaseType: CASE_TYPES.RMA_REPAIR },
            rmaProductInformation: {
              resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
              resolvedRequestReasons: ["Part Failure"],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: false } });
      });

      expect(resolveRequestReasons).toHaveBeenCalledWith(
        expect.objectContaining({ outOfBoxFailure: false })
      );
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPAIR,
          resolvedRequestReasons: ["Part Failure"],
          doaReconciled: true,
        },
      });
    });

    it("does not call the DOA resolve API from resolveCaseType when Product Details is Replacement", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            rmaProductInformation: {
              resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
              resolvedRequestReasons: ["Part Failure"],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      let resolveResult;
      await act(async () => {
        resolveResult = await result.current.resolveCaseType(true, CASE_TYPES.RMA_REPLACEMENT, {
          silent: true,
          persistedResolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        });
      });

      expect(resolveRequestReasons).not.toHaveBeenCalled();
      expect(resolveResult).toEqual({
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        resolvedRequestReasons: ["Part Failure"],
        doaReconciled: true,
      });
    });

    it("does not set doaFlipped when the resolved classification stays Repair", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPAIR,
        requestReasons: ["Part Failure"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: false } });
      });

      const finalUpdate = setFormValues.mock.calls[setFormValues.mock.calls.length - 1][0]({});
      expect(finalUpdate).toEqual({
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        doaFlipped: false,
      });
    });

    it("clears a stale rmaProblem.requestReason that is no longer in the resolved list", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPLACEMENT,
        requestReasons: ["Service Bulletin"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({ rmaProblem: { requestReason: "Part Failure" } }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: { requestReason: "" },
      });
    });

    it("keeps a request reason that is still valid after resolution", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPLACEMENT,
        requestReasons: ["Part Failure"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({ rmaProblem: { requestReason: "Part Failure" } }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ section: "rmaProblem" }));
    });

    it("sends doaReconciled: false and returns null when the live resolver call fails", async () => {
      resolveRequestReasons.mockRejectedValueOnce(new Error("network error"));

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      let resolveResult;
      await act(async () => {
        resolveResult = await result.current.handlers.handleOutOfBoxFailureChange({
          target: { value: true },
        });
      });

      expect(resolveResult).toBeUndefined();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { doaReconciled: false },
      });
      // Validity is the component's responsibility; the hook must NOT call setFieldError here.
      expect(result.current.isResolving).toBe(false);
    });

    it("restores persisted classification without a field error when silent draft resolution fails", async () => {
      resolveRequestReasons.mockRejectedValueOnce(new Error("network error"));

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            rmaProductInformation: {
              resolvedCaseType: CASE_TYPES.RMA_REPAIR,
              resolvedRequestReasons: ["Part Failure"],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      let resolveResult;
      await act(async () => {
        resolveResult = await result.current.resolveCaseType(true, CASE_TYPES.RMA_REPAIR, {
          silent: true,
          persistedResolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        });
      });

      expect(resolveResult).toEqual({
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        resolvedRequestReasons: ["Part Failure"],
        doaReconciled: true,
      });
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          doaReconciled: true,
        },
      });
    });

    it("does not clear doaReconciled when starting a silent draft resolve", async () => {
      resolveRequestReasons.mockResolvedValueOnce({
        caseType: CASE_TYPES.RMA_REPAIR,
        requestReasons: ["Part Failure"],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      await act(async () => {
        await result.current.resolveCaseType(true, CASE_TYPES.RMA_REPAIR, { silent: true });
      });

      expect(send).not.toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: { doaReconciled: false },
      });
    });

    it("ignores stale resolver responses when OOB is toggled rapidly", async () => {
      let resolveFirst;
      let resolveSecond;
      const firstPromise = new Promise((resolve) => {
        resolveFirst = resolve;
      });
      const secondPromise = new Promise((resolve) => {
        resolveSecond = resolve;
      });

      resolveRequestReasons.mockReturnValueOnce(firstPromise).mockReturnValueOnce(secondPromise);

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      let firstChange;
      let secondChange;

      await act(async () => {
        firstChange = result.current.handlers.handleOutOfBoxFailureChange({
          target: { value: true },
        });
        secondChange = result.current.handlers.handleOutOfBoxFailureChange({
          target: { value: false },
        });
      });

      await act(async () => {
        resolveSecond({
          caseType: CASE_TYPES.RMA_REPAIR,
          requestReasons: ["Part Failure"],
        });
        await secondChange;
      });

      await act(async () => {
        resolveFirst({
          caseType: CASE_TYPES.RMA_REPLACEMENT,
          requestReasons: ["Service Bulletin"],
        });
        await firstChange;
      });

      const reconciledUpdates = send.mock.calls
        .map(([event]) => event)
        .filter(
          (event) => event.section === "rmaProductInformation" && event.data?.doaReconciled === true
        );

      expect(reconciledUpdates).toHaveLength(1);
      expect(reconciledUpdates[0].data).toEqual({
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedRequestReasons: ["Part Failure"],
        doaReconciled: true,
      });

      expect(send).not.toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          resolvedRequestReasons: ["Service Bulletin"],
          doaReconciled: true,
        },
      });

      const lastResolvedUpdate = setFormValues.mock.calls
        .map(([updater]) =>
          updater({ outOfBoxFailure: false, resolvedCaseType: "", doaFlipped: false })
        )
        .filter((update) => update.resolvedCaseType === CASE_TYPES.RMA_REPAIR)
        .at(-1);

      expect(lastResolvedUpdate).toEqual({
        outOfBoxFailure: false,
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        doaFlipped: false,
      });
    });

    it("ignores a late DOA response after switching to Misshipment", async () => {
      let resolveDoa;
      const doaPromise = new Promise((resolve) => {
        resolveDoa = resolve;
      });
      resolveRequestReasons.mockReturnValueOnce(doaPromise);
      getProblemTypes.mockResolvedValueOnce({
        data: [{ code: "Damaged Shipment", displayName: "Damaged Shipment" }],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      let oobChange;
      await act(async () => {
        oobChange = result.current.handlers.handleOutOfBoxFailureChange({
          target: { value: true },
        });
      });

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_MISSHIPMENT },
        });
      });

      await act(async () => {
        resolveDoa({
          caseType: CASE_TYPES.RMA_REPLACEMENT,
          requestReasons: ["Part Failure"],
        });
        await oobChange;
      });

      expect(send).not.toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: expect.objectContaining({
          resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        }),
      });
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          resolvedRequestReasons: [],
          doaReconciled: true,
        },
      });
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          requestReason: "",
          subject: "",
        }),
      });
    });

    it("exposes isResolving as true while the resolver is in-flight and false once it settles", async () => {
      let resolvePromise;
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      resolveRequestReasons.mockReturnValueOnce(pendingPromise);

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      expect(result.current.isResolving).toBe(false);

      // Trigger the async handler but do not await it yet — resolver is in-flight.
      act(() => {
        result.current.handlers.handleOutOfBoxFailureChange({ target: { value: true } });
      });

      expect(result.current.isResolving).toBe(true);

      // Settle the resolver and confirm isResolving clears.
      await act(async () => {
        resolvePromise({ caseType: CASE_TYPES.RMA_REPAIR, requestReasons: ["Part Failure"] });
        await pendingPromise;
      });

      expect(result.current.isResolving).toBe(false);
    });

    it("clears rmaProblem and loads problem types when selecting Misshipment", async () => {
      getProblemTypes.mockResolvedValueOnce({
        data: [{ code: "Damaged Shipment", displayName: "Damaged Shipment" }],
      });

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_REPAIR },
            rmaProblem: { requestReason: "Part Failure", subject: "Keep me" },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_MISSHIPMENT },
        });
      });

      expect(getProblemTypes).toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          requestReason: "",
          subject: "",
        }),
      });
    });

    it("reuses an in-flight problem types request instead of calling the API twice", async () => {
      let resolveTypes;
      getProblemTypes.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveTypes = resolve;
        })
      );

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_REPAIR },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        const first = result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_MISSHIPMENT },
        });
        const second = result.current.applyMisshipmentSelection(CASE_TYPES.RMA_MISSHIPMENT, {
          preserveProblem: true,
          silent: true,
        });
        resolveTypes({
          data: [{ code: "Damaged Shipment", displayName: "Damaged Shipment" }],
        });
        await Promise.all([first, second]);
      });

      expect(getProblemTypes).toHaveBeenCalledTimes(1);
    });

    it("starts a new problem types request after invalidation instead of reusing the discarded in-flight one", async () => {
      let resolveFirst;
      let resolveSecond;
      getProblemTypes
        .mockReturnValueOnce(
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
        )
        .mockReturnValueOnce(
          new Promise((resolve) => {
            resolveSecond = resolve;
          })
        );

      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_REPAIR },
          }),
          { setFormValues },
          send,
          []
        )
      );

      act(() => {
        result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_MISSHIPMENT },
        });
      });

      expect(result.current.isResolving).toBe(true);

      act(() => {
        result.current.invalidatePendingResolutions();
      });

      expect(result.current.isResolving).toBe(false);

      let secondSelect;
      act(() => {
        secondSelect = result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_MISSHIPMENT },
        });
      });

      expect(getProblemTypes).toHaveBeenCalledTimes(2);
      expect(result.current.isResolving).toBe(true);

      await act(async () => {
        resolveFirst({
          data: [{ code: "Stale Type", displayName: "Stale Type" }],
        });
      });

      expect(result.current.isResolving).toBe(true);
      const staleUpdates = setFormValues.mock.calls
        .map(([updater]) => updater({}))
        .filter((update) =>
          update.problemTypeOptions?.some((option) => option.value === "Stale Type")
        );
      expect(staleUpdates).toHaveLength(0);

      await act(async () => {
        resolveSecond({
          data: [{ code: "Damaged Shipment", displayName: "Damaged Shipment" }],
        });
        await secondSelect;
      });

      expect(result.current.isResolving).toBe(false);
      const loadedUpdate = setFormValues.mock.calls
        .map(([updater]) => updater({}))
        .find((update) => update.problemTypesLoaded === true);
      expect(loadedUpdate.problemTypeOptions.map((option) => option.value)).toContain(
        "Damaged Shipment"
      );
    });

    it("keeps rmaProblem when switching between Repair and Replacement", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_REPAIR },
            rmaProblem: { requestReason: "Part Failure", subject: "Keep me" },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_REPLACEMENT },
        });
      });

      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ section: "rmaProblem" }));
    });

    it("clears rmaProblem when switching from Misshipment to Repair", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
            rmaProblem: { problemType: "Damaged Shipment", subject: "Old subject" },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_REPAIR },
        });
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          subject: "",
        }),
      });
    });

    it("clears rmaProblem without loading problem types when selecting Sales Return", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_REPAIR },
            rmaProblem: { requestReason: "Part Failure", subject: "Keep me" },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_SALES_RETURN },
        });
      });

      expect(getProblemTypes).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProductInformation",
        data: {
          resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
          resolvedRequestReasons: [],
          doaReconciled: true,
        },
      });
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          requestReason: "",
          subject: "",
        }),
      });
    });

    it("clears rmaProblem when switching from Sales Return to Repair", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: { selectedCaseType: CASE_TYPES.RMA_SALES_RETURN },
            rmaProblem: {
              reasonForApprovalRequest: "No longer needed",
              subject: "Old subject",
              approverName: "Jane Approver",
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_REPAIR },
        });
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          subject: "",
          approverName: "",
          reasonForApprovalRequest: "",
        }),
      });
    });

    it("clears rmaProblem when the selected case type is cleared", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            rmaProblem: {
              problemType: "Damaged Shipment",
              subject: "Old subject",
              files: [{ attachmentId: "att-1", fileName: "photo.png" }],
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({ target: { value: "" } });
      });

      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaProblem",
        data: expect.objectContaining({
          problemType: "",
          subject: "",
          files: [],
          deletedAttachmentIds: ["att-1"],
        }),
      });
    });

    it("clears a prior outOfBoxFailure when selecting Tech Upgrade", async () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(
          buildComponentState({
            formValues: {
              selectedCaseType: CASE_TYPES.RMA_REPAIR,
              outOfBoxFailure: true,
            },
          }),
          { setFormValues },
          send,
          []
        )
      );

      await act(async () => {
        await result.current.handlers.handleSelectedCaseTypeChange({
          target: { value: CASE_TYPES.RMA_UPGRADE },
        });
      });

      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
      const updater = setFormValues.mock.calls.find((call) =>
        call[0]({ outOfBoxFailure: true, selectedCaseType: CASE_TYPES.RMA_REPAIR })
      )?.[0];
      expect(updater).toBeTypeOf("function");
      expect(updater({ outOfBoxFailure: true, selectedCaseType: CASE_TYPES.RMA_REPAIR })).toEqual(
        expect.objectContaining({
          selectedCaseType: CASE_TYPES.RMA_UPGRADE,
          outOfBoxFailure: null,
        })
      );
    });

    it("preserves outOfBoxFailure when applyUpgradeSelection is given an explicit value", () => {
      const { result } = renderHook(() =>
        useRmaCaseTypeForm(buildComponentState(), { setFormValues }, send, [])
      );

      act(() => {
        result.current.applyUpgradeSelection({
          preserveProblem: true,
          outOfBoxFailure: false,
        });
      });

      const updater = setFormValues.mock.calls.at(-1)?.[0];
      expect(updater({})).toEqual(
        expect.objectContaining({
          selectedCaseType: CASE_TYPES.RMA_UPGRADE,
          outOfBoxFailure: false,
        })
      );
    });
  });
});
