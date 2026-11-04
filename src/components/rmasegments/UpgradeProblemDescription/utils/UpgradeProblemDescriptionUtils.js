import failureService from "../../../../services/ProductManagementServices/failureService";
import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";

const getCaseReferenceId = (ref) =>
  typeof ref === "string" ? ref : ref?.id != null ? String(ref.id) : "";

export const useUpgradeProblemDescriptionForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const { formValues, symptomItems, failureItems, loadingStates } = componentState;
  const { setFormValues, setFailureItems, setLoadingStates } = stateSetters;
  const { clearFieldMessage, setFieldError } = validationHelpers || {};

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    clearFieldMessage?.(name);
  };

  const handleSymptomSelect = async (event, options = {}) => {
    const { preserveFailureValue = "" } = options;
    const selectedSymptom = event?.detail?.target?.value || "";
    const partNumber = machineState?.context?.formData?.rmaProductInformation?.partNumber;

    setFormValues((prev) => ({
      ...prev,
      symptom: selectedSymptom,
      failure: preserveFailureValue || "",
    }));
    clearFieldMessage?.("symptom");

    if (!selectedSymptom || !partNumber) {
      const fallbackItems = preserveFailureValue
        ? [
            { label: "", value: "" },
            { label: preserveFailureValue, value: preserveFailureValue },
          ]
        : [];
      setFailureItems(fallbackItems);
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, failure: true }));
      const response = await failureService.getFailuresBySymptom(selectedSymptom, partNumber);
      const options = (response?.data || [])
        .map((failure) => ({
          label: failure,
          value: failure,
        }))
        .sort((a, b) => a.label.localeCompare(b.label));

      const normalizedPreservedFailure = String(preserveFailureValue || "").trim();
      const hasPreservedFailureOption =
        normalizedPreservedFailure &&
        options.some((option) => String(option?.value || "").trim() === normalizedPreservedFailure);
      const mergedOptions = hasPreservedFailureOption
        ? options
        : normalizedPreservedFailure
          ? [{ label: normalizedPreservedFailure, value: normalizedPreservedFailure }, ...options]
          : options;

      setFailureItems([{ label: "", value: "" }, ...mergedOptions]);
    } catch {
      const fallbackItems = preserveFailureValue
        ? [
            { label: "", value: "" },
            { label: preserveFailureValue, value: preserveFailureValue },
          ]
        : [];
      setFailureItems(fallbackItems);
      setFieldError?.("symptom", "Unable to load failure options. Please try again.");
    } finally {
      setLoadingStates((prev) => ({ ...prev, failure: false }));
    }
  };

  const handleFailureSelect = (event) => {
    const selectedFailure = event?.detail?.target?.value || "";
    setFormValues((prev) => ({ ...prev, failure: selectedFailure }));
    clearFieldMessage?.("failure");
  };

  const handleOpenCaseReferenceModal = () => {
    send({
      type: "OPEN_MODAL",
      modal: "caseReference",
      data: { currentSelectedRefs: formValues.caseReferenceNumber || [] },
      modalHandlers: { onMultiSelect: handleCaseReferenceMultiSelect },
    });
  };

  const handleCaseReferenceMultiSelect = (selectedRows, seenIds) => {
    setFormValues((prev) => {
      const existingRefs = prev.caseReferenceNumber || [];
      const selectedIds = new Set(selectedRows.map((ref) => getCaseReferenceId(ref)));
      const tableSeenIds = new Set(Array.from(seenIds || []).map((ref) => getCaseReferenceId(ref)));
      const retainedDraftRefs = existingRefs.filter((ref) => {
        const refId = getCaseReferenceId(ref);
        return refId && !selectedIds.has(refId) && !tableSeenIds.has(refId);
      });
      return { ...prev, caseReferenceNumber: [...retainedDraftRefs, ...selectedRows] };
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
        ...removedAttachments.map((attachment) => attachment.attachmentId),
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
      // Keep silent behavior aligned with existing problem sections.
    }
  };

  const configuredFields = updateFieldsById(fieldsWithBehaviors, {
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
    fields: configuredFields,
    handlers: {
      handleInputChange,
      handleSymptomSelect,
      handleFailureSelect,
      handleOpenCaseReferenceModal,
      handleCaseReferenceMultiSelect,
      handleRemoveCaseReference,
      handleFilesChange,
      handleDownloadAttachment,
    },
  };
};
