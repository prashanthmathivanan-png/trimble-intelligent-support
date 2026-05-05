import {
  transformPartsFromModal,
  partsTableColumns,
  chargesTableColumns,
  getDefaultChargeRow,
} from "../data/ExpensesPartsTableConfig";
import PartsSummary from "../components/PartsSummary/PartsSummary";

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
 * Creates a complete expenses form configuration with all handlers and state management
 * This is the primary function that the component should use
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @param {Object} validationHelpers - Validation helper functions
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useExpensesForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  staticFields,
  validationHelpers,
) => {
  const { formValues, isPartsModalOpen } = componentState;

  const { setFormValues, setIsPartsModalOpen } = stateSetters;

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
   * Handle parts modal open (triggered by table wizard)
   */
  const handlePartsModalOpen = () => {
    setIsPartsModalOpen(true);
  };

  /**
   * Handle parts modal close
   */
  const handlePartsModalClose = () => {
    setIsPartsModalOpen(false);
  };

  /**
   * Handle parts selection from modal
   * This is called when user clicks "Add Selected Parts" in the modal
   */
  const handlePartsSelection = (selectedParts) => {
    // Transform the selected parts from modal format to table format
    const transformedParts = transformPartsFromModal(selectedParts);
    const currentParts = formValues.partsTable || [];

    // Add new parts to existing parts
    const updatedDeduplicatedParts = [...currentParts, ...transformedParts];
    const updatedParts = updatedDeduplicatedParts.filter(
      (part, index, self) => index === self.findIndex((t) => t.id === part.id),
    );

    setFormValues((prev) => ({
      ...prev,
      partsTable: updatedParts,
    }));

    // Close the modal
    handlePartsModalClose();
  };

  /**
   * Handle parts table data change
   */
  const handlePartsTableChange = (updatedData) => {
    setFormValues((prev) => ({
      ...prev,
      partsTable: updatedData,
    }));
  };

  /**
   * Handle charges table data change
   */
  const handleChargesTableChange = (updatedData) => {
    setFormValues((prev) => ({
      ...prev,
      chargesTable: updatedData,
    }));
  };

  /**
   * Handle add charge button click (direct add, no modal)
   */
  const handleAddCharge = () => {
    const newCharge = getDefaultChargeRow();
    const currentCharges = formValues.chargesTable || [];
    const updatedCharges = [...currentCharges, newCharge];

    setFormValues((prev) => ({
      ...prev,
      chargesTable: updatedCharges,
    }));
  };

  /**
   * Render collapsible summary for parts table
   */
  const renderPartsSummary = (partsData) => {
    return <PartsSummary partsData={partsData} />;
  };

  // Configure the fields with handlers and dynamic data
  const fieldUpdates = {
    partsTable: (field) => {
      field.onModalOpen = handlePartsModalOpen;
      field.onChange = handlePartsTableChange;
      field.columns = partsTableColumns;
      field.renderCollapsibleSummary = renderPartsSummary;
    },
    chargesTable: (field) => {
      field.onAddClick = handleAddCharge;
      field.onChange = handleChargesTableChange;
      field.columns = chargesTableColumns;
    },
  };

  const fields = updateFieldsById(staticFields, fieldUpdates);

  return {
    // Return all handlers for use in the component
    handlers: {
      handlePartsModalOpen,
      handlePartsModalClose,
      handlePartsSelection,
      handlePartsTableChange,
      handleChargesTableChange,
      handleAddCharge,

      // Modal state
      isPartsModalOpen,
    },
    // Return the configured fields ready to use
    fields,
  };
};
