import {
  getProductDetails,
  getWarrantyDetails,
} from "../../../../services/ProductManagementServices/productService";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { mapWarrantyResponseToFormUpdate } from "../../../../services/DataMappers/warrantyResponseMapper";
import { CASE_TYPES, isRmaDefectivePartCaseType } from "../../../../enums/caseTypes";
import {
  mapProductDataToGridFormat,
  mapServicePartDataToGridFormat,
  partNumberMatchesOption,
  getProductDetailsSerialOverride,
  formatWarrantyExpiryDate,
  validateDateReceivedInGracePeriod,
  checkServicePartFallback,
} from "../../../ticketsegments/ProductInformation/utils/ProductInformationUtils";
import {
  attachSerialTypeahead,
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  readAutocompleteTypedValue,
} from "../../../ticketsegments/shared/productLookup/serialTypeaheadField";

// RMA-only helpers. Product Details v2 returns a `caseTypes` list. A Defective
// Product intake (Repair/Replacement), Misshipment, Upgrade, or Sales Return
// makes the product eligible for the RMA flow; anything else must go through Warranty Claim.
const SUPPORTED_RMA_INTAKE_TYPES = new Set([
  CASE_TYPES.RMA_REPAIR,
  CASE_TYPES.RMA_REPLACEMENT,
  CASE_TYPES.RMA_UPGRADE,
  CASE_TYPES.RMA_MISSHIPMENT,
  CASE_TYPES.RMA_SALES_RETURN,
]);

/**
 * Finds the Repair/Replacement (Defective Product) option in a Product Details
 * v2 `caseTypes` list. Product Details never returns both at the same time.
 *
 * @param {Array} caseTypes - Product Details v2 caseTypes list
 * @returns {Object|undefined} The matching Repair/Replacement entry, if any
 */
const findRmaRepairReplaceOption = (caseTypes = []) =>
  caseTypes.find((entry) => isRmaDefectivePartCaseType(entry?.caseType));

const findRmaUpgradeOption = (caseTypes = []) =>
  caseTypes.find((entry) => entry?.caseType === CASE_TYPES.RMA_UPGRADE);

const isPolicyTechAssurance = (policyType = "") =>
  String(policyType).trim().toLowerCase().includes("tech assurance");

/**
 * Parses a date string (ISO or YYYY-MM-DD) into a Date at UTC midnight.
 * @param {string} dateStr - Date string
 * @returns {Date} Date object at UTC midnight
 */
