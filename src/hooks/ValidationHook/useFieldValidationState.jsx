import { useState, useEffect, useMemo } from "react";

/**
 * A hook that tracks validation state for required form fields
 * Acts like a "switch box" to mark fields as valid/invalid
 * and manage field-specific error messages
 *
 * @param {Array} fields - Field definitions array
 * @param {String} section - Section identifier
 * @param {Function} send - Optional state machine send function
 * @param {Object} formValues - Current form values (optional, for data passing)
 * @returns {Object} - Validation state and helper functions
 */
const useFieldValidationState = ({
  fields,
  additionalData = {},
  section,
  send,
  formValues = {},
  showAllErrors = false,
}) => {
  // Extract required field IDs from fields array
  const requiredFieldIds = useMemo(() => {
    return fields.filter((field) => field.required).map((field) => field.id);
  }, [fields]);

  // Initialize validation state object based on whether required fields have values
  const [validationState, setValidationState] = useState(() =>
    requiredFieldIds.reduce((acc, fieldId) => {
      const fieldValue = formValues[fieldId];
      const hasValue = Array.isArray(fieldValue)
        ? fieldValue.length > 0
        : typeof fieldValue === "string"
          ? fieldValue.trim().length > 0
          : !!fieldValue;
      acc[fieldId] = hasValue;
      return acc;
    }, {}),
  );

  // Initialize field messages state with type and text
  const [fieldMessages, setFieldMessages] = useState(() =>
    fields.reduce((acc, field) => {
      acc[field.id] = { type: null, text: null };
      return acc;
    }, {}),
  );

  // Sync validationState when requiredFieldIds changes
  useEffect(() => {
    setValidationState((prevState) => {
      const newState = { ...prevState };
      let hasChanges = false;

      // Add any new required fields that don't exist in validationState
      requiredFieldIds.forEach((fieldId) => {
        if (!newState.hasOwnProperty(fieldId)) {
          // Check if the field already has a value
          const fieldValue = formValues[fieldId];
          const hasValue = Array.isArray(fieldValue)
            ? fieldValue.length > 0
            : typeof fieldValue === "string"
              ? fieldValue.trim().length > 0
              : !!fieldValue;

          // Initialize with the current validity based on whether it has a value
          newState[fieldId] = hasValue;
          hasChanges = true;
        }
      });

      // Remove fields that are no longer required
      Object.keys(newState).forEach((fieldId) => {
        if (!requiredFieldIds.includes(fieldId)) {
          delete newState[fieldId];
          hasChanges = true;
        }
      });

      return hasChanges ? newState : prevState;
    });
  }, [requiredFieldIds]);

  // Calculate overall section validity
  const isFormValid = useMemo(() => {
    // If there are no required fields, the form is considered valid
    if (requiredFieldIds.length === 0) return true;
    return (
      requiredFieldIds.length > 0 &&
      requiredFieldIds.every((fieldId) => validationState[fieldId])
    );
  }, [validationState, requiredFieldIds]);

  // Effect to notify state machine when form becomes valid/invalid
  useEffect(() => {
    if (send) {
      const formattedSection = section
        .replace(/([a-z])([A-Z])/g, "$1_$2")
        .toUpperCase();
      if (isFormValid) {
        send({
          type: `${formattedSection}_VALID`,
          section,
          data: { ...formValues, ...additionalData },
        });
      } else {
        send({
          type: `${formattedSection}_INVALID`,
          section,
          data: { ...formValues, ...additionalData },
        });
      }
    }
  }, [isFormValid, section, send, formValues]);

  // When the parent flips showAllErrors=true (e.g. on Submit), paint a
  // "Required" error onto every empty required field. We use the field's
  // label when available so the message is contextual, and we fall back
  // to a generic string. We deliberately do NOT clear non-error messages
  // already set by the form's own validation logic.
  useEffect(() => {
    if (!showAllErrors) return;

    setFieldMessages((prev) => {
      const next = { ...prev };
      let changed = false;

      fields.forEach((field) => {
        if (!field.required) return;

        const value = formValues[field.id];
        const hasValue = Array.isArray(value)
          ? value.length > 0
          : typeof value === "string"
            ? value.trim().length > 0
            : !!value;
        if (hasValue) return;

        const existing = prev[field.id];
        if (existing?.type === "error" && existing?.text) return;

        next[field.id] = {
          type: "error",
          text: `${field.label || "This field"} is required`,
        };
        changed = true;
      });

      return changed ? next : prev;
    });
  }, [showAllErrors, fields, formValues]);

  // Function to set a field's validation state
  const setFieldValidation = (fieldId, isValid) => {
    if (validationState.hasOwnProperty(fieldId)) {
      setValidationState((prev) => ({
        ...prev,
        [fieldId]: isValid,
      }));
    }
  };

  // Function to mark a field as valid
  const setFieldValid = (fieldId) => {
    setFieldValidation(fieldId, true);
  };

  // Function to mark a field as invalid
  const setFieldInvalid = (fieldId) => {
    setFieldValidation(fieldId, false);
  };

  // Function to set a message for a field with specified type
  const setFieldMessage = (fieldId, text, type = "error") => {
    setFieldMessages((prev) => ({
      ...prev,
      [fieldId]: { type, text },
    }));

    // Mark the field as invalid only for error messages
    if (text && type === "error") {
      setFieldInvalid(fieldId);
    }
  };

  // Function to set an error message for a field
  const setFieldError = (fieldId, errorMessage) => {
    setFieldMessage(fieldId, errorMessage, "error");
  };

  // Function to set an info message for a field
  const setFieldInfo = (fieldId, infoMessage) => {
    setFieldMessage(fieldId, infoMessage, "info");
  };

  // Function to set a normal message for a field
  const setFieldNormal = (fieldId, normalMessage) => {
    setFieldMessage(fieldId, normalMessage, "normal");
  };

  // Function to set a success message for a field
  const setFieldSuccess = (fieldId, successMessage) => {
    setFieldMessage(fieldId, successMessage, "success");
  };

  // Function to set a warning message for a field
  const setFieldWarning = (fieldId, warningMessage) => {
    setFieldMessage(fieldId, warningMessage, "warning");
  };

  // Function to clear any message for a field
  const clearFieldMessage = (fieldId) => {
    setFieldMessages((prev) => ({
      ...prev,
      [fieldId]: { type: null, text: null },
    }));
  };

  // Backward compatibility function
  const clearFieldError = (fieldId) => {
    clearFieldMessage(fieldId);
  };

  // Reset all validation states to initial (invalid)
  const resetValidation = () => {
    setValidationState(
      requiredFieldIds.reduce((acc, fieldId) => {
        acc[fieldId] = false;
        return acc;
      }, {}),
    );

    // Clear all messages
    setFieldMessages(
      fields.reduce((acc, field) => {
        acc[field.id] = { type: null, text: null };
        return acc;
      }, {}),
    );
  };

  // Check if a specific field is valid
  const isFieldValid = (fieldId) => {
    return validationState[fieldId] || false;
  };

  // Get message for a specific field
  const getFieldMessage = (fieldId) => {
    return fieldMessages[fieldId] || { type: null, text: null };
  };

  // Get error message text for a specific field (backward compatibility)
  const getFieldError = (fieldId) => {
    return fieldMessages[fieldId]?.type === "error"
      ? fieldMessages[fieldId].text
      : null;
  };

  return {
    isFormValid,
    validationState,
    fieldMessages,
    setFieldValid,
    setFieldInvalid,
    setFieldValidation,
    setFieldMessage,
    setFieldError,
    setFieldInfo,
    setFieldNormal,
    setFieldSuccess,
    setFieldWarning,
    clearFieldMessage,
    clearFieldError,
    resetValidation,
    isFieldValid,
    getFieldMessage,
    getFieldError,
    requiredFieldIds,
  };
};

export default useFieldValidationState;
