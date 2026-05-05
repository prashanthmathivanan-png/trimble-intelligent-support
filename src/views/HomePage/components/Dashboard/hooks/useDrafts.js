import { useState, useEffect, useCallback } from "react";
import DraftsService from "../../../../../services/CaseManagementServices/draftsService";
import { transformDraftsToTableData } from "../utils/draftTransformer";

/**
 * Custom hook for managing drafts data
 * @param {Object} filters - Optional filters for drafts
 * @param {string} filters.filter - Free-text filter
 * @param {Array<string>} filters.statuses - Submission statuses to filter by
 * @param {Array<string>} filters.requestTypes - Request types to filter by
 * @returns {Object} Drafts data and methods
 */
export const useDrafts = (filters = {}) => {
  const [drafts, setDrafts] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Fetch drafts from API
   */
  const fetchDrafts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await DraftsService.getUserDrafts(filters);

      const draftsArray = response.drafts || response.data || response || [];

      setDrafts(draftsArray);
      const transformedData = transformDraftsToTableData(draftsArray);
      setTableData(transformedData);
    } catch (err) {
      console.error("Error fetching drafts:", err);
      setError(err.message || "Failed to fetch drafts");
      setDrafts([]);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const refresh = useCallback(() => {
    fetchDrafts();
  }, []);

  useEffect(() => {
    fetchDrafts();
  }, []);

  return {
    drafts,
    tableData,
    loading,
    error,
    refresh,
  };
};

export default useDrafts;
