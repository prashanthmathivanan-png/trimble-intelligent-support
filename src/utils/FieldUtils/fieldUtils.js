/**
 * SHARED FIELD UTILITIES
 *
 * Reusable field manipulation functions used across all form sections.
 * Handles condition matrix evaluation and field updates.
 */

import { evaluateConditionMatrix } from "../ConditionMatrixUtils/conditionMatrixUtils";

/**
 * Attach handlers and dynamic properties to fields that already have matrix behaviors applied
 *
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} fieldUpdates - Field-specific update functions { fieldId: updateFn }
 * @returns {Array} Fields with handlers attached
 *
 * @example
 * const fieldsWithHandlers = updateFieldsById(
 *   fieldsWithBehaviors,  // Already has showWhen, required from matrix
 *   { serialNumber: (field) => { field.onInput = handler } }
 * );
 */
export const updateFieldsById = (fieldsWithBehaviors, fieldUpdates) => {
  return fieldsWithBehaviors.map((field) => {
    const updatedField = { ...field };

    const updateFn = fieldUpdates[field.id];
    if (updateFn && typeof updateFn === "function") {
      updateFn(updatedField);
    }

    return updatedField;
  });
};

/**
 * Filter fields based on visibility (showWhen property)
 * Used in render functions to hide fields conditionally
 *
 * @param {Array} fields - Array of fields to filter
 * @returns {Array} Only visible fields
 *
 * @example
 * const visibleFields = filterVisibleFields(row.fields);
 */
export const filterVisibleFields = (fields) => {
  return fields.filter((field) => {
    if (typeof field.showWhen === "boolean") {
      return field.showWhen;
    }
    return field.showWhen === undefined ? true : field.showWhen;
  });
};

/**
 * Apply condition matrix behaviors to fields (WITHOUT attaching handlers)
 * This is a pure data transformation that applies visibility and required rules
 * Use this BEFORE passing fields to validation hook
 *
 * @param {Array} staticFields - The base field definitions
 * @param {Object} formValues - Current section form values
 * @param {Object} formData - Global form data (all sections)
 * @param {Array} conditionMatrix - The condition matrix for this section
 * @returns {Array} Fields with matrix behaviors applied (showWhen, required)
 *
 * @example
 * const fieldsWithBehaviors = applyMatrixBehaviors(
 *   productInformationGridFields,
 *   formValues,
 *   formData,
 *   productInformationConditionMatrix
 * );
 */
export const applyMatrixBehaviors = (
  staticFields,
  formValues = {},
  formData = {},
  conditionMatrix = []
) => {
  const fieldBehaviors = evaluateConditionMatrix(conditionMatrix, formValues, formData, {
    accumulate: true,
  });

  return staticFields.map((originalField) => {
    const field = { ...originalField };

    const behavior = fieldBehaviors[field.id];
    if (behavior) {
      if (behavior.visible !== undefined) {
        field.showWhen = behavior.visible;
      }
      if (behavior.required !== undefined) {
        field.required = behavior.required;
      }
      if (behavior.clearOnHide !== undefined) {
        field.clearOnHide = behavior.clearOnHide;
      }
    }

    if (field.showWhen === undefined) {
      field.showWhen = true;
    }

    return field;
  });
};

/**
 * Generate a React key for a field that forces remount when needed.
 * Used primarily for autocomplete fields that need to reset internal state
 * when their parent search field is re-submitted.
 *
 * @param {Object} field - The field object
 * @param {string} fieldIdToTrack - The field ID that should trigger remount (e.g., "partNumber")
 * @param {number} remountCounter - Counter that increments on each search operation
 * @returns {string} The React key for the field
 *
 * @example
 * // In a component with serial number -> part number lookup:
 * const [serialSearchCounter, setSerialSearchCounter] = useState(0);
 *
 * // Increment counter when serial search is performed:
 * const handleSerialSearch = () => {
 *   setSerialSearchCounter(prev => prev + 1);
 *   // ... rest of search logic
 * };
 *
 * // Generate key during render:
 * const fieldKey = generateFieldKey(field, "partNumber", serialSearchCounter);
 * // Returns "partNumber-0", "partNumber-1", etc. for partNumber field
 * // Returns "serialNumber" for other fields (no remount)
 */
export const generateFieldKey = (field, fieldIdToTrack, remountCounter) => {
  return field.id === fieldIdToTrack ? `${field.id}-${remountCounter}` : field.id;
};
