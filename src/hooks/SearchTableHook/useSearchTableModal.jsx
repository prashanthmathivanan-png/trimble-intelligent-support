import { useState, useEffect, useCallback, useRef } from "react";

/**
 * Configuration constants
 */
const DEFAULT_PAGE_SIZE = 12;
const DEFAULT_MIN_CHARS = 2;

/**
 * Get user-friendly error message from error object
 * @param {Error|Object|string} error - Error object
 * @returns {string} User-friendly error message
 */
const getErrorMessage = (error, defaultMessage = "Failed to fetch data") => {
  if (typeof error === "string") return error;
  if (error?.message) return error.message;
  if (error?.status === 422) {
    return error.details || "Invalid request or no results found";
  }
  return defaultMessage;
};

/**
 * Calculate pagination metadata from API response
 * @param {Object} response - API response object
 * @param {Object} params - Request parameters
 * @param {number} pageSize - Items per page
 * @returns {Object} Pagination state
 */
const calculatePagination = (response, params, pageSize) => {
  const totalItems =
    response.pagination?.total || response.pagination?.totalCount || 0;
  const currentPageNum = parseInt(params.page, 10) || 1;
  const pageSizeNum = parseInt(pageSize, 10) || DEFAULT_PAGE_SIZE;

  const calculatedHasNextPage =
    response.pagination?.hasNextPage !== undefined
      ? response.pagination.hasNextPage
      : currentPageNum * pageSizeNum < totalItems;

  const calculatedHasPreviousPage =
    response.pagination?.hasPreviousPage !== undefined
      ? response.pagination.hasPreviousPage
      : currentPageNum > 1;

  return {
    currentPage: currentPageNum,
    pageSize: pageSizeNum,
    totalItems,
    hasNextPage: calculatedHasNextPage,
    hasPreviousPage: calculatedHasPreviousPage,
  };
};

/**
 * Custom hook for managing search table modal state and logic
 * Encapsulates common patterns for modals with search, pagination, and data fetching
 *
 * @param {Object} config - Configuration object
 * @param {Function} config.fetchFunction - API function to fetch data (receives params object)
 * @param {Function} config.transformData - Function to transform API data to table format
 * @param {boolean} config.isOpen - Whether the modal is open
 * @param {string} config.searchValue - Initial search value from parent
 * @param {number} config.pageSize - Items per page (default: 12)
 * @param {number} config.searchMinChars - Minimum characters for search (default: 2)
 * @param {string} config.errorMessage - Custom error message
 * @param {string} config.filterParamName - Name of the filter parameter to use (default: 'nameFilter')
 * @returns {Object} State and handlers for the modal
 */
export const useSearchTableModal = ({
  fetchFunction,
  transformData,
  isOpen,
  searchValue = "",
  pageSize = DEFAULT_PAGE_SIZE,
  searchMinChars = DEFAULT_MIN_CHARS,
  errorMessage = "Failed to fetch data",
  filterParamName = "nameFilter",
  additionalParams = {},
}) => {
  // State management
  const [searchTerm, setSearchTerm] = useState(searchValue || "");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: pageSize,
    totalItems: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  /**
   * Fetch data from API
   */
  const abortControllerRef = useRef(null);
  const cacheRef = useRef(new Map());

  const fetchData = useCallback(async () => {
    if (!isOpen) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const cacheKey = `${searchTerm}__page_${pagination.currentPage}__limit_${pagination.pageSize}`;
    if (cacheRef.current.has(cacheKey)) {
      const cached = cacheRef.current.get(cacheKey);
      setData(cached.data);
      setPagination(cached.pagination);
      setLoading(false);
      return;
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setLoading(true);
    setError(null);

    try {
      // Build params dynamically based on filterParamName
      const params = {
        [filterParamName]: searchTerm || "",
        page: pagination.currentPage,
        limit: pagination.pageSize,
        ...additionalParams,
      };

      const response = await fetchFunction(params);
      if (signal.aborted) return;

      if (!response) {
        throw new Error("Invalid response format from server");
      }

      const formattedData = transformData(
        response.serviceParts || response.data,
      );
      setData(formattedData);

      const newPagination = calculatePagination(response, params, pageSize);
      cacheRef.current.set(cacheKey, {
        data: formattedData,
        pagination: newPagination,
      });
      setPagination(newPagination);
    } catch (err) {
      if (err.name === "AbortError") return;

      console.error("useSearchTableModal - Error fetching data:", err);
      setError(getErrorMessage(err, errorMessage));
      setData([]);
      setPagination((prev) => ({
        ...prev,
        totalItems: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      }));
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [
    isOpen,
    searchTerm,
    pagination.currentPage,
    pagination.pageSize,
    fetchFunction,
    transformData,
    pageSize,
    errorMessage,
    filterParamName,
  ]);

  /**
   * Fetch data when dependencies change
   */
  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, searchTerm, pagination.currentPage, fetchData]);

  /**
   * Reset state when modal closes
   */
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm(searchValue || "");
      setError(null);
      setPagination((prev) => ({ ...prev, currentPage: 1 }));
    }
  }, [isOpen, searchValue]);

  /**
   * Handle search input change - triggered when user presses Enter
   */
  const handleSearch = useCallback((term) => {
    cacheRef.current.clear();
    setSearchTerm(term);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  }, []);

  /**
   * Handle page change
   */
  const handlePageChange = useCallback((newPage) => {
    setPagination((prev) => {
      // Prevent unnecessary updates
      if (newPage === prev.currentPage) return prev;
      return { ...prev, currentPage: newPage };
    });
  }, []);

  return {
    // State
    searchTerm,
    data,
    loading,
    error,
    pagination,

    // Handlers
    handleSearch,
    handlePageChange,

    // Utility
    refetch: fetchData,
  };
};

export default useSearchTableModal;
