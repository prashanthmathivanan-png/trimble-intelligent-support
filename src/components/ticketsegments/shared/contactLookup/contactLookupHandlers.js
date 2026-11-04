import TechnicianManagementService from "../../../../services/AccountManagementServices/technicianManagementService";
import { isInternalUser } from "../../../../utils/PermissionUtils/perm-utils";
import { isTextOnly } from "../../../../utils/RegexUtils/regexUtils";

export const formatContactInfo = (contact) => {
  const infoLines = [];
  if (contact.email) infoLines.push(contact.email);
  if (contact.phone) infoLines.push(contact.phone);
  return infoLines.join("\n");
};

export const formatDistributionPartnerInfo = (info) => {
  const address = info.billingAddress;
  if (!address || typeof address !== "object") {
    return "";
  }
  return [address.street, address.city, address.state, address.postalCode, address.country]
    .filter(Boolean)
    .join("\n");
};

/**
 * Fetches distribution partner and auto-populates contact for external users.
 * Intended to be called from a useEffect in any contact section component.
 *
 * @param {Object} params
 * @param {string} params.accountId - The external user's account ID
 * @param {Function} params.setFormValues - React state setter for form values
 * @returns {Function} Cleanup function that cancels in-flight state writes
 */
export const fetchExternalUserDefaults = ({ accountId, setFormValues }) => {
  let isCurrent = true;

  (async () => {
    try {
      const response = await TechnicianManagementService.getDistributorPartners({
        accountNumber: accountId,
      });

      if (!isCurrent || !response.data || response.data.length === 0) return;

      const partner = response.data[0];
      const partnerAccountId = partner.fchPartyId;

      if (!isCurrent) return;

      setFormValues((prev) => ({
        ...prev,
        distributionPartner: partner.name,
        distributionPartnerInfo: formatDistributionPartnerInfo(partner),
        distributionPartnerAccountId: partnerAccountId,
      }));

      if (!partnerAccountId) return;

      const contactResponse = await TechnicianManagementService.getContacts({
        accountId: partnerAccountId,
        page: 1,
        limit: 1,
      }).catch(() => null);

      if (!isCurrent) return;

      if (contactResponse?.data && contactResponse.data.length > 0) {
        const contact = contactResponse.data[0];
        setFormValues((prev) => {
          if (prev.contact) return prev;
          return {
            ...prev,
            contact: [contact.firstName, contact.lastName].filter(Boolean).join(" "),
            contactInfo: formatContactInfo(contact),
          };
        });
      }
    } catch {
      // Swallow defaults lookup failures since this is best-effort enrichment.
    }
  })();

  return () => {
    isCurrent = false;
  };
};

/**
 * Creates DP input handler that clears downstream fields on change.
 * Accepts an optional list of additional field keys to clear (e.g. technician fields).
 *
 * @param {Object} params
 * @param {Function} params.setFormValues - state setter
 * @param {Function} params.send - XState send
 * @param {Object} params.validationHelpers - { setFieldInfo, clearFieldMessage }
 * @param {string[]} [params.additionalClearKeys] - extra keys to reset on DP change
 */
export const createDistributionPartnerInputHandler = ({
  setFormValues,
  send,
  validationHelpers,
  additionalClearKeys = [],
}) => {
  const { setFieldInfo, clearFieldMessage } = validationHelpers || {};

  return (event) => {
    const newValue = event.target.value;
    const clearFields = {
      distributionPartner: newValue,
      distributionPartnerInfo: "",
      distributionPartnerAccountId: "",
      contact: "",
      contactInfo: "",
    };
    additionalClearKeys.forEach((key) => {
      clearFields[key] = "";
    });

    setFormValues((prev) => ({ ...prev, ...clearFields }));

    if (clearFieldMessage) {
      clearFieldMessage("distributionPartner");
      clearFieldMessage("contact");
      additionalClearKeys.forEach((key) => clearFieldMessage(key));
    }
    if (newValue.trim().length > 0 && setFieldInfo) {
      setFieldInfo("distributionPartner", "Press 'Enter' to search the Distribution Partner");
    }
    send({ type: "CLOSE_MODAL" });
  };
};

/**
 * Creates contact input handler with text-only validation.
 *
 * @param {Object} params
 * @param {Function} params.setFormValues
 * @param {Function} params.send
 * @param {Object} params.validationHelpers - { setFieldError, setFieldInfo, clearFieldMessage }
 */
export const createContactInputHandler = ({ setFormValues, send, validationHelpers }) => {
  const { setFieldError, setFieldInfo, clearFieldMessage } = validationHelpers || {};

  return (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      contact: newValue,
      contactInfo: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("contact");
    }

    if (newValue.trim().length > 0) {
      if (!isTextOnly(newValue)) {
        if (setFieldError) setFieldError("contact", "Only letters and spaces allowed");
      } else {
        if (setFieldInfo) setFieldInfo("contact", "Press 'Enter' to search the Contact");
      }
    }

    send({ type: "CLOSE_MODAL" });
  };
};

