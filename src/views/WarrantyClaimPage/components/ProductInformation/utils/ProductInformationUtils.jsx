import { getProductDetails } from "../../../../../services/WarrantyClaimServices/ProductService/productService";
import { getPartNumbers } from "../../../../../services/WarrantyClaimServices/SerialToPartService/serialToPartService";
import { getAtlasCases } from "../../../../../services/WarrantyClaimServices/ProductService/atlasService";

/**
 * Maps fields from the nested API response to the flat structure expected by the grid
 * Handles both direct mappings and nested properties
 *
 * @param {Object} data - The data object with potentially nested properties
 * @returns {Object} - A flat object structure that matches the grid field IDs
 */
export const mapProductDataToGridFormat = (data) => {
  if (!data) return {};

  return {
    // Direct mappings
    serialNumber: data.serialNumber || "",
    partNumber: data.partNumber || "",
    salesOrder: data.salesOrderNumber || "",
    serialNumberStatus: data.serialNumberStatus || "",

    // Nested properties in partDetails
    businessArea: data.partDetails?.businessArea || "",
    productName: data.partDetails?.partName || "",
    productDescription: data.partDetails?.partDescription || "",

    // Nested properties in warrantyInfo
    contractType: data.warrantyInfo?.contractType || "",
    planType: data.warrantyInfo?.planType || "",
    policyType: data.warrantyInfo?.policyType || "",
    registrationStatus: data.warrantyInfo?.registrationStatus || "",

    // Other fields not in the provided data structure
    atlasCase: data.atlasCase || "",
    dateReceived: data.dateReceived || "",
    dateRepaired: data.dateRepaired || "",
    dateReturned: data.dateReturned || "",
  };
};

/**
 * A utility function to update fields by ID
 * This allows for more precise updates and easier maintenance
 *
 * @param {Array} fields - The static field definitions
 * @param {Object} fieldUpdates - Object with field IDs as keys and update functions as values
 * @returns {Array} - Grid fields with applied updates
 */
export const updateFieldsById = (fields, fieldUpdates) => {
  // Create a deep copy of the fields array
  const updatedFields = JSON.parse(JSON.stringify(fields));

  // Apply updates to each field based on ID
  Object.entries(fieldUpdates).forEach(([fieldId, updateFn]) => {
    const fieldToUpdate = updatedFields.find((field) => field.id === fieldId);
    if (fieldToUpdate && typeof updateFn === "function") {
      // Apply the update function to the field
      updateFn(fieldToUpdate);
    }
  });

  return updatedFields;
};

