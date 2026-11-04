import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { CIVIL_CONSTRUCTION_CORE_APPLICATIONS } from "../../../../enums/supportTicketEnum";
import {
  ATTACHMENT_FOOTER_BY_CORE_APPLICATION,
  ATTACHMENT_FOOTER_BY_BUSINESS_SECTOR,
} from "../../../../enums/attachmentFooterEnum";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import { getProductDetails } from "../../../../services/ProductManagementServices/productService";
import { getProductDetailsSerialOverride } from "../../../ticketsegments/ProductInformation/utils/ProductInformationUtils";
import { CASE_TYPE_CONFIG, CASE_TYPES } from "../../../../enums/caseTypes";
import {
  FIELDS_WITH_SERIAL_NUMBER_VALIDATION,
  isCivilConstruction,
} from "../../../../domain/SupportTicket/businessRules";
import {
  attachSerialTypeahead,
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  readAutocompleteTypedValue,
  SUPPORT_SERIAL_COMMIT_HINT,
} from "../../../ticketsegments/shared/productLookup/serialTypeaheadField";

/**
 * Case-insensitive check for whether a part number exists in the options list.
 */
export const partNumberMatchesOption = (options, partNumber) =>
  options.some((option) => option.value?.toLowerCase() === (partNumber ?? "").toLowerCase());

/**
 * Attachment footer copy for the Problem files field.
 * Core application messages take precedence; business sector is the fallback.
 * Returns an empty string when neither has a defined message.
 */
export const getAttachmentFooterText = (coreApplication, businessSector) =>
  ATTACHMENT_FOOTER_BY_CORE_APPLICATION[coreApplication] ||
  ATTACHMENT_FOOTER_BY_BUSINESS_SECTOR[businessSector] ||
  "";

/**
 * Paired case-data fields share a row. Expand only when the partner field is
 * not shown. A visible partner — including one whose value is "" — stays
 * half width.
 */
const isPartnerFieldShown = (fields, partnerId) => {
  const partnerField = fields.find((field) => field.id === partnerId);
  if (!partnerField) {
    return false;
  }
  return partnerField.showWhen !== false;
};

const isFullWidthWhenPartnerMissing = (isCaseData, fields, partnerId) =>
  Boolean(isCaseData && !isPartnerFieldShown(fields, partnerId));

/**
 * Wires handlers onto the Problem section fields.
 *
 * Subject/description are simple text inputs; attachments track upload/removal.
 * serialNumber and partNumber reuse the ProductInformation chained lookup
 * (serial -> part options -> product details) but only for validation: no
 * product/warranty details are populated. Both fields are optional, so an empty
 * value is fine; a non-empty value must validate (see ProblemConditions which
 * makes them conditionally required) or the section stays invalid.
 * productName opens a side-table search panel (like distributionPartner).
 *
 * @param {Object} componentState - { formValues, partNumberOptions, disabledFields, loadingStates }
 * @param {Object} stateSetters - { setFormValues, setPartNumberOptions, setDisabledFields, setLoadingStates }
 * @param {Object} machineState - XState machine state (for draftId on downloads)
 * @param {Function} send - XState send function (for opening the productName modal)
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - From useFieldValidationState
 * @returns {Object} - { handlers, fields }
 */
