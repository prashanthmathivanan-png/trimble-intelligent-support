import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { mapDraftResponseToFormData } from "../../../services/DataMappers/draftDataMapper";
import { useState } from "react";

export const useDraftLoader = () => {
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);

  const loadDraft = async (draftId) => {
    try {
      setIsLoadingDraft(true);
      const draftResponse = await DraftsService.getDraftById(draftId);
      const formData = mapDraftResponseToFormData(
        draftResponse.data,
        draftResponse.attachments,
      );
      setIsLoadingDraft(false);
      return { success: true, error: null, data: formData };
    } catch (error) {
      console.error("Draft Loading Failed:", error.message);
      setIsLoadingDraft(false);
      throw error;
    }
  };

  return {
    loadDraft,
    isLoadingDraft,
  };
};