/**
 * Creates handler to open the Distribution Partner search modal.
 *
 * @param {Object} params
 * @param {Function} params.getFormValues - returns current form values
 * @param {Function} params.send
 * @param {Function} params.onSelect - callback when a partner is selected
 */
export const createOpenDistributionPartnerModal = ({ getFormValues, send, onSelect }) => {
  return () => {
    const formValues = getFormValues();
    if (!formValues.distributionPartner) return;
    send({
      type: "OPEN_MODAL",
      modal: "distributionPartner",
      data: { searchValue: formValues.distributionPartner },
      modalHandlers: { onSelect },
    });
  };
};

/**
 * Creates handler for DP selection from modal.
 * Accepts additional keys to clear (e.g. technician fields).
 *
 * @param {Object} params
 * @param {Function} params.setFormValues
 * @param {Function} params.send
 * @param {Object} params.validationHelpers - { clearFieldMessage }
 * @param {string[]} [params.additionalClearKeys]
 */
export const createDistributionPartnerSelectHandler = ({
  setFormValues,
  send,
  validationHelpers,
  additionalClearKeys = [],
}) => {
  const { clearFieldMessage } = validationHelpers || {};

  return (selected) => {
    const clearFields = {
      contact: "",
      contactInfo: "",
    };
    additionalClearKeys.forEach((key) => {
      clearFields[key] = "";
    });

    setFormValues((prev) => ({
      ...prev,
      distributionPartner: selected.name,
      distributionPartnerInfo: formatDistributionPartnerInfo(selected.data),
      distributionPartnerAccountId: selected.data?.fchPartyId || "",
      ...clearFields,
    }));
    if (clearFieldMessage) clearFieldMessage("distributionPartner");
    send({ type: "CLOSE_MODAL" });
  };
};

/**
 * Creates handler to open Contact search modal.
 *
 * @param {Object} params
 * @param {Function} params.getFormValues - returns current form values
 * @param {Function} params.send
 * @param {Function} params.onSelect - callback when a contact is selected
 * @param {Object} params.validationHelpers - { setFieldError }
 */
export const createOpenContactModal = ({ getFormValues, send, onSelect, validationHelpers }) => {
  const { setFieldError } = validationHelpers || {};

  return () => {
    const formValues = getFormValues();
    if (!formValues.contact) return;
    if (isInternalUser() && !formValues.distributionPartnerAccountId) {
      if (setFieldError) {
        setFieldError(
          "contact",
          "Please select a Distribution Partner before searching for contacts."
        );
      }
      return;
    }
    send({
      type: "OPEN_MODAL",
      modal: "contact",
      data: {
        searchValue: formValues.contact,
        accountId: formValues.distributionPartnerAccountId,
      },
      modalHandlers: { onSelect },
    });
  };
};

/**
 * Creates handler for contact selection from modal.
 *
 * @param {Object} params
 * @param {Function} params.setFormValues
 * @param {Function} params.send
 * @param {Object} params.validationHelpers - { clearFieldMessage }
 */
export const createContactSelectHandler = ({ setFormValues, send, validationHelpers }) => {
  const { clearFieldMessage } = validationHelpers || {};

  return (selected) => {
    setFormValues((prev) => ({
      ...prev,
      contact: selected.fullName || "",
      contactInfo: formatContactInfo(selected),
    }));
    if (clearFieldMessage) clearFieldMessage("contact");
    send({ type: "CLOSE_MODAL" });
  };
};

/**
 * Applies shared DP + Contact field updates (handlers, disabled state, icon).
 * Returns an object suitable for spreading into updateFieldsById.
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {Function} params.handleDistributionPartnerInput
 * @param {Function} params.handleOpenDistributionPartnerModal
 * @param {Function} params.handleContactInput
 * @param {Function} params.handleOpenContactModal
 * @param {boolean} [params.isCaseData]
 * @param {boolean} [params.sectionIsDisabled]
 */
export const getContactFieldUpdates = ({
  formValues,
  handleDistributionPartnerInput,
  handleOpenDistributionPartnerModal,
  handleContactInput,
  handleOpenContactModal,
  isCaseData = false,
  sectionIsDisabled = false,
}) => {
  const isInternal = isInternalUser();

  return {
    distributionPartner: (field) => {
      field.disabled = !isInternal || sectionIsDisabled || isCaseData;
      field.onInput = handleDistributionPartnerInput;
      field.onEnterClick = isInternal ? handleOpenDistributionPartnerModal : undefined;
      field.onIconClick = isInternal ? handleOpenDistributionPartnerModal : undefined;
      field.iconForSearch = isInternal && formValues.distributionPartner ? true : false;
    },
    contact: (field) => {
      field.disabled = !(
        formValues.distributionPartner &&
        formValues.distributionPartnerAccountId &&
        !sectionIsDisabled &&
        !isCaseData
      );
      field.onInput = handleContactInput;
      field.onEnterClick = handleOpenContactModal;
      field.onIconClick = handleOpenContactModal;
      field.iconForSearch = formValues.contact ? true : false;
    },
  };
};
