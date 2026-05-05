import { getCustomerDetails } from "../../../../../services/WarrantyClaimServices/CustomerService/customerService";
import {
  getCustomerNumbers,
  getMtpCaseNumbers,
} from "../../../../../services/WarrantyClaimServices/CustomerService/customerService";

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
 * Creates a complete customer form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useCustomerForm = (
  componentState,
  stateSetters,
  send,
  staticFields,
) => {
  const {
    formValues,
    customerNumberOptions,
    mtpCaseNumberOptions,
    isLoading,
    isLoadingCustomerNumbers,
    isLoadingMtpCaseNumbers,
  } = componentState;

  const {
    setFormValues,
    setError,
    setIsLoading,
    setIsLoadingCustomerNumbers,
    setIsLoadingMtpCaseNumbers,
    setCustomerNumberOptions,
    setMtpCaseNumberOptions,
  } = stateSetters;

  // Event handlers for form fields
  const handleCustomerNumberInput = async (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));

    // Reset related fields when customer number changes
    setFormValues((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Fetch customer numbers as user types
    if (value.length >= 2) {
      setIsLoadingCustomerNumbers(true);
      try {
        const customerNumbers = await getCustomerNumbers(value);
        setCustomerNumberOptions(customerNumbers);
      } catch (error) {
        setError("Failed to fetch customer numbers");
        console.error("Error fetching customer numbers:", error);
      } finally {
        setIsLoadingCustomerNumbers(false);
      }
    }
  };

  const handleCustomerNumberBlur = async () => {
    const { customerNumber } = formValues;

    if (!customerNumber) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const customerDetails = await getCustomerDetails(customerNumber);

      // Update form with customer details
      setFormValues((prev) => ({
        ...prev,
        ...customerDetails,
      }));

      // Signal to state machine that customer information is valid
      send({
        type: "CUSTOMER_VALID",
        section: "customer",
        data: { ...formValues, ...customerDetails },
      });
    } catch (error) {
      setError(
        "Failed to fetch customer details. Please verify the customer number.",
      );
      console.error("Error fetching customer details:", error);

      // Signal to state machine that customer information is invalid
      send({
        type: "CUSTOMER_INVALID",
        section: "customer",
        error: "Invalid customer information",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePartnerReferenceInput = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleMtpCaseReferenceInput = async (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));

    // Fetch MTP case numbers as user types
    if (value.length >= 2) {
      setIsLoadingMtpCaseNumbers(true);
      try {
        const mtpCaseNumbers = await getMtpCaseNumbers(value);
        setMtpCaseNumberOptions(mtpCaseNumbers);
      } catch (error) {
        setError("Failed to fetch MTP case reference numbers");
        console.error("Error fetching MTP case reference numbers:", error);
      } finally {
        setIsLoadingMtpCaseNumbers(false);
      }
    }
  };

  // Apply all field updates based on the current state
  const fields = updateFieldsById(staticFields, {
    // Update autocomplete fields with options and handlers
    customerNumber: (field) => {
      field.items = customerNumberOptions;
      field.onInput = handleCustomerNumberInput;
      field.onBlur = handleCustomerNumberBlur;
    },
    partnerReferenceNumber: (field) => {
      field.onInput = handlePartnerReferenceInput;
    },
    mtpCaseReferenceNumber: (field) => {
      field.items = mtpCaseNumberOptions;
      field.onInput = handleMtpCaseReferenceInput;
    },
  });

  return {
    handlers: {
      handleCustomerNumberInput,
      handleCustomerNumberBlur,
      handlePartnerReferenceInput,
      handleMtpCaseReferenceInput,
    },
    fields,
  };
};
