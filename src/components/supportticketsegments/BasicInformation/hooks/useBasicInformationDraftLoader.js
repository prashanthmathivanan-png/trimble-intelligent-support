import { useEffect } from "react";

/**
 * Hydrates Basic Information from a saved draft once the draft data is available.
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {(businessSector: string, coreApplication: string, markSectionAsLoaded: Function) => void} params.handleDraftBusinessSectorChange
 * @param {boolean} params.isCatalogLoading
 */
export const useBasicInformationDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  handleDraftBusinessSectorChange,
  isCatalogLoading,
}) => {
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.basicInformation ||
      isCatalogLoading
    ) {
      return;
    }

    const { businessSector, coreApplication } = draftData;

    if (typeof handleDraftBusinessSectorChange === "function") {
      handleDraftBusinessSectorChange(businessSector, coreApplication, markSectionAsLoaded);
      return;
    }
    markSectionAsLoaded("basicInformation");
  }, [
    isDraft,
    draftData,
    draftLoadingStatus?.done,
    draftLoadingStatus?.basicInformation,
    isCatalogLoading,
    handleDraftBusinessSectorChange,
    markSectionAsLoaded,
  ]);
};
