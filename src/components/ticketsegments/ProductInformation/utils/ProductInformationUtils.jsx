import {
  getProductDetails,
  getServicePartDetails,
  getWarrantyDetails,
} from "../../../../services/ProductManagementServices/productService";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import {
  attachSerialTypeahead,
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  clearSerialSelectionEcho,
  isSerialSelectionEcho,
  readAutocompleteTypedValue,
} from "../../shared/productLookup/serialTypeaheadField";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";
import { toReturnPartLabel } from "../../../../services/DataMappers/draftDataMapper";
import { mapWarrantyResponseToFormUpdate } from "../../../../services/DataMappers/warrantyResponseMapper";
import { CASE_TYPES } from "../../../../enums/caseTypes";

/**
 * Parses a date string (ISO or YYYY-MM-DD) into a Date at UTC midnight.
 * Handles API dates like "2026-06-30T00:00:00" without timezone drift.
 * @param {string} dateStr - Date string
 * @returns {Date} Date object at UTC midnight
 */
const parseToUTCDate = (dateStr) => {
  const datePart = dateStr.split("T")[0];
  const [year, month, day] = datePart.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/**
 * Formats a warranty end date for the alert banner title.
 * e.g. "2026-06-30T00:00:00" -> "June 30, 2026"
 * @param {string} warrantyEndDate - ISO date string
 * @returns {string} Human-readable date
 */
export const formatWarrantyExpiryDate = (warrantyEndDate) => {
  if (!warrantyEndDate) return "";
  const date = parseToUTCDate(warrantyEndDate);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
};

/**
 * Validates local dateReceived rules before warranty API evaluation.
 * Local rule: date cannot be in the future.
 * Warranty eligibility is determined by warranties API response.
 * @param {string} dateReceived - Date string (YYYY-MM-DD)
 * @param {string} _warrantyEndDate - Unused, kept for backward compatibility
 * @returns {{ valid: boolean, message: string }}
 */
export const validateDateReceivedInGracePeriod = (dateReceived, _warrantyEndDate) => {
  if (!dateReceived) {
    return { valid: false, message: "" };
  }

  const received = parseToUTCDate(dateReceived);

  const today = new Date();
  const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

  if (received > todayUTC) {
    return { valid: false, message: "Enter a valid date received" };
  }

  return { valid: true, message: "" };
};

/**
 * Case-insensitive check for whether a part number exists in the options list.
 * Used to keep validation, autoOpen, and draft restore in sync with
 * canonical casing returned by product-management APIs.
 */
export const partNumberMatchesOption = (options, partNumber) =>
  options.some((option) => option.value?.toLowerCase() === (partNumber ?? "").toLowerCase());

/**
 * Returns the canonical serial from a product-details payload when the API includes it.
 * @param {Object} productDetails - Product details API data
 * @returns {string|null} Trimmed serial, or null when the field is absent
 */
export const getProductDetailsSerialOverride = (productDetails) => {
  if (productDetails == null || typeof productDetails !== "object") {
    return null;
  }
  if (!Object.hasOwn(productDetails, "serialNumber")) {
    return null;
  }
  return String(productDetails.serialNumber ?? "").trim();
};

/**
 * Selects the active warranty from the warranties array based on current date
 * Falls within the warranty period (between start and end date)
 *
 * @param {Array} warranties - Array of warranty objects
 * @returns {Object|null} - The active warranty object or null if none found
 */
const selectActiveWarranty = (warranties) => {
  if (!warranties || !Array.isArray(warranties) || warranties.length === 0) {
    return null;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const activeWarranty = warranties.find((warranty) => {
    if (!warranty.warrantyStartDate || !warranty.warrantyEndDate) {
      return false;
    }

    const startDate = new Date(warranty.warrantyStartDate);
    const endDate = new Date(warranty.warrantyEndDate);
    startDate.setUTCHours(0, 0, 0, 0);
    endDate.setUTCHours(0, 0, 0, 0);

    return today >= startDate && today <= endDate;
  });

  return activeWarranty || warranties[0];
};

/**
 * Maps fields from the nested API response to the flat structure expected by the grid
 * Handles both direct mappings and nested properties
 *
 * @param {Object} data - The data object with potentially nested properties
 * @returns {Object} - A flat object structure that matches the grid field IDs
 */
export const mapProductDataToGridFormat = (data) => {
  if (!data) return {};

  let warrantyInfo = {};

  if (data.warranties && Array.isArray(data.warranties)) {
    warrantyInfo = selectActiveWarranty(data.warranties);
  } else if (data.warrantyInfo) {
    warrantyInfo = data.warrantyInfo;
  }

  return {
    // Direct mappings
    serialNumber: data.serialNumber || "",
    partNumber: data.partDetails?.partNumber || data.partNumber || "-",
    salesOrder: data.salesOrderNumber || "-",
    salesOrderNumber: data.salesOrderNumber || "",
    serialNumberStatus: data.serialNumberStatus || "-",
    isEligibleForCaseCreation: data.isEligibleForCaseCreation || false,

    // Nested properties in partDetails
    businessArea: data.partDetails?.businessArea || "-",
    productName: data.partDetails?.partName || "-",
    productDescription: data.partDetails?.partDescription || "-",
    maxLabourHours: data.partDetails?.maxLabourHours || "-",
    fieldServiceLabourHours: data.partDetails?.fieldServiceLabourHours || "-",

    // Nested properties in warrantyInfo (selected from warranties array or direct)
    contractType: warrantyInfo?.contractType || "-",
    planType: warrantyInfo?.planType || "-",
    policyType: warrantyInfo?.policyType || "-",
    registrationStatus: warrantyInfo?.registrationStatus || "-",
    warrantyStartDate: warrantyInfo?.warrantyStartDate || "-",
    warrantyEndDate: warrantyInfo?.warrantyEndDate || "-",
  };
};

/**
 * Normalizes a Service Parts API payload to the flat keys used by the grid mapper.
 *
 * @param {Object} data - Raw service part API data
 * @param {string} [partNumber=""] - Fallback part number when the API omits one
 * @returns {Object} Normalized service part fields
 */
export const normalizeServicePartApiData = (data, partNumber = "") => ({
  partNumber: data?.servicePartNumber || data?.partNumber || partNumber,
  productName: data?.productName || "",
  partDescription: data?.partDescription || "",
  businessArea: data?.businessArea || "",
});

/**
 * Maps service part data to the grid format
 *
 * @param {Object} data - The service part data
 * @returns {Object} - The grid format data
 */
export const mapServicePartDataToGridFormat = (data) => {
  if (!data) return {};

  return {
    partNumber: data.partNumber || "--",
    productName: data.productName || "--",
    productDescription: data.partDescription || "--",
    businessArea: data.businessArea || "--",
  };
};

// Note: updateFieldsById is now imported from shared utility

/**
 * Attempts to find service part details when no part numbers are found
 * This is used as a fallback when the serial-to-part lookup returns no results
 *
 * @param {string} searchValue - The service part name or serial number to search for
 * @param {string} caseType - The case type to use for the service part lookup
 * @returns {Promise<Object|null>} - Service part data or null if not found
 */
export const checkServicePartFallback = async (searchValue, caseType) => {
  if (!searchValue) {
    return null;
  }

  try {
    const response = await getServicePartDetails(searchValue, caseType);

    if (response && response.data) {
      const servicePartData = response.data;

      return {
        partNumber: servicePartData.servicePartNumber || servicePartData.partNumber || "",
        productName: servicePartData.productName || "",
        partDescription: servicePartData.partDescription || "",
        businessArea: servicePartData.businessArea || "",
        globalBusinessArea: servicePartData.globalBusinessArea || "",
        partsTableInfo: [
          {
            id: servicePartData.servicePartNumber,
            partNumber: servicePartData.servicePartNumber || "",
            partDescription: servicePartData.partDescription || "",
            quantity: 1,
            unitPrice: 0,
            requestedTotalAmount: 0,
            partLabourHours: servicePartData.labourHours || 0,
            partReturn: toReturnPartLabel(servicePartData.partReturn),
            partType: servicePartData.partType || "",
          },
        ],
        serviceType: servicePartData.serviceType || "",
        accessory: servicePartData.accessory || "",
        isMultiPack: servicePartData.isMultiPack || false,
        multiPackQuantity: servicePartData.multiPackQuantity || 0,
        caseTypes: servicePartData.caseTypes || [],
        isSerialized: false,
      };
    }

    return null;
  } catch (error) {
    if (error.statusCode === 400) {
      throw error;
    }
    return null;
  }
};

/**
 * Creates a complete product information form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useProductInformationForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const {
    formValues,
    partNumberOptions,
    disabledFields,
    loadingStates,
    showDetailsAndWarranty,
    caseType,
    serialCommitted = false,
    serialTypeahead = {
      items: [],
      status: "idle",
      searchSuggestions: () => {},
      enterLockRef: { current: false },
    },
    partEnterLockRef,
  } = componentState;

  const {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setShowDetailsAndWarranty,
    setBlockedProductModal,
    setDateReceivedUpdateModal,
    setSerialSearchCounter,
    setSerialCommitted = () => {},
    clearSerialSuggestions = () => {},
  } = stateSetters;

  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers || {};

  /**
   * Handles service part fallback logic - attempts to find service part
   * and updates form state if found
   *
   * @param {string} searchValue - Part number or serial number to search
   * @param {string} fieldName - Field name for displaying messages
   * @param {Object} additionalFormValues - Additional form values to merge
   * @returns {Promise<boolean>} - Returns true if service part was found and processed
   */
  const handleServicePartFallback = async (searchValue, additionalFormValues = {}) => {
    try {
      const servicePartData = await checkServicePartFallback(searchValue, caseType);

      if (servicePartData) {
        const modFormValues = { ...formValues, ...additionalFormValues };
        const updatedFormValues = { ...modFormValues, ...servicePartData };
        const gridFormattedData = mapServicePartDataToGridFormat(updatedFormValues);

        const combinedFormValues = {
          ...updatedFormValues,
          ...gridFormattedData,
        };

        combinedFormValues.isNewDefectiveServicePart = true;
        combinedFormValues.requestReasons = [REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART];

        setFormValues(combinedFormValues);
        setShowDetailsAndWarranty(true);
        return true;
      }

      return false;
    } catch (error) {
      if (error.statusCode === 400) {
        throw error;
      }
      return false;
    }
  };

  const processProductDetails = async (productDetails, partNumber) => {
    const canonicalPartNumber =
      productDetails.partDetails?.partNumber || productDetails.partNumber || partNumber;

    const hasExpiredWarranty = productDetails.hasExpiredWarranty || false;

    const normalizedCanonicalPartNumber = String(canonicalPartNumber || "")
      .trim()
      .toUpperCase();
    // Compare against the requested partNumber argument; formValues.partNumber may be stale
    // if the state update has not yet re-rendered when called from draft hydration.
    const normalizedRequestedPartNumber = String(partNumber || "")
      .trim()
      .toUpperCase();

    const shouldPreserveEvaluatedDateReceived =
      hasExpiredWarranty &&
      normalizedCanonicalPartNumber.length > 0 &&
      normalizedCanonicalPartNumber === normalizedRequestedPartNumber &&
      Boolean(formValues.dateReceived) &&
      formValues.dateReceived === formValues.lastConfirmedDateReceived &&
      Boolean(formValues.dateReceivedApiCompleted);

    let expiredWarrantyMeta = {
      hasExpiredWarranty: false,
      expiredWarrantyEndDate: "",
      formattedExpiryDate: "",
      dateReceived: "",
      lastConfirmedDateReceived: "",
      dateReceivedValidationStatus: "",
      dateReceivedValidationMessage: "",
      dateReceivedApiCompleted: false,
      warrantyEvaluated: false,
    };

    if (hasExpiredWarranty && productDetails.warranties?.length > 0) {
      const expiredWarranty = productDetails.warranties[0];
      const warrantyEndDate = expiredWarranty.warrantyEndDate || "";
      expiredWarrantyMeta = {
        hasExpiredWarranty: true,
        expiredWarrantyEndDate: warrantyEndDate,
        formattedExpiryDate: formatWarrantyExpiryDate(warrantyEndDate),
        dateReceived: shouldPreserveEvaluatedDateReceived ? formValues.dateReceived : "",
        lastConfirmedDateReceived: shouldPreserveEvaluatedDateReceived
          ? formValues.lastConfirmedDateReceived
          : "",
        dateReceivedValidationStatus: shouldPreserveEvaluatedDateReceived
          ? formValues.dateReceivedValidationStatus
          : "",
        dateReceivedValidationMessage: shouldPreserveEvaluatedDateReceived
          ? formValues.dateReceivedValidationMessage
          : "",
        dateReceivedApiCompleted: shouldPreserveEvaluatedDateReceived
          ? formValues.dateReceivedApiCompleted
          : false,
        warrantyEvaluated: shouldPreserveEvaluatedDateReceived
          ? formValues.warrantyEvaluated
          : false,
      };
    }

    const updatedFormValues = {
      ...formValues,
      ...productDetails,
      partNumber: canonicalPartNumber,
      ...expiredWarrantyMeta,
    };
    const gridFormattedData = mapProductDataToGridFormat(updatedFormValues);
    const combinedFormValues = {
      ...updatedFormValues,
      ...gridFormattedData,
    };

    const allowedCreation = combinedFormValues.isEligibleForCaseCreation || false;
    const status = combinedFormValues.serialNumberStatus || "in an invalid state";

    if (!allowedCreation) {
      setShowDetailsAndWarranty(false);
      setBlockedProductModal({
        open: true,
        status: status,
      });
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
      return false;
    }

    // Functional update protects Date Received evaluation that completed while
    // this product-details fetch was in-flight, and preserves a previously
    // entered sales order when Product Details returns an empty value.
    setFormValues((prev) => {
      const nextValues = { ...combinedFormValues };

      const canonicalSerial = getProductDetailsSerialOverride(combinedFormValues);
      if (canonicalSerial !== null) {
        nextValues.serialNumber = canonicalSerial;
      }

      // Keep serialized deterministic to avoid transient hide/clear of
      // salesOrderNumber when this callback runs with stale closure values.
      nextValues.serialized =
        String(nextValues.serialNumber || prev.serialNumber || "").trim().length > 0;

      if (!nextValues.salesOrderNumber && prev.salesOrderNumber) {
        nextValues.salesOrderNumber = prev.salesOrderNumber;
        nextValues.salesOrder = prev.salesOrder || prev.salesOrderNumber || "-";
      }

      if (
        hasExpiredWarranty &&
        prev.dateReceivedApiCompleted &&
        !combinedFormValues.dateReceivedApiCompleted
      ) {
        return {
          ...nextValues,
          dateReceived: prev.dateReceived,
          lastConfirmedDateReceived: prev.lastConfirmedDateReceived,
          dateReceivedValidationStatus: prev.dateReceivedValidationStatus,
          dateReceivedValidationMessage: prev.dateReceivedValidationMessage,
          dateReceivedApiCompleted: prev.dateReceivedApiCompleted,
          warrantyEvaluated: prev.warrantyEvaluated,
        };
      }
      return nextValues;
    });
    clearFieldMessage("partNumber");
    setShowDetailsAndWarranty(true);
    return true;
  };

  const getErrorMessage = (err) => {
    const errorMap = new Map([
      [
        ["Authentication required", "Unauthorized access"],
        "Authentication error: Please log in again to continue.",
      ],
      [
        ["Product details not found"],
        "Product not found with the provided Serial Number and Part Number.",
      ],
    ]);

    for (const [keywords, message] of errorMap) {
      if (keywords.some((keyword) => err.message?.includes(keyword))) {
        return message;
      }
    }
    return "Failed to retrieve product details. Please try again.";
  };

  const is404ErrorCheck = (err) => {
    return (
      err.message?.includes("Product details not found") ||
      err.message?.includes("not found") ||
      err.statusCode === 404
    );
  };

  const handlePartNumberError = async (err, partNumber, lookupSerialNumber) => {
    setShowDetailsAndWarranty(false);

    if (err.statusCode === 400 && err.message) {
      const genericValidationError = "One or more validation errors occurred";
      const isGenericError = err.message.includes(genericValidationError);

      // Keep the established frontend copy for generic validation failures
      // (including character-limit cases) instead of surfacing backend detail text.
      if (isGenericError) {
        setFieldError(
          "partNumber",
          "The part number may exceed character limits or no matching record was found."
        );
        return false;
      }

      setFieldError("partNumber", err.message);
      return false;
    }

    const errorMessage = getErrorMessage(err);

    if (is404ErrorCheck(err)) {
      const serialForError =
        lookupSerialNumber !== undefined ? lookupSerialNumber : formValues.serialNumber;
      const hasSerialNumber = Boolean(String(serialForError || "").trim());

      if (!hasSerialNumber) {
        let foundServicePart = false;
        try {
          foundServicePart = await handleServicePartFallback(partNumber, {
            partNumber,
            caseType,
          });
        } catch (fallbackError) {
          if (fallbackError.statusCode === 400 && fallbackError.message) {
            setFieldError("partNumber", fallbackError.message);
            return false;
          }
        }

        if (foundServicePart) {
          clearFieldMessage("partNumber");
          return true;
        }
      }

      setFieldError(
        "partNumber",
        hasSerialNumber
          ? `No part numbers found for "${partNumber}"`
          : `No part numbers or service parts found for "${partNumber}"`
      );
      return false;
    }

    setFieldError("partNumber", errorMessage);
    return false;
  };

  /**
   * Handles dateReceived change in the expired warranty flow.
   * On change: reset downstream sections, re-evaluate warranty via API,
   * then apply the latest (non-stale) response.
   */
  const handleDateReceivedChange = async (dateValue, options = {}) => {
    if (!dateValue) {
      clearFieldMessage("dateReceived");
      setFormValues((prev) => ({
        ...prev,
        dateReceived: "",
        dateReceivedValidationStatus: "",
        dateReceivedValidationMessage: "",
        dateReceivedApiCompleted: false,
        warrantyEvaluated: false,
      }));
      // Empty date keeps downstream sections disabled.
      return;
    }

    const validation = validateDateReceivedInGracePeriod(
      dateValue,
      formValues.expiredWarrantyEndDate
    );

    const nextFormValues = {
      ...formValues,
      dateReceived: dateValue,
      dateReceivedValidationStatus: validation.valid ? "success" : "error",
      dateReceivedValidationMessage: validation.message,
      dateReceivedApiCompleted: false,
      warrantyEvaluated: false,
    };

    setFormValues((prev) => ({
      ...prev,
      ...nextFormValues,
    }));

    if (!validation.valid) {
      return;
    }

    // For draft restore, preserve already saved downstream values.
    if (!options.preserveDownstream) {
      send({
        type: "RESET_DOWNSTREAM_SECTIONS",
        sections: ["problemDescription", "requestor", "expenses"],
      });
      send({
        type: "PRODUCT_INFORMATION_INVALID",
        section: "productInformation",
        data: nextFormValues,
      });
    }

    try {
      setLoadingStates((prev) => ({ ...prev, dateReceived: true }));

      // Fetch updated warranty info for the selected date.
      const response = await getWarrantyDetails(
        nextFormValues.serialNumber,
        nextFormValues.partNumber,
        dateValue
      );

      const warrantyUpdate = mapWarrantyResponseToFormUpdate(
        response?.data,
        nextFormValues,
        dateValue
      );

      // Drop stale responses if the date changed while request was in-flight.
      setFormValues((prev) => {
        if (prev.dateReceived !== dateValue) return prev;
        return { ...prev, ...warrantyUpdate };
      });
    } catch {
      setFormValues((prev) => {
        if (prev.dateReceived !== dateValue) return prev;
        return {
          ...prev,
          lastConfirmedDateReceived: dateValue,
          dateReceivedApiCompleted: true,
          dateReceivedValidationStatus: "error",
          dateReceivedValidationMessage: "Unable to verify warranty status. Please try again.",
          warrantyEvaluated: false,
        };
      });
    } finally {
      setLoadingStates((prev) => ({ ...prev, dateReceived: false }));
    }
  };

  const handlePartNumberBlur = async (e, serialOverride) => {
    const autoSelectedPartNumber = e?.detail?.value;
    const partNumber = autoSelectedPartNumber ? autoSelectedPartNumber : formValues.partNumber;

    if (e?.target && autoSelectedPartNumber) {
      e.target.value = autoSelectedPartNumber;
    }

    const serialNumber = serialOverride !== undefined ? serialOverride : formValues.serialNumber;

    if (!partNumber) {
      setFieldError("partNumber", "Please Select a Valid Part Number");
      setShowDetailsAndWarranty(false);
      return false;
    }

    setFormValues((prev) => ({ ...prev, partNumber: partNumber }));

    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      setLoadingStates((prev) => ({ ...prev, partNumber: true }));

      const response = await getProductDetails(
        serialNumber,
        partNumber,
        CASE_TYPES.DEALER_WARRANTY_CLAIM
      );
      if (response && response.data) {
        return await processProductDetails(response.data, partNumber);
      }
      return false;
    } catch (err) {
      return await handlePartNumberError(err, partNumber, serialNumber);
    } finally {
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
    }
  };

  // Create the serial number blur handler with access to the part number handler.
  // A suggestion pick passes the serial explicitly so the lookup does not wait on state.
  const handleSerialNumberBlur = async (serialOverride) => {
    const serialNumber = String(serialOverride ?? formValues.serialNumber ?? "").trim();

    if (!serialNumber) {
      setFieldError("serialNumber", "Please enter a serial number");
      setShowDetailsAndWarranty(false);
      return;
    }

    try {
      clearFieldMessage("serialNumber");
      clearSerialSuggestions();
      setSerialCommitted(true);
      setSerialSearchCounter((prev) => prev + 1);
      setLoadingStates((prev) => ({ ...prev, serialNumber: true }));
      setPartNumberOptions([]);
      setFormValues((prev) => ({
        ...prev,
        serialNumber,
        partNumber: "",
      }));

      const options = await getPartNumbers(serialNumber);
      if (!options || options.length === 0) {
        setFieldError(
          "serialNumber",
          `No part numbers or service parts found for "${serialNumber}"`
        );
        setDisabledFields((prev) => ({
          ...prev,
          partNumber: true,
        }));
        setShowDetailsAndWarranty(false);
        return;
      }

      setPartNumberOptions(options || []);
      clearFieldMessage("serialNumber");
      setDisabledFields((prev) => ({
        ...prev,
        partNumber: false,
      }));

      const autoSelectedValue = options.length === 1 ? options[0].value : undefined;

      if (autoSelectedValue) {
        setFormValues((prev) => ({
          ...prev,
          serialNumber,
          partNumber: autoSelectedValue,
        }));

        setTimeout(() => {
          handlePartNumberBlur({ detail: { value: autoSelectedValue } }, serialNumber);
        }, 100);
      }
    } catch (err) {
      setSerialCommitted(false);
      setPartNumberOptions([]);
      setShowDetailsAndWarranty(false);

      const errorMessage =
        err.message.includes("Authentication required") ||
        err.message.includes("Unauthorized access")
          ? "Authentication error: Please log in again to continue."
          : `Failed to retrieve part numbers`;

      setFormValues((prev) => ({ ...prev, partNumber: "" }));
      setFieldError("serialNumber", errorMessage);
    } finally {
      setLoadingStates((prev) => ({ ...prev, serialNumber: false }));
    }
  };

  // Helper function to reset field value to its default type
  const resetFieldValue = (currentValue) => {
    if (typeof currentValue === "string") return "";
    if (typeof currentValue === "number") return 0;
    if (typeof currentValue === "boolean") return false;
    if (Array.isArray(currentValue)) return [];
    if (typeof currentValue === "object" && currentValue !== null) return {};
    return "";
  };

  // Handle part number field changes
  const handlePartNumberChange = (value) => {
    setShowDetailsAndWarranty(false);
    clearFieldMessage("dateReceived");

    setFormValues((prev) => ({
      ...prev,
      partNumber: value,
      businessArea: "",
      productName: "",
      productDescription: "",
      contractType: "",
      planType: "",
      policyType: "",
      registrationStatus: "",
      hasExpiredWarranty: false,
      expiredWarrantyEndDate: "",
      formattedExpiryDate: "",
      dateReceived: "",
      lastConfirmedDateReceived: "",
      dateReceivedValidationStatus: "",
      dateReceivedValidationMessage: "",
      dateReceivedApiCompleted: false,
      warrantyEvaluated: false,
    }));

    send({
      type: "RESET_FLOW",
      section: "productInformation",
      data: formValues,
    });
  };

  // Handle serial number field changes
  const handleSerialNumberChange = (name, value) => {
    setShowDetailsAndWarranty(false);
    clearFieldMessage("dateReceived");

    setFormValues((prev) => {
      const newValues = { ...prev };
      for (const key in newValues) {
        if (key !== name) {
          newValues[key] = resetFieldValue(newValues[key]);
        }
      }
      newValues[name] = value;
      return newValues;
    });

    setDisabledFields((prev) => ({
      ...prev,
      partNumber: true,
    }));
    setPartNumberOptions([]);
    setSerialCommitted(false);

    send({
      type: "RESET_FLOW",
      section: "productInformation",
      data: formValues,
    });

    if (value.trim().length > 0) {
      clearFieldMessage("partNumber");
    }
  };

  // Create the input change handler
  const handleInputChange = (event) => {
    const name = event?.target?.name;
    const value = readAutocompleteTypedValue(event);

    if (name === "partNumber" && isSerialSelectionEcho(partEnterLockRef, value)) {
      return;
    }
    if (
      name === "serialNumber" &&
      !beginSerialTypeaheadEdit(serialTypeahead, value, {
        setFieldInfo,
        fieldId: "serialNumber",
      })
    ) {
      return;
    }

    clearSerialSelectionEcho(partEnterLockRef);
    if (name !== "serialNumber") {
      clearSerialSelectionEcho(serialTypeahead?.enterLockRef);
    }

    setFormValues((prevValues) => ({
      ...prevValues,
      [name]: value,
    }));

    if (name === "serialNumber") {
      clearSerialMessageWhenEmpty(clearFieldMessage, name, value);
    } else {
      clearFieldMessage(name);
    }

    if (name === "partNumber") {
      handlePartNumberChange(value);
    } else if (name === "serialNumber") {
      handleSerialNumberChange(name, value);
    }
  };

  const handleAutocompleteInput = (fieldName) => (event) => {
    handleInputChange({
      target: {
        name: fieldName,
        value: readAutocompleteTypedValue(event),
      },
    });
  };

  const handlePartItemSelect = (event) => {
    if (partEnterLockRef) {
      partEnterLockRef.current = true;
    }
    const partNumber =
      event?.detail?.inputValue || event?.detail?.partNumber || event?.detail?.value || "";
    if (partEnterLockRef) {
      partEnterLockRef.ignoreValue = partNumber;
    }
    if (serialCommitted) {
      handlePartNumberBlur(event);
      return;
    }
    handlePartNumberBlur({ detail: { value: partNumber } });
  };

  const handlePartEnter = () => {
    setTimeout(() => {
      if (partEnterLockRef?.current) {
        partEnterLockRef.current = false;
        return;
      }
      if (serialCommitted) return;
      handlePartNumberBlur();
    }, 0);
  };

  // Configure the fields with handlers and dynamic data
  // Note: Matrix behaviors already applied in component
  const configuredFields = updateFieldsById(fieldsWithBehaviors, {
    serialNumber: (field) => {
      attachSerialTypeahead(field, serialTypeahead, {
        lookupLoading: loadingStates.serialNumber,
        commit: handleSerialNumberBlur,
        onValueChange: (value) => handleInputChange({ target: { name: "serialNumber", value } }),
      });
    },
    partNumber: (field) => {
      field.items = serialCommitted ? partNumberOptions : [];
      field.showSpinner = false;
      field.noResults = undefined;
      field["debounce-ms"] = 0;
      field.autoOpen =
        serialCommitted &&
        partNumberOptions.length > 1 &&
        !partNumberMatchesOption(partNumberOptions, formValues.partNumber)
          ? true
          : false;
      field.shouldCloseMenu = showDetailsAndWarranty || !serialCommitted;
      field.onInput = handleInputChange;
      field.onInputChange = handleAutocompleteInput("partNumber");
      field.onItemSelect = handlePartItemSelect;
      field.onEnterClick = handlePartEnter;
      field.iconForSearch = disabledFields.partNumber ? false : true;
      field.isLoading = loadingStates.partNumber;
    },
    salesOrderNumber: (field) => {
      field.onInput = handleInputChange;
    },
    dateReceived: (field) => {
      const isCompleteDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

      // Show status icon only after warranty API evaluation completes.
      field.statusIconName = undefined;
      field.statusIconClassName = undefined;
      if (formValues.dateReceivedApiCompleted) {
        if (formValues.dateReceivedValidationStatus === "success") {
          field.statusIconName = "check_circle";
          field.statusIconClassName = "form-section-date-status-icon-success";
        } else if (formValues.dateReceivedValidationStatus === "error") {
          field.statusIconName = "alert";
          field.statusIconClassName = "form-section-date-status-icon-error";
        }
      }

      const handleDateInput = (event) => {
        const value = event?.target?.value || event?.detail?.target?.value || "";

        // Ignore noisy empty events emitted when the date modal is opened.
        // Real clears are handled on blur using the final field value.
        if (value === "" && formValues.dateReceived && formValues.dateReceivedApiCompleted) {
          return;
        }

        setFormValues((prev) => {
          if (prev.dateReceived === value) return prev;

          return {
            ...prev,
            dateReceived: value,
          };
        });
      };

      const handleDateBlur = (event) => {
        const valueFromEvent = (event?.target?.value || event?.detail?.target?.value || "").trim();
        const valueFromState = (formValues.dateReceived || "").trim();
        const value = isCompleteDate(valueFromEvent)
          ? valueFromEvent
          : isCompleteDate(valueFromState)
            ? valueFromState
            : "";

        if (!value) {
          handleDateReceivedChange("");
          return;
        }

        const previousDate = (formValues.lastConfirmedDateReceived || "").trim();

        // Ignore blur when value is already confirmed.
        if (value === previousDate && formValues.dateReceivedApiCompleted) {
          return;
        }

        // Confirm before changing an already-confirmed date.
        if (previousDate && value !== previousDate && formValues.dateReceivedApiCompleted) {
          setDateReceivedUpdateModal?.({
            open: true,
            pendingDate: value,
            previousDate,
            onCancel: () => {
              setFormValues((prev) => ({
                ...prev,
                dateReceived: previousDate,
                dateReceivedApiCompleted: true,
              }));
            },
            onConfirm: () => {
              handleDateReceivedChange(value);
            },
          });
          return;
        }

        handleDateReceivedChange(value);
      };

      field.onInput = handleDateInput;
      field.onInputChange = handleDateInput;
      field.onBlur = handleDateBlur;
      field.max = new Date().toISOString().split("T")[0];
      field.isLoading = loadingStates.dateReceived;
    },
  });

  return {
    // Return all handlers in case they're needed elsewhere
    handlers: {
      handleInputChange,
      handleSerialNumberBlur,
      handlePartNumberBlur,
      handleServicePartFallback,
      handleDateReceivedChange,
    },
    // Return the configured fields ready to use
    fields: configuredFields,
  };
};
