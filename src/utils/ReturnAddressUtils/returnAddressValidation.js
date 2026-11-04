import { INLINE_ADDRESS_REQUIRED_FIELDS, RETURN_ADDRESS_FIELD_LIMITS } from "../../enums/constants";

const INLINE_ADDRESS_LIMITED_FIELDS = [
  "recipientName",
  "addressLine1",
  "addressLine2",
  "city",
  "state",
  "countryName",
  "postalCode",
];

/**
 * Builds field-level validation errors for the manual return address form.
 * @param {Object} value - Inline address form values
 * @returns {Record<string, string>}
 */
export const getReturnAddressFieldErrors = (value = {}) => {
  const errors = {};

  INLINE_ADDRESS_REQUIRED_FIELDS.forEach((fieldId) => {
    if (!value[fieldId]?.trim()) {
      errors[fieldId] = "This field is required";
    }
  });

  INLINE_ADDRESS_LIMITED_FIELDS.forEach((fieldId) => {
    const maxLength = RETURN_ADDRESS_FIELD_LIMITS[fieldId];
    const fieldValue = value[fieldId];
    if (!maxLength || fieldValue === undefined || fieldValue === null) {
      return;
    }

    if (String(fieldValue).length > maxLength) {
      errors[fieldId] = `Maximum ${maxLength} characters`;
    }
  });

  return errors;
};

/**
 * @param {Object} selection - Manual return address selection
 * @returns {boolean}
 */
export const isManualReturnAddressValid = (selection = {}) =>
  Object.keys(getReturnAddressFieldErrors(selection)).length === 0;
