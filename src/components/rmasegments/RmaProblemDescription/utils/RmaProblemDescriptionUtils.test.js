import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useRmaProblemDescriptionForm, getDefaultQuantity } from "./RmaProblemDescriptionUtils";
import { CASE_TYPES } from "../../../../enums/caseTypes";

vi.mock("../../../../services/ProductManagementServices/failureService", () => ({
  default: { getFailuresBySymptom: vi.fn() },
}));

vi.mock("../../../../services/ProductManagementServices/productService", () => ({
  getServiceBulletins: vi.fn(),
}));

describe("RmaProblemDescriptionUtils", () => {
  describe("getDefaultQuantity", () => {
    it("returns 1 for non-serialized RMA Replacement when quantity is missing", () => {
      expect(
        getDefaultQuantity(
          { resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT, isSerialized: false },
          ""
        )
      ).toBe(1);
    });

    it("returns empty string for serialized or non-replacement products", () => {
      expect(
        getDefaultQuantity({ resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT, isSerialized: true }, "")
      ).toBe("");
      expect(
        getDefaultQuantity({ resolvedCaseType: CASE_TYPES.RMA_REPAIR, isSerialized: false }, "")
      ).toBe("");
    });

    it("preserves a positive saved quantity", () => {
      expect(
        getDefaultQuantity({ resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT, isSerialized: false }, 3)
      ).toBe(3);
    });
  });

  describe("useRmaProblemDescriptionForm", () => {
    let setFormValues;
    let setFailureItems;
    let setLoadingStates;
    let send;
    let validationHelpers;

    beforeEach(() => {
      vi.clearAllMocks();
      setFormValues = vi.fn();
      setFailureItems = vi.fn();
      setLoadingStates = vi.fn();
      send = vi.fn();
      validationHelpers = {
        clearFieldMessage: vi.fn(),
        setFieldError: vi.fn(),
        clearFieldError: vi.fn(),
      };
    });

    const buildComponentState = (overrides = {}) => ({
      formValues: {
        symptom: "No Power",
        failure: "Battery",
        serviceBulletins: [],
        ...overrides.formValues,
      },
      requestReasonItems: [],
      symptomItems: [],
      failureItems: [{ label: "Battery", value: "Battery" }],
      loadingStates: { failure: false },
      ...overrides,
    });

    const renderFormHook = (overrides = {}) =>
      renderHook(() =>
        useRmaProblemDescriptionForm(
          buildComponentState(overrides),
          { setFormValues, setFailureItems, setLoadingStates },
          { context: { formData: { rmaProductInformation: { partNumber: "123", symptoms: [] } } } },
          send,
          [],
          validationHelpers
        )
      );

    it("clears symptom and failure form values when symptom is cleared", async () => {
      const { result } = renderFormHook();

      await act(async () => {
        await result.current.handlers.handleSymptomSelect({
          detail: { target: { value: "" } },
        });
      });

      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
      const updater = setFormValues.mock.calls[0][0];
      expect(updater({ symptom: "No Power", failure: "Battery" })).toEqual({
        symptom: "",
        failure: "",
      });
      expect(setFailureItems).toHaveBeenCalledWith([]);
      expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("symptom");
    });

    it("clears stepsTakenToVerifyFailure when request reason changes", () => {
      const { result } = renderFormHook();

      act(() => {
        result.current.handlers.handleRequestReasonSelect({
          detail: { target: { value: "Defective" } },
        });
      });

      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
      const updater = setFormValues.mock.calls[0][0];
      const prevState = {
        requestReason: "Previous Reason",
        serialNumberForAssociatedPart: "TPP-SN-1",
        subject: "Old Subject",
        failureDescription: "Old Failure",
        symptom: "Old Symptom",
        failure: "Old Failure Code",
        bulletinDescription: "Old Bulletin",
        serviceBulletins: [{ id: "1" }],
        reasonForApprovalRequest: "Old Reason",
        stepsTakenToVerifyFailure: "Old verification steps",
        approverName: "John Doe",
        caseReferenceNumber: [{ id: "ref1" }],
        files: [{ name: "file.pdf" }],
      };
      const newState = updater(prevState);

      expect(newState.requestReason).toBe("Defective");
      expect(newState.serialNumberForAssociatedPart).toBe("");
      expect(newState.stepsTakenToVerifyFailure).toBe("");
      expect(newState.subject).toBe("");
      expect(newState.failureDescription).toBe("");
      expect(newState.symptom).toBe("");
      expect(newState.failure).toBe("");
      expect(newState.bulletinDescription).toBe("");
      expect(newState.serviceBulletins).toEqual([]);
      expect(newState.reasonForApprovalRequest).toBe("");
      expect(newState.caseReferenceNumber).toEqual([]);
      expect(newState.files).toEqual([]);
      expect(newState.approverName).toBe("John Doe");
      expect(newState.quantity).toBe("");
    });

    it("defaults quantity to 1 when request reason changes for non-serialized replacement", () => {
      const { result } = renderHook(() =>
        useRmaProblemDescriptionForm(
          buildComponentState(),
          { setFormValues, setFailureItems, setLoadingStates },
          {
            context: {
              formData: {
                rmaProductInformation: {
                  partNumber: "123",
                  symptoms: [],
                  resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
                  isSerialized: false,
                },
              },
            },
          },
          send,
          [],
          validationHelpers
        )
      );

      act(() => {
        result.current.handlers.handleRequestReasonSelect({
          detail: { target: { value: "Part Failure" } },
        });
      });

      const updater = setFormValues.mock.calls[0][0];
      expect(updater({ quantity: 5 })).toMatchObject({ quantity: 1 });
    });

    it("opens the service bulletin modal in single-select mode", () => {
      const { result } = renderFormHook({
        formValues: { symptom: "No Power", failure: "Battery", serviceBulletins: [] },
      });

      act(() => {
        result.current.handlers.handleServiceBulletinModalOpen();
      });

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "OPEN_MODAL",
          modal: "serviceBulletins",
          data: expect.objectContaining({ selectionMode: "single" }),
          modalHandlers: expect.objectContaining({
            onSelect: expect.any(Function),
          }),
        })
      );
    });

    it("stores one bulletin and populates bulletinDescription from the API summary", () => {
      const { result } = renderFormHook();

      act(() => {
        result.current.handlers.handleServiceBulletinSelect({
          id: "SB-100",
          serviceBulletinNumber: "SB-100",
          summary: "Replace affected battery module",
        });
      });

      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
      const updater = setFormValues.mock.calls.at(-1)[0];
      expect(updater({ serviceBulletins: [], bulletinDescription: "" })).toEqual({
        serviceBulletins: [
          expect.objectContaining({
            id: "SB-100",
            serviceBulletinNumber: "SB-100",
            summary: "Replace affected battery module",
          }),
        ],
        bulletinDescription: "Replace affected battery module",
      });
      expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
    });

    it("updates quantity and sets an error when the value is invalid", () => {
      const { result } = renderHook(() =>
        useRmaProblemDescriptionForm(
          buildComponentState(),
          { setFormValues, setFailureItems, setLoadingStates },
          { context: { formData: { productInformation: { partNumber: "123", symptoms: [] } } } },
          send,
          [{ id: "quantity" }],
          validationHelpers
        )
      );

      act(() => {
        result.current.fields
          .find((field) => field.id === "quantity")
          .onInputChange({
            target: { value: "0" },
          });
      });

      expect(setFormValues).toHaveBeenCalledWith(expect.any(Function));
      const updater = setFormValues.mock.calls.at(-1)[0];
      expect(updater({ quantity: 1 })).toEqual({ quantity: "0" });
      expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
        "quantity",
        "Quantity must be greater than 0"
      );
      expect(validationHelpers.clearFieldError).not.toHaveBeenCalled();
    });

    it("updates quantity and clears the error when the value is valid", () => {
      const { result } = renderHook(() =>
        useRmaProblemDescriptionForm(
          buildComponentState(),
          { setFormValues, setFailureItems, setLoadingStates },
          { context: { formData: { productInformation: { partNumber: "123", symptoms: [] } } } },
          send,
          [{ id: "quantity" }],
          validationHelpers
        )
      );

      act(() => {
        result.current.fields
          .find((field) => field.id === "quantity")
          .onInputChange({
            target: { value: "2" },
          });
      });

      const updater = setFormValues.mock.calls.at(-1)[0];
      expect(updater({ quantity: "" })).toEqual({ quantity: "2" });
      expect(validationHelpers.clearFieldError).toHaveBeenCalledWith("quantity");
      expect(validationHelpers.setFieldError).not.toHaveBeenCalled();
    });

    it("clears bulletinDescription when the selected bulletin is removed", () => {
      const { result } = renderFormHook();

      act(() => {
        result.current.handlers.handleServiceBulletinTableChange([]);
      });

      const updater = setFormValues.mock.calls.at(-1)[0];
      expect(
        updater({
          serviceBulletins: [{ id: "SB-100", serviceBulletinNumber: "SB-100" }],
          bulletinDescription: "Replace affected battery module",
        })
      ).toEqual({
        serviceBulletins: [],
        bulletinDescription: "",
      });
    });
  });
});
