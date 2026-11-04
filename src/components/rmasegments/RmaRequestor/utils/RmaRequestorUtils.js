import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";

import { isInternalUser } from "../../../../utils/PermissionUtils/perm-utils";

import {
  formatContactInfo,
  formatDistributionPartnerInfo,
} from "../../../ticketsegments/shared/contactLookup/contactLookupHandlers";

import { isTextOnly } from "../../../../utils/RegexUtils/regexUtils";
import { isManualReturnAddressValid } from "../../../../utils/ReturnAddressUtils/returnAddressValidation";

export const formatReturnAddressInfo = (address = {}) => {
  const lines = [
    address.recipientName,
    address.addressLine1,
    address.addressLine2,
    [address.city, address.state].filter(Boolean).join(", "),
    address.postalCode,
    address.countryName,
  ].filter(Boolean);

  return lines.join("\n");
};

export const buildReturnAddressSelection = (address = {}) => ({
  addressId: address.addressId || "",
  recipientName: address.recipientName || "",
  addressLine1: address.addressLine1 || "",
  addressLine2: address.addressLine2 || "",
  city: address.city || "",
  state: address.state || "",
  countryName: address.countryName || "",
  postalCode: address.postalCode || "",
  saveToAccountProfile: address.saveToAccountProfile || false,
});

export const EMPTY_RETURN_ADDRESS_SELECTION = buildReturnAddressSelection({});

export const isReturnAddressValid = (formValues = {}) => {
  const { returnAddress, returnAddressInfo, returnAddressSelection, returnAddressSource } =
    formValues;

  if (!returnAddress?.trim() || !returnAddressInfo?.trim()) {
    return false;
  }

  if (returnAddressSource === "manual") {
    return isManualReturnAddressValid(returnAddressSelection);
  }

  return Boolean(returnAddressSelection?.addressId);
};

const resetReturnAddressState = {
  returnAddress: "",
  returnAddressInfo: "",
  returnAddressSelection: {},
  returnAddressUiMode: "search",
  returnAddressSource: "none",
  returnAddressFormDraft: {},
};

/**
 * Rehydrates return-address display fields from saved machine/draft data.
 * @param {Object} savedReturnAddress - `formData.rmaRequestor.returnAddress` selection object
 * @returns {Object} UI state fields for return address
 */
export const getSavedReturnAddressState = (savedReturnAddress = {}) => {
  const selection = buildReturnAddressSelection(savedReturnAddress);
  const hasManualAddress =
    !selection.addressId &&
    Boolean(
      selection.recipientName ||
      selection.addressLine1 ||
      selection.city ||
      selection.state ||
      selection.countryName ||
      selection.postalCode
    );

  if (hasManualAddress) {
    return {
      returnAddress: "New Address",
      returnAddressInfo: formatReturnAddressInfo(selection),
      returnAddressSelection: selection,
      returnAddressUiMode: "savedManual",
      returnAddressSource: "manual",
      returnAddressFormDraft: {},
    };
  }

  if (selection.addressId) {
    return {
      returnAddress: selection.recipientName || "",
      returnAddressInfo: formatReturnAddressInfo(selection),
      returnAddressSelection: selection,
      returnAddressUiMode: "search",
      returnAddressSource: "api",
      returnAddressFormDraft: {},
    };
  }

  return { ...resetReturnAddressState };
};

