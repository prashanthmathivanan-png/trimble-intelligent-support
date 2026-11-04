import { useState, useCallback } from "react";
import { DraftsService } from "../../services/CaseManagementServices/draftsService";
import { AttachmentService } from "../../services/AttachmentService/attachmentService";

/**
 * @typedef {Object} FileSection
 * @property {string} name - Unique section name used as the upload key
 * @property {string} label - Human-readable section label
 * @property {Array} files - Candidate files for the section
 */

/**
 * @typedef {Object} DraftSectionConfig
 * @property {string[]} [attachmentSections] - formData keys whose `deletedAttachmentIds` should be collected
 * @property {(formData: Object) => FileSection[]} [buildFileSections] - builds the list of file upload sections
 */

/**
 * Shared draft handler hook. Encapsulates draft create/update, attachment
 * deletion, section file uploads, and loading/error state. Case-type specific
 * behavior (which sections carry attachments/files) is supplied via `sectionConfig`.
 *
 * @param {Object} formData - The form data from the state machine context
 * @param {string} draftId - The draft ID for updates/deletes
 * @param {string} caseType - The case type for draft creation/updates
 * @param {DraftSectionConfig} [sectionConfig] - Section-specific attachment/file configuration
 * @returns {Object} - { saveDraft, deleteDraft, isLoading, error }
 */
export const useDraftHandler = (formData, draftId, caseType, sectionConfig = {}) => {
  const { attachmentSections = [], buildFileSections = () => [] } = sectionConfig;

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
          caseType: caseType,
          draftData: formData,
        });
      } else {
        draftResponse = await DraftsService.createDraft({
          caseType: caseType,
          draftData: formData,
        });
      }

      const effectiveDraftId = draftResponse?.data?.draftId || draftId;
      // --- Delete attachments that were removed in the UI ---
      const deletedAttachmentIds = [
        ...new Set(
          attachmentSections.flatMap((section) => formData[section]?.deletedAttachmentIds || [])
        ),
      ];

      let successfullyDeletedIds = [];
      if (deletedAttachmentIds.length > 0) {
        const deleteResults = await Promise.allSettled(
          deletedAttachmentIds.map((attachmentId) =>
            AttachmentService.deleteAttachment({
              draftId: effectiveDraftId,
              attachmentId,
            })
          )
        );

        const failedDeletes = deleteResults.filter((r) => r.status === "rejected");
        if (failedDeletes.length > 0) {
          throw new Error(`${failedDeletes.length} attachment(s) failed to delete`);
        }
        successfullyDeletedIds = deleteResults
          .map((result, index) =>
            result.status === "fulfilled" ? deletedAttachmentIds[index] : null
          )
          .filter((id) => id !== null);
      }

      const fileSections = buildFileSections(formData);

      const sectionsWithValidFiles = fileSections
        .map((section) => ({
          ...section,
          validFiles: section.files.filter((file) => file && file instanceof File && file.size > 0),
        }))
        .filter((section) => section.validFiles.length > 0);

      const totalFilesCount = sectionsWithValidFiles.reduce(
        (sum, section) => sum + section.validFiles.length,
        0
      );

      if (totalFilesCount > 0) {
        await Promise.all(
          sectionsWithValidFiles.map((section) =>
            AttachmentService.uploadSectionFiles({
              draftId: draftResponse?.data?.draftId || draftId,
              sectionName: section.name,
              sectionLabel: section.label,
              files: section.validFiles,
            }).catch(() => 0)
          )
        );
      }

      const filesUploaded = fileSections.reduce(
        (acc, section) => {
          const validCount =
            sectionsWithValidFiles.find((s) => s.name === section.name)?.validFiles.length || 0;
          acc[section.name] = validCount;
          return acc;
        },
        { total: totalFilesCount }
      );

      setIsLoading(false);
      return {
        ...draftResponse,
        filesUploaded,
        successfullyDeletedIds,
      };
    } catch (err) {
      setError(err);
      setIsLoading(false);
      throw err;
    }
  }, [formData, draftId, caseType, attachmentSections, buildFileSections]);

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
      setError(err);
      setIsLoading(false);
      throw err;
    }
  }, [draftId]);

  return { saveDraft, deleteDraft, isLoading, error };
};
