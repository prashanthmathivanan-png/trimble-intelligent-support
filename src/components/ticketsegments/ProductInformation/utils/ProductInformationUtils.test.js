import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  formatWarrantyExpiryDate,
  validateDateReceivedInGracePeriod,
  mapProductDataToGridFormat,
  mapServicePartDataToGridFormat,
  normalizeServicePartApiData,
  useProductInformationForm,
} from "./ProductInformationUtils";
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

describe("ProductInformationUtils - Warranty Grace Period", () => {
  describe("formatWarrantyExpiryDate", () => {
    it("should format date as 'Month Day, Year'", () => {
      const result = formatWarrantyExpiryDate("2026-06-30T00:00:00");
      expect(result).toBe("June 30, 2026");
    });

    it("should handle January dates", () => {
      const result = formatWarrantyExpiryDate("2026-01-15T00:00:00");
      expect(result).toBe("January 15, 2026");
    });

    it("should return empty string for empty input", () => {
      expect(formatWarrantyExpiryDate("")).toBe("");
      expect(formatWarrantyExpiryDate(null)).toBe("");
      expect(formatWarrantyExpiryDate(undefined)).toBe("");
    });
  });

  describe("validateDateReceivedInGracePeriod", () => {
    // Use dates relative to today so tests work regardless of run date.
    // Current frontend rule: dateReceived cannot be in the future.
    // Warranty eligibility for older dates is evaluated by the warranty API.
    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

    const daysAgo = (n) => {
      const d = new Date(todayUTC);
      d.setUTCDate(d.getUTCDate() - n);
      return d.toISOString().split("T")[0];
    };

    const daysFromNow = (n) => {
      const d = new Date(todayUTC);
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().split("T")[0];
    };

    it("should return invalid with empty message for empty date", () => {
      const result = validateDateReceivedInGracePeriod("", "");
      expect(result.valid).toBe(false);
      expect(result.message).toBe("");
    });

    it("should return invalid for future dates", () => {
      const result = validateDateReceivedInGracePeriod(daysFromNow(10), "");
      expect(result.valid).toBe(false);
      expect(result.message).toBe("Enter a valid date received");
    });

    it("should return valid for date within last 60 days", () => {
      const result = validateDateReceivedInGracePeriod(daysAgo(15), "");
      expect(result.valid).toBe(true);
      expect(result.message).toBe("");
    });

    it("should return valid for today's date", () => {
      const result = validateDateReceivedInGracePeriod(daysAgo(0), "");
      expect(result.valid).toBe(true);
      expect(result.message).toBe("");
    });

    it("should return valid for date exactly 60 days ago", () => {
      const result = validateDateReceivedInGracePeriod(daysAgo(60), "");
      expect(result.valid).toBe(true);
      expect(result.message).toBe("");
    });

    it("should return valid for date older than 60 days", () => {
      const result = validateDateReceivedInGracePeriod(daysAgo(61), "");
      expect(result.valid).toBe(true);
      expect(result.message).toBe("");
    });

    it("should return valid for date way older than 60 days", () => {
      const result = validateDateReceivedInGracePeriod(daysAgo(100), "");
      expect(result.valid).toBe(true);
      expect(result.message).toBe("");
    });
  });

  describe("normalizeServicePartApiData", () => {
    it("maps servicePartNumber to partNumber", () => {
      expect(
        normalizeServicePartApiData({
          servicePartNumber: "SP-100",
          productName: "Service Widget",
          partDescription: "Widget desc",
          businessArea: "AG",
        })
      ).toEqual({
        partNumber: "SP-100",
        productName: "Service Widget",
        partDescription: "Widget desc",
        businessArea: "AG",
      });
    });

    it("falls back to partNumber argument when API field is missing", () => {
      expect(
        normalizeServicePartApiData(
          {
            partDescription: "Widget desc",
          },
          "PN-FALLBACK"
        )
      ).toEqual({
        partNumber: "PN-FALLBACK",
        productName: "",
        partDescription: "Widget desc",
        businessArea: "",
      });
    });
  });

  describe("mapServicePartDataToGridFormat", () => {
    it("maps normalized service part fields to grid keys", () => {
      expect(
        mapServicePartDataToGridFormat({
          partNumber: "SP-100",
          productName: "Service Widget",
          partDescription: "Widget desc",
          businessArea: "AG",
        })
      ).toEqual({
        partNumber: "SP-100",
        productName: "Service Widget",
        productDescription: "Widget desc",
        businessArea: "AG",
      });
    });

    it("applies defaults for missing values", () => {
      expect(mapServicePartDataToGridFormat({})).toEqual({
        partNumber: "--",
        productName: "--",
        productDescription: "--",
        businessArea: "--",
      });
    });

    it("maps API-shaped input when passed through the normalizer first", () => {
      const normalized = normalizeServicePartApiData(
        {
          servicePartNumber: "SP-200",
          partDescription: "Normalized desc",
        },
        "PN-FALLBACK"
      );

      expect(mapServicePartDataToGridFormat(normalized)).toEqual({
        partNumber: "SP-200",
        productName: "--",
        productDescription: "Normalized desc",
        businessArea: "--",
      });
    });
  });

  describe("mapProductDataToGridFormat", () => {
    it("should return empty object for null data", () => {
      expect(mapProductDataToGridFormat(null)).toEqual({});
    });

    it("should map warranty data from warranties array", () => {
      const data = {
        serialNumber: "SN-123",
        partDetails: {
          partNumber: "PN-456",
          partName: "Test Part",
          partDescription: "A test part",
          businessArea: "AG",
        },
        salesOrderNumber: "SO-789",
        warranties: [
          {
            contractType: "Factory",
            planType: "Standard",
            policyType: "Factory Warranty",
            warrantyStartDate: "2025-01-01T00:00:00",
            warrantyEndDate: "2026-06-30T00:00:00",
          },
        ],
      };

      const result = mapProductDataToGridFormat(data);
      expect(result.serialNumber).toBe("SN-123");
      expect(result.productName).toBe("Test Part");
      expect(result.contractType).toBe("Factory");
      expect(result.policyType).toBe("Factory Warranty");
    });

    it("should handle hasExpiredWarranty data (latest expired warranty in warranties[])", () => {
      const data = {
        serialNumber: "SN-123",
        hasExpiredWarranty: true,
        partDetails: {
          partNumber: "PN-456",
          partName: "Test Part",
          partDescription: "Desc",
          businessArea: "AG",
        },
        salesOrderNumber: "SO-789",
        warranties: [
          {
            contractType: "Factory",
            planType: "Standard",
            policyType: "Factory Warranty",
            warrantyStartDate: "2025-01-01T00:00:00",
            warrantyEndDate: "2026-06-30T00:00:00",
          },
        ],
      };

      const result = mapProductDataToGridFormat(data);
      expect(result.warrantyEndDate).toBe("2026-06-30T00:00:00");
      expect(result.contractType).toBe("Factory");
    });
  });

  describe("useProductInformationForm - dateReceived behavior", () => {
    const useBuildForm = (overrides = {}) => {
      const componentState = {
        formValues: {
          serialNumber: "SN-1",
          partNumber: "PN-1",
          dateReceived: "2026-07-01",
          dateReceivedApiCompleted: false,
          dateReceivedValidationStatus: "",
          hasExpiredWarranty: true,
          ...overrides.formValues,
        },
        partNumberOptions: [],
        disabledFields: { partNumber: false },
        loadingStates: {},
        serialized: true,
        showDetailsAndWarranty: true,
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

      const fieldsWithBehaviors = [
        { id: "serialNumber" },
        { id: "partNumber" },
        { id: "dateReceived" },
      ];

      const result = useProductInformationForm(
        componentState,
        stateSetters,
        { context: { formData: {} } },
        vi.fn(),
        fieldsWithBehaviors,
        validationHelpers
      );

      return { result, stateSetters, validationHelpers };
    };

    it("sets success icon props after completed dateReceived evaluation", () => {
      const { result } = useBuildForm({
        formValues: {
          dateReceivedApiCompleted: true,
          dateReceivedValidationStatus: "success",
        },
      });

      const dateField = result.fields.find((field) => field.id === "dateReceived");
      expect(dateField.statusIconName).toBe("check_circle");
      expect(dateField.statusIconClassName).toBe("form-section-date-status-icon-success");
    });

    it("sets error icon props after completed dateReceived evaluation", () => {
      const { result } = useBuildForm({
        formValues: {
          dateReceivedApiCompleted: true,
          dateReceivedValidationStatus: "error",
        },
      });

      const dateField = result.fields.find((field) => field.id === "dateReceived");
      expect(dateField.statusIconName).toBe("alert");
      expect(dateField.statusIconClassName).toBe("form-section-date-status-icon-error");
    });

    it("does not set status icon before dateReceived evaluation is completed", () => {
      const { result } = useBuildForm({
        formValues: {
          dateReceivedApiCompleted: false,
          dateReceivedValidationStatus: "success",
        },
      });

      const dateField = result.fields.find((field) => field.id === "dateReceived");
      expect(dateField.statusIconName).toBeUndefined();
      expect(dateField.statusIconClassName).toBeUndefined();
    });

    it("clears dateReceived field message when partNumber context is reset", () => {
      const { result, validationHelpers } = useBuildForm();

      result.handlers.handleInputChange({
        target: { name: "partNumber", value: "PN-2" },
      });

      expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("partNumber");
      expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("dateReceived");
    });

    it("clears dateReceived field message when serialNumber context is reset", () => {
      const { result, validationHelpers } = useBuildForm();

      result.handlers.handleInputChange({
        target: { name: "serialNumber", value: "SN-2" },
      });

      expect(validationHelpers.setFieldInfo).toHaveBeenCalledWith(
        "serialNumber",
        "Press 'Enter' to search for part numbers"
      );
      expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("dateReceived");
    });
  });

  describe("useProductInformationForm - part number error handling", () => {
    const useBuildFormForErrorTesting = (formValuesOverrides = {}) => {
      const componentState = {
        formValues: {
          serialNumber: "SN-123",
          partNumber: "INVALID-PART",
          ...formValuesOverrides,
        },
        partNumberOptions: [{ value: "INVALID-PART" }],
        disabledFields: { partNumber: false },
        loadingStates: { partNumber: false },
        serialized: true,
        showDetailsAndWarranty: false,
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

      const result = useProductInformationForm(
        componentState,
        stateSetters,
        { context: { formData: {} } },
        vi.fn(),
        fieldsWithBehaviors,
        validationHelpers
      );

      return { result, validationHelpers, stateSetters };
    };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("should show the default character-limit message for generic validation errors", async () => {
      const error = new Error("One or more validation errors occurred.");
      error.statusCode = 400;
      error.errorData = {
        error: {
          message: "One or more validation errors occurred.",
          code: "CMN_001",
          details: [
            {
              field: "PartNumber",
              message: "Part number must not exceed 50 characters",
              code: "VAL_001",
            },
          ],
        },
      };
      vi.mocked(getProductDetails).mockRejectedValue(error);
      const { result, validationHelpers } = useBuildFormForErrorTesting();

      await result.handlers.handlePartNumberBlur({ detail: { value: "INVALID-PART" } });

      expect(getProductDetails).toHaveBeenCalledWith(
        "SN-123",
        "INVALID-PART",
        "Dealer Warranty Claim"
      );
      expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
        "partNumber",
        "The part number may exceed character limits or no matching record was found."
      );
    });

    it("should show the default message when generic validation has no details", async () => {
      const error = new Error("One or more validation errors occurred.");
      error.statusCode = 400;
      error.errorData = {
        error: {
          details: [],
        },
      };
      vi.mocked(getProductDetails).mockRejectedValue(error);
      const { result, validationHelpers } = useBuildFormForErrorTesting();

      await result.handlers.handlePartNumberBlur({ detail: { value: "INVALID-PART" } });

      expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
        "partNumber",
        "The part number may exceed character limits or no matching record was found."
      );
    });

    it("should display a specific 400 error message when it is not a generic validation error", async () => {
      const error = new Error("Part number format is invalid.");
      error.statusCode = 400;
      error.errorData = null;
      vi.mocked(getProductDetails).mockRejectedValue(error);
      const { result, validationHelpers } = useBuildFormForErrorTesting();

      await result.handlers.handlePartNumberBlur({ detail: { value: "INVALID-PART" } });

      expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
        "partNumber",
        "Part number format is invalid."
      );
    });

    it("returns success when product lookup 404 falls back to a valid service part", async () => {
      const notFoundError = new Error("Product details not found");
      notFoundError.statusCode = 404;

      vi.mocked(getProductDetails).mockRejectedValue(notFoundError);
      vi.mocked(getServicePartDetails).mockResolvedValue({
        data: {
          servicePartNumber: "SP-100",
          productName: "Service Product",
          partDescription: "Service Part Description",
          businessArea: "AG",
          globalBusinessArea: "Global",
          labourHours: 1,
          partReturn: "No",
          partType: "Service",
          requestReasons: [],
        },
      });

      const { result, validationHelpers, stateSetters } = useBuildFormForErrorTesting({
        serialNumber: "",
      });

      const success = await result.handlers.handlePartNumberBlur({ detail: { value: "SP-100" } });

      expect(success).toBe(true);
      expect(validationHelpers.clearFieldMessage).toHaveBeenCalledWith("partNumber");

      const setFormValuesArgs = stateSetters.setFormValues.mock.calls.map(([arg]) =>
        typeof arg === "function" ? arg({}) : arg
      );
      expect(setFormValuesArgs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            isNewDefectiveServicePart: true,
            isSerialized: false,
            partNumber: "SP-100",
            requestReasons: ["New Defective Service Part"],
          }),
        ])
      );
      expect(setFormValuesArgs).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ resolvedRequestReasons: expect.anything() }),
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
      const { result, validationHelpers } = useBuildFormForErrorTesting({
        serialNumber: "",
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

    it("skips service part fallback on 404 when a serial number is present", async () => {
      const notFoundError = new Error("Product details not found");
      notFoundError.statusCode = 404;

      vi.mocked(getProductDetails).mockRejectedValue(notFoundError);

      const { result, validationHelpers } = useBuildFormForErrorTesting();

      const success = await result.handlers.handlePartNumberBlur({
        detail: { value: "SP-100" },
      });

      expect(success).toBe(false);
      expect(getServicePartDetails).not.toHaveBeenCalled();
      expect(validationHelpers.setFieldError).toHaveBeenCalledWith(
        "partNumber",
        'No part numbers found for "SP-100"'
      );
    });
  });

  describe("useProductInformationForm - processProductDetails stale closure and race protection", () => {
    const useBuildForm = (formValuesOverrides = {}) => {
      const componentState = {
        formValues: {
          serialNumber: "SN-1",
          partNumber: "STALE-PART",
          dateReceived: "2026-07-01",
          lastConfirmedDateReceived: "2026-07-01",
          dateReceivedApiCompleted: true,
          dateReceivedValidationStatus: "success",
          dateReceivedValidationMessage: "",
          warrantyEvaluated: true,
          hasExpiredWarranty: false,
          ...formValuesOverrides,
        },
        partNumberOptions: [{ value: "PN-CANONICAL" }],
        disabledFields: { partNumber: false },
        loadingStates: { partNumber: false },
        serialized: true,
        showDetailsAndWarranty: true,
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

      const fieldsWithBehaviors = [
        { id: "serialNumber" },
        { id: "partNumber" },
        { id: "dateReceived" },
      ];

      const result = useProductInformationForm(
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
    });

    it("preserves evaluated Date Received when canonical part matches requested part even if closure part is stale", async () => {
      // formValues.partNumber is "STALE-PART" (closure), but handler is called with "PN-CANONICAL"
      const { result, stateSetters } = useBuildForm({
        partNumber: "STALE-PART",
        dateReceivedApiCompleted: true,
        dateReceived: "2026-07-01",
        lastConfirmedDateReceived: "2026-07-01",
      });

      vi.mocked(getProductDetails).mockResolvedValue({
        data: {
          partDetails: { partNumber: "PN-CANONICAL" },
          hasExpiredWarranty: true,
          warranties: [{ warrantyEndDate: "2025-01-01" }],
          isEligibleForCaseCreation: true,
        },
      });

      await result.handlers.handlePartNumberBlur({ detail: { value: "PN-CANONICAL" } });

      const functionalUpdaterCalls = stateSetters.setFormValues.mock.calls.filter(
        ([arg]) => typeof arg === "function"
      );
      expect(functionalUpdaterCalls.length).toBeGreaterThan(0);

      const processUpdater = functionalUpdaterCalls[functionalUpdaterCalls.length - 1][0];
      const nextState = processUpdater({
        dateReceived: "2026-07-01",
        dateReceivedApiCompleted: true,
        warrantyEvaluated: true,
      });

      // Should preserve Date Received because canonical "PN-CANONICAL" === requested "PN-CANONICAL"
      expect(nextState.dateReceived).toBe("2026-07-01");
      expect(nextState.dateReceivedApiCompleted).toBe(true);
    });

    it("functional state updater carries forward Date Received evaluation completed during in-flight product fetch", async () => {
      // Date Received not yet evaluated when product fetch starts
      const { result, stateSetters } = useBuildForm({
        dateReceived: "",
        lastConfirmedDateReceived: "",
        dateReceivedApiCompleted: false,
        warrantyEvaluated: false,
      });

      vi.mocked(getProductDetails).mockResolvedValue({
        data: {
          partDetails: { partNumber: "PN-CANONICAL" },
          hasExpiredWarranty: true,
          warranties: [{ warrantyEndDate: "2025-01-01" }],
          isEligibleForCaseCreation: true,
        },
      });

      await result.handlers.handlePartNumberBlur({ detail: { value: "PN-CANONICAL" } });

      const functionalUpdaterCalls = stateSetters.setFormValues.mock.calls.filter(
        ([arg]) => typeof arg === "function"
      );
      const processUpdater = functionalUpdaterCalls[functionalUpdaterCalls.length - 1][0];

      // Simulate: Date Received evaluation completed while the product fetch was in-flight
      const prevWithCompletedDateReceived = {
        dateReceived: "2026-07-01",
        lastConfirmedDateReceived: "2026-07-01",
        dateReceivedValidationStatus: "success",
        dateReceivedValidationMessage: "",
        dateReceivedApiCompleted: true,
        warrantyEvaluated: true,
      };
      const nextState = processUpdater(prevWithCompletedDateReceived);

      // Should carry forward the evaluation that finished during the in-flight product fetch
      expect(nextState.dateReceived).toBe("2026-07-01");
      expect(nextState.dateReceivedApiCompleted).toBe(true);
      expect(nextState.warrantyEvaluated).toBe(true);
    });

    it("clears serialNumber when product details returns a blank canonical serial", async () => {
      const { result, stateSetters } = useBuildForm({
        serialNumber: "USER-SN",
        partNumber: "PN-1",
      });

      vi.mocked(getProductDetails).mockResolvedValue({
        data: {
          serialNumber: "",
          partDetails: { partNumber: "PN-1" },
          isEligibleForCaseCreation: true,
        },
      });

      await result.handlers.handlePartNumberBlur({ detail: { value: "PN-1" } });

      const functionalUpdaterCalls = stateSetters.setFormValues.mock.calls.filter(
        ([arg]) => typeof arg === "function"
      );
      const processUpdater = functionalUpdaterCalls[functionalUpdaterCalls.length - 1][0];
      const nextState = processUpdater({ serialNumber: "USER-SN" });

      expect(nextState.serialNumber).toBe("");
    });
  });
});

