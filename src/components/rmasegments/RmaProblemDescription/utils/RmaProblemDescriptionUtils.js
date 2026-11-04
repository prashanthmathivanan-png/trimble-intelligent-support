import failureService from "../../../../services/ProductManagementServices/failureService";
import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { getServiceBulletins } from "../../../../services/ProductManagementServices/productService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";
import { CASE_TYPES } from "../../../../enums/caseTypes";
import {
  transformServiceBulletinsFromModal,
  getServiceBulletinsTableColumns,
  getServiceBulletinDescription,
} from "../../../ticketsegments/ProblemDescription/data/ServiceBulletinsTableConfig";

export const getDefaultQuantity = (productInformation, savedQuantity) => {
  const parsed = parseFloat(savedQuantity);
  if (Number.isFinite(parsed) && parsed > 0) return savedQuantity;

  const isReplacement = productInformation?.resolvedCaseType === CASE_TYPES.RMA_REPLACEMENT;
  const isNonSerialized = productInformation?.isSerialized === false;

  return isReplacement && isNonSerialized ? 1 : "";
};

export const validatePersistedServiceBulletin = async ({
  partNumber,
  serialNumber,
  persistedBulletinId,
  setFormValues,
  setFieldInfo,
  setFieldError,
  setFieldMessage,
  setFieldValid,
}) => {
  if (!persistedBulletinId || !partNumber) return;

  try {
    setFieldInfo("serviceBulletins", "Validating service bulletin...");
    const response = await getServiceBulletins(partNumber, serialNumber);

    if (!response?.data || !Array.isArray(response.data)) {
      return;
    }

    const matchedBulletin = response.data.find(
      (bulletin) => bulletin.serviceBulletinNumber === persistedBulletinId
    );

    if (!matchedBulletin) {
      setFormValues((prev) => ({
        ...prev,
        serviceBulletins: [],
        bulletinDescription: "",
      }));
      setFieldError(
        "serviceBulletins",
        `The service bulletin "${persistedBulletinId}" is no longer available.`
      );
      return;
    }

    const [mappedBulletin] = transformServiceBulletinsFromModal([matchedBulletin]);

    setFormValues((prev) => ({
      ...prev,
      serviceBulletins: mappedBulletin ? [mappedBulletin] : [],
      bulletinDescription: mappedBulletin ? getServiceBulletinDescription(mappedBulletin) : "",
    }));
    setFieldMessage("serviceBulletins", "", null);
    setFieldValid("serviceBulletins");
  } catch {
    setFieldError(
      "serviceBulletins",
      "Could not validate service bulletins. Please verify the bulletin manually."
    );
  }
};

