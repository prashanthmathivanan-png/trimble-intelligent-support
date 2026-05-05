import {
  getProductDetails,
  getServicePartDetails,
} from "../../../../services/WarrantyClaimServices/ProductService/productService";
import { getPartNumbers } from "../../../../services/WarrantyClaimServices/SerialToPartService/serialToPartService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { REQUEST_REASONS } from "../../../../enums/requestReasons";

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
    partNumber: data.partNumber || "-",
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
 * @returns {Promise<Object|null>} - Service part data or null if not found
 */
export const checkServicePartFallback = async (searchValue) => {
  if (!searchValue) {
    return null;
  }

  try {
    const response = await getServicePartDetails(searchValue);

    if (response && response.data) {
      const servicePartData = response.data;

      return {
        partNumber: servicePartData.servicePartNumber || "",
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
            partReturn: servicePartData.partReturn === "false" ? "N" : "Y",
            partType: servicePartData.partType || "",
          },
        ],
        serviceType: servicePartData.serviceType || "",
        accessory: servicePartData.accessory || "",
        isMultiPack: servicePartData.isMultiPack || false,
        multiPackQuantity: servicePartData.multiPackQuantity || 0,
        isNewDefectiveServicePart: true,
        requestReasons: [REQUEST_REASONS.NEW_DEFECTIVE_SERVICE_PART],
      };
    }

    return null;
  } catch (error) {
    console.error("Error checking service part fallback:", error);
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
  validationHelpers,
) => {
  const {
    formValues,
    partNumberOptions,
    disabledFields,
    loadingStates,
    serialized,
    showDetailsAndWarranty,
  } = componentState;

  const {
    setFormValues,
    setPartNumberOptions,
    setDisabledFields,
    setLoadingStates,
    setShowDetailsAndWarranty,
    setBlockedProductModal,
  } = stateSetters;

  const {
    setFieldError,
    setFieldInfo,
    setFieldSuccess,
    setFieldWarning,
    clearFieldError,
    clearFieldMessage,
  } = validationHelpers || {};

  /**
   * Handles service part fallback logic - attempts to find service part
   * and updates form state if found
   *
   * @param {string} searchValue - Part number or serial number to search
   * @param {string} fieldName - Field name for displaying messages
   * @param {Object} additionalFormValues - Additional form values to merge
   * @returns {Promise<boolean>} - Returns true if service part was found and processed
   */
  const handleServicePartFallback = async (
    searchValue,
    additionalFormValues = {},
  ) => {
    try {
      const servicePartData = await checkServicePartFallback(searchValue);

      if (servicePartData) {
        const modFormValues = { ...formValues, ...additionalFormValues };
        const updatedFormValues = { ...modFormValues, ...servicePartData };
        const gridFormattedData =
          mapServicePartDataToGridFormat(updatedFormValues);

        const combinedFormValues = {
          ...updatedFormValues,
          ...gridFormattedData,
        };

        setFormValues(combinedFormValues);
        setShowDetailsAndWarranty(true);
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error checking service part fallback:", error);
      return false;
    }
  };

  const handlePartNumberBlur = async (e) => {
    const autoSelectedPartNumber = e?.detail?.value;
    const partNumber = autoSelectedPartNumber
      ? autoSelectedPartNumber
      : formValues.partNumber;

    if (e?.target && autoSelectedPartNumber) {
      e.target.value = autoSelectedPartNumber;
    }

    const { serialNumber } = formValues;

    if (!partNumber) {
      setFieldError("partNumber", "Please Select a Valid Part Number");
      setShowDetailsAndWarranty(false);
      return;
    }

    setFormValues((prev) => ({ ...prev, partNumber: partNumber }));

    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      setLoadingStates((prev) => ({ ...prev, partNumber: true }));

      const response = await getProductDetails(
        serialNumber,
        partNumber,
        "warranty",
      );
      if (response && response.data) {
        const productDetails = response.data;
        const modFormValues = { ...formValues, partNumber: partNumber };
        const updatedFormValues = { ...modFormValues, ...productDetails };
        const gridFormattedData = mapProductDataToGridFormat(updatedFormValues);
        const combinedFormValues = {
          ...updatedFormValues,
          ...gridFormattedData,
        };

        const allowedCreation =
          combinedFormValues.isEligibleForCaseCreation || false;
        const status =
          combinedFormValues.serialNumberStatus || "in an invalid state";
        if (!allowedCreation) {
          setShowDetailsAndWarranty(false);
          setBlockedProductModal({
            open: true,
            status: status,
          });
          setLoadingStates((prev) => ({ ...prev, partNumber: false }));
          return;
        }

        setFormValues(combinedFormValues);
        clearFieldMessage("partNumber");
        setShowDetailsAndWarranty(true); // Show details and warranty sections
        // setFieldSuccess("partNumber", "Product details loaded successfully");
      }
    } catch (err) {
      console.error("Error fetching product details:", err);
      setShowDetailsAndWarranty(false);

      if (err.statusCode === 400 && err.message) {
        setFieldError("partNumber", err.message);
        return;
      }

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

      let errorMessage =
        "Failed to retrieve product details. Please try again.";
      for (const [keywords, message] of errorMap) {
        if (keywords.some((keyword) => err.message?.includes(keyword))) {
          errorMessage = message;
          break;
        }
      }

      const is404Error =
        err.message?.includes("Product details not found") ||
        err.message?.includes("not found") ||
        err.statusCode === 404;

      if (is404Error) {
        const foundServicePart = await handleServicePartFallback(partNumber, {
          partNumber,
        });

        if (foundServicePart) {
          clearFieldMessage("partNumber");
          return;
        }

        setFieldError(
          "partNumber",
          `No part numbers or service parts found for "${partNumber}"`,
        );
        return;
      }

      setFieldError("partNumber", errorMessage);
    } finally {
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
    }
  };

  // Create the serial number blur handler with access to the part number handler
  const handleSerialNumberBlur = async () => {
    const serialNumber = formValues.serialNumber?.trim();

    if (!serialNumber) {
      setFieldError("serialNumber", "Please enter a serial number");
      setShowDetailsAndWarranty(false);
      return;
    }

    try {
      clearFieldMessage("serialNumber");
      setLoadingStates((prev) => ({ ...prev, serialNumber: true }));
      setPartNumberOptions([]);
      setFormValues((prev) => ({
        ...prev,
        partNumber: "",
      }));

      const options = await getPartNumbers(serialNumber);
      if (!options || options.length === 0) {
        setFieldError(
          "serialNumber",
          `No part numbers or service parts found for "${serialNumber}"`,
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
      // setFieldSuccess(
      //   "serialNumber",
      //   `Found ${options.length} part number${options.length > 1 ? "s" : ""}`,
      // );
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
          handlePartNumberBlur({ detail: { value: autoSelectedValue } });
        }, 100);
      }
    } catch (err) {
      console.error("Error fetching part numbers:", err);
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

  // Create the input change handler
  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prevValues) => ({
      ...prevValues,
      [name]: value,
    }));

    clearFieldMessage(name);

    if (name === "partNumber") {
      setShowDetailsAndWarranty(false); // Hide sections when part number changes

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
      }));

      send({
        type: "RESET_FLOW",
        section: "productInformation",
        data: formValues,
      });

      if (!serialized && value.trim().length > 0) {
        setFieldInfo("partNumber", "Press 'Enter' to Search for Part Numbers");
      }
    }

    if (name === "serialNumber") {
      setShowDetailsAndWarranty(false); // Hide sections when serial number changes

      setFormValues((prev) => {
        const newValues = { ...prev };
        for (const key in newValues) {
          if (key !== name) {
            const currentValue = newValues[key];
            newValues[key] =
              typeof currentValue === "string"
                ? ""
                : typeof currentValue === "number"
                  ? 0
                  : typeof currentValue === "boolean"
                    ? false
                    : Array.isArray(currentValue)
                      ? []
                      : typeof currentValue === "object" &&
                          currentValue !== null
                        ? {}
                        : "";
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
        section: "productInformation",
        data: formValues,
      });

      if (value.trim().length > 0) {
        setFieldInfo(
          "serialNumber",
          "Press 'Enter' to Search for Part Numbers",
        );
        clearFieldMessage("partNumber");
      }
    }
  };

  // Configure the fields with handlers and dynamic data
  // Note: Matrix behaviors already applied in component
  const configuredFields = updateFieldsById(fieldsWithBehaviors, {
    serialNumber: (field) => {
      field.onInput = handleInputChange;
      field.onEnterClick = handleSerialNumberBlur;
      field.isLoading = loadingStates.serialNumber;
    },
    partNumber: (field) => {
      field.items = partNumberOptions;
      field.autoOpen =
        partNumberOptions.length > 1 &&
        !partNumberOptions.some(
          (option) => option.value === formValues.partNumber,
        )
          ? true
          : false;
      field.shouldCloseMenu = showDetailsAndWarranty || !serialized;
      field.onInput = handleInputChange;
      field.onItemSelect = serialized ? handlePartNumberBlur : null;
      field.onEnterClick = !serialized ? handlePartNumberBlur : null;
      field.iconForSearch = disabledFields.partNumber ? false : true;
      // field.disabled = disabledFields.partNumber;
      field.isLoading = loadingStates.partNumber;
    },
    salesOrderNumber: (field) => {
      field.onInput = handleInputChange;
    },
  });

  return {
    // Return all handlers in case they're needed elsewhere
    handlers: {
      handleInputChange,
      handleSerialNumberBlur,
      handlePartNumberBlur,
      handleServicePartFallback,
    },
    // Return the configured fields ready to use
    fields: configuredFields,
  };
};