/**
 * Creates a complete product information form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useProductInformationForm = (
  componentState,
  stateSetters,
  send,
  staticFields,
  validationHelpers,
) => {
  const {
    formValues,
    partNumberOptions,
    atlasCaseOptions,
    disabledFields,
    loadingStates,
  } = componentState;

  const {
    setFormValues,
    setError,
    setPartNumberOptions,
    setAtlasCaseOptions,
    setDisabledFields,
    setLoadingStates,
  } = stateSetters;

  const {
    setFieldValid,
    setFieldInvalid,
    resetValidation,
    setFieldError,
    setFieldInfo,
    setFieldSuccess,
    setFieldWarning,
    clearFieldError,
    clearFieldMessage,
  } = validationHelpers || {};

  const handlePartNumberBlur = async (e) => {
    const autoSelectedPartNumber = e?.detail?.value;
    const partNumber = autoSelectedPartNumber
      ? autoSelectedPartNumber
      : formValues.partNumber;

    if (e?.target && autoSelectedPartNumber) {
      e.target.value = autoSelectedPartNumber;
    }

    const { serialNumber } = formValues;

    if (!partNumber || !serialNumber) {
      setFieldInvalid("partNumber");
      setDisabledFields((prev) => ({ ...prev, atlasCaseNumber: true }));
      setFieldError("partNumber", "Please Select a Valid Part Number");
      return;
    }

    setFormValues((prev) => ({ ...prev, partNumber: partNumber }));

    const today = new Date();
    const oneYearAgo = new Date(today);
    oneYearAgo.setFullYear(today.getFullYear() - 1);
    const dateFrom = oneYearAgo.toISOString().split("T")[0]; // Format: YYYY-MM-DD
    const dateTo = today.toISOString().split("T")[0]; // Format: YYYY-MM-DD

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

        try {
          setLoadingStates((prev) => ({ ...prev, atlasCaseNumber: true }));
          const atlasResponse = await getAtlasCases(
            serialNumber,
            partNumber,
            dateFrom,
            dateTo,
          );
          if (
            atlasResponse &&
            atlasResponse.data &&
            atlasResponse.data.length > 0
          ) {
            const atlasOptions = atlasResponse.data.map((item) => ({
              value: item.atlasCaseNumber,
              label: item.atlasCaseNumber,
              visibleInMenu: true,
              focused: false,
              disabled: false,
              checkbox: false,
            }));
            setAtlasCaseOptions(atlasOptions);
            // setFieldSuccess(
            //   "atlasCaseNumber",
            //   `Found ${atlasOptions.length} Atlas Case${atlasOptions.length > 1 ? "s" : ""}`,
            // );
          } else {
            setAtlasCaseOptions([]);
          }
        } catch (atlasErr) {
          console.error("Error fetching Atlas case numbers:", atlasErr);
          setAtlasCaseOptions([]);
          setFieldWarning(
            "atlasCaseNumber",
            "Could not load Atlas Case Numbers",
          );
        } finally {
          setLoadingStates((prev) => ({ ...prev, atlasCaseNumber: false }));
        }

        const combinedFormValues = {
          ...updatedFormValues,
          ...gridFormattedData,
        };

        setDisabledFields((prev) => ({ ...prev, atlasCaseNumber: false }));
        setFormValues(combinedFormValues);
        setFieldValid("partNumber");
        clearFieldMessage("partNumber");
        // setFieldSuccess("partNumber", "Product details loaded successfully");
      }
    } catch (err) {
      console.error("Error fetching product details:", err);
      setLoadingStates((prev) => ({ ...prev, atlasCaseNumber: false }));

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
        if (keywords.some((keyword) => err.message.includes(keyword))) {
          errorMessage = message;
          break;
        }
      }

      setFieldInvalid("partNumber");
      setFieldError("partNumber", errorMessage);
    } finally {
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
    }
  };

  // Create the serial number blur handler with access to the part number handler
  const handleSerialNumberBlur = async () => {
    const serialNumber = formValues.serialNumber?.trim();

    if (!serialNumber) {
      setFieldInvalid("serialNumber");
      setFieldError("serialNumber", "Please enter a serial number");
      return;
    }

    try {
      resetValidation();
      clearFieldMessage("serialNumber");
      setLoadingStates((prev) => ({ ...prev, serialNumber: true }));

      const options = await getPartNumbers(serialNumber);

      // If there are no part numbers for this serial number, show a message
      if (!options || options.length === 0) {
        setFieldInvalid("serialNumber");
        setFieldError(
          "serialNumber",
          `No part numbers found for serial number "${serialNumber}"`,
        );
        setDisabledFields((prev) => ({
          ...prev,
          partNumber: true,
          atlasCaseNumber: true,
        }));
        return;
      }

      setPartNumberOptions(options || []);
      setFieldValid("serialNumber");
      clearFieldMessage("serialNumber");
      // setFieldSuccess(
      //   "serialNumber",
      //   `Found ${options.length} part number${options.length > 1 ? "s" : ""}`,
      // );
      setDisabledFields((prev) => ({
        ...prev,
        partNumber: false,
        atlasCaseNumber: true,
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

      const errorMessage =
        err.message.includes("Authentication required") ||
        err.message.includes("Unauthorized access")
          ? "Authentication error: Please log in again to continue."
          : `Failed to retrieve part numbers`;

      setFormValues((prev) => ({ ...prev, partNumber: "" }));
      resetValidation();
      setFieldInvalid("serialNumber");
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
      setFieldInvalid("partNumber");

      setFormValues((prev) => ({
        ...prev,
        partNumber: value,
        atlasCaseNumber: "",
        dateReceived: "",
        dateRepaired: "",
        dateReturned: "",
        businessArea: "",
        productName: "",
        productDescription: "",
        contractType: "",
        planType: "",
        policyType: "",
        registrationStatus: "",
      }));

      setDisabledFields((prev) => ({
        ...prev,
        atlasCaseNumber: true,
      }));
    }

    if (name === "serialNumber") {
      setFormValues((prev) => {
        const newValues = Object.keys(prev).reduce((acc, key) => {
          acc[key] = key === name ? value : "";
          return acc;
        }, {});
        return newValues;
      });
      setDisabledFields((prev) => ({
        ...prev,
        partNumber: true,
        atlasCaseNumber: true,
      }));
      setPartNumberOptions([]);
      resetValidation();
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
      }
    }
  };

  // Configure the fields with handlers and dynamic data
  const configuredFields = updateFieldsById(staticFields, {
    serialNumber: (field) => {
      field.onInput = handleInputChange;
      field.onEnterClick = handleSerialNumberBlur;
      field.isLoading = loadingStates.serialNumber;
    },
    partNumber: (field) => {
      field.items = partNumberOptions;
      field.autoOpen = partNumberOptions.length > 1 ? true : false;
      field.onInput = handleInputChange;
      field.onItemSelect = handlePartNumberBlur;
      field.iconForSearch = disabledFields.partNumber ? false : true;
      field.disabled = disabledFields.partNumber;
      field.isLoading = loadingStates.partNumber;
    },
    atlasCaseNumber: (field) => {
      field.disabled = disabledFields.atlasCaseNumber;
      field.items = atlasCaseOptions;
      field.autoOpen = atlasCaseOptions.length > 0 ? true : false;
      field.onInput = handleInputChange;
      field.onItemSelect = (e) => {
        const selectedValue = e?.detail?.value;
        if (selectedValue) {
          // Set the autocomplete display value immediately to prevent flicker
          if (e?.target) {
            e.target.value = selectedValue;
          }

          setFormValues((prev) => ({
            ...prev,
            atlasCaseNumber: selectedValue,
          }));
        }
      };
    },
    dateReceived: (field) => {
      field.onInput = handleInputChange;
    },
    dateRepaired: (field) => {
      field.onInput = handleInputChange;
    },
    dateReturned: (field) => {
      field.onInput = handleInputChange;
    },
  });

  return {
    // Return all handlers in case they're needed elsewhere
    handlers: {
      handleInputChange,
      handleSerialNumberBlur,
      handlePartNumberBlur,
    },
    // Return the configured fields ready to use
    fields: configuredFields,
  };
};