/**
 * Creates a complete RMA Problem form configuration with all handlers and state management.
 *
 * @param {Object} componentState - `{ formValues, symptomItems, failureItems, loadingStates }`
 * @param {Object} stateSetters - `{ setFormValues, setFailureItems, setLoadingStates }`
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */
export const useRmaProblemDescriptionForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const { formValues, requestReasonItems, symptomItems, failureItems, loadingStates } =
    componentState;
  const { setFormValues, setFailureItems, setLoadingStates } = stateSetters;

  const { setFieldValid, setFieldError, clearFieldError, clearFieldMessage } =
    validationHelpers || {};

  const transformRequestReasonItems = (items) => {
    const options = [{ label: "", value: "" }];
    options.push(...items.map((reason) => ({ label: reason, value: reason })));
    options.sort((a, b) => a.label.localeCompare(b.label));
    return options;
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleQuantityChange = (e) => {
    const { value } = e.target;
    setFormValues((prev) => ({ ...prev, quantity: value }));

    const parsed = parseFloat(value);
    if (value === "" || !Number.isFinite(parsed) || parsed < 1) {
      setFieldError?.("quantity", "Quantity must be greater than 0");
      return;
    }
    clearFieldError?.("quantity");
  };

  const handleRequestReasonSelect = (e) => {
    const selectedRequestReasonValue = e?.detail?.target?.value;
    setFormValues((prev) => {
      const orphanedAttachments = (prev.files || [])
        .filter((item) => item && typeof item === "object" && "attachmentId" in item)
        .map((a) => a.attachmentId);

      return {
        ...prev,
        requestReason: selectedRequestReasonValue,
        serialNumberForAssociatedPart: "",
        subject: "",
        failureDescription: "",
        symptom: "",
        failure: "",
        quantity: getDefaultQuantity(machineState?.context?.formData?.rmaProductInformation),
        bulletinDescription: "",
        serviceBulletins: [],
        reasonForApprovalRequest: "",
        stepsTakenToVerifyFailure: "",
        approverName: prev.approverName,
        caseReferenceNumber: [],
        files: [],
        deletedAttachmentIds: [...(prev.deletedAttachmentIds || []), ...orphanedAttachments],
      };
    });
  };

  const handleSymptomSelect = async (e) => {
    const selectedSymptomValue = e?.detail?.target?.value;
    if (!selectedSymptomValue) {
      setFormValues((prev) => ({ ...prev, symptom: "", failure: "" }));
      setFailureItems([]);
      clearFieldMessage?.("symptom");
      return;
    }

    const partNumber = machineState?.context?.formData?.rmaProductInformation?.partNumber;
    const symptoms = machineState?.context?.formData?.rmaProductInformation?.symptoms || [];
    const selectedSymptom = symptoms.find((s) => s === selectedSymptomValue);

    if (!selectedSymptom || !partNumber) {
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, failure: true }));
      clearFieldError?.("symptom");

      const response = await failureService.getFailuresBySymptom(selectedSymptom, partNumber);

      let nextFailureItems = (response?.data || []).map((failure) => ({
        label: failure,
        value: failure,
      }));
      nextFailureItems = nextFailureItems.sort((a, b) => a.label.localeCompare(b.label));
      nextFailureItems = [{ label: "", value: "" }, ...nextFailureItems];

      setFailureItems(nextFailureItems);
      setFormValues((prev) => ({ ...prev, symptom: selectedSymptomValue, failure: "" }));
    } catch {
      setFailureItems([]);
      setFormValues((prev) => ({ ...prev, symptom: selectedSymptomValue, failure: "" }));
      setFieldError?.(
        "symptom",
        "Unable to load failure options for the selected symptom. Please try again."
      );
    } finally {
      setLoadingStates((prev) => ({ ...prev, failure: false }));
    }
  };

  const handleFailureSelect = (e) => {
    const selectedFailureValue = e?.detail?.target?.value;
    setFormValues((prev) => ({ ...prev, failure: selectedFailureValue }));
  };

  const applyServiceBulletinSelection = (selectedBulletins) => {
    const transformed = transformServiceBulletinsFromModal(selectedBulletins);
    const bulletin = transformed[0] || null;

    setFormValues((prev) => ({
      ...prev,
      serviceBulletins: bulletin ? [bulletin] : [],
      bulletinDescription: bulletin ? getServiceBulletinDescription(bulletin) : "",
    }));
  };

  const handleServiceBulletinModalOpen = () => {
    const partNumber = machineState?.context?.formData?.rmaProductInformation?.partNumber;
    const serialNumber = machineState?.context?.formData?.rmaProductInformation?.serialNumber;

    send({
      type: "OPEN_MODAL",
      modal: "serviceBulletins",
      data: {
        partNumber,
        serialNumber,
        currentTableData: formValues.serviceBulletins || [],
        selectionMode: "single",
      },
      modalHandlers: {
        onSelect: handleServiceBulletinSelect,
      },
    });
  };

  const handleServiceBulletinSelect = (selectedBulletin) => {
    try {
      applyServiceBulletinSelection([selectedBulletin]);
      send({ type: "CLOSE_MODAL" });
    } catch {
      send({ type: "CLOSE_MODAL" });
    }
  };

  const handleServiceBulletinSelection = (selectedBulletins) => {
    try {
      applyServiceBulletinSelection(selectedBulletins.slice(0, 1));
      send({ type: "CLOSE_MODAL" });
    } catch {
      send({ type: "CLOSE_MODAL" });
    }
  };

  const handleServiceBulletinTableChange = (updatedData) => {
    send({ type: "CLOSE_MODAL" });
    applyServiceBulletinSelection(updatedData.slice(0, 1));
  };

  const handleOpenCaseReferenceModal = () => {
    send({
      type: "OPEN_MODAL",
      modal: "caseReference",
      data: { currentSelectedRefs: formValues.caseReferenceNumber || [] },
      modalHandlers: { onMultiSelect: handleCaseReferenceMultiSelect },
    });
  };

  const getCaseReferenceId = (ref) =>
    typeof ref === "string" ? ref : ref?.id != null ? String(ref.id) : "";

  const handleCaseReferenceMultiSelect = (selectedRows, seenIds) => {
    setFormValues((prev) => {
      const existingRefs = prev.caseReferenceNumber || [];
      const selectedIds = new Set(selectedRows.map((ref) => getCaseReferenceId(ref)));
      const tableSeenIds = new Set(Array.from(seenIds || []).map((ref) => getCaseReferenceId(ref)));
      const retainedDraftRefs = existingRefs.filter((ref) => {
        const refId = getCaseReferenceId(ref);
        return refId && !selectedIds.has(refId) && !tableSeenIds.has(refId);
      });
      const newRefs = [...retainedDraftRefs, ...selectedRows];
      if (newRefs.length > 0) {
        setFieldValid?.("caseReferenceNumber");
      }
      return { ...prev, caseReferenceNumber: newRefs };
    });

    send({ type: "CLOSE_MODAL" });
  };

  const handleRemoveCaseReference = (refId) => {
    setFormValues((prev) => ({
      ...prev,
      caseReferenceNumber: (prev.caseReferenceNumber || []).filter(
        (ref) => String(getCaseReferenceId(ref)) !== String(refId)
      ),
    }));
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

      return { ...prev, [name]: newFiles, deletedAttachmentIds };
    });
  };

  const handleDownloadAttachment = async (attachment) => {
    if (!attachment?.attachmentId) return;

    const draftId = machineState?.context?.draftId;
    if (!draftId) return;

    try {
      await AttachmentService.downloadAttachment({
        draftId,
        attachmentId: attachment.attachmentId,
        fileName: attachment.fileName,
      });
    } catch {
      // Silent error handling, consistent with other Problem sections.
    }
  };

  const configuredFields = updateFieldsById(fieldsWithBehaviors, {
    requestReason: (field) => {
      field.options = transformRequestReasonItems(requestReasonItems);
      field.onInput = handleInputChange;
      field.onInputChange = handleRequestReasonSelect;
    },
    serialNumberForAssociatedPart: (field) => {
      field.onInput = handleInputChange;
    },
    serviceBulletins: (field) => {
      field.onModalOpen = handleServiceBulletinModalOpen;
      field.onChange = handleServiceBulletinTableChange;
      field.columns = getServiceBulletinsTableColumns();
    },
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    failureDescription: (field) => {
      field.onInput = handleInputChange;
    },
    symptom: (field) => {
      field.options = symptomItems;
      field.onInput = handleInputChange;
      field.onInputChange = handleSymptomSelect;
    },
    failure: (field) => {
      field.options = failureItems;
      field.isLoading = loadingStates.failure;
      field.onInput = handleInputChange;
      field.onInputChange = handleFailureSelect;
      field.autoOpen = failureItems.length > 0 && !loadingStates.failure;
    },
    quantity: (field) => {
      field.onInputChange = handleQuantityChange;
    },
    stepsTakenToVerifyFailure: (field) => {
      field.onInput = handleInputChange;
    },
    reasonForApprovalRequest: (field) => {
      field.onInput = handleInputChange;
    },
    approverName: (field) => {
      field.onInput = handleInputChange;
    },
    caseReferenceNumber: (field) => {
      field.onIconClick = handleOpenCaseReferenceModal;
      field.onRemoveChip = handleRemoveCaseReference;
    },
    files: (field) => {
      field.onFileSelect = handleFilesChange;
      field.onDownload = handleDownloadAttachment;
    },
  });

  return {
    handlers: {
      handleInputChange,
      handleRequestReasonSelect,
      handleSymptomSelect,
      handleFailureSelect,
      handleServiceBulletinModalOpen,
      handleServiceBulletinSelect,
      handleServiceBulletinSelection,
      handleServiceBulletinTableChange,
      handleOpenCaseReferenceModal,
      handleCaseReferenceMultiSelect,
      handleRemoveCaseReference,
      handleFilesChange,
      handleDownloadAttachment,
    },
    fields: configuredFields,
  };
};
