import { useState, useEffect, useCallback, useRef } from "react";
import { CasesService } from "../../../../../services/CaseManagementServices/casesService";
import { transformCasesToTableData } from "../utils/caseTransformer";
import { buildCaseFilters } from "../utils/caseOperations";

/**
 * Configuration constants for cases pagination
 * @const {Object}
 */
const PAGINATION_CONFIG = {
  API_LIMIT: 50,
  WINDOW_SIZE: 50,
  DEBOUNCE_DELAY_MS: 300,
  MAX_CONSECUTIVE_ERRORS: 3,
};

/**
 * Direction constants for API pagination
 * @enum {string}
 */
const FETCH_DIRECTION = {
  INITIAL: "initial",
  FORWARD: "forward",
  BACKWARD: "backward",
};

/**
 * API direction mapping
 * @enum {string}
 */
const API_DIRECTION = {
  NEXT: "next",
  PREVIOUS: "prev",
};

/**
 * Default error message
 * @const {string}
 */
const DEFAULT_ERROR_MESSAGE = "Failed to load cases. Please try again.";

/**
 * Custom hook for managing paginated cases data
 *
 * @param {Object} filters - Active filters for cases
 * @param {string} searchTerm - Search query string
 * @param {string} sortKey - Sort key for ordering results
 *
 * @returns {Object} Cases state and control functions
 * @returns {Array} return.data - Array of case items
 * @returns {boolean} return.loading - Loading state indicator
 * @returns {string|null} return.error - Error message if any
 * @returns {boolean} return.hasNext - Indicates if more items exist forward
 * @returns {boolean} return.hasPrevious - Indicates if more items exist backward
 * @returns {boolean} return.isAtFirstPage - Indicates if viewing first page
 * @returns {Function} return.loadMore - Function to load next page
 * @returns {Function} return.loadPrevious - Function to load previous page
 * @returns {Function} return.refresh - Function to reload current data
 *
 * @example
 * const { data, loading, loadMore, hasNext } = useCases(filters, searchTerm, sortKey);
 */
