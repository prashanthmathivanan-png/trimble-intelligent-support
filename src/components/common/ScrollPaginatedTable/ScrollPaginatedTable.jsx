import {
  ModusWcTextInput,
  ModusWcIcon,
  ModusWcTable,
  ModusWcTypography,
  ModusWcButton,
  ModusWcLoader,
} from "@trimble-oss/moduswebcomponents-react";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import "./ScrollPaginatedTable.css";

const SCROLL_THRESHOLD = 100;
const DEFAULT_PAGE_SIZE = 50;

/**
 * Reusable split-panel table with scroll-based cursor pagination.
 *
 * Unlike SplitPanelSearchTable which uses button-based pagination, this
 * component paginates by detecting scroll (wheel) gestures at the edges of its
 * scroll container and calling back into the consumer to fetch the next/previous
 * page via cursor.
 *
 * @param {Object} props
 * @param {string}   props.panelId             Unique DOM id for the panel
 * @param {string}   props.title               Panel title
 * @param {Function} props.onClose             Called when Cancel / close is clicked, receives pendingSearch
 * @param {Array}    props.columns             Column definitions for ModusWcTable
 * @param {Function} props.fetchData           (params: { filter, limit, cursor }) => Promise<{ data, pagination }>
 * @param {Function} props.transformData       Optional (apiData) => rows[]  — transform raw API response data
 * @param {number}   props.pageSize            Items per page (default 50)
 * @param {Function} props.onRowSelect         Row click callback (single-select)
 * @param {Function} props.onMultiRowSelect    Multi-select confirm callback, receives selected rows array
 * @param {string}   props.searchPlaceholder   Placeholder for search input
 * @param {string}   props.searchValue         Initial/controlled search value
 * @param {string}   props.noResultsMessage    Shown when data is empty
 * @param {string}   props.density             ModusWcTable density
 * @param {boolean}  props.hover               Hover effect
 * @param {string}   props.selectable          "none" | "single" | "multi"
 * @param {string}   props.addButtonText       Text on the add/confirm button (multi-select)
 * @param {string}   props.cancelButtonText    Text on the cancel button
 * @param {string}   props.customClass         Extra CSS class
 * @param {Array}    props.initialSelectedRows Pre-selected rows (multi-select)
 */
