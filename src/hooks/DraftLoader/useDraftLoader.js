import { useState } from "react";
import { DraftsService } from "../../services/CaseManagementServices/draftsService";
import { getDraftResponseMapper } from "../../services/DataMappers/resolver";
import { CASE_TYPES } from "../../enums/caseTypes";

/**
 * Shared hook that fetches a draft by ID, maps it to form data using the
 * correct case-type mapper, and tracks loading state.
 *
 * @returns {{ loadDraft: (draftId: string, caseType?: string) => Promise<{success: boolean, error: null, data: Object}>, isLoadingDraft: boolean }}
 */
export const useDraftLoader = () => {
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);

  /**
   * @param {string} draftId
   * @param {string} [caseType] - Defaults to DEALER_WARRANTY_CLAIM for backward compatibility.
   */
  const loadDraft = async (draftId, caseType = CASE_TYPES.DEALER_WARRANTY_CLAIM) => {
    try {
      setIsLoadingDraft(true);
      const draftResponse = await DraftsService.getDraftById(draftId);
      const resolvedCaseType =
        caseType || draftResponse.caseType || draftResponse.data?.caseType || "";
      const mapDraftResponseToFormData = getDraftResponseMapper(resolvedCaseType);
      const draftDataForMapper = {
        ...(draftResponse.data || {}),
        caseType: draftResponse.data?.caseType ?? draftResponse.caseType ?? "",
      };
      const formData = mapDraftResponseToFormData(draftDataForMapper, draftResponse.attachments);
      setIsLoadingDraft(false);
      return { success: true, error: null, data: formData };
    } catch (error) {
      setIsLoadingDraft(false);
      throw error;
    }
  };

  return {
    loadDraft,
    isLoadingDraft,
  };
};