export const useProblemForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const {
    formValues = {},
    partNumberOptions = [],
    disabledFields = {},
    loadingStates = {},
    serialTypeahead = {},
  } = componentState || {};
  const {
    setFormValues,
    setPartNumberOptions = () => {},
    setDisabledFields = () => {},
    setLoadingStates = () => {},
    setSerialSearchCounter = () => {},
  } = stateSetters || {};
  const { setFieldError, setFieldInfo, clearFieldMessage = () => {} } = validationHelpers || {};

  const serialized = (formValues.serialNumber ?? "").trim().length > 0;

  const handleInputChange = (event) => {
    const name = event?.target?.name;
    const typeahead = serialTypeahead[name];
    const value = typeahead ? readAutocompleteTypedValue(event) : event?.target?.value;

    if (
      typeahead &&
      !beginSerialTypeaheadEdit(typeahead, value, {
        setFieldInfo,
        fieldId: name,
        message: SUPPORT_SERIAL_COMMIT_HINT,
      })
    ) {
      return;
    }

    setFormValues((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "serialNumber") {
        next.serialValidated = false;
        next.partNumber = "";
        next.partValidated = false;
      }
      if (name === "partNumber") {
        next.partValidated = false;
      }
      if (name === "productName") {
        next.productNameLabel = value;
        next.productNameValue = "";
        next.productFamilyLabel = "";
        next.productFamilyValue = "";
      }
      if (FIELDS_WITH_SERIAL_NUMBER_VALIDATION.includes(name)) {
        next[`${name}Validated`] = false;
        next.partNumber = "";
      }
      return next;
    });

    if (name === "serialNumber") {
      clearSerialMessageWhenEmpty(clearFieldMessage, name, value);
      setPartNumberOptions([]);
      setDisabledFields((prev) => ({ ...prev, partNumber: true }));
    }

    if (name === "partNumber") {
      clearFieldMessage(name);
      if (value.trim().length > 0 && setFieldInfo) {
        setFieldInfo("partNumber", "Press 'Enter' to validate the part number");
      }
    }

    if (FIELDS_WITH_SERIAL_NUMBER_VALIDATION.includes(name)) {
      clearSerialMessageWhenEmpty(clearFieldMessage, name, value);
      setPartNumberOptions([]);
    }
  };

  const handlePartNumberError = (err, partNumber) => {
    if (err.statusCode === 400 && err.message) {
      setFieldError?.("partNumber", err.message);
      return;
    }
    if (err.message?.includes("not found") || err.statusCode === 404) {
      setFieldError?.("partNumber", `No product found for part number "${partNumber}"`);
      return;
    }
    if (err.message?.includes("Authentication") || err.message?.includes("Unauthorized")) {
      setFieldError?.("partNumber", "Authentication error: Please log in again to continue.");
      return;
    }
    setFieldError?.("partNumber", "Not a valid part number. Please try again.");
  };

  const handlePartNumberBlur = async (e) => {
    const autoSelectedPartNumber = e?.detail?.value;
    const partNumber = autoSelectedPartNumber ? autoSelectedPartNumber : formValues.partNumber;
    const serialNumber = Object.hasOwn(e?.detail ?? {}, "serialNumber")
      ? (e.detail.serialNumber ?? "")
      : formValues.serialNumber;

    if (e?.target && autoSelectedPartNumber) {
      e.target.value = autoSelectedPartNumber;
    }

    if (!partNumber) {
      setFieldError?.("partNumber", "Please select a valid part number");
      setFormValues((prev) => ({ ...prev, partValidated: false }));
      return;
    }

    setFormValues((prev) => ({ ...prev, partNumber }));

    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      setLoadingStates((prev) => ({ ...prev, partNumber: true }));

      const response = await getProductDetails(
        serialNumber,
        partNumber,
        CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue
      );

      if (response && response.data) {
        clearFieldMessage("partNumber");
        const canonicalSerial = getProductDetailsSerialOverride(response.data);
        setFormValues((prev) => ({
          ...prev,
          partValidated: true,
          ...(canonicalSerial !== null ? { serialNumber: canonicalSerial } : {}),
        }));
      } else {
        setFieldError?.("partNumber", "Not a valid part number. Please try again.");
        setFormValues((prev) => ({ ...prev, partValidated: false }));
      }
    } catch (err) {
      setFormValues((prev) => ({ ...prev, partValidated: false }));
      handlePartNumberError(err, partNumber);
    } finally {
      setLoadingStates((prev) => ({ ...prev, partNumber: false }));
    }
  };

  const clearEmptySerialState = () => {
    clearFieldMessage("serialNumber");
    setPartNumberOptions([]);
    setFormValues((prev) => ({ ...prev, serialValidated: false }));
  };

  const applyPartOptions = (options) => {
    setPartNumberOptions(options);
    setDisabledFields((prev) => ({ ...prev, partNumber: false }));
    clearFieldMessage("serialNumber");
    setFormValues((prev) => ({ ...prev, serialValidated: true }));
  };

  const schedulePartNumberBlur = (partNumber, serialNumber) => {
    setFormValues((prev) => ({ ...prev, partNumber }));
    setTimeout(() => {
      handlePartNumberBlur({ detail: { value: partNumber, serialNumber } });
    }, 100);
  };

  const loadPartOptionsForSerial = async (serialNumber) => {
    const options = await getPartNumbers(serialNumber);
    if (!options || options.length === 0) {
      setFieldError?.("serialNumber", `No part numbers found for "${serialNumber}"`);
      setFormValues((prev) => ({ ...prev, serialValidated: false }));
      setDisabledFields((prev) => ({ ...prev, partNumber: true }));
      return [];
    }

    applyPartOptions(options);
    return options;
  };

  const handleSerialLookupError = (err) => {
    setPartNumberOptions([]);
    setFormValues((prev) => ({ ...prev, serialValidated: false, partNumber: "" }));

    const errorMessage =
      err.message?.includes("Authentication") || err.message?.includes("Unauthorized")
        ? "Authentication error: Please log in again to continue."
        : "Failed to validate the serial number. Please try again.";

    setFieldError?.("serialNumber", errorMessage);
  };

  const clearIsolatedSerialDerivedState = (id) => {
    setFormValues((prev) => ({
      ...prev,
      partNumber: "",
      [`${id}Validated`]: false,
    }));
  };

  const isSerialFieldValid = async (id, directSerialValue) => {
    const value = (directSerialValue ?? formValues?.[id] ?? "").trim();
    if (!value) {
      clearIsolatedSerialDerivedState(id);
      return false;
    }

    const businessSector =
      formValues.businessSector ||
      machineState?.context?.formData?.basicInformation?.businessSector;
    const isCivilConstructionSerial = isCivilConstruction(businessSector);
    const invalidSerialMessage = isCivilConstructionSerial
      ? "Could not verify serial number. Please enter it in the ticket Description to submit your request."
      : "Serial number is not valid";

    setLoadingStates((prev) => ({ ...prev, [id]: true }));

    try {
      const options = await getPartNumbers(value);
      const hasParts = Array.isArray(options) && options.length > 0;

      if (!hasParts) {
        setFormValues((prev) => ({
          ...prev,
          [`${id}Validated`]: false,
        }));
        setFieldError?.(id, invalidSerialMessage);
        return false;
      }

      const partNumber = options[0].value;

      try {
        const response = await getProductDetails(
          value,
          partNumber,
          CASE_TYPE_CONFIG[CASE_TYPES.SUPPORT_TICKET].apiValue
        );

        if (!response?.data) {
          setFormValues((prev) => ({ ...prev, [`${id}Validated`]: false }));
          setFieldError?.(id, invalidSerialMessage);
          return false;
        }

        const canonicalSerial = getProductDetailsSerialOverride(response.data);

        // IMPORTANT: Removing the part number update from here will lead to submission failure due to Salesforce validation rules.
        setFormValues((prev) => ({
          ...prev,
          partNumber,
          [`${id}Validated`]: true,
          ...(canonicalSerial !== null ? { [id]: canonicalSerial } : {}),
        }));
        clearFieldMessage(id);
        return true;
      } catch (error) {
        setFormValues((prev) => ({ ...prev, [`${id}Validated`]: false }));
        const errorMessage =
          !isCivilConstructionSerial && error.statusCode === 400 && error.message
            ? error.message
            : invalidSerialMessage;
        setFieldError?.(id, errorMessage);
        return false;
      }
    } catch {
      setFormValues((prev) => ({ ...prev, [`${id}Validated`]: false }));
      setFieldError?.(
        id,
        isCivilConstructionSerial
          ? invalidSerialMessage
          : "Failed to validate the serial number. Please try again."
      );
      return false;
    } finally {
      setLoadingStates((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDraftSerialNumberBlur = async (serialNumberValue, partNumberValue) => {
    const serialNumber = serialNumberValue?.trim() ?? "";
    if (!serialNumber) {
      clearEmptySerialState();
      if (partNumberValue) {
        schedulePartNumberBlur(partNumberValue, serialNumber);
      }
      return;
    }

    try {
      const options = await loadPartOptionsForSerial(serialNumber);
      if (!options.length || !partNumberValue) {
        return;
      }

      if (partNumberMatchesOption(options, partNumberValue)) {
        schedulePartNumberBlur(partNumberValue, serialNumber);
        return;
      }

      setFieldError?.("partNumber", "Please provide a valid part number");
    } catch (err) {
      handleSerialLookupError(err);
    }
  };

  const handleDraftSerialFieldBlur = async (id, value) => {
    if (!value) {
      clearIsolatedSerialDerivedState(id);
      return false;
    }

    try {
      const isValid = await isSerialFieldValid(id, value);
      if (!isValid) {
        setFormValues((prev) => ({ ...prev, [`${id}Validated`]: false }));
      }
    } catch {
      setFormValues((prev) => ({ ...prev, [`${id}Validated`]: false }));
    }
  };

  const handleSerialNumberBlur = async (serialOverride) => {
    const serialNumber = String(serialOverride ?? formValues.serialNumber ?? "").trim();
    serialTypeahead.serialNumber?.clearSuggestions?.();
    if (!serialNumber) {
      clearEmptySerialState();
      return;
    }

    try {
      clearFieldMessage("serialNumber");
      setSerialSearchCounter((prev) => prev + 1);
      setLoadingStates((prev) => ({ ...prev, serialNumber: true }));
      setPartNumberOptions([]);
      setFormValues((prev) => ({
        ...prev,
        serialNumber,
        partNumber: "",
        partValidated: false,
      }));

      const options = await loadPartOptionsForSerial(serialNumber);
      if (options.length === 1) {
        schedulePartNumberBlur(options[0].value, serialNumber);
      }
    } catch (err) {
      handleSerialLookupError(err);
    } finally {
      setLoadingStates((prev) => ({ ...prev, serialNumber: false }));
    }
  };

  const handleProductNameSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      productName: selected?.productNameLabel || selected?.name || "",
      productNameLabel: selected?.productNameLabel || selected?.name || "",
      productNameValue: selected?.productNameValue || "",
      productFamilyLabel: selected?.productFamilyLabel || "",
      productFamilyValue: selected?.productFamilyValue || "",
    }));
    clearFieldMessage("productName");
    send?.({ type: "CLOSE_MODAL" });
  };

  const handleOpenProductNameModal = () => {
    const recordTypeId = machineState?.context?.formData?.basicInformation?.recordTypeId || "";
    send?.({
      type: "OPEN_MODAL",
      modal: "productName",
      data: {
        searchValue: formValues.productName || "",
        recordTypeId,
      },
      modalHandlers: { onSelect: handleProductNameSelect },
    });
  };

  const isAttachmentMetadata = (item) =>
    item && typeof item === "object" && "attachmentId" in item && "fileName" in item;

  const handleFilesChange = (event) => {
    const { name, value } = event.target;
    const newFiles = Array.isArray(value) ? value : [];

    setFormValues((prev) => {
      const previousFiles = prev.files || [];

      const removedAttachments = previousFiles
        .filter((item) => isAttachmentMetadata(item))
        .filter((item) => !newFiles.some((f) => f.attachmentId === item.attachmentId));

      const deletedAttachmentIds = [
        ...(prev.deletedAttachmentIds || []),
        ...removedAttachments.map((a) => a.attachmentId),
      ];

      return {
        ...prev,
        [name]: newFiles,
        deletedAttachmentIds,
      };
    });
  };

  const handleDownloadAttachment = async (attachment) => {
    if (!attachment || !attachment.attachmentId) {
      return;
    }

    const draftId = machineState?.context?.draftId;
    if (!draftId) {
      return;
    }

    try {
      await AttachmentService.downloadAttachment({
        draftId,
        attachmentId: attachment.attachmentId,
        fileName: attachment.fileName,
      });
    } catch {
      // Silent: attachment download failures should not block the flow.
    }
  };

  const commitIsolatedSerial = (id) => (serialOverride) => {
    const value = String(serialOverride ?? formValues[id] ?? "");
    serialTypeahead[id]?.clearSuggestions?.();
    if (serialOverride !== undefined) {
      setFormValues((prev) => ({ ...prev, [id]: value }));
    }
    return isSerialFieldValid(id, value);
  };

  const wireInventorySerialField = (field, commit) => {
    attachSerialTypeahead(field, serialTypeahead[field.id], {
      lookupLoading: loadingStates[field.id],
      commit,
      onValueChange: (value) => handleInputChange({ target: { name: field.id, value } }),
    });
  };

  const fields = updateFieldsById(fieldsWithBehaviors, {
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    description: (field) => {
      field.onInput = handleInputChange;
    },
    serialNumberOfTheGNSSReceiver: (field) => {
      wireInventorySerialField(field, commitIsolatedSerial(field.id));
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "gnssReceiverFirmwareVersion"
      );
    },
    gnssReceiverFirmwareVersion: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "serialNumberOfTheGNSSReceiver"
      );
    },
    serialNumberOfTheTotalStation: (field) => {
      wireInventorySerialField(field, commitIsolatedSerial(field.id));
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "totalStationFirmwareVersion"
      );
    },
    totalStationFirmwareVersion: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "serialNumberOfTheTotalStation"
      );
    },
    serialNumberOfTheDataCollector: (field) => {
      wireInventorySerialField(field, commitIsolatedSerial(field.id));
      field.fullWidth =
        formValues?.coreApplication === CIVIL_CONSTRUCTION_CORE_APPLICATIONS?.DATA_COLLECTOR;
    },
    siteworksVersionNumber: (field) => {
      field.onInput = handleInputChange;
    },
    isLicensingIssue: (field) => {
      field.value = formValues?.isLicensingIssue;
      field.onInput = handleInputChange;
    },
    tidOrLicensedSerialNumber: (field) => {
      field.onInput = handleInputChange;
    },
    tbcVersionNumber: (field) => {
      field.onInput = handleInputChange;
    },
    trimbleSerialNumbersForAllAffectedDevices: (field) => {
      field.onInput = handleInputChange;
    },
    sourceOfDesignOrProjectData: (field) => {
      field.onInput = handleInputChange;
    },
    worksManagerAccountName: (field) => {
      field.onInput = handleInputChange;
    },
    shortOrganizationName: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "projectName"
      );
    },
    projectName: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "shortOrganizationName"
      );
    },
    machineManufacturer: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "machineModel"
      );
    },
    machineModel: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "machineManufacturer"
      );
    },
    machineCondition: (field) => {
      field.onInput = handleInputChange;
    },
    machineFactoryFitLevel: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "machineSerialNumber"
      );
    },
    machineSerialNumber: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "machineFactoryFitLevel"
      );
    },
    machineType: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "baseRoverSetup"
      );
    },
    baseRoverSetup: (field) => {
      field.onInput = handleInputChange;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "machineType"
      );
    },
    serialNumber: (field) => {
      wireInventorySerialField(field, handleSerialNumberBlur);
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "partNumber"
      );
    },
    partNumber: (field) => {
      field.items = partNumberOptions;
      field.autoOpen =
        partNumberOptions.length > 1 &&
        !partNumberMatchesOption(partNumberOptions, formValues.partNumber);
      field.shouldCloseMenu = !serialized || formValues.partValidated;
      field.onInput = handleInputChange;
      field.onItemSelect = serialized ? handlePartNumberBlur : null;
      field.onEnterClick = !serialized ? handlePartNumberBlur : null;
      field.iconForSearch = !disabledFields.partNumber;
      field.isLoading = loadingStates.partNumber;
      field.fullWidth = isFullWidthWhenPartnerMissing(
        formValues?.isCaseData,
        fieldsWithBehaviors,
        "serialNumber"
      );
    },
    productName: (field) => {
      field.onInput = handleInputChange;
      field.onIconClick = handleOpenProductNameModal;
      field.onEnterClick = handleOpenProductNameModal;
    },
    files: (field) => {
      field.onInput = handleInputChange;
      field.onFileSelect = handleFilesChange;
      field.onDownload = handleDownloadAttachment;
      field.footerText = getAttachmentFooterText(
        formValues?.coreApplication ||
          machineState?.context?.formData?.basicInformation?.coreApplication,
        formValues?.businessSector ||
          machineState?.context?.formData?.basicInformation?.businessSector
      );
    },
  });

  return {
    handlers: {
      handleInputChange,
      handleFilesChange,
      handleDownloadAttachment,
      handleSerialNumberBlur,
      handlePartNumberBlur,
      handleOpenProductNameModal,
      handleDraftSerialNumberBlur,
      handleDraftSerialFieldBlur,
      isSerialFieldValid,
    },
    fields,
  };
};
