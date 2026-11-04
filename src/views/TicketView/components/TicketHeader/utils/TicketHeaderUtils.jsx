import { updateFieldsById } from "../../../../../utils/FieldUtils/fieldUtils";
import AttachmentService from "../../../../../services/AttachmentService/attachmentService";
import { CASE_TYPES } from "../../../../../enums/caseTypes";

const downloadsInProgress = new Set();

export const resolveDateLabel = (caseType) => {
  switch (caseType) {
    case CASE_TYPES.SERVICE_SUPPORT:
    case CASE_TYPES.ADMINISTRATIVE_ASSISTANCE:
    case CASE_TYPES.REPAIR_ASSISTANCE:
    case CASE_TYPES.SUPPORT_TICKET:
      return "Date Resolved";
    default:
      return "";
  }
};

export const resolveAdditionalCommentsLabel = (caseType) => {
  switch (caseType) {
    case CASE_TYPES.SERVICE_SUPPORT:
    case CASE_TYPES.ADMINISTRATIVE_ASSISTANCE:
    case CASE_TYPES.REPAIR_ASSISTANCE:
    case CASE_TYPES.SUPPORT_TICKET:
      return "Resolution";
    default:
      return "";
  }
};

export const resolveResolutionSectionTitle = (caseType) => {
  switch (caseType) {
    case CASE_TYPES.SERVICE_SUPPORT:
    case CASE_TYPES.ADMINISTRATIVE_ASSISTANCE:
    case CASE_TYPES.REPAIR_ASSISTANCE:
    case CASE_TYPES.SUPPORT_TICKET:
      return "Resolution Details";
    default:
      return "Resolution";
  }
};

/**
 * Creates TicketHeader form configuration with handlers
 * Similar to useProblemDescriptionForm
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Array} fields - Field definitions
 * @returns {Object} - Configured fields with handlers
 */
