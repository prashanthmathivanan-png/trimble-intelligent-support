import { describe, it, expect, vi, beforeEach } from "vitest";
import { useRmaProductInformationForm } from "./RmaProductInformationUtils";
import {
  getProductDetails,
  getServicePartDetails,
} from "../../../../services/ProductManagementServices/productService";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";

vi.mock("../../../../services/ProductManagementServices/productService", () => ({
  getProductDetails: vi.fn(),
  getServicePartDetails: vi.fn(),
  getWarrantyDetails: vi.fn(),
}));

vi.mock("../../../../services/ProductManagementServices/serialToPartService", () => ({
  getPartNumbers: vi.fn(),
}));

describe("useRmaProductInformationForm - RMA case type handling", () => {
  // Not a React hook: a plain test helper that invokes the `useRmaProductInformationForm`
  // logic hook (which contains no actual React hook calls) with RMA-specific fixtures.
  const buildRmaForm = (caseType, formValueOverrides = {}) => {
    const formValues = {
      serialNumber: "SN-100",
      partNumber: "PN-100",
      ...formValueOverrides,
    };
    const componentState = {
      formValues,
      partNumberOptions: [{ value: formValues.partNumber || "PN-100" }],
      disabledFields: { partNumber: false },
      loadingStates: { partNumber: false },
      serialized: Boolean(String(formValues.serialNumber || "").trim()),
      showDetailsAndWarranty: false,
      caseType,
    };

    const stateSetters = {
      setFormValues: vi.fn(),
      setPartNumberOptions: vi.fn(),
      setDisabledFields: vi.fn(),
      setLoadingStates: vi.fn(),
      setShowDetailsAndWarranty: vi.fn(),
      setBlockedProductModal: vi.fn(),
      setDateReceivedUpdateModal: vi.fn(),
    };

    const validationHelpers = {
      setFieldError: vi.fn(),
      setFieldInfo: vi.fn(),
      clearFieldMessage: vi.fn(),
    };

    const fieldsWithBehaviors = [{ id: "serialNumber" }, { id: "partNumber" }];

    // eslint-disable-next-line react-hooks/rules-of-hooks -- see comment above buildRmaForm
    const result = useRmaProductInformationForm(
      componentState,
      stateSetters,
      { context: { formData: {} } },
      vi.fn(),
      fieldsWithBehaviors,
      validationHelpers
    );

    return { result, stateSetters, validationHelpers };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPartNumbers).mockResolvedValue([{ value: "PN-100" }]);
  });

  it("routes the lookup to Product Details v2 using the actual RMA case type", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [{ caseType: "RMA Repair", requestReasons: ["Part Failure"] }],
        partDetails: { serviceType: "Repair", isSerialized: true },
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        warranties: [{ policyType: "Factory Warranty" }],
      },
    });
    const { result } = buildRmaForm("RMA Repair");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    expect(getProductDetails).toHaveBeenCalledWith("SN-100", "PN-100", "RMA Repair");
  });

  it("loads product details for the picked serial, not the typed prefix", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [{ caseType: "RMA Repair", requestReasons: ["Part Failure"] }],
        partDetails: { serviceType: "Repair", isSerialized: true },
        warranties: [],
      },
    });
    const { result } = buildRmaForm("RMA Repair", { serialNumber: "604" });

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } }, "6041F00505");

    expect(getProductDetails).toHaveBeenCalledWith("6041F00505", "PN-100", "RMA Repair");
  });

  it("persists availableCaseTypes and DOA context while deferring resolvedCaseType to the picker", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [{ caseType: "RMA Repair", requestReasons: ["Part Failure"] }],
        partDetails: { serviceType: "Repair", isSerialized: true },
        registrationStatus: "Registered",
        shipDate: "2026-07-10T00:00:00Z",
        warranties: [{ policyType: "Factory Warranty" }],
      },
    });
    const { result, stateSetters } = buildRmaForm("RMA Repair");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    // setFormValues is called with a functional updater to protect an
    // in-flight Date Received evaluation; normalize both call shapes.
    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );

    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          availableCaseTypes: [{ caseType: "RMA Repair", requestReasons: ["Part Failure"] }],
          resolvedCaseType: "",
          resolvedRequestReasons: ["Part Failure"],
          problemTypeOptions: [],
          partServiceType: "Repair",
          isSerialized: true,
          registrationStatus: "Registered",
          shipDate: "2026-07-10T00:00:00Z",
          warranties: [{ policyType: "Factory Warranty" }],
        }),
      ])
    );
  });

  it("allows a misshipment-only product and persists availableCaseTypes without seeding request reasons", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [{ caseType: "RMA Mis-Shipment", requestReasons: [] }],
        partDetails: { serviceType: null, isSerialized: false },
      },
    });
    const { result, stateSetters } = buildRmaForm("RMA Misshipment");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    expect(stateSetters.setBlockedProductModal).not.toHaveBeenCalled();
    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );
    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          availableCaseTypes: [{ caseType: "RMA Mis-Shipment", requestReasons: [] }],
          resolvedCaseType: "",
          resolvedRequestReasons: [],
          problemTypeOptions: [],
        }),
      ])
    );
  });

  it("marks Tech Upgrade eligibility when Product Details offers Upgrade and active Tech Assurance", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [
          { caseType: "RMA Replacement", requestReasons: ["Part Failure"] },
          { caseType: "RMA Upgrade", requestReasons: [] },
          { caseType: "RMA Misshipment", requestReasons: [] },
        ],
        partDetails: { serviceType: "Replace", isSerialized: true },
        warranties: [
          {
            policyType: "Tech Assurance",
            warrantyStartDate: "2025-08-22T00:00:00",
            warrantyEndDate: "2029-08-22T00:00:00",
          },
        ],
      },
    });
    const { result, stateSetters } = buildRmaForm("RMA Repair");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );

    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hasActiveTechAssurance: true,
          techAssuranceEligible: true,
          upgradeCaseTypeAvailable: true,
          availableCaseTypes: expect.arrayContaining([
            expect.objectContaining({ caseType: "RMA Upgrade" }),
          ]),
        }),
      ])
    );
  });

  it("does not mark Tech Upgrade eligible without an active Tech Assurance warranty", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [
          { caseType: "RMA Replacement", requestReasons: ["Part Failure"] },
          { caseType: "RMA Upgrade", requestReasons: [] },
        ],
        partDetails: { serviceType: "Replace", isSerialized: true },
        warranties: [{ policyType: "Trimble Protection Plan" }],
      },
    });
    const { result, stateSetters } = buildRmaForm("RMA Repair");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );

    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hasActiveTechAssurance: false,
          techAssuranceEligible: false,
          upgradeCaseTypeAvailable: false,
        }),
      ])
    );
  });

  it("allows the flow when only Sales Return is offered", async () => {
    vi.mocked(getProductDetails).mockResolvedValue({
      data: {
        isEligibleForCaseCreation: true,
        caseTypes: [
          {
            caseType: "RMA Sales Return",
            requestReasons: ["Discretionary Approval / Customer Satisfaction"],
          },
        ],
      },
    });
    const { result, stateSetters } = buildRmaForm("RMA Repair");

    await result.handlers.handlePartNumberBlur({ detail: { value: "PN-100" } });

    expect(stateSetters.setBlockedProductModal).not.toHaveBeenCalled();
    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );
    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          availableCaseTypes: [
            {
              caseType: "RMA Sales Return",
              requestReasons: ["Discretionary Approval / Customer Satisfaction"],
            },
          ],
          resolvedCaseType: "",
        }),
      ])
    );
  });

  it("maps service-parts v2 caseTypes onto resolvedCaseType/resolvedRequestReasons for RMA", async () => {
    const notFoundError = new Error("Product details not found");
    notFoundError.statusCode = 404;

    vi.mocked(getProductDetails).mockRejectedValue(notFoundError);
    vi.mocked(getServicePartDetails).mockResolvedValue({
      data: {
        servicePartNumber: "122222-00S",
        partDescription: "Main Board - Service",
        globalBusinessArea: "Global Service Parts",
        businessArea: "GLOBAL SERVICES PARTS",
        labourHours: 1.5,
        partType: "Service Part",
        partReturn: "false",
        serviceType: "Repair",
        accessory: "false",
        isMultiPack: false,
        multiPackQuantity: 1,
        caseTypes: [
          {
            caseType: "RMA Repair",
            requestReasons: [
              "Part Failure",
              "Previous Repair",
              "Service Bulletin",
              "Discretionary Approval / Customer Satisfaction",
            ],
          },
          { caseType: "RMA Misshipment", requestReasons: [] },
          {
            caseType: "RMA Sales Return",
            requestReasons: ["Discretionary Approval / Customer Satisfaction"],
          },
        ],
      },
      meta: { status: "success" },
    });

    // Service-part fallback only runs when no serial is present.
    const { result, stateSetters } = buildRmaForm("RMA Repair", {
      serialNumber: "",
      partNumber: "122222-00S",
    });

    const success = await result.handlers.handlePartNumberBlur({
      detail: { value: "122222-00S" },
    });

    expect(success).toBe(true);
    expect(getServicePartDetails).toHaveBeenCalledWith("122222-00S", "RMA Repair");

    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );
    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          partNumber: "122222-00S",
          isSerialized: false,
          availableCaseTypes: expect.arrayContaining([
            expect.objectContaining({ caseType: "RMA Repair" }),
            expect.objectContaining({ caseType: "RMA Sales Return" }),
          ]),
          resolvedCaseType: "",
          resolvedRequestReasons: [
            "Part Failure",
            "Previous Repair",
            "Service Bulletin",
            "Discretionary Approval / Customer Satisfaction",
          ],
          partServiceType: "Repair",
        }),
      ])
    );
    expect(setFormValuesArgs).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ isNewDefectiveServicePart: true })])
    );
  });

  it("allows RMA service part fallback when only Mis-Shipment/Sales Return are offered", async () => {
    const notFoundError = new Error("Product details not found");
    notFoundError.statusCode = 404;

    vi.mocked(getProductDetails).mockRejectedValue(notFoundError);
    vi.mocked(getServicePartDetails).mockResolvedValue({
      data: {
        servicePartNumber: "SP-ONLY-RETURN",
        partDescription: "Return-only Service Part",
        caseTypes: [
          { caseType: "RMA Mis-Shipment", requestReasons: [] },
          {
            caseType: "RMA Sales Return",
            requestReasons: ["Discretionary Approval / Customer Satisfaction"],
          },
        ],
      },
      meta: { status: "success" },
    });

    // Service-part fallback only runs when no serial is present.
    const { result, stateSetters } = buildRmaForm("RMA Repair", {
      serialNumber: "",
      partNumber: "SP-ONLY-RETURN",
    });

    const success = await result.handlers.handlePartNumberBlur({
      detail: { value: "SP-ONLY-RETURN" },
    });

    expect(success).toBe(true);
    expect(stateSetters.setBlockedProductModal).not.toHaveBeenCalled();
    const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
      typeof arg === "function" ? arg({}) : arg
    );
    expect(setFormValuesArgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          availableCaseTypes: expect.arrayContaining([
            expect.objectContaining({ caseType: "RMA Sales Return" }),
          ]),
          resolvedCaseType: "",
        }),
      ])
    );
  });

  it("shows a service-part 400 message after product lookup returns 404", async () => {
    const notFoundError = new Error("Product details not found");
    notFoundError.statusCode = 404;
    const servicePartError = new Error("Service part validation failed.");
    servicePartError.statusCode = 400;

    vi.mocked(getProductDetails).mockRejectedValue(notFoundError);
    vi.mocked(getServicePartDetails).mockRejectedValue(servicePartError);

    const { result, validationHelpers } = buildRmaForm("RMA Repair", {
      serialNumber: "",
      partNumber: "SP-INVALID",
    });

    const success = await result.handlers.handlePartNumberBlur({
      detail: { value: "SP-INVALID" },
    });

    expect(success).toBe(false);
    expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
      "partNumber",
      "Service part validation failed."
    );
  });
});