export const useRmaRequestorForm = (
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

  const handleDistributionPartnerInput = (event) => {
    const newValue = event.target.value;

    setFormValues((prev) => ({
      ...prev,
      distributionPartner: newValue,
      distributionPartnerInfo: "",
      distributionPartnerAccountId: "",
      contact: "",
      contactInfo: "",
      ...resetReturnAddressState,
    }));

    if (clearFieldMessage) {
      clearFieldMessage("distributionPartner");
      clearFieldMessage("contact");
      clearFieldMessage("returnAddress");
    }

    if (newValue.trim().length > 0) {
      setFieldInfo("distributionPartner", "Press 'Enter' to search the Distribution Partner");
    }

    send({ type: "CLOSE_MODAL" });
  };

  const handleDistributionPartnerSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: selected.name,
      distributionPartnerInfo: formatDistributionPartnerInfo(selected.data),
      distributionPartnerAccountId: selected.data?.fchPartyId || "",
      contact: "",
      contactInfo: "",
      ...resetReturnAddressState,
    }));

    clearFieldMessage("distributionPartner");

    send({ type: "CLOSE_MODAL" });
  };

  const handleOpenDistributionPartnerModal = () => {
    if (!formValues.distributionPartner) return;

    send({
      type: "OPEN_MODAL",
      modal: "distributionPartner",
      data: { searchValue: formValues.distributionPartner },
      modalHandlers: { onSelect: handleDistributionPartnerSelect },
    });
  };

  const handleContactInput = (event) => {
    const newValue = event.target.value;

    setFormValues((prev) => ({
      ...prev,
      contact: newValue,
      contactInfo: "",
      ...resetReturnAddressState,
    }));

    if (clearFieldMessage) clearFieldMessage("contact");

    if (newValue.trim().length > 0) {
      if (!isTextOnly(newValue)) {
        setFieldError("contact", "Only letters and spaces allowed");
      } else {
        setFieldInfo("contact", "Press 'Enter' to search the Contact");
      }
    }

    send({ type: "CLOSE_MODAL" });
  };

  const handleContactSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      contact: selected.fullName || "",
      contactInfo: formatContactInfo(selected),
      ...resetReturnAddressState,
    }));

    clearFieldMessage("contact");

    send({ type: "CLOSE_MODAL" });
  };

  const handleOpenContactModal = () => {
    if (!formValues.contact) return;

    if (isInternalUser() && !formValues.distributionPartnerAccountId) {
      setFieldError(
        "contact",
        "Please select a Distribution Partner before searching for contacts."
      );

      return;
    }

    send({
      type: "OPEN_MODAL",
      modal: "contact",
      data: {
        searchValue: formValues.contact,
        accountId: formValues.distributionPartnerAccountId,
      },
      modalHandlers: { onSelect: handleContactSelect },
    });
  };

  const handleReturnAddressInput = (event) => {
    const newValue = event.target.value;

    setFormValues((prev) => ({
      ...prev,
      returnAddress: newValue,
      returnAddressInfo: "",
      returnAddressSelection: {},
      returnAddressUiMode: "search",
      returnAddressSource: "none",
      returnAddressFormDraft: {},
    }));

    if (clearFieldMessage) clearFieldMessage("returnAddress");

    if (newValue.trim().length > 0) {
      setFieldInfo("returnAddress", "Press 'Enter' to search the Return Address");
    }

    send({ type: "CLOSE_MODAL" });
  };

  const handleReturnAddressSelect = (selected) => {
    const selection = buildReturnAddressSelection(selected.data);

    setFormValues((prev) => ({
      ...prev,
      returnAddress: selected.name || selection.recipientName || "",
      returnAddressInfo: formatReturnAddressInfo(selection),
      returnAddressSelection: selection,
      returnAddressUiMode: "search",
      returnAddressSource: "api",
      returnAddressFormDraft: {},
    }));

    clearFieldMessage("returnAddress");

    send({ type: "CLOSE_MODAL" });
  };

  const handleOpenReturnAddressModal = () => {
    if (!formValues.distributionPartnerAccountId) {
      setFieldError(
        "returnAddress",
        "Please select a Distribution Partner before searching for return addresses."
      );

      return;
    }

    send({
      type: "OPEN_MODAL",
      modal: "returnAddress",
      data: {
        searchValue: formValues.returnAddress,
        accountId: formValues.distributionPartnerAccountId,
      },
      modalHandlers: { onSelect: handleReturnAddressSelect },
    });
  };

  const handlePartnerReferenceNumberInput = (event) => {
    setFormValues((prev) => ({ ...prev, partnerReferenceNumber: event.target.value }));
  };

  const handleCreateNewAddress = () => {
    if (!formValues.distributionPartnerAccountId) {
      setFieldError(
        "returnAddress",
        "Please select a Distribution Partner before creating a new address."
      );
      return;
    }

    setFormValues((prev) => ({
      ...prev,
      returnAddressUiMode: "form",
      returnAddressFormDraft: { ...prev.returnAddressSelection },
      returnAddressSelection: { ...EMPTY_RETURN_ADDRESS_SELECTION },
    }));
    send({ type: "CLOSE_MODAL" });
    clearFieldMessage("returnAddress");
  };

  const handleReturnAddressFormChange = (fieldName, value) => {
    setFormValues((prev) => ({
      ...prev,
      returnAddressSelection: {
        ...prev.returnAddressSelection,
        [fieldName]: value,
      },
    }));
  };

  const handleReturnAddressFormDone = () => {
    const selection = buildReturnAddressSelection({
      ...formValues.returnAddressSelection,
      addressId: "",
      saveToAccountProfile: false,
    });

    if (!isManualReturnAddressValid(selection)) {
      return;
    }

    setFormValues((prev) => ({
      ...prev,
      returnAddress: "New Address",
      returnAddressInfo: formatReturnAddressInfo(selection),
      returnAddressSelection: selection,
      returnAddressSource: "manual",
      returnAddressUiMode: "savedManual",
      returnAddressFormDraft: {},
    }));

    clearFieldMessage("returnAddress");
  };

  const handleReturnAddressFormCancel = () => {
    if (formValues.returnAddressSource === "manual" && formValues.returnAddressFormDraft) {
      setFormValues((prev) => ({
        ...prev,
        returnAddressSelection: { ...prev.returnAddressFormDraft },
        returnAddressFormDraft: {},
        returnAddressUiMode: "savedManual",
      }));
      return;
    }

    const draft = formValues.returnAddressFormDraft || {};

    if (draft.addressId) {
      setFormValues((prev) => ({
        ...prev,
        returnAddress: draft.recipientName || "",
        returnAddressInfo: formatReturnAddressInfo(draft),
        returnAddressSelection: { ...draft },
        returnAddressUiMode: "search",
        returnAddressSource: "api",
        returnAddressFormDraft: {},
      }));
      clearFieldMessage("returnAddress");
      return;
    }

    setFormValues((prev) => ({
      ...prev,
      ...resetReturnAddressState,
    }));
    clearFieldMessage("returnAddress");
  };

  const handleReturnAddressEdit = () => {
    setFormValues((prev) => ({
      ...prev,
      returnAddressFormDraft: { ...prev.returnAddressSelection },
      returnAddressUiMode: "form",
    }));
  };

  const handleReturnAddressDelete = () => {
    setFormValues((prev) => ({
      ...prev,
      ...resetReturnAddressState,
    }));
    clearFieldMessage("returnAddress");
  };

  const fieldUpdates = {
    distributionPartner: (field) => {
      const isInternal = isInternalUser();

      field.disabled = !isInternal || machineState.context?.sectionStatus?.rmaRequestor?.isDisabled;
      field.onInput = handleDistributionPartnerInput;
      field.onEnterClick = isInternal ? handleOpenDistributionPartnerModal : undefined;
      field.onIconClick = isInternal ? handleOpenDistributionPartnerModal : undefined;
      field.iconForSearch = isInternal && formValues.distributionPartner ? true : false;
    },

    contact: (field) => {
      field.disabled = !(
        formValues.distributionPartner &&
        formValues.distributionPartnerAccountId &&
        !machineState.context?.sectionStatus?.rmaRequestor?.isDisabled &&
        !isCaseData
      );
      field.onInput = handleContactInput;
      field.onEnterClick = handleOpenContactModal;
      field.onIconClick = handleOpenContactModal;
      field.iconForSearch = formValues.contact ? true : false;
    },

    partnerReferenceNumber: (field) => {
      field.onInput = handlePartnerReferenceNumberInput;
    },
  };

  const fields = updateFieldsById(fieldsWithBehaviors, fieldUpdates);

  return {
    handlers: {
      handleInputChange,
      handleDistributionPartnerInput,
      handleContactInput,
      handleOpenDistributionPartnerModal,
      handleOpenContactModal,
      handleReturnAddressInput,
      handleOpenReturnAddressModal,
      handleCreateNewAddress,
      handleReturnAddressFormChange,
      handleReturnAddressFormDone,
      handleReturnAddressFormCancel,
      handleReturnAddressEdit,
      handleReturnAddressDelete,
    },
    fields,
  };
};
