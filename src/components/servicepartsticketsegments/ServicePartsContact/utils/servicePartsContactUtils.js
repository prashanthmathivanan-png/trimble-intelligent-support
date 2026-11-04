import { useMemo } from "react";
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

export const SECTION_KEY = "serviceContact";
export const PREREQUISITE_SECTION_KEY = "servicePartsRequestType";
export const CONTACT_HEADER_NUMBER = "2";

export const buildContactDraftKey = (draftData = {}) =>
  `${draftData.distributionPartner || ""}|${draftData.distributionPartnerAccountId || ""}|${draftData.contact || ""}|${draftData.contactInfo || ""}`;

export const buildInitialContactValues = (savedData = {}) => ({
  distributionPartner: savedData.distributionPartner || "",
  distributionPartnerAccountId: savedData.distributionPartnerAccountId || "",
  distributionPartnerInfo: savedData.distributionPartnerInfo || "",
  contact: savedData.contact || "",
  contactInfo: savedData.contactInfo || "",
  ...savedData,
});

export const applyContactDraftValues = (prev, draftData, { mergeEmptyOnly } = {}) => ({
  ...prev,
  distributionPartner: mergeEmptyOnly
    ? prev.distributionPartner || draftData?.distributionPartner || ""
    : draftData?.distributionPartner || "",
  distributionPartnerAccountId: mergeEmptyOnly
    ? prev.distributionPartnerAccountId || draftData?.distributionPartnerAccountId || ""
    : draftData?.distributionPartnerAccountId || "",
  distributionPartnerInfo: mergeEmptyOnly
    ? prev.distributionPartnerInfo || draftData?.distributionPartnerInfo || ""
    : draftData?.distributionPartnerInfo || "",
  contact: mergeEmptyOnly ? prev.contact || draftData?.contact || "" : draftData?.contact || "",
  contactInfo: mergeEmptyOnly
    ? prev.contactInfo || draftData?.contactInfo || ""
    : draftData?.contactInfo || "",
});

/**
 * Wires distribution-partner / contact input and modal handlers onto the
 * Service Parts Contact fields (same pattern as Support Contact's useContactForm).
 * Field UI disable goes through field.disabled via getContactFieldUpdates.
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {Function} params.setFormValues
 * @param {Function} params.send
 * @param {Array} params.fieldsWithBehaviors
 * @param {Object} params.validationHelpers
 * @param {boolean} params.isCaseData
 * @param {boolean} params.shouldDisableContactFields
 * @returns {{ fields: Array }}
 */
export const useServicePartsContactForm = ({
  formValues,
  setFormValues,
  send,
  fieldsWithBehaviors,
  validationHelpers,
  isCaseData,
  shouldDisableContactFields,
}) => {
  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers || {};

  const handleDistributionPartnerInput = useMemo(
    () =>
      createDistributionPartnerInputHandler({
        setFormValues,
        send,
        validationHelpers: { setFieldInfo, clearFieldMessage },
      }),
    [send, setFieldInfo, clearFieldMessage, setFormValues]
  );

  const handleDistributionPartnerSelect = useMemo(
    () =>
      createDistributionPartnerSelectHandler({
        setFormValues,
        send,
        validationHelpers: { clearFieldMessage },
      }),
    [send, clearFieldMessage, setFormValues]
  );

  const handleOpenDistributionPartnerModal = useMemo(
    () =>
      createOpenDistributionPartnerModal({
        getFormValues: () => formValues,
        send,
        onSelect: handleDistributionPartnerSelect,
      }),
    [formValues, send, handleDistributionPartnerSelect]
  );

  const handleContactInput = useMemo(
    () =>
      createContactInputHandler({
        setFormValues,
        send,
        validationHelpers: { setFieldError, setFieldInfo, clearFieldMessage },
      }),
    [send, setFieldError, setFieldInfo, clearFieldMessage, setFormValues]
  );

  const handleContactSelect = useMemo(
    () =>
      createContactSelectHandler({
        setFormValues,
        send,
        validationHelpers: { clearFieldMessage },
      }),
    [send, clearFieldMessage, setFormValues]
  );

  const handleOpenContactModal = useMemo(
    () =>
      createOpenContactModal({
        getFormValues: () => formValues,
        send,
        onSelect: handleContactSelect,
        validationHelpers: { setFieldError },
      }),
    [formValues, send, handleContactSelect, setFieldError]
  );

  const fields = useMemo(() => {
    const contactUpdates = getContactFieldUpdates({
      formValues,
      handleDistributionPartnerInput,
      handleOpenDistributionPartnerModal,
      handleContactInput,
      handleOpenContactModal,
      isCaseData,
      sectionIsDisabled: shouldDisableContactFields,
    });

    return updateFieldsById(fieldsWithBehaviors, contactUpdates);
  }, [
    fieldsWithBehaviors,
    formValues,
    isCaseData,
    handleDistributionPartnerInput,
    handleOpenDistributionPartnerModal,
    handleContactInput,
    handleOpenContactModal,
    shouldDisableContactFields,
  ]);

  return { fields };
};
