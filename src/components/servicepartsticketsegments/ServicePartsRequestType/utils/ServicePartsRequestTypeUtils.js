import { useMemo } from "react";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";

/**
 * Wires handlers onto the Service Parts Request Type fields.
 *
 * @param {Function} setFormValues
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @returns {Object} - { handleInputChange, fieldsWithHandlers }
 */
export const useServicePartsRequestTypeForm = (setFormValues, fieldsWithBehaviors) => {
  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const fieldsWithHandlers = useMemo(
    () =>
      updateFieldsById(fieldsWithBehaviors, {
        reason: (field) => {
          field.onChange = handleInputChange;
        },
      }),
    [fieldsWithBehaviors] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return { handleInputChange, fieldsWithHandlers };
};
