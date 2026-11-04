import AttachmentService from "../../../../services/AttachmentService/attachmentService";
import { updateFieldsById } from "../../../../utils/FieldUtils/fieldUtils";

const QUANTITY_ERROR = "Quantity must be a whole number greater than zero.";

export const isPositiveInteger = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") return false;
  if (!/^\d+$/.test(String(value).trim())) return false;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0;
};

/**
 * Creates Sales Return Problem form handlers and configured fields.
 *
 * @param {Object} componentState - `{ formValues }`
 * @param {Object} stateSetters - `{ setFormValues }`
 * @param {Object} machineState - XState machine state
 * @param {Function} send - XState send function
 * @param {Array} fieldsWithBehaviors - Fields with matrix behaviors already applied
 * @param {Object} [validationHelpers]
 * @returns {{ fields: Array, handlers: Object }}
 */
export const useRmaSalesReturnProblemForm = (
  componentState,
  stateSetters,
  machineState,
  send,
  fieldsWithBehaviors,
  validationHelpers
) => {
  const { formValues } = componentState;
  const { setFormValues } = stateSetters;
  const { setFieldValid, setFieldError, clearFieldMessage } = validationHelpers || {};
  const isSerialized =
    machineState?.context?.formData?.rmaProductInformation?.isSerialized === true;

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleQuantityChange = (e) => {
    const { value } = e.target;
    if (isSerialized) {
      setFormValues((prev) => ({ ...prev, quantity: "1" }));
      return;
    }

    if (!isPositiveInteger(value)) {
      setFieldError?.("quantity", QUANTITY_ERROR);
      setFormValues((prev) => ({ ...prev, quantity: value }));
      return;
    }

    clearFieldMessage?.("quantity");
    setFieldValid?.("quantity");
    setFormValues((prev) => ({ ...prev, quantity: value }));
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
    subject: (field) => {
      field.onInput = handleInputChange;
    },
    description: (field) => {
      field.onInput = handleInputChange;
    },
    quantity: (field) => {
      field.onInput = handleInputChange;
      field.onInputChange = handleQuantityChange;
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
      handleQuantityChange,
      handleOpenCaseReferenceModal,
      handleCaseReferenceMultiSelect,
      handleRemoveCaseReference,
      handleFilesChange,
      handleDownloadAttachment,
    },
    fields: configuredFields,
  };
};
