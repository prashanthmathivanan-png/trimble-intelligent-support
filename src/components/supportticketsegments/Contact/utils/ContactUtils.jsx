import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import {
  createDistributionPartnerInputHandler,
  createContactInputHandler,
  createOpenDistributionPartnerModal,
  createDistributionPartnerSelectHandler,
  createOpenContactModal,
  createContactSelectHandler,
  getContactFieldUpdates,
} from "../../../ticketsegments/shared/contactLookup/contactLookupHandlers";

/**
 * Wires input and modal handlers onto the Contact section fields.
 *
 * @param {Object} componentState - { formValues, machineState }
 * @param {Object} stateSetters - { setFormValues }
 * @param {Function} send - XState send function
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - From useFieldValidationState
 * @returns {Object} - { handlers, fields }
 */
export const useContactForm = (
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

  const handleDistributionPartnerInput = createDistributionPartnerInputHandler({
    setFormValues,
    send,
    validationHelpers: { setFieldInfo, clearFieldMessage },
  });

  const handleDistributionPartnerSelect = createDistributionPartnerSelectHandler({
    setFormValues,
    send,
    validationHelpers: { clearFieldMessage },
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

  const handlePartnerReferenceNumberInput = (event) => {
    const { value } = event.target;
    setFormValues((prev) => ({ ...prev, partnerReferenceNumber: value }));
  };

  const sectionIsDisabled = machineState.context?.sectionStatus?.contact?.isDisabled;

  const fields = updateFieldsById(fieldsWithBehaviors, {
    ...getContactFieldUpdates({
      formValues,
      handleDistributionPartnerInput,
      handleOpenDistributionPartnerModal,
      handleContactInput,
      handleOpenContactModal,
      isCaseData,
      sectionIsDisabled,
    }),
    partnerReferenceNumber: (field) => {
      field.onInput = handlePartnerReferenceNumberInput;
      field.disabled = isCaseData || Boolean(sectionIsDisabled);
    },
  });

  return {
    handlers: {
      handleInputChange,
      handleDistributionPartnerInput,
      handleContactInput,
      handleOpenDistributionPartnerModal,
      handleOpenContactModal,
      handlePartnerReferenceNumberInput,
    },
    fields,
  };
};