describe("useProductInformationForm - product autocomplete", () => {
  const useBuildAutocompleteForm = (overrides = {}) => {
    const componentState = {
      formValues: {
        serialNumber: "",
        partNumber: "",
        ...overrides.formValues,
      },
      partNumberOptions: overrides.partNumberOptions || [],
      disabledFields: { partNumber: false },
      loadingStates: overrides.loadingStates || { serialNumber: false, partNumber: false },
      showDetailsAndWarranty: false,
      serialCommitted: overrides.serialCommitted || false,
      serialTypeahead: {
        items: overrides.serialSuggestions || [],
        status: overrides.serialSuggestionStatus || "idle",
        searchSuggestions: vi.fn(),
        clearSuggestions: vi.fn(),
        enterLockRef: overrides.serialEnterLockRef || { current: false },
      },
      partEnterLockRef: overrides.partEnterLockRef || { current: false },
    };

    const stateSetters = {
      setFormValues: vi.fn(),
      setPartNumberOptions: vi.fn(),
      setDisabledFields: vi.fn(),
      setLoadingStates: vi.fn(),
      setShowDetailsAndWarranty: vi.fn(),
      setBlockedProductModal: vi.fn(),
      setDateReceivedUpdateModal: vi.fn(),
      setSerialSearchCounter: vi.fn(),
      setSerialCommitted: vi.fn(),
      searchSerialSuggestions: componentState.serialTypeahead.searchSuggestions,
      clearSerialSuggestions: componentState.serialTypeahead.clearSuggestions,
    };

    const validationHelpers = {
      setFieldError: vi.fn(),
      setFieldInfo: vi.fn(),
      clearFieldMessage: vi.fn(),
    };

    const result = useProductInformationForm(
      componentState,
      stateSetters,
      { context: { formData: {} } },
      vi.fn(),
      [{ id: "serialNumber" }, { id: "partNumber" }],
      validationHelpers
    );

    return { result, stateSetters, componentState, validationHelpers };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("searches serial suggestions while typing", () => {
    const { result, stateSetters, validationHelpers } = useBuildAutocompleteForm();

    result.handlers.handleInputChange({
      target: { name: "serialNumber", value: "604" },
    });

    expect(stateSetters.searchSerialSuggestions).toHaveBeenCalledWith("604");
    expect(stateSetters.setSerialCommitted).toHaveBeenCalledWith(false);
    expect(validationHelpers.setFieldInfo).toHaveBeenCalledWith(
      "serialNumber",
      "Press 'Enter' to search for part numbers"
    );
  });

  it("uses the field spinner alone while a serial lookup is running", () => {
    const { result } = useBuildAutocompleteForm({
      serialSuggestions: [
        { label: "6041F00505", value: "6041F00505::0", inputValue: "6041F00505" },
      ],
      serialSuggestionStatus: "loading",
      loadingStates: { serialNumber: true, partNumber: false },
    });

    const serialField = result.fields.find((field) => field.id === "serialNumber");
    expect(serialField.isLoading).toBe(true);
    expect(serialField.showSpinner).toBe(false);
    expect(serialField.shouldCloseMenu).toBe(true);
    expect(serialField.items).toEqual([]);
    expect(serialField.noResults).toBeUndefined();
  });

  it("shows the searching message while serial suggestions are loading", () => {
    const { result } = useBuildAutocompleteForm({
      serialSuggestionStatus: "loading",
    });

    const serialField = result.fields.find((field) => field.id === "serialNumber");
    expect(serialField.noResults.label).toBe("Searching...");
    expect(serialField.isLoading).toBe(false);
    expect(serialField.shouldCloseMenu).toBe(false);
  });

  it("shows serial suggestions and the short-input prompt on the serial field", () => {
    const { result } = useBuildAutocompleteForm({
      serialSuggestions: [
        { label: "6041F00505", value: "6041F00505::0", inputValue: "6041F00505" },
      ],
      serialSuggestionStatus: "too-short",
    });

    const serialField = result.fields.find((field) => field.id === "serialNumber");
    expect(serialField.items).toHaveLength(1);
    expect(serialField.noResults.label).toBe("Type at least 3 characters");
    expect(serialField["debounce-ms"]).toBe(0);
  });

  it("uses serial parts after a serial is committed", () => {
    const { result } = useBuildAutocompleteForm({
      serialCommitted: true,
      formValues: { serialNumber: "6041F00505", partNumber: "" },
      partNumberOptions: [{ label: "SX10-100-00", value: "SX10-100-00" }],
    });

    const partField = result.fields.find((field) => field.id === "partNumber");
    expect(partField.items).toEqual([{ label: "SX10-100-00", value: "SX10-100-00" }]);
    expect(partField.showSpinner).toBe(false);
  });

  it("loads serial parts when a serial suggestion is picked and does not preselect a part", async () => {
    vi.mocked(getPartNumbers).mockResolvedValue([
      { label: "SX10-100-00", value: "SX10-100-00" },
      { label: "OTHER", value: "OTHER" },
    ]);

    const { result, stateSetters } = useBuildAutocompleteForm();
    const serialField = result.fields.find((field) => field.id === "serialNumber");

    await serialField.onItemSelect({
      detail: {
        inputValue: "6041F00505",
        serialNumber: "6041F00505",
        value: "6041F00505::0",
      },
    });

    expect(stateSetters.setSerialCommitted).toHaveBeenCalledWith(true);
    expect(getPartNumbers).toHaveBeenCalledWith("6041F00505");
    expect(getProductDetails).not.toHaveBeenCalled();
  });

  it("keeps product details while the selected serial is echoed, then resets when it is edited or cleared", () => {
    const serialEnterLockRef = { current: true, ignoreValue: "6041F00505" };
    const { result, stateSetters } = useBuildAutocompleteForm({
      serialEnterLockRef,
      serialCommitted: true,
      formValues: {
        serialNumber: "6041F00505",
        partNumber: "SX10-100-00",
        productName: "Total station",
      },
    });
    const serialField = result.fields.find((field) => field.id === "serialNumber");

    serialField.onInputChange({
      detail: { target: { value: "6041F00505" } },
    });
    expect(stateSetters.setShowDetailsAndWarranty).not.toHaveBeenCalled();

    serialField.onInputChange({
      detail: { target: { value: "" } },
    });

    expect(stateSetters.setShowDetailsAndWarranty).toHaveBeenCalledWith(false);
    expect(stateSetters.setSerialCommitted).toHaveBeenCalledWith(false);
    const resetForm = stateSetters.setFormValues.mock.calls
      .map(([updater]) => updater)
      .filter((updater) => typeof updater === "function")
      .map((updater) =>
        updater({
          serialNumber: "6041F00505",
          partNumber: "SX10-100-00",
          productName: "Total station",
        })
      )
      .at(-1);
    expect(resetForm.serialNumber).toBe("");
    expect(resetForm.partNumber).toBe("");
    expect(resetForm.productName).toBe("");
  });

  it("hides product details when the part number is edited and keeps the serial number", () => {
    const partEnterLockRef = { current: true, ignoreValue: "SX10-100-00" };
    const { result, stateSetters } = useBuildAutocompleteForm({
      partEnterLockRef,
      serialCommitted: true,
      formValues: {
        serialNumber: "6041F00505",
        partNumber: "SX10-100-00",
        productName: "Total station",
      },
    });
    const partField = result.fields.find((field) => field.id === "partNumber");

    partField.onInputChange({
      detail: { target: { value: "SX10" } },
    });

    expect(stateSetters.setShowDetailsAndWarranty).toHaveBeenCalledWith(false);
    const resetForm = stateSetters.setFormValues.mock.calls
      .map(([updater]) => updater)
      .filter((updater) => typeof updater === "function")
      .map((updater) =>
        updater({
          serialNumber: "6041F00505",
          partNumber: "SX10-100-00",
          productName: "Total station",
        })
      )
      .at(-1);
    expect(resetForm.serialNumber).toBe("6041F00505");
    expect(resetForm.partNumber).toBe("SX10");
    expect(resetForm.productName).toBe("");
  });
});