export const useCases = (filters, searchTerm, sortKey, enabled = true) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [prevCursor, setPrevCursor] = useState(null);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);

  const loadingRef = useRef(false);
  const initialLoadDoneRef = useRef(false);
  const consecutiveErrorsRef = useRef(0);
  const searchDebounceRef = useRef(null);
  const prevFiltersRef = useRef(null);
  const prevSearchRef = useRef(null);
  const prevSortRef = useRef(null);
  const cursorStackRef = useRef([]);
  const dataRef = useRef(data);

  const isAtFirstPage = !hasPrevious;

  dataRef.current = data;

  const deepClone = useCallback((obj) => {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch {
      return obj;
    }
  }, []);

  const resetState = useCallback(() => {
    setData([]);
    setNextCursor(null);
    setPrevCursor(null);
    setHasNext(true);
    setHasPrevious(false);
    setError(null);

    initialLoadDoneRef.current = false;
    loadingRef.current = false;
    consecutiveErrorsRef.current = 0;
    cursorStackRef.current = [];

    prevFiltersRef.current = deepClone(filters);
    prevSearchRef.current = searchTerm;
    prevSortRef.current = sortKey;
  }, [filters, searchTerm, sortKey, deepClone]);

  const mapToApiDirection = useCallback((direction) => {
    if (direction === FETCH_DIRECTION.INITIAL) return undefined;
    if (direction === FETCH_DIRECTION.FORWARD) return API_DIRECTION.NEXT;
    if (direction === FETCH_DIRECTION.BACKWARD) return API_DIRECTION.PREVIOUS;
    return undefined;
  }, []);

  const updateDataByDirection = useCallback((newCases, direction) => {
    if (direction === FETCH_DIRECTION.INITIAL) {
      setData(newCases);
    } else if (direction === FETCH_DIRECTION.FORWARD) {
      setData((prev) => {
        const combined = [...prev, ...newCases];
        return combined.length > PAGINATION_CONFIG.WINDOW_SIZE
          ? combined.slice(-PAGINATION_CONFIG.WINDOW_SIZE)
          : combined;
      });
    } else if (direction === FETCH_DIRECTION.BACKWARD) {
      setData((prev) => {
        const combined = [...newCases, ...prev];
        return combined.length > PAGINATION_CONFIG.WINDOW_SIZE
          ? combined.slice(0, PAGINATION_CONFIG.WINDOW_SIZE)
          : combined;
      });
    }
  }, []);

  /**
   * Fetch cases from API
   * @private
   * @param {string|null} cursor - Pagination cursor
   * @param {string} direction - Fetch direction (initial/forward/backward)
   */
  const fetchCases = useCallback(
    async (cursor, direction = FETCH_DIRECTION.INITIAL) => {
      if (loadingRef.current) {
        return;
      }

      try {
        loadingRef.current = true;
        setLoading(true);

        const response = await CasesService.getCases({
          ...buildCaseFilters(filters),
          filter: searchTerm || undefined,
          cursor: cursor || undefined,
          direction: mapToApiDirection(direction),
          limit: PAGINATION_CONFIG.API_LIMIT,
          sortKey: sortKey || undefined,
        });

        const transformedCases = transformCasesToTableData(response.cases || []);

        updateDataByDirection(transformedCases, direction);

        if (direction === FETCH_DIRECTION.INITIAL) {
          cursorStackRef.current = [];
        } else if (direction === FETCH_DIRECTION.FORWARD) {
          if (cursor) cursorStackRef.current.push(cursor);
        } else if (direction === FETCH_DIRECTION.BACKWARD) {
          cursorStackRef.current.pop();
        }

        const apiPrevCursor = response.pagination?.prevCursor;
        const fallbackPrevCursor =
          cursorStackRef.current.length > 0
            ? cursorStackRef.current[cursorStackRef.current.length - 1]
            : null;

        setNextCursor(response.pagination?.nextCursor || null);
        setPrevCursor(apiPrevCursor || fallbackPrevCursor);
        setHasNext(response.pagination?.hasNext || false);
        setHasPrevious(response.pagination?.hasPrevious || cursorStackRef.current.length > 0);
        setError(null);
        consecutiveErrorsRef.current = 0;

        if (direction === FETCH_DIRECTION.INITIAL) {
          initialLoadDoneRef.current = true;
        }
      } catch (err) {
        consecutiveErrorsRef.current += 1;

        if (consecutiveErrorsRef.current >= PAGINATION_CONFIG.MAX_CONSECUTIVE_ERRORS) {
          setError(err?.message || DEFAULT_ERROR_MESSAGE);
        }
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    },
    [filters, searchTerm, sortKey, mapToApiDirection, updateDataByDirection]
  );

  const detectParameterChanges = useCallback(() => {
    const filtersChanged = JSON.stringify(filters) !== JSON.stringify(prevFiltersRef.current);
    const searchChanged = searchTerm !== prevSearchRef.current;
    const sortChanged = sortKey !== prevSortRef.current;

    return {
      hasChanged: filtersChanged || searchChanged || sortChanged,
      isSearchOnly: searchChanged && !filtersChanged && !sortChanged,
    };
  }, [filters, searchTerm, sortKey]);

  useEffect(() => {
    if (!enabled) {
      prevFiltersRef.current = deepClone(filters);
      prevSearchRef.current = searchTerm;
      prevSortRef.current = sortKey;

      setData([]);
      setHasNext(false);
      setHasPrevious(false);
      setLoading(false);
      return;
    }
    const { hasChanged, isSearchOnly } = detectParameterChanges();

    if (!hasChanged) return;

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (isSearchOnly) {
      searchDebounceRef.current = setTimeout(() => {
        resetState();
        fetchCases(null, FETCH_DIRECTION.INITIAL);
      }, PAGINATION_CONFIG.DEBOUNCE_DELAY_MS);
    } else {
      resetState();
      fetchCases(null, FETCH_DIRECTION.INITIAL);
    }

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [filters, searchTerm, sortKey, enabled, fetchCases, resetState, detectParameterChanges]);

  const loadMore = useCallback(() => {
    if (!enabled || !hasNext || loading || !nextCursor) return;
    fetchCases(nextCursor, FETCH_DIRECTION.FORWARD);
  }, [enabled, loading, hasNext, nextCursor, fetchCases]);

  const loadPrevious = useCallback(() => {
    if (!enabled || !hasPrevious || loading) return;
    fetchCases(prevCursor, FETCH_DIRECTION.BACKWARD);
  }, [enabled, loading, hasPrevious, prevCursor, fetchCases]);

  const refresh = useCallback(() => {
    resetState();
    fetchCases(null, FETCH_DIRECTION.INITIAL);
  }, [resetState, fetchCases]);

  /**
   * Background refresh that updates table data without clearing UI or showing a spinner.
   * If requiredCaseNumbers is provided, only commits the update when all specified
   * case numbers exist in the API response (ensures atomic draft-to-case swap).
   *
   * Shares loadingRef with fetchCases intentionally — prevents concurrent API calls
   * that could race on state updates. Pagination resets to page 1 after soft refresh.
   */
  const softRefresh = useCallback(
    async ({ requiredCaseNumbers = [] } = {}) => {
      if (!enabled) return false;
      if (loadingRef.current) return false;
      try {
        loadingRef.current = true;
        const response = await CasesService.getCases({
          ...buildCaseFilters(filters),
          filter: searchTerm || undefined,
          limit: PAGINATION_CONFIG.API_LIMIT,
          sortKey: sortKey || undefined,
        });
        const transformedCases = transformCasesToTableData(response.cases || []);

        if (requiredCaseNumbers.length > 0) {
          const fetchedCaseNumbers = new Set(transformedCases.map((c) => c.caseNumber));
          const allPresent = requiredCaseNumbers.every((cn) => fetchedCaseNumbers.has(cn));
          if (!allPresent) return false;
        }

        const currentData = dataRef.current;
        if (
          currentData.length === transformedCases.length &&
          currentData.every(
            (row, i) =>
              row.caseNumber === transformedCases[i].caseNumber &&
              row.status === transformedCases[i].status &&
              row.progress === transformedCases[i].progress &&
              row.dateTime === transformedCases[i].dateTime &&
              row.subject === transformedCases[i].subject
          )
        ) {
          return true;
        }

        setData(transformedCases);
        setNextCursor(response.pagination?.nextCursor || null);
        setPrevCursor(null);
        setHasNext(response.pagination?.hasNext || false);
        setHasPrevious(false);
        setError(null);
        consecutiveErrorsRef.current = 0;
        cursorStackRef.current = [];
        initialLoadDoneRef.current = true;
        prevFiltersRef.current = deepClone(filters);
        prevSearchRef.current = searchTerm;
        prevSortRef.current = sortKey;
        return true;
      } catch {
        // Silently keep current data visible on failure
        return false;
      } finally {
        loadingRef.current = false;
      }
    },
    [enabled, filters, searchTerm, sortKey, deepClone]
  );

  return {
    data,
    loading,
    error,
    hasNext,
    hasPrevious,
    isAtFirstPage,
    loadMore,
    loadPrevious,
    refresh,
    softRefresh,
  };
};

export default useCases;
