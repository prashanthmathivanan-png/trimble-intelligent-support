import TechnicianManagementService from "../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import {
  isInternalUser,
  getUserRoles,
  getPermissionCache,
} from "../../../../utils/PermissionUtils/perm-utils";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import {
  containsSymbol,
  isTextOnly,
} from "../../../../utils/RegexUtils/regexUtils";

/**
 * Creates a complete requestor form configuration with all handlers and state management
 * Modified to use XState for modal management instead of local state
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */

export const useRequestorForm = (
  componentState,
  stateSetters,
  send,
  fieldsWithBehaviors,
  validationHelpers,
) => {
  const { formValues, machineState } = componentState;

  const { setFormValues } = stateSetters;

  const {
    setFieldValid,
    setFieldInvalid,
    setFieldError,
    setFieldInfo,
    setFieldWarning,
    clearFieldError,
    clearFieldMessage,
    getFieldMessage,
  } = validationHelpers || {};

  // Create a generic input handler to keep the approach consistent with form-utils
  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  // Individual handlers for specific field types
  const handleDistributionPartnerInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: newValue,
      distributionPartnerInfo: "",
      distributionPartnerAccountId: "",
      contact: "",
      contactInfo: "",
      technicianName: "",
      technicianEmail: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("distributionPartner");
      clearFieldMessage("contact");
      clearFieldMessage("technicianName");
    }
    if (newValue.trim().length > 0) {
      setFieldInfo(
        "distributionPartner",
        "Press 'Enter' to search the Distribution Partner",
      );
    }
    send({
      type: "CLOSE_MODAL",
    });
  };

  const handleContactInput = (event) => {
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
        setFieldError("contact", "Only letters and spaces allowed");
      } else {
        setFieldInfo("contact", "Press 'Enter' to search the Contact");
      }
    }

    send({
      type: "CLOSE_MODAL",
    });
  };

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
        setFieldInfo(
          "technicianName",
          "Press 'Enter' to search the Technician",
        );
      }
    }

    send({
      type: "CLOSE_MODAL",
    });
  };

  const handleCustomerNameInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({ ...prev, customerName: newValue }));
  };

  const handlePartnerReferenceNumberInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({ ...prev, partnerReferenceNumber: newValue }));
  };

  // Modal handlers - using XState
  const handleOpenDistributionPartnerModal = () => {
    if (!formValues.distributionPartner) return;
    clearFieldMessage("distributionPartner");
    send({
      type: "OPEN_MODAL",
      modal: "distributionPartner",
      data: { searchValue: formValues.distributionPartner },
      modalHandlers: {
        onSelect: handleDistributionPartnerSelect,
      },
    });
  };

  const formatDistributionPartnerInfo = (info) => {
    const address = info.billingAddress;
    if (!address || typeof address !== "object") {
      return "";
    }
    const addressParts = [
      address.street,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ].filter(Boolean);
    const formattedInfoString = addressParts.join("\n");
    return formattedInfoString;
  };

  const handleDistributionPartnerSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: selected.name,
      distributionPartnerInfo: formatDistributionPartnerInfo(selected.data),
      distributionPartnerAccountId: selected.data?.fchPartyId || "",
      contact: "",
      contactInfo: "",
      technicianName: "",
      technicianEmail: "",
    }));
    clearFieldMessage("distributionPartner");

    send({
      type: "CLOSE_MODAL",
    });
  };

  const handleOpenContactModal = () => {
    if (!formValues.contact) return;
    if (isInternalUser() && !formValues.distributionPartnerAccountId) {
      const errorMessage =
        "Please select a Distribution Partner before searching for contacts.";
      if (setFieldError) {
        setFieldError("contact", errorMessage);
      }
      return;
    }
    clearFieldMessage("contact");
    send({
      type: "OPEN_MODAL",
      modal: "contact",
      data: {
        searchValue: formValues.contact,
        accountId: formValues.distributionPartnerAccountId,
      },
      modalHandlers: {
        onSelect: handleContactSelect,
      },
    });
  };

  const formatContactInfo = (contact) => {
    const infoLines = [];
    if (contact.email) infoLines.push(contact.email);
    if (contact.phone) infoLines.push(contact.phone);
    return infoLines.join("\n");
  };

  const handleContactSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      contact: selected.fullName || "",
      contactInfo: formatContactInfo(selected),
    }));
    clearFieldMessage("contact");
    send({
      type: "CLOSE_MODAL",
    });
  };

  const handleOpenTechnicianModal = () => {
    if (!formValues.technicianName) return;

    const partNumber =
      machineState?.context?.formData?.productInformation?.partNumber;

    if (!partNumber) {
      const errorMessage =
        "Part number required. Complete Product Information section first.";
      if (setFieldError) {
        setFieldError("technicianName", errorMessage);
      }
      return;
    }

    if (isInternalUser() && !formValues.distributionPartnerAccountId) {
      const errorMessage =
        "Please select a Distribution Partner before searching for technicians.";
      if (setFieldError) {
        setFieldError("technicianName", errorMessage);
      }
      return;
    }

    clearFieldMessage("technicianName");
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
    send({
      type: "CLOSE_MODAL",
    });
  };

  const fieldUpdates = {
    distributionPartner: (field) => {
      const isInternal = isInternalUser();
      field.disabled =
        !isInternal ||
        machineState.context?.sectionStatus?.requestor?.isDisabled;
      field.onInput = handleDistributionPartnerInput;
      // Allow Enter key to open modal for internal users
      field.onEnterClick = isInternal
        ? handleOpenDistributionPartnerModal
        : undefined;
      // Allow icon click to open modal for internal users
      field.onIconClick = isInternal
        ? handleOpenDistributionPartnerModal
        : undefined;
      // Show search icon only for internal users when there's a value
      field.iconForSearch =
        isInternal && formValues.distributionPartner ? true : false;
    },
    contact: (field) => {
      field.onInput = handleContactInput;
      field.onEnterClick = handleOpenContactModal;
      field.onIconClick = handleOpenContactModal;
      field.iconForSearch = formValues.contact ? true : false;
    },
    technicianName: (field) => {
      field.onInput = handleTechnicianNameInput;
      field.onEnterClick = handleOpenTechnicianModal;
      field.onIconClick = handleOpenTechnicianModal;
      field.iconForSearch = formValues.technicianName ? true : false;
    },
    customerName: (field) => {
      field.onInput = handleCustomerNameInput;
    },
    partnerReferenceNumber: (field) => {
      field.onInput = handlePartnerReferenceNumberInput;
    },
  };

  // Configure fields with handlers (matrix behaviors already applied)
  const fields = updateFieldsById(fieldsWithBehaviors, fieldUpdates);

  return {
    handlers: {
      // Individual handlers for direct access
      handleDistributionPartnerInput,
      handleContactInput,
      handleTechnicianNameInput,

      // Modal handlers
      handleOpenDistributionPartnerModal,
      handleOpenContactModal,
      handleOpenTechnicianModal,

      // Generic handler for form-utils pattern
      handleInputChange,
    },
    fields,
  };
};