const parseToUTCDate = (dateStr) => {
  const datePart = String(dateStr).split("T")[0];
  const [year, month, day] = datePart.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/**
 * Active Tech Assurance coverage gates the Tech Upgrade request-type option.
 * @param {Object} warranty - Warranty entry from Product Details
 * @returns {boolean}
 */
const isActiveTechAssuranceWarranty = (warranty = {}) => {
  if (!isPolicyTechAssurance(warranty?.policyType)) return false;

  const status = String(warranty?.status || warranty?.policyStatus || "")
    .trim()
    .toLowerCase();
  if (status && status !== "active") return false;

  if (!warranty?.warrantyStartDate || !warranty?.warrantyEndDate) {
    return false;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const startDate = parseToUTCDate(warranty.warrantyStartDate);
  const endDate = parseToUTCDate(warranty.warrantyEndDate);

  return today >= startDate && today <= endDate;
};

/**
 * Determines whether any Product Details v2 `caseTypes` entry maps to a
 * supported RMA intake type (Repair, Replacement, Misshipment, Upgrade, or Sales Return).
 *
 * @param {Array} caseTypes - Product Details v2 caseTypes list
 * @returns {boolean} True when at least one supported intake type is present
 */
const hasSupportedRmaIntakeType = (caseTypes = []) =>
  caseTypes.some(
    (entry) =>
      SUPPORTED_RMA_INTAKE_TYPES.has(entry?.caseType) || entry?.caseType === "RMA Mis-Shipment"
  );

/**
 * Creates the RMA product information form configuration with all handlers and
 * state management. Mirrors the warranty `useProductInformationForm` but keeps
 * only RMA behavior (Product Details v2 lookup, resolvedCaseType/requestReasons,
 * RMA-targeted downstream resets).
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useRmaProductInformationForm = (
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
    serialized,
    showDetailsAndWarranty,
    caseType,
    serialTypeahead = {
      items: [],
      status: "idle",
      searchSuggestions: () => {},
      enterLockRef: { current: false },
    },
  } = componentState;

  // RMA always looks up Product Details with the real RMA case type, which
  // routes the request to the v2 endpoint (workflowType=rma).
  const productLookupCaseType = caseType;

  const {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setShowDetailsAndWarranty,
    setBlockedProductModal,
    setDateReceivedUpdateModal,
    setSerialSearchCounter,
  } = stateSetters;

  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers || {};

  /**
   * Handles service part fallback logic - attempts to find service part
   * and updates form state if a supported RMA intake type is available.
   *
   * @param {string} searchValue - Part number or serial number to search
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

        const repairReplaceOption = findRmaRepairReplaceOption(servicePartData.caseTypes);

        if (!hasSupportedRmaIntakeType(servicePartData.caseTypes)) {
          setShowDetailsAndWarranty(false);
          setBlockedProductModal({
            open: true,
            status: "a service part",
            message: "Service parts must be submitted via Warranty Claim.",
          });
          return false;
        }

        // Picker owns classification — do not seed resolvedCaseType from service-part
        // Repair/Replace so Request stays empty until the user selects.
        combinedFormValues.availableCaseTypes = servicePartData.caseTypes || [];
        combinedFormValues.resolvedCaseType = "";
        combinedFormValues.resolvedRequestReasons = repairReplaceOption?.requestReasons || [];
        combinedFormValues.partServiceType = servicePartData.serviceType ?? null;
        combinedFormValues.isSerialized = Boolean(
          (formValues.serialNumber || combinedFormValues.serialNumber || "").trim()
        );
        combinedFormValues.serialized = combinedFormValues.isSerialized;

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

    const availableCaseTypes = productDetails.caseTypes || [];

    if (!hasSupportedRmaIntakeType(availableCaseTypes)) {
      setShowDetailsAndWarranty(false);
      setBlockedProductModal({
        open: true,
        status: "a service part",
        message: "Service parts must be submitted via Warranty Claim.",
      });
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
      return false;
    }

    const repairReplaceOption = findRmaRepairReplaceOption(availableCaseTypes);
    const upgradeOption = findRmaUpgradeOption(availableCaseTypes);
    const activeTechAssurance = (productDetails.warranties || []).find(
      isActiveTechAssuranceWarranty
    );
    // The Case Type picker owns the final selection, so `resolvedCaseType`
    // stays empty until the user chooses (Repair/Replacement/Misshipment/Upgrade/Sales Return).
    combinedFormValues.availableCaseTypes = availableCaseTypes;
    combinedFormValues.resolvedCaseType = "";
    combinedFormValues.resolvedRequestReasons = repairReplaceOption?.requestReasons || [];
    combinedFormValues.partServiceType = productDetails.partDetails?.serviceType ?? null;
    combinedFormValues.isSerialized = Boolean(
      (formValues.serialNumber || combinedFormValues.serialNumber || "").trim()
    );
    combinedFormValues.registrationStatus = productDetails.registrationStatus ?? null;
    combinedFormValues.shipDate = productDetails.shipDate ?? null;
    combinedFormValues.warranties = productDetails.warranties || [];
    combinedFormValues.problemTypeOptions = [];
    // RmaCaseType shows Tech Upgrade only when Product Details offers it AND
    // an active Tech Assurance warranty is present on the product.
    combinedFormValues.hasActiveTechAssurance = Boolean(activeTechAssurance);
    combinedFormValues.techAssuranceEligible = Boolean(activeTechAssurance);
    combinedFormValues.upgradeCaseTypeAvailable =
      Boolean(upgradeOption) && Boolean(activeTechAssurance);

    // Functional update protects Date Received evaluation that completed while
    // this product-details fetch was in-flight, and preserves serialized state /
    // an existing sales order when Product Details returns them empty.
    setFormValues((prev) => {
      const nextValues = { ...combinedFormValues };

      const canonicalSerial = getProductDetailsSerialOverride(combinedFormValues);
      if (canonicalSerial !== null) {
        nextValues.serialNumber = canonicalSerial;
      }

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

  const handlePartNumberError = async (err, partNumber) => {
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
      const hasSerialNumber = Boolean(formValues.serialNumber?.trim());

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
   * On change: reset downstream RMA sections, re-evaluate warranty via API,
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
        sections: ["rmaCaseType", "rmaProblem", "rmaRequestor"],
      });
      send({
        type: "RMA_PRODUCT_INFORMATION_INVALID",
        section: "rmaProductInformation",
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

      const response = await getProductDetails(serialNumber, partNumber, productLookupCaseType);
      if (response && response.data) {
        return await processProductDetails(response.data, partNumber);
      }
      return false;
    } catch (err) {
      return await handlePartNumberError(err, partNumber);
    } finally {
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
    }
  };

  // Create the serial number blur handler with access to the part number handler
  const handleSerialNumberBlur = async (serialOverride) => {
    const serialNumber = String(serialOverride ?? formValues.serialNumber ?? "").trim();
    serialTypeahead.clearSuggestions?.();

    if (!serialNumber) {
      setFieldError("serialNumber", "Please enter a serial number");
      setShowDetailsAndWarranty(false);
      return;
    }

    try {
      clearFieldMessage("serialNumber");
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

      if (options && options.length === 1) {
        const autoSelectedValue = options[0].value;
        setFormValues((prev) => ({
          ...prev,
          partNumber: autoSelectedValue,
        }));

        setTimeout(() => {
          handlePartNumberBlur({ detail: { value: autoSelectedValue } }, serialNumber);
        }, 100);
      }
    } catch (err) {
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
      section: "rmaProductInformation",
      data: formValues,
    });

    if (!serialized && value.trim().length > 0) {
      setFieldInfo("partNumber", "Press 'Enter' to Search for Part Numbers");
    }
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

    send({
      type: "RESET_FLOW",
      section: "rmaProductInformation",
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

    if (
      name === "serialNumber" &&
      !beginSerialTypeaheadEdit(serialTypeahead, value, {
        setFieldInfo,
        fieldId: "serialNumber",
      })
    ) {
      return;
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
      field.items = partNumberOptions;
      field.autoOpen =
        partNumberOptions.length > 1 &&
        !partNumberMatchesOption(partNumberOptions, formValues.partNumber)
          ? true
          : false;
      field.shouldCloseMenu = showDetailsAndWarranty || !serialized;
      field.onInput = handleInputChange;
      field.onItemSelect = serialized ? handlePartNumberBlur : null;
      field.onEnterClick = !serialized ? handlePartNumberBlur : null;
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