const ScrollPaginatedTable = ({
  panelId = "scroll-paginated-table",
  title = "",
  onClose,
  columns = [],
  fetchData: fetchDataProp,
  transformData,
  pageSize = DEFAULT_PAGE_SIZE,
  onRowSelect,
  onMultiRowSelect,
  searchPlaceholder = "Search...",
  searchValue = "",
  noResultsMessage = "No results found matching your search criteria",
  density = "compact",
  hover = true,
  selectable = "single",
  addButtonText = "Add Selected",
  cancelButtonText = "Cancel",
  customClass = "",
  initialSelectedRows = [],
}) => {
  // --- Core state ---
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchValue || "");
  const [pendingSearch, setPendingSearch] = useState(searchValue || "");
  const [pullDirection, setPullDirection] = useState(null);

  // Cursor pagination state
  const [nextCursor, setNextCursor] = useState(null);
  const prevCursorRef = useRef(null);
  const setPrevCursor = useCallback((value) => {
    prevCursorRef.current = typeof value === "function" ? value(prevCursorRef.current) : value;
  }, []);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);

  // Multi-select state
  const [allSelectedRows, setAllSelectedRows] = useState(initialSelectedRows);

  // --- Refs ---
  const panelRef = useRef(null);
  const containerRef = useRef(null);
  const tableRef = useRef(null);
  const searchInputRef = useRef(null);
  const cursorStackRef = useRef([]);
  const scrollAccumulatorRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const loadDirectionRef = useRef(null);

  // "Live" refs to avoid stale closures in event handlers
  const loadingRef = useRef(loading);
  const dataRef = useRef(data);
  const hasNextRef = useRef(hasNext);
  const hasPreviousRef = useRef(hasPrevious);
  const nextCursorRef = useRef(nextCursor);
  const ignoreEventsRef = useRef(false);
  const prevDataRef = useRef(null);
  const seenIdsRef = useRef(new Set());

  loadingRef.current = loading;
  dataRef.current = data;
  hasNextRef.current = hasNext;
  hasPreviousRef.current = hasPrevious;
  nextCursorRef.current = nextCursor;

  if (data !== prevDataRef.current && data.length > 0) {
    ignoreEventsRef.current = true;
    prevDataRef.current = data;
  }

  const getRowId = (row) => (typeof row === "string" ? row : String(row.id));

  // --- Computed ---
  const currentPageSelectedIds = useMemo(() => {
    if (selectable !== "multi" || data.length === 0 || allSelectedRows.length === 0) return [];
    const ids = new Set(data.map((d) => String(d.id)));
    return allSelectedRows.filter((row) => ids.has(getRowId(row))).map((row) => getRowId(row));
  }, [data, allSelectedRows, selectable]);

  // --- Data fetching ---
  const fetchPage = useCallback(
    async (cursor = null, direction = "initial") => {
      setLoading(true);
      setError(null);

      try {
        const params = { filter: searchTerm || "", limit: pageSize };
        if (cursor) params.cursor = cursor;

        const response = await fetchDataProp(params);
        const raw = response.data ?? response.cases ?? [];
        const rows = transformData ? transformData(raw) : raw;

        const pagination = response.pagination || {};
        if (direction === "initial") {
          cursorStackRef.current = [];
        } else if (direction === "forward") {
          if (cursor) cursorStackRef.current.push(cursor);
        } else if (direction === "backward") {
          cursorStackRef.current.pop();
        }

        setData(rows);

        const resolvedNextCursor = pagination.nextCursor || null;
        const stackLen = cursorStackRef.current.length;
        const resolvedPrevCursor =
          pagination.previousCursor ||
          pagination.prevCursor ||
          (stackLen > 0 ? cursorStackRef.current[stackLen - 1] : null);

        const resolvedHasNext = pagination.hasNextPage ?? pagination.hasNext ?? false;
        const resolvedHasPrevious =
          (pagination.hasPreviousPage ?? pagination.hasPrevious ?? false) || stackLen > 0;
        setNextCursor(resolvedNextCursor);
        setPrevCursor(resolvedPrevCursor);
        setHasNext(resolvedHasNext);
        setHasPrevious(resolvedHasPrevious);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err?.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    },
    [searchTerm, pageSize, fetchDataProp, transformData]
  );

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (hasNextRef.current && nextCursorRef.current && !loadingRef.current) {
      fetchPage(nextCursorRef.current, "forward");
    }
  }, [fetchPage]);

  const loadPrevious = useCallback(() => {
    if (!hasPreviousRef.current || loadingRef.current) return;

    const stack = cursorStackRef.current;
    const backCursor = stack.length >= 2 ? stack[stack.length - 2] : null;
    fetchPage(backCursor, "backward");
  }, [fetchPage]);

  // Stable refs for the wheel handler
  const loadMoreRef = useRef(loadMore);
  const loadPreviousRef = useRef(loadPrevious);
  loadMoreRef.current = loadMore;
  loadPreviousRef.current = loadPrevious;

  useEffect(() => {
    const tableEl = tableRef.current;
    if (!tableEl) return;

    const neutralize = (root) => {
      if (!root) return;
      const inner = root.querySelector(".modus-wc-overflow-x-auto");
      if (inner) inner.style.overflow = "visible";
    };

    const tryNeutralize = () => {
      const shadow = tableEl.shadowRoot;
      if (shadow) neutralize(shadow);
    };

    tryNeutralize();

    const observer = new MutationObserver(tryNeutralize);
    if (tableEl.shadowRoot) {
      observer.observe(tableEl.shadowRoot, { childList: true, subtree: true });
    } else {
      observer.observe(tableEl, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, [data]);

  // --- Scroll-based pagination via wheel events ---
  const canLoadPrevious = () =>
    hasPreviousRef.current && !loadingRef.current && !loadTriggeredRef.current;

  const canLoadNext = () => hasNextRef.current && !loadingRef.current && !loadTriggeredRef.current;

  const triggerLoad = (direction, loadFn) => {
    loadTriggeredRef.current = true;
    loadDirectionRef.current = direction;
    loadFn();
    scrollAccumulatorRef.current = 0;
  };

  const resetAccumulator = () => {
    scrollAccumulatorRef.current = 0;
    setPullDirection(null);
  };

  const handleWheelUp = (e, isAtTop) => {
    if (!isAtTop) return false;
    if (e.deltaY >= 0) return false;
    if (!canLoadPrevious()) return false;

    scrollAccumulatorRef.current += Math.abs(e.deltaY);
    setPullDirection("up");

    if (scrollAccumulatorRef.current >= SCROLL_THRESHOLD) {
      triggerLoad("up", loadPreviousRef.current);
    }
    return true;
  };

  const handleWheelDown = (e, isAtBottom) => {
    if (!isAtBottom) return false;
    if (e.deltaY <= 0) return false;
    if (!canLoadNext()) return false;

    scrollAccumulatorRef.current += Math.abs(e.deltaY);
    setPullDirection("down");

    if (scrollAccumulatorRef.current >= SCROLL_THRESHOLD) {
      triggerLoad("down", loadMoreRef.current);
    }
    return true;
  };

  const getScrollPositions = (container) => {
    const { scrollTop, scrollHeight, clientHeight } = container;
    const scrollBottom = scrollHeight - scrollTop - clientHeight;
    const hasOverflow = scrollHeight > clientHeight + 1;
    const isAtTop = scrollTop === 0;
    const isAtBottom = !hasOverflow || scrollBottom <= 5;
    return { isAtTop, isAtBottom };
  };

  const createScrollHandlers = (container) => {
    const handleWheel = (e) => {
      const { isAtTop, isAtBottom } = getScrollPositions(container);
      const handled = handleWheelUp(e, isAtTop) || handleWheelDown(e, isAtBottom);

      if (!handled && scrollAccumulatorRef.current > 0) {
        resetAccumulator();
      }
    };

    const handleScroll = () => {
      const { isAtTop, isAtBottom } = getScrollPositions(container);

      if (!isAtTop && !isAtBottom && scrollAccumulatorRef.current > 0) {
        resetAccumulator();
      }
    };

    return { handleWheel, handleScroll };
  };

  useEffect(() => {
    const panel = panelRef.current;
    const container = containerRef.current;
    if (!panel || !container) return;

    const { handleWheel, handleScroll } = createScrollHandlers(container);

    panel.addEventListener("wheel", handleWheel, { passive: true });
    container.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      panel.removeEventListener("wheel", handleWheel);
      container.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Reset scroll position after load completes
  useEffect(() => {
    if (!loading && loadTriggeredRef.current) {
      const container = containerRef.current;
      const direction = loadDirectionRef.current;

      loadTriggeredRef.current = false;
      loadDirectionRef.current = null;

      requestAnimationFrame(() => {
        if (!container) return;
        if (direction === "up") {
          container.scrollTop = container.scrollHeight;
        } else if (direction === "down") {
          container.scrollTop = 0;
        }
        setPullDirection(null);
      });
    }
  }, [loading]);

  // --- Search ---
  const handleSearchInput = (event) => {
    const value = event.detail?.target?.value || event.target?.value || "";
    setPendingSearch(value);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      const value = event.detail?.target?.value || event.target?.value || "";
      setSearchTerm(value);
      setData([]);
      setNextCursor(null);
      cursorStackRef.current = [];
    }
  };

  const handleSearchIconClick = (e) => {
    e.preventDefault();
    if (pendingSearch) {
      setSearchTerm(pendingSearch);
      setData([]);
      setNextCursor(null);
      cursorStackRef.current = [];
    }
  };

  // --- Row selection (single) ---
  useEffect(() => {
    const el = tableRef.current;
    if (!el || selectable !== "single" || !onRowSelect) return;

    const handler = (event) => {
      if (event.detail?.row) onRowSelect(event.detail.row);
    };
    el.addEventListener("rowClick", handler);
    return () => el.removeEventListener("rowClick", handler);
  }, [onRowSelect, selectable, data]);

  // --- Row selection (multi) ---
  const getAddedAndRemovedIds = (newIds, prevOnPage) => {
    const added = newIds.filter((id) => !prevOnPage.includes(id));
    const removed = prevOnPage.filter((id) => !newIds.includes(id));
    return { added, removed };
  };

  const applyRowChanges = (prev, added, removed) => {
    let result = [...prev];

    added.forEach((id) => {
      const row = dataRef.current.find((r) => String(r.id) === id);
      const alreadyExists = prev.some((r) => getRowId(r) === id);
      if (row && !alreadyExists) {
        result.push(row);
      }
    });

    return result.filter((r) => !removed.includes(getRowId(r)));
  };

  const handleMultiRowSelection = (event) => {
    if (loadingRef.current || ignoreEventsRef.current) return;

    const selected = event.detail.selectedRows || [];

    setAllSelectedRows((prev) => {
      const newIds = selected.map((r) => String(r.id));
      const currentIds = dataRef.current.map((r) => String(r.id));
      const prevOnPage = prev
        .filter((r) => currentIds.includes(getRowId(r)))
        .map((r) => getRowId(r));

      const { added, removed } = getAddedAndRemovedIds(newIds, prevOnPage);
      return applyRowChanges(prev, added, removed);
    });
  };

  useEffect(() => {
    const el = tableRef.current;
    if (!el || selectable !== "multi" || data.length === 0) return;

    el.addEventListener("rowSelectionChange", handleMultiRowSelection);
    return () => el.removeEventListener("rowSelectionChange", handleMultiRowSelection);
  }, [selectable, data]);

  // When data changes (new page loaded), track all IDs ever displayed and
  // promote any string refs in allSelectedRows to full row objects.
  useEffect(() => {
    if (data.length === 0) {
      ignoreEventsRef.current = false;
      return;
    }
    data.forEach((r) => seenIdsRef.current.add(String(r.id)));
    setAllSelectedRows((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (typeof item !== "string") return item;
        const match = data.find((r) => String(r.id) === item);
        if (match) {
          changed = true;
          return match;
        }
        return item;
      });
      return changed ? next : prev;
    });
    const t = setTimeout(() => {
      ignoreEventsRef.current = false;
    }, 100);
    return () => clearTimeout(t);
  }, [data]);

  // Sync initial selected rows when prop changes (draft loads).
  // Promote string refs to full row objects if they match loaded data.
  useEffect(() => {
    const incoming = initialSelectedRows;
    if (!incoming || incoming.length === 0) {
      setAllSelectedRows(incoming || []);
      return;
    }

    const currentData = dataRef.current;
    if (!currentData || currentData.length === 0) {
      setAllSelectedRows(incoming);
      return;
    }

    setAllSelectedRows(
      incoming.map((item) => {
        if (typeof item !== "string") return item;
        const match = currentData.find((r) => String(r.id) === item);
        return match || item;
      })
    );
  }, [initialSelectedRows]);

  // Focus search on mount
  useEffect(() => {
    setTimeout(() => {
      if (searchInputRef.current) searchInputRef.current.focus();
    }, 100);
  }, []);

  // --- Action handlers ---
  const handleAddSelected = () => {
    if (onMultiRowSelect && allSelectedRows.length > 0) {
      onMultiRowSelect(allSelectedRows, seenIdsRef.current);
    }
  };

  const handleClose = () => {
    if (onClose) onClose(pendingSearch);
  };

  return (
    <div className={`scroll-paginated-table ${customClass}`} id={panelId} ref={panelRef}>
      {/* Header */}
      <div className="spt-header">
        <ModusWcTypography customClass="spt-title" size="p" weight="normal">
          {title}
        </ModusWcTypography>
        <div className="spt-search">
          <ModusWcTextInput
            ref={searchInputRef}
            size="sm"
            value={searchValue || ""}
            placeholder={`${searchPlaceholder} (Press Enter to search)`}
            onInput={handleSearchInput}
            onKeyDown={handleSearchKeyDown}
            ariaLabel={searchPlaceholder}
            id={`${panelId}-search`}
            disabled={loading}
          >
            <ModusWcIcon
              name="search"
              slot="custom-icon"
              size="xs"
              className="spt-search-icon"
              onClick={handleSearchIconClick}
            />
          </ModusWcTextInput>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="spt-content" ref={containerRef}>
        {loading && data.length > 0 && (
          <div className="spt-loading-overlay">
            <div className="spt-loading-card">
              <ModusWcLoader size="xs" />
              <ModusWcTypography size="sm" weight="normal">
                {pullDirection === "up" ? "Loading previous..." : "Loading more..."}
              </ModusWcTypography>
            </div>
          </div>
        )}

        {hasPrevious && !loading && (
          <div className="spt-edge-hint spt-edge-hint-top">
            <ModusWcTypography size="sm" weight="light">
              Scroll up for previous
            </ModusWcTypography>
          </div>
        )}

        {loading && data.length === 0 ? (
          <div className="spt-state">
            <ModusWcLoader
              size="xs"
              color="accent"
              variant="spinner"
              aria-label="Loading spinner"
            />
          </div>
        ) : error ? (
          <div className="spt-state">
            <ModusWcTypography size="sm" color="error">
              {error}
            </ModusWcTypography>
          </div>
        ) : data.length === 0 ? (
          <div className="spt-state">
            <ModusWcTypography size="sm">{noResultsMessage}</ModusWcTypography>
          </div>
        ) : (
          <>
            <div className="spt-table-wrapper">
              <ModusWcTable
                ref={tableRef}
                columns={columns}
                data={data}
                density={density}
                hover={hover}
                sortable={true}
                selectable={selectable === "multi" ? "multi" : "none"}
                paginated={false}
                idColumn="id"
                selectedRowIds={selectable === "multi" ? currentPageSelectedIds : undefined}
              />
            </div>

            {hasNext && !loading && (
              <div className="spt-edge-hint spt-edge-hint-bottom">
                <ModusWcTypography size="sm" weight="light">
                  Scroll down for more
                </ModusWcTypography>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="spt-footer">
        <div className="spt-footer-buttons">
          <ModusWcButton
            size="sm"
            color="tertiary"
            ariaLabel={cancelButtonText}
            onClick={handleClose}
          >
            {cancelButtonText}
          </ModusWcButton>
          {selectable === "multi" && onMultiRowSelect && (
            <ModusWcButton
              size="sm"
              color="primary"
              disabled={allSelectedRows.length === 0 || loading}
              ariaLabel={`${addButtonText} ${allSelectedRows.length} items`}
              onClick={handleAddSelected}
            >
              {addButtonText}
            </ModusWcButton>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScrollPaginatedTable;
