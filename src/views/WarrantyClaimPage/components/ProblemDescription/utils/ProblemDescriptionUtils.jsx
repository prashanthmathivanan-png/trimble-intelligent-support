import failureService from "../../../../../services/WarrantyClaimServices/ProductService/failureService";
import { flushSync } from "react-dom";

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
 * Creates a complete problem description form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useProblemDescriptionForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  staticFields,
  validationHelpers,
) => {
  const { formValues, symptomItems, failureItems, loadingStates } =
    componentState;
  const {
    setFormValues,
    setError,
    setSymptomItems,
    setFailureItems,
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

  /**
   * Handles blur event for the symptom field
   * Fetches failure options based on selected symptom and part number
   * Updates the failure field items with the response
   *
   * @param {Object} event - The blur event
   * @param {Object} fieldConfig - The configuration for all form fields
   * @param {Function} updateField - Function to update a specific field's configuration
   */
  const handleSymptomSelect = async (e) => {
    const selectedSymptomValue = e?.detail?.target?.value;
    if (!selectedSymptomValue) {
      clearFieldMessage("symptom");
      setFailureItems([]);
      return;
    }

    const partNumber =
      machineState.context?.formData?.productInformation?.partNumber;

    const symptoms =
      machineState.context?.formData?.productInformation?.symptoms || [];
    const selectedSymptom = symptoms.find(
      (s) => s.symptomName === selectedSymptomValue,
    );

    if (!selectedSymptom?.symptomId || !partNumber) {
      console.warn("Missing required data for fetching failures:", {
        symptomId: selectedSymptom?.symptomId,
        partNumber,
      });
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, failure: true }));
      clearFieldError("symptom");

      const response = await failureService.getFailuresBySymptom(
        selectedSymptom.symptomId,
        partNumber,
      );

      // setFieldSuccess("symptom", "Failure options loaded successfully");

      let failureItems = response.data.map((failure) => ({
        label: failure,
        value: failure,
      }));
      failureItems = failureItems.sort((a, b) =>
        a.label.localeCompare(b.label),
      );
      failureItems = [{ label: "", value: "" }, ...failureItems];

      setFailureItems(failureItems);

      setFormValues((prevValues) => ({
        ...prevValues,
        symptom: selectedSymptomValue,
        failure: "",
      }));
    } catch (error) {
      console.error("Error fetching failures by symptom:", error);
      setFieldError(
        "symptom",
        "Failed to load failure options. Please try again.",
      );
    } finally {
      setLoadingStates((prev) => ({ ...prev, failure: false }));
    }
  };

  // Create the input change handler
  const handleInputChange = (event) => {
    const { name, value, checked } = event.target;
    const newValue = event.target.type === "checkbox" ? checked : value;

    setFormValues((prevValues) => ({
      ...prevValues,
      [name]: newValue,
    }));
  };

  // Helper function to update a specific field in the configured fields
  const updateField = (fieldId, updateFn) => {
    const fieldIndex = configuredFields.findIndex(
      (field) => field.id === fieldId,
    );
    if (fieldIndex !== -1 && typeof updateFn === "function") {
      const updatedFields = [...configuredFields];
      updateFn(updatedFields[fieldIndex]);
      return updatedFields;
    }
    return configuredFields;
  };

  // Configure the fields with handlers and dynamic data
  const configuredFields = updateFieldsById(staticFields, {
    requestReason: (field) => {
      field.onInput = handleInputChange;
    },
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    failureDescription: (field) => {
      field.onInput = handleInputChange;
    },
    repairDescription: (field) => {
      field.onInput = handleInputChange;
    },
    symptom: (field) => {
      field.onInput = handleInputChange;
      field.onInputChange = handleSymptomSelect;
      field.options = symptomItems;
    },
    failure: (field) => {
      field.onInput = handleInputChange;
      field.options = failureItems;
      field.isLoading = loadingStates.failure;
      field.autoOpen =
        (failureItems.length && !loadingStates.failure) > 0 ? true : false;
    },
    outOfBoxFailure: (field) => {
      field.onInput = handleInputChange;
    },
    files: (field) => {
      field.onInput = handleInputChange;
      field.onFileSelect = handleInputChange;
    },
  });

  return {
    // Return all handlers in case they're needed elsewhere
    handlers: {
      handleInputChange,
      handleSymptomSelect,
    },
    // Return the configured fields ready to use
    fields: configuredFields,
    // Return the updateField function in case it's needed for dynamic updates
    updateField,
  };
};
