import { isInternalUser } from "../../../../utils/PermissionUtils/perm-utils";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { isTextOnly } from "../../../../utils/RegexUtils/regexUtils";
import {
  createDistributionPartnerInputHandler,
  createContactInputHandler,
  createOpenDistributionPartnerModal,
  createDistributionPartnerSelectHandler,
  createOpenContactModal,
  createContactSelectHandler,
  getContactFieldUpdates,
} from "../../shared/contactLookup/contactLookupHandlers";

/**
 * Creates a complete requestor form configuration with all handlers and state management
 * Modified to use XState for modal management instead of local state
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} fieldsWithBehaviors - The fields with matrix behaviors applied
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useRequestorForm = (
  componentState,
  stateSetters,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const { formValues, machineState } = componentState;
  const { setFormValues } = stateSetters;
  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers || {};
  const isCaseData = machineState?.context?.formData?.isCaseData || false;

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  // Shared DP + Contact handlers via shared module
  const handleDistributionPartnerInput = createDistributionPartnerInputHandler({
    setFormValues,
    send,
    validationHelpers: { setFieldInfo, clearFieldMessage },
    additionalClearKeys: ["technicianName", "technicianEmail"],
  });

  const handleDistributionPartnerSelect = createDistributionPartnerSelectHandler({
    setFormValues,
    send,
    validationHelpers: { clearFieldMessage },
    additionalClearKeys: ["technicianName", "technicianEmail"],
  });

  const handleOpenDistributionPartnerModal = createOpenDistributionPartnerModal({
    getFormValues: () => formValues,
    send,
    onSelect: handleDistributionPartnerSelect,
  });

  const handleContactInput = createContactInputHandler({
    setFormValues,
    send,
    validationHelpers: { setFieldError, setFieldInfo, clearFieldMessage },
  });

  const handleContactSelect = createContactSelectHandler({
    setFormValues,
    send,
    validationHelpers: { clearFieldMessage },
  });

  const handleOpenContactModal = createOpenContactModal({
    getFormValues: () => formValues,
    send,
    onSelect: handleContactSelect,
    validationHelpers: { setFieldError },
  });

  // Requestor-specific handlers (technician, partner reference)
  const handleTechnicianNameInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      technicianName: newValue,
      technicianEmail: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("technicianName");
    }

    if (newValue.trim().length > 0) {
      if (!isTextOnly(newValue)) {
        setFieldError("technicianName", "Only letters and spaces allowed");
      } else {
        setFieldInfo("technicianName", "Press 'Enter' to search the Technician");
      }
    }

    send({ type: "CLOSE_MODAL" });
  };

  const handlePartnerReferenceNumberInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({ ...prev, partnerReferenceNumber: newValue }));
  };

  const handleOpenTechnicianModal = () => {
    if (!formValues.technicianName) return;

    const partNumber = machineState?.context?.formData?.productInformation?.partNumber;

    if (!partNumber) {
      if (setFieldError) {
        setFieldError(
          "technicianName",
          "Part number required. Complete Product Information section first."
        );
      }
      return;
    }

    if (isInternalUser() && !formValues.distributionPartnerAccountId) {
      if (setFieldError) {
        setFieldError(
          "technicianName",
          "Please select a Distribution Partner before searching for technicians."
        );
      }
      return;
    }

    send({
      type: "OPEN_MODAL",
      modal: "technician",
      data: {
        searchValue: formValues.technicianName,
        partNumber: partNumber,
        accountId: formValues.distributionPartnerAccountId,
      },
      modalHandlers: {
        onSelect: handleTechnicianSelect,
      },
    });
  };

  const formatTechnicianEmail = (technician) => {
    const infoLines = [];
    if (technician.email) infoLines.push(technician.email);
    return infoLines.join("\n");
  };

  const handleTechnicianSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      technicianName: selected.fullName || "",
      technicianEmail: formatTechnicianEmail(selected),
    }));
    clearFieldMessage("technicianName");
    send({ type: "CLOSE_MODAL" });
  };

  // Build field updates: shared contact + requestor-specific
  const contactUpdates = getContactFieldUpdates({
    formValues,
    handleDistributionPartnerInput,
    handleOpenDistributionPartnerModal,
    handleContactInput,
    handleOpenContactModal,
    isCaseData,
    sectionIsDisabled: machineState.context?.sectionStatus?.requestor?.isDisabled,
  });

  const fieldUpdates = {
    ...contactUpdates,
    technicianName: (field) => {
      field.disabled = !(
        formValues.distributionPartner &&
        formValues.distributionPartnerAccountId &&
        !isCaseData
      );
      field.onInput = handleTechnicianNameInput;
      field.onEnterClick = handleOpenTechnicianModal;
      field.onIconClick = handleOpenTechnicianModal;
      field.iconForSearch = formValues.technicianName ? true : false;
    },
    partnerReferenceNumber: (field) => {
      field.onInput = handlePartnerReferenceNumberInput;
    },
  };

  const fields = updateFieldsById(fieldsWithBehaviors, fieldUpdates);

  return {
    handlers: {
      handleDistributionPartnerInput,
      handleContactInput,
      handleTechnicianNameInput,
      handleOpenDistributionPartnerModal,
      handleOpenContactModal,
      handleOpenTechnicianModal,
      handleInputChange,
    },
    fields,
  };
};
