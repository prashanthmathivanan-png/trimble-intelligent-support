import { useMemo } from "react";
import { partNumberMatchesOption } from "../../ProductInformation/utils/ProductInformationUtils";
import { attachSerialTypeahead } from "../../shared/productLookup/serialTypeaheadField";

export const buildRepairProductFieldUpdates = ({
  partNumberOptions,
  formValues,
  showDetailsAndWarranty,
  isServicePartFlow,
  disabledFields,
  loadingStates,
  handleInputChange,
  handleSerialNumberSearch,
  handlePartNumberSearch,
  serialTypeahead,
}) => ({
  serialNumber: (field) => {
    attachSerialTypeahead(field, serialTypeahead, {
      lookupLoading: loadingStates.serialNumber,
      commit: handleSerialNumberSearch,
      onValueChange: (value) => handleInputChange({ target: { name: "serialNumber", value } }),
      onIconClick: true,
    });
  },
  partNumber: (field) => {
    field.label = "Part Number/Service Part Number";
    field.items = partNumberOptions;
    field.autoOpen =
      !formValues.partNumber?.trim() &&
      partNumberOptions.length > 1 &&
      !partNumberMatchesOption(partNumberOptions, formValues.partNumber);
    // Match warranty claim behavior: hide menu in non-serialized part-only flow.
    field.shouldCloseMenu = showDetailsAndWarranty || !formValues.serialNumber?.trim();
    field.onInput = handleInputChange;
    field.onItemSelect = handlePartNumberSearch;
    field.onEnterClick = !formValues.serialNumber?.trim() ? handlePartNumberSearch : null;
    field.iconForSearch = !disabledFields.partNumber;
    field.isLoading = loadingStates.partNumber;
  },
  salesOrder: (field) => {
    field.showWhen = !isServicePartFlow && formValues.serialNumber?.trim()?.length > 0;
  },
});

export const syncRepairProductValidation = ({
  validations,
  fieldMessagesRef,
  validationConditionRef,
  lastValidationRef,
  setFieldMessage,
  setFieldValid,
  setFieldInvalid,
  requiredFieldIds,
  isDisabled,
  shouldHighlight,
}) => {
  validations.forEach(({ field, condition }) => {
    const currentMsg = fieldMessagesRef.current[field];
    const previousCondition = validationConditionRef.current[field];
    validationConditionRef.current[field] = condition;

    const shouldFlipToValid =
      lastValidationRef.current[field] !== true || previousCondition !== condition;
    const shouldFlipToInvalid =
      lastValidationRef.current[field] !== false || previousCondition !== condition;

    if (condition) {
      const hasInfoMessage = currentMsg?.type === "info" && Boolean(currentMsg?.text);
      if (!hasInfoMessage && (currentMsg?.type || currentMsg?.text)) {
        setFieldMessage(field, "", null);
      }
      if (shouldFlipToValid) {
        setFieldValid(field);
        lastValidationRef.current[field] = true;
      }
      return;
    }

    const hasActiveError = currentMsg?.type === "error" && currentMsg?.text;
    if (!hasActiveError && requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
      setFieldMessage(field, "", "error");
    }
    if (shouldFlipToInvalid) {
      setFieldInvalid(field);
      lastValidationRef.current[field] = false;
    }
  });
};

export const useRepairProductFieldUpdates = (params, dependencies) =>
  useMemo(() => buildRepairProductFieldUpdates(params), dependencies);
