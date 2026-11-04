import { useEffect } from "react";

/**
 * Hydrates Service Parts Request Type from a saved draft once the draft data is available.
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {Function} params.setFormValues
 * @param {string} params.sectionKey
 */
export const useServicePartsRequestTypeDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  setFormValues,
  sectionKey,
}) => {
  useEffect(() => {
    if (!isDraft || !draftData || draftLoadingStatus?.[sectionKey]) {
      return;
    }

    setFormValues((prev) => ({
      ...prev,
      reason: draftData?.reason || prev.reason || "",
    }));
    markSectionAsLoaded?.(sectionKey);
  }, [isDraft, draftData, draftLoadingStatus, markSectionAsLoaded, setFormValues, sectionKey]);
};
