import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./CasesTable.css";
import TableActions from "./components/TableActions/TableActions";
import AnalyticsStrip from "./components/AnalyticsStrip/AnalyticsStrip";
import { applyDashboardScope, DASHBOARD_SCOPES } from "./utils/dashboardScopeUtils";
import { buildScopeInsight } from "./utils/scopeInsights";
import { computeAnalytics, buildSampleRows, MIN_REAL_ROWS } from "../../../Analytics/analyticsUtils";
import Table from "./components/Table/Table";
import { dashboardColumns } from "./data/dashboardColumns";
import { useDrafts } from "./hooks/useDrafts";
import { useCases } from "./hooks/useCases";
import { processDraftData } from "./utils/draftOperations";
import { shouldShowDrafts, shouldShowCases } from "./utils/caseOperations";
import DraftsService from "../../../../services/CaseManagementServices/draftsService";
import {
  ModusWcLoader,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import { initialFilters } from "./data/filterConfig";
import { useTablePreferences } from "./hooks/useTablePreferences";
import { useNotifications } from "../../../../providers/useNotifications";
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from "./utils/storageUtils";
import { resolveCaseTypeConfig, CASE_TYPES, CASE_TYPE_CONFIG } from "../../../../enums/caseTypes";
import { findCaseByNumber } from "./utils/findCaseByNumber";
import { NotificationsService } from "../../../../services/NotificationsService/notificationsService";

const ROUTES = {
  TICKET_VIEW: "/ticket-view",
};

/**
 * Delay before triggering soft refresh after notification signals arrive.
 * Coalesces rapid back-to-back signals into a single refresh.
 * @const {number}
 */
const REFRESH_DEBOUNCE_MS = 2000;

/** Delay between getCaseById retries after a completed draft submit. */
const SOFT_FIND_RETRY_MS = 2500;

/** Max retries after the first getCaseById attempt (3 calls total). */
const SOFT_FIND_MAX_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @component
 * @returns {JSX.Element} Rendered cases table with controls and pull-to-load pagination
 */
const CasesTable = ({ tableScrollEnabled = true, tableContentRef, onPageChange }) => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(() =>
    loadFromStorage(STORAGE_KEYS.FILTERS, initialFilters)
  );
  const [searchTerm, setSearchTerm] = useState(() => loadFromStorage(STORAGE_KEYS.SEARCH_TERM, ""));
  const [sortKey, setSortKey] = useState(() => loadFromStorage(STORAGE_KEYS.SORT_KEY, "newest"));
  const [pullDirection, setPullDirection] = useState(null);

  const internalContainerRef = useRef(null);
  const containerRef = tableContentRef || internalContainerRef;
  const scrollAccumulatorRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const loadDirectionRef = useRef(null);
  const previousScrollHeightRef = useRef(0);
  const prevRefreshSignalRef = useRef(null);
  const refreshDebounceRef = useRef(null);
  const refreshRunIdRef = useRef(0);
  const pendingCaseResolveRef = useRef(new Map());
  const exhaustedCaseResolveRef = useRef(new Set());

  const notificationContext = useNotifications();
  const notificationState = notificationContext?.state || {};
  const { trackSubmittingDraft, untrackSubmittingDraft } = notificationContext || {};

  const {
    tableData: draftData,
    error: draftsError,
    refresh: refreshDrafts,
    refreshFailedDrafts,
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
    softRefresh: softRefreshCases,
  } = useCases(filters, searchTerm, sortKey, showCasesFilter);

  const showDraftsFilter = shouldShowDrafts(filters);
  const shouldDisplayDrafts = showDraftsFilter && isAtFirstPage;

  const processedTableData = useMemo(() => {
    const result = [];

    if (shouldDisplayDrafts) {
      const processedDrafts = processDraftData(draftData, filters, searchTerm, sortKey);
      result.push(...processedDrafts);
    }

    if (showCasesFilter) {
      result.push(...casesData);
    }

    return result;
  }, [shouldDisplayDrafts, showCasesFilter, draftData, casesData, filters, searchTerm, sortKey]);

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

  // TODO: pass the signed-in user's id so preferences are keyed per user.
  const tablePrefs = useTablePreferences(dashboardColumns);

  const dashboardScope = tablePrefs.prefs.dashboardScope || DASHBOARD_SCOPES.ME;

  const scopedTableData = useMemo(
    () => applyDashboardScope(processedTableData, dashboardScope),
    [processedTableData, dashboardScope]
  );

  const scopeAnalytics = useMemo(() => {
    const isSample = scopedTableData.length < MIN_REAL_ROWS;
    const rows = isSample ? buildSampleRows() : scopedTableData;
    return computeAnalytics(rows);
  }, [scopedTableData]);

  const scopeInsight = useMemo(
    () => buildScopeInsight(scopeAnalytics, dashboardScope, scopedTableData),
    [scopeAnalytics, dashboardScope, scopedTableData]
  );

  const columnsProps = {
    allColumns: dashboardColumns,
    prefs: tablePrefs.prefs,
    isCustomized: tablePrefs.isCustomized,
    onToggleColumn: tablePrefs.toggleColumn,
    onMoveColumn: tablePrefs.moveColumn,
    onSetDensity: tablePrefs.setDensity,
    onSetPinFirstColumn: tablePrefs.setPinFirstColumn,
    onSetShowAnalytics: tablePrefs.setShowAnalytics,
    onReset: tablePrefs.resetLayout,
    onSaveView: (name) => tablePrefs.saveView(name, { filters, sortKey }),
    onDeleteView: tablePrefs.deleteView,
    onApplyView: (view) => {
      tablePrefs.applyViewLayout(view);
      if (view.filters) setFilters(view.filters);
      if (view.sortKey) setSortKey(view.sortKey);
    },
  };

  const handleRowClick = useCallback(
    async (event) => {
      const rowData = event.detail;
      if (rowData.row?.isSubmitting) {
        return;
      }

      try {
        const draftId = rowData.row?.draftId;
        const caseId = rowData.row?.caseNumber;

        if (draftId) {
          const rowCaseType = rowData.row?.caseType || rowData.row?.requestType;
          let rowRecordType = rowData.row?.recordType || rowData.row?.routeType;
          let prefetchedDraftResponse = null;

          if (rowCaseType === CASE_TYPES.SERVICE_SUPPORT && !rowRecordType) {
            try {
              const draftDetails = await DraftsService.getDraftById(draftId);
              prefetchedDraftResponse = draftDetails;
              rowRecordType =
                draftDetails?.recordType ||
                draftDetails?.routeType ||
                draftDetails?.data?.recordType ||
                draftDetails?.data?.routeType ||
                "";
            } catch {
              // Fallback to existing behavior if detail fetch fails.
            }
          }

          const typeConfig = resolveCaseTypeConfig(rowCaseType, rowRecordType);
          const route = typeConfig?.route || "/warranty-claim-request";
          const resolvedCaseType = typeConfig
            ? Object.keys(CASE_TYPE_CONFIG).find((k) => CASE_TYPE_CONFIG[k] === typeConfig)
            : CASE_TYPES.DEALER_WARRANTY_CLAIM;

          navigate(route, {
            state: {
              draftId,
              caseType: resolvedCaseType || CASE_TYPES.DEALER_WARRANTY_CLAIM,
              recordType: rowRecordType || "",
              prefetchedDraftResponse,
            },
          });
        } else if (caseId) {
          const rowCaseType = rowData.row?.requestType || rowData.row?.caseType;
          const rowRecordType = rowData.row?.recordType || rowData.row?.routeType;
          const typeConfig = resolveCaseTypeConfig(rowCaseType, rowRecordType);
          const resolvedCaseType = typeConfig
            ? Object.keys(CASE_TYPE_CONFIG).find((k) => CASE_TYPE_CONFIG[k] === typeConfig)
            : rowCaseType;
          navigate(`${ROUTES.TICKET_VIEW}/${encodeURIComponent(caseId)}`, {
            state: { caseType: resolvedCaseType || typeConfig?.apiValue || rowCaseType },
          });
        }
      } catch {
        // Silent error handling
      }
    },
    [navigate]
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
      if (e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const scrollBottom = scrollHeight - scrollTop - clientHeight;

      const isAtTop = scrollTop === 0;
      const isAtBottom = scrollBottom <= 1;

      if (isAtTop && e.deltaY < 0 && hasPrevious && !casesLoading && !loadTriggeredRef.current) {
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

    // Track from unfiltered draft source so UI filters/search/pagination cannot stop polling.
    const submittingDrafts = (draftData || []).filter((row) => row.isSubmitting && row.draftId);
    const currentSubmittingIds = notificationState?.submittingDraftIds || [];
    const completedDraftIds = new Set(
      (notificationState?.completedDrafts || []).map((d) => d.draftId)
    );

    submittingDrafts.forEach((draft) => {
      if (!currentSubmittingIds.includes(draft.draftId) && !completedDraftIds.has(draft.draftId)) {
        trackSubmittingDraft(draft.draftId);
      }
    });

    const currentSubmittingDraftIds = new Set(submittingDrafts.map((d) => d.draftId));
    currentSubmittingIds.forEach((draftId) => {
      if (!currentSubmittingDraftIds.has(draftId)) {
        untrackSubmittingDraft(draftId);
      }
    });
  }, [
    draftData,
    trackSubmittingDraft,
    untrackSubmittingDraft,
    notificationState?.submittingDraftIds,
    notificationState?.completedDrafts,
  ]);

  useEffect(() => {
    const {
      latestPollCaseNumbers = [],
      completedDrafts = [],
      failedDrafts = [],
      lastPollTime,
      latestCaseModifiedAt,
    } = notificationState || {};

    const hasNewCaseNumbers = latestPollCaseNumbers.length > 0;
    const appOpenedAt = NotificationsService.getAppOpenedAt();
    const completedWithCase = (completedDrafts || []).filter((draft) => {
      if (!draft.caseNumber || !draft.submittedAt || !appOpenedAt) return false;
      return new Date(draft.submittedAt) > new Date(appOpenedAt);
    });
    const hasCompletedDraftWithCase = completedWithCase.length > 0;
    const hasFailedDraftNotifications = failedDrafts.length > 0;
    const failedDraftIds = failedDrafts.map((draft) => draft.draftId).filter(Boolean);

    completedWithCase.forEach((draft) => {
      if (exhaustedCaseResolveRef.current.has(draft.caseNumber)) return;
      pendingCaseResolveRef.current.set(draft.caseNumber, {
        draftId: draft.draftId,
        caseNumber: draft.caseNumber,
      });
    });

    if (!hasNewCaseNumbers && !hasFailedDraftNotifications) {
      prevRefreshSignalRef.current = null;
      if (!hasCompletedDraftWithCase) return;
    }

    if (hasNewCaseNumbers) {
      const caseKey = JSON.stringify([...latestPollCaseNumbers].sort());
      const pollVersion = lastPollTime || latestCaseModifiedAt || "";
      const currentSignalKey = `${caseKey}|${pollVersion}`;

      if (currentSignalKey === prevRefreshSignalRef.current) {
        if (!hasCompletedDraftWithCase && !hasFailedDraftNotifications) return;
      } else {
        prevRefreshSignalRef.current = currentSignalKey;
      }
    } else if (hasFailedDraftNotifications) {
      const failedKey = JSON.stringify(
        failedDrafts
          .map((draft) => draft.draftId)
          .filter(Boolean)
          .sort()
      );
      const pollVersion = lastPollTime || latestCaseModifiedAt || "";
      const currentSignalKey = `failed:${failedKey}|${pollVersion}`;

      if (currentSignalKey === prevRefreshSignalRef.current && !hasCompletedDraftWithCase) {
        return;
      }
      prevRefreshSignalRef.current = currentSignalKey;
    }

    if (refreshDebounceRef.current) {
      clearTimeout(refreshDebounceRef.current);
    }

    refreshRunIdRef.current += 1;
    const runId = refreshRunIdRef.current;

    const resolveCompletedDrafts = async () => {
      for (let attempt = 0; attempt <= SOFT_FIND_MAX_RETRIES; attempt += 1) {
        if (runId !== refreshRunIdRef.current) return;

        const targets = [...pendingCaseResolveRef.current.values()];
        if (targets.length === 0) return;

        let resolvedAny = false;
        for (const target of targets) {
          const { found } = await findCaseByNumber(target.caseNumber);
          if (runId !== refreshRunIdRef.current) return;

          if (found) {
            pendingCaseResolveRef.current.delete(target.caseNumber);
            resolvedAny = true;
          }
        }

        if (resolvedAny) {
          refreshDrafts();
          if (showCasesFilter) {
            await softRefreshCases();
          }
        }

        if (pendingCaseResolveRef.current.size === 0) return;

        if (attempt === SOFT_FIND_MAX_RETRIES) {
          pendingCaseResolveRef.current.forEach((target) => {
            exhaustedCaseResolveRef.current.add(target.caseNumber);
          });
          pendingCaseResolveRef.current.clear();
          return;
        }

        await sleep(SOFT_FIND_RETRY_MS);
      }
    };

    refreshDebounceRef.current = setTimeout(async () => {
      if (runId !== refreshRunIdRef.current) return;

      // Success and failure are independent so a success resolve cannot block failed drafts.
      const tasks = [];

      if (hasCompletedDraftWithCase || pendingCaseResolveRef.current.size > 0) {
        tasks.push(resolveCompletedDrafts());
      }

      if (hasFailedDraftNotifications) {
        tasks.push(refreshFailedDrafts(failedDraftIds));
      } else if (!hasCompletedDraftWithCase && hasNewCaseNumbers) {
        softRefreshCases();
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }

      if (runId !== refreshRunIdRef.current) return;
      refreshDebounceRef.current = null;
    }, REFRESH_DEBOUNCE_MS);
  }, [
    notificationState?.latestPollCaseNumbers,
    notificationState?.completedDrafts,
    notificationState?.failedDrafts,
    notificationState?.lastPollTime,
    notificationState?.latestCaseModifiedAt,
    showCasesFilter,
    softRefreshCases,
    refreshDrafts,
    refreshFailedDrafts,
  ]);

  useEffect(() => {
    return () => {
      if (refreshDebounceRef.current) {
        clearTimeout(refreshDebounceRef.current);
      }
      refreshRunIdRef.current += 1;
    };
  }, []);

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
      <div className="cases-table-toolbar">
        <div className="cases-table-toolbar-row">
          {tablePrefs.prefs.showAnalytics !== false && (
            <AnalyticsStrip
              rows={scopedTableData}
              sourceRows={processedTableData}
              dashboardScope={dashboardScope}
            />
          )}
          <TableActions
            columnsProps={columnsProps}
            onSearch={handleSearch}
            onFilter={handleFilter}
            onSort={handleSort}
            initialSearchTerm={searchTerm}
            initialFilters={filters}
            initialSortKey={sortKey}
          />
        </div>
        {tablePrefs.prefs.showAnalytics !== false && scopeInsight && (
          <p className="cases-table-scope-insight" data-testid="dashboard-scope-insight">
            {scopeInsight}
          </p>
        )}
      </div>

      <div
        className={`cases-table-content ${!tableScrollEnabled ? "scroll-disabled" : ""}`}
        ref={containerRef}
      >
        {casesLoading && casesData.length > 0 && (
          <div className="cases-table-loading-overlay">
            <div className="cases-table-loading-card">
              <ModusWcLoader size="lg" />
              <ModusWcTypography key="cases-table-loading-overlay-text" size="lg" weight="normal">
                {pullDirection === "up" ? "Loading previous cases..." : "Loading more cases..."}
              </ModusWcTypography>
            </div>
          </div>
        )}

        {hasPrevious && !casesLoading && (
          <div className="cases-table-edge-hint cases-table-edge-hint-top">
            <ModusWcTypography key="cases-table-edge-hint-top-text" size="sm" weight="light">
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
              columns={tablePrefs.visibleColumns}
              density={tablePrefs.prefs.density}
              pinFirstColumn={tablePrefs.prefs.pinFirstColumn}
              data={scopedTableData}
              onRowClick={handleRowClick}
            />

            {hasNext && !casesLoading && (
              <div className="cases-table-edge-hint cases-table-edge-hint-bottom">
                <ModusWcTypography key="cases-table-edge-hint-bottom-text" size="sm" weight="light">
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