export const useTicketHeaderForm = (componentState, stateSetters, fields) => {
  const { formValues, caseType } = componentState;
  const {
    setFormValues,
    setIsUploading,
    setUploadProgress,
    setErrorModalOpen,
    setErrorModalMessage,
  } = stateSetters;

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prevValues) => ({
      ...prevValues,
      [name]: value,
    }));
  };

  /**
   * Check for duplicate files in existing attachments and within the batch
   * @private
   */
  const checkDuplicateFiles = (filesArray, formValues) => {
    const existingFileNames = new Set(
      (formValues.attachments || []).map((att) => att.fileName.toLowerCase())
    );

    const duplicatesWithExisting = filesArray.filter((file) =>
      existingFileNames.has(file.name.toLowerCase())
    );

    const fileNamesInBatch = new Set();
    const duplicatesInBatch = [];

    filesArray.forEach((file) => {
      const lowerName = file.name.toLowerCase();
      if (fileNamesInBatch.has(lowerName)) {
        duplicatesInBatch.push(file.name);
      } else {
        fileNamesInBatch.add(lowerName);
      }
    });

    const allDuplicates = [...duplicatesWithExisting.map((f) => f.name), ...duplicatesInBatch];

    return allDuplicates;
  };

  /**
   * Process uploaded attachments and update form values
   * @private
   */
  const processUploadedAttachments = (result, setFormValues) => {
    const uploadedAttachments = result.attachments.map((att) => ({
      attachmentId: att.attachmentId,
      fileName: att.fileName,
      contentType: att.contentType,
      fileSize: att.fileSize,
    }));

    setFormValues((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...uploadedAttachments],
    }));

    return uploadedAttachments;
  };

  /**
   * Determine error message based on error type
   * @private
   */
  const getUploadErrorMessage = (error) => {
    const message = error && error.message ? String(error.message) : "";
    if (!message) return "Upload failed. Please try again.";

    const isSyncOrTimeoutError =
      message.includes("Server error occurred while syncing") ||
      message.includes("timeout") ||
      message.includes("Timeout");

    if (isSyncOrTimeoutError) {
      return "Files uploaded but sync timed out. Please refresh the page.";
    }

    if (message.includes("network")) {
      return "Network error. Please check your connection and try again.";
    }

    return message;
  };

  /**
   * Handle partial upload success on sync timeout
   * @private
   */
  const handlePartialUploadSuccess = (error, setFormValues) => {
    const attachmentsFromError = (error && (error.attachments || error.uploadedAttachments)) || [];

    if (Array.isArray(attachmentsFromError) && attachmentsFromError.length > 0) {
      setFormValues((prev) => ({
        ...prev,
        attachments: [
          ...(Array.isArray(prev.attachments) ? prev.attachments : []),
          ...attachmentsFromError,
        ],
      }));
    }
  };

  const handleFileUpload = async (event) => {
    const newFiles = event.detail || event.target?.files || [];
    if (!newFiles || newFiles.length === 0) return;

    const filesArray = Array.from(newFiles);
    const caseNumber = formValues.caseNumber;

    if (!caseNumber) {
      return;
    }

    const allDuplicates = checkDuplicateFiles(filesArray, formValues);

    if (allDuplicates.length > 0) {
      setErrorModalOpen(true);
      setErrorModalMessage(`Duplicate files are not allowed`);
      return;
    }

    const filesToUpload = filesArray;
    if (filesToUpload.length === 0) return;

    setIsUploading(true);
    setUploadProgress("Preparing upload...");

    try {
      const totalFiles = filesToUpload.length;

      if (totalFiles > 10) {
        setErrorModalOpen(true);
        setErrorModalMessage("You can only upload up to 10 files at a time.");
        setIsUploading(false);
        setUploadProgress("");
        return;
      }

      const result = await AttachmentService.uploadCaseFiles({
        caseNumber,
        files: filesToUpload,
        onProgress: (fileIndex, progress) => {
          setUploadProgress(
            `Uploading file ${fileIndex + 1} of ${totalFiles}: ${Math.round(progress.percentage)}%`
          );
        },
      });

      processUploadedAttachments(result, setFormValues);

      setIsUploading(false);
      setUploadProgress("");
    } catch (error) {
      const errorMessage = getUploadErrorMessage(error);

      const message = error && error.message ? String(error.message) : "";
      const isSyncOrTimeoutError =
        message.includes("Server error occurred while syncing") ||
        message.includes("timeout") ||
        message.includes("Timeout");

      if (isSyncOrTimeoutError) {
        handlePartialUploadSuccess(error, setFormValues);
      }

      setErrorModalOpen(true);
      setErrorModalMessage(errorMessage);
      setIsUploading(false);
      setUploadProgress("");
    }
  };

  const handleAttachmentClick = async (attachment) => {
    if (!attachment?.attachmentId || !formValues?.caseNumber) {
      return;
    }

    const downloadKey = `${formValues.caseNumber}-${attachment.attachmentId}`;

    if (downloadsInProgress.has(downloadKey)) {
      return;
    }

    try {
      downloadsInProgress.add(downloadKey);

      const response = await AttachmentService.requestCaseDownloadURL({
        caseNumber: formValues.caseNumber,
        attachmentId: attachment.attachmentId,
        accountId: formValues.accountId,
      });

      if (response?.data?.downloadUrl) {
        const fileResponse = await fetch(response.data.downloadUrl);
        if (!fileResponse.ok) {
          throw new Error(`Failed to download file: ${fileResponse.status}`);
        }

        const blob = await fileResponse.blob();

        const link = document.createElement("a");
        const url = window.URL.createObjectURL(blob);
        link.href = url;
        link.download = attachment.fileName || "download";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        window.URL.revokeObjectURL(url);
      } else {
        throw new Error("Download URL not found in response");
      }
    } catch {
      // Silent error handling
    } finally {
      downloadsInProgress.delete(downloadKey);
    }
  };

  const configuredFields = updateFieldsById(fields, {
    dateApprovedAndClosed: (field) => {
      const resolvedLabel = resolveDateLabel(caseType);
      if (resolvedLabel) {
        field.label = resolvedLabel;
      }
    },
    additionalComments: (field) => {
      const resolvedLabel = resolveAdditionalCommentsLabel(caseType);
      if (resolvedLabel) {
        field.label = resolvedLabel;
      }
    },
  });

  return {
    handlers: {
      handleInputChange,
      handleAttachmentClick,
      handleFileUpload,
    },
    fields: configuredFields,
  };
};
