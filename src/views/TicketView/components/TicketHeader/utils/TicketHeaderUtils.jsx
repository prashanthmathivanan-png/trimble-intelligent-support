import { updateFieldsById } from "../../../../../utils/FieldUtils/fieldUtils";
import AttachmentService from "../../../../../services/AttachmentService/attachmentService";

const downloadsInProgress = new Set();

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
  const { formValues } = componentState;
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

  const handleFileUpload = async (event) => {
    const newFiles = event.detail || event.target?.files || [];
    if (!newFiles || newFiles.length === 0) return;

    const filesArray = Array.from(newFiles);
    const caseNumber = formValues.caseNumber;

    if (!caseNumber) {
      console.error("Case number is required for file upload");
      return;
    }

    const existingFileNames = new Set(
      (formValues.attachments || []).map((att) => att.fileName.toLowerCase()),
    );

    const duplicatesWithExisting = filesArray.filter((file) =>
      existingFileNames.has(file.name.toLowerCase()),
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

    const allDuplicates = [
      ...duplicatesWithExisting.map((f) => f.name),
      ...duplicatesInBatch,
    ];

    if (allDuplicates.length > 0) {
      setErrorModalOpen(true);
      setErrorModalMessage(`Duplicate files are not allowed`);
      return;
    }

    const filesToUpload = filesArray;
    if (filesToUpload.length === 0) return;

    setIsUploading(true);
    setUploadProgress("Preparing upload...");

    let uploadedAttachments = [];

    try {
      let uploadedCount = 0;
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
            `Uploading file ${fileIndex + 1} of ${totalFiles}: ${Math.round(progress.percentage)}%`,
          );
        },
        onFileComplete: (fileIndex, result) => {
          if (result.success) {
            uploadedCount++;
          }
        },
      });

      uploadedAttachments = result.attachments.map((att) => ({
        attachmentId: att.attachmentId,
        fileName: att.fileName,
        contentType: att.contentType,
        fileSize: att.fileSize,
      }));

      setFormValues((prev) => ({
        ...prev,
        attachments: [...prev.attachments, ...uploadedAttachments],
      }));

      setIsUploading(false);
      setUploadProgress("");
    } catch (error) {
      console.error("Error uploading files:", error);

      let errorMessage = "Upload failed. Please try again.";

      const message = error && error.message ? String(error.message) : "";
      if (message) {
        const isSyncOrTimeoutError =
          message.includes("Server error occurred while syncing") ||
          message.includes("timeout") ||
          message.includes("Timeout");

        if (isSyncOrTimeoutError) {
          errorMessage =
            "Files uploaded but sync timed out. Please refresh the page.";

          const attachmentsFromError =
            (error && (error.attachments || error.uploadedAttachments)) || [];
          const attachmentsToAppend =
            Array.isArray(attachmentsFromError) &&
            attachmentsFromError.length > 0
              ? attachmentsFromError
              : uploadedAttachments;

          if (
            Array.isArray(attachmentsToAppend) &&
            attachmentsToAppend.length > 0
          ) {
            setFormValues((prev) => ({
              ...prev,
              attachments: [
                ...(Array.isArray(prev.attachments) ? prev.attachments : []),
                ...attachmentsToAppend,
              ],
            }));
          }
        } else if (message.includes("network")) {
          errorMessage =
            "Network error. Please check your connection and try again.";
        } else {
          errorMessage = message;
        }
      }

      setErrorModalOpen(true);
      setErrorModalMessage(errorMessage);
      setIsUploading(false);
      setUploadProgress("");
    }
  };

  const handleAttachmentClick = async (attachment) => {
    if (!attachment?.attachmentId || !formValues?.caseNumber) {
      console.error("Missing required data for attachment download");
      return;
    }

    const downloadKey = `${formValues.caseNumber}-${attachment.attachmentId}`;

    if (downloadsInProgress.has(downloadKey)) {
      console.warn(
        "Download already in progress for this attachment, please wait...",
      );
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
    } catch (error) {
      console.error("Error downloading attachment:", error);
    } finally {
      downloadsInProgress.delete(downloadKey);
    }
  };

  const configuredFields = updateFieldsById(fields, {
    // caseNumber: (field) => {
    //   field.onInput = handleInputChange;
    //   field.items = formValues.caseNumberItems || [];
    //   field.onItemSelect = (e) => {
    //     const selectedValue = e?.detail?.value;
    //     if (selectedValue) {
    //       if (e?.target) {
    //         e.target.value = selectedValue;
    //       }
    //       setFormValues((prev) => ({
    //         ...prev,
    //         caseNumber: selectedValue,
    //       }));
    //     }
    //   };
    // },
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
