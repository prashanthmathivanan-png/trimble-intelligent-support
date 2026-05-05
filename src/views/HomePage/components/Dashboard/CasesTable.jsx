import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./CasesTable.css";
import TableActions from "./components/TableActions/TableActions";
import Table from "./components/Table/Table";
import { dashboardColumns } from "./data/dashboardColumns";
import { useDrafts } from "./hooks/useDrafts";
import { useCases } from "./hooks/useCases";
import { processDraftData } from "./utils/draftOperations";
import { shouldShowDrafts, shouldShowCases } from "./utils/caseOperations";
import {
  ModusWcLoader,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import { initialFilters } from "./data/filterConfig";
import { useNotifications } from "../../../../providers/NotificationProvider";
import {
  STORAGE_KEYS,
  loadFromStorage,
  saveToStorage,
} from "./utils/storageUtils";

/**
 * Route constants
 * @const {Object}
 */
const ROUTES = {
  WARRANTY_CLAIM_REQUEST: "/warranty-claim-request",
  TICKET_VIEW: "/ticket-view",
};

/**
 * @component
 * @returns {JSX.Element} Rendered cases table with controls and pull-to-load pagination
 */
const CasesTable = ({
  tableScrollEnabled = true,
  tableContentRef,
  onPageChange,
}) => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(() =>
    loadFromStorage(STORAGE_KEYS.FILTERS, initialFilters),
  );
  const [searchTerm, setSearchTerm] = useState(() =>
    loadFromStorage(STORAGE_KEYS.SEARCH_TERM, ""),
  );
  const [sortKey, setSortKey] = useState(() =>
    loadFromStorage(STORAGE_KEYS.SORT_KEY, "newest"),
  );
  const [pullDirection, setPullDirection] = useState(null);

  const internalContainerRef = useRef(null);
  const containerRef = tableContentRef || internalContainerRef;
  const scrollAccumulatorRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const loadDirectionRef = useRef(null);
  const previousScrollHeightRef = useRef(0);
  const prevLatestCaseModifiedAtRef = useRef(null);
  const isFirstNotificationRunRef = useRef(true);

  const notificationContext = useNotifications();
  const notificationState = notificationContext?.state || {};
  const { trackSubmittingDraft, untrackSubmittingDraft } =
    notificationContext || {};

  const {
    tableData: draftData,
    loading: draftsLoading,
    error: draftsError,
    refresh: refreshDrafts,
  } = useDrafts();

  const showCasesFilter = shouldShowCases(filters);
  const {
    data: casesData,
    loading: casesLoading,
    error: casesError,
    hasNext,
    hasPrevious,
    isAtFirstPage,
    loadMore,
    loadPrevious,
    refresh: refreshCases,
  } = useCases(filters, searchTerm, sortKey, showCasesFilter);

  const showDraftsFilter = shouldShowDrafts(filters);
  const shouldDisplayDrafts = showDraftsFilter && isAtFirstPage;

  const processedTableData = useMemo(() => {
    const result = [];

    if (shouldDisplayDrafts) {
      const processedDrafts = processDraftData(
        draftData,
        filters,
        searchTerm,
        sortKey,
      );
      result.push(...processedDrafts);
    }

    if (showCasesFilter) {
      result.push(...casesData);
    }

    return result;
  }, [
    shouldDisplayDrafts,
    showCasesFilter,
    draftData,
    casesData,
    filters,
    searchTerm,
    sortKey,
  ]);

  const error = useMemo(() => {
    return draftsError || casesError;
  }, [draftsError, casesError]);

  const handleSearch = useCallback((searchTerm) => {
    setSearchTerm(searchTerm);
  }, []);

  const handleFilter = useCallback((filterData) => {
    setFilters(filterData);
  }, []);

  const handleSort = useCallback((sortKey) => {
    setSortKey(sortKey);
  }, []);

  const handleRowClick = useCallback(
    (event) => {
      const rowData = event.detail;
      if (rowData.row?.isSubmitting) {
        return;
      }

      try {
        const draftId = rowData.row?.draftId;
        const caseId = rowData.row?.caseNumber;

        if (draftId) {
          navigate(ROUTES.WARRANTY_CLAIM_REQUEST, {
            state: { draftId },
          });
        } else if (caseId) {
          navigate(ROUTES.TICKET_VIEW, {
            state: { caseId },
          });
        }
      } catch (err) {
        console.error("Error navigating to case details", err);
      }
    },
    [navigate],
  );

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.FILTERS, filters);
  }, [filters]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SEARCH_TERM, searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SORT_KEY, sortKey);
  }, [sortKey]);

  useEffect(() => {
    if (onPageChange) {
      onPageChange(isAtFirstPage);
    }
  }, [isAtFirstPage, onPageChange]);

  useEffect(() => {
    //TODO: Touch support for scroll in devices other than desktop
    const container = containerRef.current;
    if (!container || !tableScrollEnabled) return;

    const SCROLL_THRESHOLD = 100;

    const handleWheel = (e) => {
      if (!tableScrollEnabled) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const scrollBottom = scrollHeight - scrollTop - clientHeight;

      const isAtTop = scrollTop === 0;
      const isAtBottom = scrollBottom <= 1;

      if (
        isAtTop &&
        e.deltaY < 0 &&
        hasPrevious &&
        !casesLoading &&
        !loadTriggeredRef.current
      ) {
        scrollAccumulatorRef.current += Math.abs(e.deltaY);
        setPullDirection("up");

        if (scrollAccumulatorRef.current >= SCROLL_THRESHOLD) {
          previousScrollHeightRef.current = scrollHeight;
          loadTriggeredRef.current = true;
          loadDirectionRef.current = "up";
          loadPrevious();
          scrollAccumulatorRef.current = 0;
        }
      } else if (
        isAtBottom &&
        e.deltaY > 0 &&
        hasNext &&
        !casesLoading &&
        !loadTriggeredRef.current
      ) {
        scrollAccumulatorRef.current += Math.abs(e.deltaY);
        setPullDirection("down");

        if (scrollAccumulatorRef.current >= SCROLL_THRESHOLD) {
          loadTriggeredRef.current = true;
          loadDirectionRef.current = "down";
          loadMore();
          scrollAccumulatorRef.current = 0;
        }
      } else {
        if (scrollAccumulatorRef.current > 0) {
          scrollAccumulatorRef.current = 0;
          setPullDirection(null);
        }
      }
    };

    const handleScroll = () => {
      if (!tableScrollEnabled) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const scrollBottom = scrollHeight - scrollTop - clientHeight;

      const isAtTop = scrollTop === 0;
      const isAtBottom = scrollBottom <= 1;

      if (!isAtTop && !isAtBottom && scrollAccumulatorRef.current > 0) {
        scrollAccumulatorRef.current = 0;
        setPullDirection(null);
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: true });
    container.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("scroll", handleScroll);
    };
  }, [
    casesLoading,
    hasNext,
    hasPrevious,
    loadMore,
    loadPrevious,
    isAtFirstPage,
    tableScrollEnabled,
  ]);

  useEffect(() => {
    if (!casesLoading && loadTriggeredRef.current) {
      const container = containerRef.current;
      const direction = loadDirectionRef.current;

      loadTriggeredRef.current = false;
      loadDirectionRef.current = null;
      previousScrollHeightRef.current = 0;

      requestAnimationFrame(() => {
        if (!container) return;

        const { scrollHeight } = container;

        if (direction === "up") {
          container.scrollTop = scrollHeight;
        } else if (direction === "down") {
          container.scrollTop = 0;
        }

        setPullDirection(null);
      });
    }
  }, [casesLoading]);

  useEffect(() => {
    if (!trackSubmittingDraft) return;

    const submittingDrafts = processedTableData.filter(
      (row) => row.isSubmitting && row.draftId,
    );
    const currentSubmittingIds = notificationState?.submittingDraftIds || [];

    submittingDrafts.forEach((draft) => {
      if (!currentSubmittingIds.includes(draft.draftId)) {
        trackSubmittingDraft(draft.draftId);
      }
    });

    const currentSubmittingDraftIds = new Set(
      submittingDrafts.map((d) => d.draftId),
    );
    currentSubmittingIds.forEach((draftId) => {
      if (!currentSubmittingDraftIds.has(draftId)) {
        untrackSubmittingDraft(draftId);
      }
    });
  }, [
    processedTableData,
    trackSubmittingDraft,
    untrackSubmittingDraft,
    notificationState?.submittingDraftIds,
  ]);

  useEffect(() => {
    const { latestPollCaseNumbers = [], latestCaseModifiedAt } =
      notificationState || {};

    if (isFirstNotificationRunRef.current) {
      isFirstNotificationRunRef.current = false;
      prevLatestCaseModifiedAtRef.current = latestCaseModifiedAt;
      return;
    }

    if (latestPollCaseNumbers.length === 0 && !latestCaseModifiedAt) return;

    if (
      latestCaseModifiedAt &&
      latestCaseModifiedAt !== prevLatestCaseModifiedAtRef.current
    ) {
      prevLatestCaseModifiedAtRef.current = latestCaseModifiedAt;
      refreshDrafts();
      refreshCases();
      return;
    }

    prevLatestCaseModifiedAtRef.current = latestCaseModifiedAt;
  }, [
    notificationState?.latestPollCaseNumbers,
    notificationState?.latestCaseModifiedAt,
    refreshCases,
    refreshDrafts,
  ]);

  if (error) {
    return (
      <div className="cases-table-container">
        <div className="cases-table-error">
          <ModusWcTypography size="5xl" weight="light">
            Oops, Could not load cases
          </ModusWcTypography>
          <ModusWcTypography size="md" weight="light">
            Please try again by refreshing the page
          </ModusWcTypography>
        </div>
      </div>
    );
  }

  return (
    <div className="cases-table-container">
      <TableActions
        onSearch={handleSearch}
        onFilter={handleFilter}
        onSort={handleSort}
        initialSearchTerm={searchTerm}
        initialFilters={filters}
        initialSortKey={sortKey}
      />

      <div
        className={`cases-table-content ${!tableScrollEnabled ? "scroll-disabled" : ""}`}
        ref={containerRef}
      >
        {casesLoading && casesData.length > 0 && (
          <div className="cases-table-loading-overlay">
            <div className="cases-table-loading-card">
              <ModusWcLoader size="lg" />
              <ModusWcTypography
                key="cases-table-loading-overlay-text"
                size="lg"
                weight="normal"
              >
                {pullDirection === "up"
                  ? "Loading previous cases..."
                  : "Loading more cases..."}
              </ModusWcTypography>
            </div>
          </div>
        )}

        {hasPrevious && !casesLoading && (
          <div className="cases-table-edge-hint cases-table-edge-hint-top">
            <ModusWcTypography
              key="cases-table-edge-hint-top-text"
              size="sm"
              weight="light"
            >
              Scroll up for previous cases
            </ModusWcTypography>
          </div>
        )}

        {casesLoading && casesData.length === 0 ? (
          <div className="cases-table-loading">
            <ModusWcLoader size="sm" />
          </div>
        ) : (
          <>
            <Table
              columns={dashboardColumns}
              data={processedTableData}
              onRowClick={handleRowClick}
            />

            {hasNext && !casesLoading && (
              <div className="cases-table-edge-hint cases-table-edge-hint-bottom">
                <ModusWcTypography
                  key="cases-table-edge-hint-bottom-text"
                  size="sm"
                  weight="light"
                >
                  Scroll down for more cases
                </ModusWcTypography>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CasesTable;
