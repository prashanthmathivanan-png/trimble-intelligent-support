import { useState, useEffect, useMemo, useRef } from "react";

/**
 * Whether a form value counts as "answered" for initial validation.
 * Booleans must treat `false` as answered (e.g. Out of Box Failure = No).
 * @param {*} fieldValue
 * @returns {boolean}
 */
const fieldHasAnsweredValue = (fieldValue) => {
  if (Array.isArray(fieldValue)) return fieldValue.length > 0;
  if (typeof fieldValue === "string") return fieldValue.trim().length > 0;
  if (typeof fieldValue === "boolean") return true;
  return !!fieldValue;
};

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
}) => {
  // Extract required field IDs from fields array
  const requiredFieldIds = useMemo(() => {
    return fields.filter((field) => field.required).map((field) => field.id);
  }, [fields]);
  const previousRequiredFieldIdsRef = useRef(requiredFieldIds);
  // Keep a ref so setFieldValid/Invalid can upsert newly required fields in the
  // same tick they become required (avoids stale validationState hasOwnProperty checks).
  const requiredFieldIdsRef = useRef(requiredFieldIds);
  requiredFieldIdsRef.current = requiredFieldIds;

  // Initialize validation state object based on whether required fields have values
  const [validationState, setValidationState] = useState(() =>
    requiredFieldIds.reduce((acc, fieldId) => {
      acc[fieldId] = fieldHasAnsweredValue(formValues[fieldId]);
      return acc;
    }, {})
  );

  // Initialize field messages state with type and text
  const [fieldMessages, setFieldMessages] = useState(() =>
    fields.reduce((acc, field) => {
      acc[field.id] = { type: null, text: null };
      return acc;
    }, {})
  );

  // Sync validationState when required fields change
  useEffect(() => {
    const previousIds = previousRequiredFieldIdsRef.current || [];
    const hasRequiredFieldIdChanges =
      previousIds.length !== requiredFieldIds.length ||
      previousIds.some((id, index) => id !== requiredFieldIds[index]);

    if (!hasRequiredFieldIdChanges) {
      return;
    }

    previousRequiredFieldIdsRef.current = requiredFieldIds;

    setValidationState((prevState) => {
      const newState = { ...prevState };
      let hasChanges = false;

      // Add any new required fields that don't exist in validationState
      requiredFieldIds.forEach((fieldId) => {
        if (!Object.prototype.hasOwnProperty.call(newState, fieldId)) {
          newState[fieldId] = fieldHasAnsweredValue(formValues[fieldId]);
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
  }, [requiredFieldIds, formValues]);

  // Calculate overall section validity
  const isFormValid = useMemo(() => {
    // If there are no required fields, the form is considered valid
    if (requiredFieldIds.length === 0) return true;
    return (
      requiredFieldIds.length > 0 && requiredFieldIds.every((fieldId) => validationState[fieldId])
    );
  }, [validationState, requiredFieldIds]);

  // Effect to notify state machine when form becomes valid/invalid
  useEffect(() => {
    if (send) {
      const formattedSection = section.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase();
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

  // Upsert validity for currently required fields. Uses a ref + functional update so
  // callers can mark a field valid in the same render it becomes required (e.g. OOB
  // after Case Type hydrate), without racing the required-fields sync effect.
  const setFieldValidation = (fieldId, isValid) => {
    setValidationState((prev) => {
      if (!requiredFieldIdsRef.current.includes(fieldId)) {
        return prev;
      }
      if (prev[fieldId] === isValid) {
        return prev;
      }
      return {
        ...prev,
        [fieldId]: isValid,
      };
    });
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
    setFieldMessages((prev) => {
      if (prev[fieldId]?.type === type && prev[fieldId]?.text === text) {
        return prev;
      }
      return {
        ...prev,
        [fieldId]: { type, text },
      };
    });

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

  // Keep a handler-written error or info message. A later validation pass can
  // otherwise clear it from a stale view of the messages.
  const retainHandlerFieldMessage = (fieldId, { highlightEmptyError = false } = {}) => {
    setFieldMessages((prev) => {
      const current = prev[fieldId];
      const hasHandlerText =
        Boolean(current?.text) && (current?.type === "error" || current?.type === "info");
      if (hasHandlerText) return prev;

      if (highlightEmptyError) {
        if (current?.type === "error" && current?.text === "") return prev;
        return { ...prev, [fieldId]: { type: "error", text: "" } };
      }

      if (current?.type == null && (current?.text == null || current?.text === "")) {
        return prev;
      }
      return { ...prev, [fieldId]: { type: null, text: null } };
    });
  };

  // Function to clear any message for a field
  const clearFieldMessage = (fieldId) => {
    setFieldMessages((prev) => {
      if (prev[fieldId]?.type === null && prev[fieldId]?.text === null) {
        return prev;
      }

      return {
        ...prev,
        [fieldId]: { type: null, text: null },
      };
    });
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
      }, {})
    );

    // Clear all messages
    setFieldMessages(
      fields.reduce((acc, field) => {
        acc[field.id] = { type: null, text: null };
        return acc;
      }, {})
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
    return fieldMessages[fieldId]?.type === "error" ? fieldMessages[fieldId].text : null;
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
    retainHandlerFieldMessage,
    resetValidation,
    isFieldValid,
    getFieldMessage,
    getFieldError,
    requiredFieldIds,
  };
};

export default useFieldValidationState;
