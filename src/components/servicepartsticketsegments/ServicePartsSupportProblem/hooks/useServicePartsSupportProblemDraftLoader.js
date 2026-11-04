import { useEffect, useRef } from "react";
import { buildInitialFormValues } from "../utils/servicePartsSupportProblemUtils";

/**
 * Hydrates Service Parts Support Problem from a saved draft once Contact has
 * loaded, and re-runs the order lookup once if the restored data has an
 * SO/PO number for an Order-Status request — so the line-items table and
 * success icon come back without persisting `orderLines` / `orderLookupMatched`
 * in the draft payload itself.
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {Function} params.setFormValues
 * @param {boolean} params.isOrderStatusReason
 * @param {(overrides: Object) => Promise<void>} params.handleOrderReferenceLookup
 * @param {string} params.sectionKey
 */
export const useServicePartsSupportProblemDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  setFormValues,
  isOrderStatusReason,
  handleOrderReferenceLookup,
  sectionKey,
}) => {
  const draftOrderLookupKeyRef = useRef("");

  useEffect(() => {
    if (
      !isDraft ||
      !draftData ||
      draftLoadingStatus?.[sectionKey] ||
      !draftLoadingStatus?.serviceContact
    ) {
      return;
    }

    const hydratedValues = buildInitialFormValues(draftData);
    setFormValues((prev) => ({
      ...prev,
      ...hydratedValues,
    }));
    markSectionAsLoaded?.(sectionKey);
    markSectionAsLoaded?.("done");

    const orderReferenceNumber = hydratedValues.orderReferenceNumber?.trim() || "";
    const draftLookupKey = `${hydratedValues.orderReferenceType || ""}:${orderReferenceNumber}`;
    if (
      !isOrderStatusReason ||
      !orderReferenceNumber ||
      draftOrderLookupKeyRef.current === draftLookupKey
    ) {
      return;
    }

    draftOrderLookupKeyRef.current = draftLookupKey;
    handleOrderReferenceLookup({
      orderReferenceType: hydratedValues.orderReferenceType,
      orderReferenceNumber,
    });
  }, [
    isDraft,
    draftData,
    draftLoadingStatus,
    markSectionAsLoaded,
    isOrderStatusReason,
    handleOrderReferenceLookup,
    setFormValues,
    sectionKey,
  ]);
};
