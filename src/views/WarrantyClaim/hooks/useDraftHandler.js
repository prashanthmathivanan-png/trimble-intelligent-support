import { useState, useCallback } from "react";
import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { AttachmentService } from "../../../services/AttachmentService/attachmentService";

/**
 * Custom hook to handle draft creation, updates, deletion and file uploads
 * @param {Object} formData - The form data from the state machine context
 * @param {string} draftId - The draft ID for updates/deletes
 * @returns {Object} - { saveDraft, deleteDraft, isLoading, error }
 */
export const useDraftHandler = (formData, draftId) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const saveDraft = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      let draftResponse;
      if (draftId && draftId !== "") {
        draftResponse = await DraftsService.updateDraft({
          draftId: draftId,
          caseType: "Dealer Warranty Claim",
          draftData: formData,
        });
      } else {
        draftResponse = await DraftsService.createDraft({
          caseType: "Dealer Warranty Claim",
          draftData: formData,
        });
      }

      const effectiveDraftId = draftResponse?.data?.draftId || draftId;
      // --- Delete attachments that were removed in the UI ---
      const deletedAttachmentIds = [
        ...new Set([
          ...(formData.problemDescription?.deletedAttachmentIds || []),
          ...(formData.expenses?.deletedAttachmentIds || []),
        ]),
      ];

      let successfullyDeletedIds = [];
      if (deletedAttachmentIds.length > 0) {
        const deleteResults = await Promise.allSettled(
          deletedAttachmentIds.map((attachmentId) =>
            AttachmentService.deleteAttachment({
              draftId: effectiveDraftId,
              attachmentId,
            }),
          ),
        );

        const failedDeletes = deleteResults.filter(
          (r) => r.status === "rejected",
        );
        if (failedDeletes.length > 0) {
          console.error(
            `${failedDeletes.length} attachment(s) failed to delete:`,
            failedDeletes.map((r) => r.reason?.message),
          );
        }
        successfullyDeletedIds = deleteResults
          .filter((r) => r.status === "fulfilled")
          .map((_, i) => deletedAttachmentIds[i]);
      }

      const fileSections = [
        {
          name: "problemDescription",
          label: "Problem Description",
          files: formData.problemDescription?.files || [],
        },
      ];

      if (formData.expenses?.chargesTable) {
        formData.expenses.chargesTable.forEach((charge, index) => {
          if (charge.attachments) {
            const attachmentFiles = Array.isArray(charge.attachments)
              ? charge.attachments
              : [charge.attachments];

            fileSections.push({
              name: `expense${index}`,
              label: `Expense ${index + 1}`,
              files: attachmentFiles,
            });
          }
        });
      }

      const sectionsWithValidFiles = fileSections
        .map((section) => ({
          ...section,
          validFiles: section.files.filter(
            (file) => file && file instanceof File && file.size > 0,
          ),
        }))
        .filter((section) => section.validFiles.length > 0);

      const totalFilesCount = sectionsWithValidFiles.reduce(
        (sum, section) => sum + section.validFiles.length,
        0,
      );

      if (totalFilesCount > 0) {
        try {
          const uploadResults = await Promise.all(
            sectionsWithValidFiles.map((section) =>
              AttachmentService.uploadSectionFiles({
                draftId: draftResponse?.data?.draftId || draftId,
                sectionName: section.name,
                sectionLabel: section.label,
                files: section.validFiles,
              }).catch((error) => {
                console.error(`Error uploading ${section.label} files:`, error);
                return 0;
              }),
            ),
          );
        } catch (uploadError) {
          console.error("Error uploading attachments:", uploadError);
        }
      }

      const filesUploaded = fileSections.reduce(
        (acc, section) => {
          const validCount =
            sectionsWithValidFiles.find((s) => s.name === section.name)
              ?.validFiles.length || 0;
          acc[section.name] = validCount;
          return acc;
        },
        { total: totalFilesCount },
      );

      setIsLoading(false);
      return {
        ...draftResponse,
        filesUploaded,
        successfullyDeletedIds,
      };
    } catch (err) {
      console.error("Error saving draft:", err);
      setError(err);
      setIsLoading(false);
      throw err;
    }
  }, [formData]);

  const deleteDraft = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (!draftId || draftId === "") {
        throw new Error("No draft ID provided for deletion");
      }

      await DraftsService.deleteDraft(draftId);

      setIsLoading(false);
      return true;
    } catch (err) {
      console.error("Error deleting draft:", err);
      setError(err);
      setIsLoading(false);
      throw err;
    }
  }, [draftId]);

  return { saveDraft, deleteDraft, isLoading, error };
};
