import { useEffect, useRef } from "react";
import {
  SECTION_KEY,
  PREREQUISITE_SECTION_KEY,
  buildContactDraftKey,
  applyContactDraftValues,
} from "../utils/servicePartsContactUtils";

/**
 * Hydrates Service Parts Contact from a saved draft once Request Type has
 * loaded. Single effect covers both:
 * 1. Primary overwrite + markSectionAsLoaded when Contact has not been loaded yet
 * 2. Catch-up merge-empty when the section is re-enabled with empty fields
 *    (e.g. remount cleared the hydration key while draft status already says loaded)
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {Function} params.setFormValues
 * @param {Object} params.formValues
 * @param {boolean} params.shouldDisableContactFields
 */
export const useServicePartsContactDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  setFormValues,
  formValues,
  shouldDisableContactFields,
}) => {
  const draftHydrationKeyRef = useRef("");

  useEffect(() => {
    if (!isDraft || !draftData) {
      return;
    }

    const draftKey = buildContactDraftKey(draftData);
    const prerequisiteLoaded = Boolean(draftLoadingStatus?.[PREREQUISITE_SECTION_KEY]);
    const contactAlreadyLoaded = Boolean(draftLoadingStatus?.[SECTION_KEY]);

    // Primary: first hydrate after Request Type draft has loaded.
    // Skip re-apply if this draft key was already written (avoids a loop when
    // setFormValues updates formValues before draftLoadingStatus flips).
    if (prerequisiteLoaded && !contactAlreadyLoaded) {
      if (draftHydrationKeyRef.current !== draftKey) {
        draftHydrationKeyRef.current = draftKey;
        setFormValues((prev) => applyContactDraftValues(prev, draftData));
        markSectionAsLoaded(SECTION_KEY);
      }
      return;
    }

    // Catch-up: section re-enabled with empty fields and a draft key we have
    // not applied yet (e.g. remount reset the ref while status already says loaded).
    if (shouldDisableContactFields) {
      return;
    }
    if (draftHydrationKeyRef.current === draftKey) {
      return;
    }

    const needsHydration =
      (!formValues.distributionPartner && !!draftData.distributionPartner) ||
      (!formValues.distributionPartnerAccountId && !!draftData.distributionPartnerAccountId) ||
      (!formValues.contact && !!draftData.contact) ||
      (!formValues.contactInfo && !!draftData.contactInfo);

    if (!needsHydration) {
      return;
    }

    draftHydrationKeyRef.current = draftKey;
    setFormValues((prev) => applyContactDraftValues(prev, draftData, { mergeEmptyOnly: true }));
  }, [
    isDraft,
    draftData,
    draftLoadingStatus,
    formValues,
    shouldDisableContactFields,
    markSectionAsLoaded,
    setFormValues,
  ]);
};
