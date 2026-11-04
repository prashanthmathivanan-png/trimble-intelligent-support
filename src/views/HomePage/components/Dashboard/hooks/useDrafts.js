import { useState, useEffect, useCallback, useRef } from "react";
import DraftsService from "../../../../../services/CaseManagementServices/draftsService";
import { transformDraftsToTableData } from "../utils/draftTransformer";

/** Stable default so callers of useDrafts() do not recreate callback identities every render. */
const EMPTY_DRAFT_FILTERS = Object.freeze({});

/**
 * Custom hook for managing drafts data
 * @param {Object} filters - Optional filters for drafts
 * @param {string} filters.filter - Free-text filter
 * @param {Array<string>} filters.statuses - Submission statuses to filter by
 * @param {Array<string>} filters.requestTypes - Request types to filter by
 * @returns {Object} Drafts data and methods
 */
export const useDrafts = (filters = EMPTY_DRAFT_FILTERS) => {
  const [drafts, setDrafts] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  /**
   * Fetch drafts from API
   */
  const fetchDrafts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await DraftsService.getUserDrafts(filtersRef.current);

      const draftsArray = response.drafts || response.data || response || [];
      setDrafts(draftsArray);
      const transformedData = transformDraftsToTableData(draftsArray);
      setTableData(transformedData);
    } catch (err) {
      setError(err.message || "Failed to fetch drafts");
      setDrafts([]);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  /**
   * Reloads all drafts from the API, but only patches rows whose draftId is in
   * failedDraftIds. Other rows (e.g. still-submitting successful conversions) stay as-is.
   * Does not show a loading spinner.
   *
   * @param {Array<string>} failedDraftIds - Draft IDs that failed submission
   * @returns {Promise<boolean>} true when at least one row was updated
   */
  const refreshFailedDrafts = useCallback(async (failedDraftIds = []) => {
    const targetIds = new Set(
      (Array.isArray(failedDraftIds) ? failedDraftIds : []).filter(Boolean)
    );
    if (targetIds.size === 0) return false;

    try {
      const response = await DraftsService.getUserDrafts(filtersRef.current);
      const draftsArray = response.drafts || response.data || response || [];
      const transformedData = transformDraftsToTableData(draftsArray);

      const reloadedRows = new Map(
        transformedData
          .filter((row) => row.draftId && targetIds.has(row.draftId))
          .map((row) => [row.draftId, row])
      );
      const reloadedRaw = new Map(
        draftsArray
          .filter((draft) => draft.draftId && targetIds.has(draft.draftId))
          .map((draft) => [draft.draftId, draft])
      );

      if (reloadedRows.size === 0) return false;

      setTableData((prev) =>
        prev.map((row) =>
          row.draftId && reloadedRows.has(row.draftId) ? reloadedRows.get(row.draftId) : row
        )
      );
      setDrafts((prev) =>
        prev.map((draft) =>
          draft.draftId && reloadedRaw.has(draft.draftId) ? reloadedRaw.get(draft.draftId) : draft
        )
      );
      setError(null);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  return {
    drafts,
    draftCount: drafts.length,
    tableData,
    loading,
    error,
    refresh,
    refreshFailedDrafts,
  };
};

export default useDrafts;
