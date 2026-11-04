import { useEffect } from "react";

/**
 * Hydrates Contact from a saved draft once the previous section has loaded.
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {Function} params.setFormValues
 */
export const useContactDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  setFormValues,
}) => {
  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.done ||
      draftLoadingStatus?.contact ||
      !draftLoadingStatus?.problem
    ) {
      return;
    }

    const {
      contact,
      contactInfo,
      distributionPartner,
      distributionPartnerAccountId,
      distributionPartnerInfo,
      partnerReferenceNumber,
    } = draftData;

    setFormValues((prev) => ({
      ...prev,
      contact: contact || "",
      contactInfo: contactInfo || "",
      distributionPartner: distributionPartner || "",
      distributionPartnerAccountId: distributionPartnerAccountId || "",
      distributionPartnerInfo: distributionPartnerInfo || "",
      partnerReferenceNumber: partnerReferenceNumber || "",
    }));

    markSectionAsLoaded("contact");
    markSectionAsLoaded("done");
  }, [
    isDraft,
    draftData,
    draftLoadingStatus?.done,
    draftLoadingStatus?.contact,
    draftLoadingStatus?.problem,
  ]);
};
