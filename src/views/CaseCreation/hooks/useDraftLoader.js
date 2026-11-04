import { DraftsService } from "../../../services/CaseManagementServices/draftsService";
import { getDraftResponseMapper } from "../../../services/DataMappers/resolver";
import { useState } from "react";

export const useDraftLoader = () => {
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);

  const loadDraft = async (draftId, { caseType, recordType, prefetchedDraftResponse } = {}) => {
    try {
      setIsLoadingDraft(true);
      const draftResponse = prefetchedDraftResponse || (await DraftsService.getDraftById(draftId));
      const responseCaseType =
        caseType || draftResponse.caseType || draftResponse.data?.caseType || "";
      const responseRecordType =
        recordType ||
        draftResponse.recordType ||
        draftResponse.routeType ||
        draftResponse.data?.recordType ||
        draftResponse.data?.routeType ||
        "";
      const mapper = getDraftResponseMapper(responseCaseType, responseRecordType);
      const draftDataForMapper = {
        ...(draftResponse.data || {}),
        caseType: draftResponse.data?.caseType || draftResponse.caseType || "",
      };
      const formData = mapper(draftDataForMapper, draftResponse.attachments);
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
