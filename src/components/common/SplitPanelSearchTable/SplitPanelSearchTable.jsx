import {
  ModusWcTextInput,
  ModusWcIcon,
  ModusWcButton,
  ModusWcTable,
  ModusWcTypography,
  ModusWcPagination,
  ModusWcLoader,
} from "@trimble-oss/moduswebcomponents-react";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import "./SplitPanelSearchTable.css";

// Pure helper functions for multi-select row selection
const normalizeIds = (ids) => ids.map((id) => String(id));

const getPreviouslySelectedOnPage = (prevAllSelected, currentPageIds) => {
  const normalizedPageIds = normalizeIds(currentPageIds);
  return prevAllSelected
    .filter((row) => normalizedPageIds.includes(String(row.id)))
    .map((row) => String(row.id));
};

const calculateAddedIds = (newSelectedIds, prevSelectedOnPage) => {
  return normalizeIds(newSelectedIds).filter((id) => !prevSelectedOnPage.includes(id));
};

const calculateRemovedIds = (newSelectedIds, prevSelectedOnPage) => {
  const normalizedNewSelectedIds = normalizeIds(newSelectedIds);
  return prevSelectedOnPage.filter((id) => !normalizedNewSelectedIds.includes(id));
};

const addNewSelections = (
  updatedSelections,
  addedIds,
  currentData,
  prevSelectedIds,
  selectionCap
) => {
  addedIds.forEach((id) => {
    if (
      typeof selectionCap === "number" &&
      selectionCap > 0 &&
      updatedSelections.length >= selectionCap
    ) {
      return;
    }
    const normalizedId = String(id);
    const rowData = currentData.find((row) => String(row.id) === normalizedId);
    const isAlreadySelected = prevSelectedIds.includes(normalizedId);
    if (rowData && !isAlreadySelected) {
      updatedSelections.push(rowData);
    }
  });
};

const removeDeselections = (updatedSelections, removedIds) => {
  const normalizedRemovedIds = normalizeIds(removedIds);
  return updatedSelections.filter((row) => !normalizedRemovedIds.includes(String(row.id)));
};

/**
 * A reusable split panel component with integrated search and table functionality.
 * Designed to render in a side panel without modal wrapper.
 * Supports both single and multi-selection modes with accessibility features.
 * Includes server-side pagination and search capabilities.
 *
 * @param {Object} props Component props
 * @param {String} props.panelId Unique identifier for the panel
 * @param {String} props.title Panel title
 * @param {Function} props.onClose Callback when panel is closed
 * @param {Array} props.columns Column definitions for the table
 * @param {Array} props.data Data to display in the table
 * @param {Function} props.onSearch Callback when search input changes
 * @param {Function} props.onRowSelect Function to call when a row is selected (single selection mode)
 * @param {Function} props.onMultiRowSelect Function to call when multiple rows are selected (multi selection mode) - receives array of selected row objects
 * @param {String} props.searchPlaceholder Placeholder text for search input
 * @param {Number} props.searchMinChars Minimum characters required for search (defaults to 2)
 * @param {String} props.searchValue Current search value
 * @param {Boolean} props.loading Whether data is currently loading
 * @param {String} props.error Error message to display
 * @param {String} props.noResultsMessage Message to display when no results are found
 * @param {String} props.noResultsTitle Optional title for rich empty state (Figma-style)
 * @param {String|Function} props.noResultsDescription Optional body text or (searchValue) => string
 * @param {String} props.noResultsIcon Optional Modus icon name for rich empty state
 * @param {String} props.density Table density ('comfortable', 'compact')
 * @param {Boolean} props.hover Whether to show hover effect on rows
 * @param {Boolean} props.zebra Whether to show zebra striping on rows
 * @param {Boolean} props.paginated Whether to paginate the table
 * @param {Number} props.currentPage Current page number (1-based, for pagination)
 * @param {Number} props.pageSize Number of items per page
 * @param {Number} props.totalItems Total number of items across all pages
 * @param {Function} props.onPageChange Callback when page changes
 * @param {String} props.selectable Row selection mode ('none', 'single', 'multi')
 * @param {String} props.addButtonText Text for add button in multi-select mode
 * @param {String} props.cancelButtonText Text for cancel button
 * @param {String} props.customClass Additional CSS classes
 * @param {Array} props.initialSelectedRows Initial rows to pre-select (for multi-select mode)
 * @param {Number|null} props.maxSelections Optional cap on multi-select count (null = unlimited)
 * @returns {React.Component} SplitPanelSearchTable component
 */
const SplitPanelSearchTable = ({
  panelId = "split-panel-search-table",
  title = "",
  onClose,
  columns = [],
  data = [],
  onSearch,
  onRowSelect,
  onMultiRowSelect,
  searchPlaceholder = "Search...",
  searchValue = "",
  loading = false,
  error = null,
  noResultsMessage = "No results found matching your search criteria",
  noResultsTitle = "",
  noResultsDescription = "",
  noResultsIcon = "",
  density = "compact",
  hover = true,
  zebra = false,
  paginated = false,
  currentPage = 1,
  pageSize = 5,
  totalItems = 0,
  onPageChange,
  selectable = "single",
  addButtonText = "Add Selected",
  cancelButtonText = "Cancel",
  customClass = "",
  initialSelectedRows = [],
  maxSelections = null,
}) => {
  const searchInputRef = useRef(null);
  const tableRef = useRef(null);
  const [pendingSearch, setPendingSearch] = useState("");
  const [allSelectedRows, setAllSelectedRows] = useState(() =>
    typeof maxSelections === "number" && maxSelections > 0
      ? initialSelectedRows.slice(0, maxSelections)
      : initialSelectedRows
  );
  const maxSelectionsRef = useRef(maxSelections);
  maxSelectionsRef.current = maxSelections;
  // Refs for cross-page multi-select support
  const dataRef = useRef(data);
  const loadingRef = useRef(loading);
  const ignoreEventsRef = useRef(false);
  const prevDataRef = useRef(null);

  dataRef.current = data;
  loadingRef.current = loading;
  if (data !== prevDataRef.current && data.length > 0) {
    ignoreEventsRef.current = true;
    prevDataRef.current = data;
  }
  const currentPageSelectedIds = useMemo(() => {
    if (selectable !== "multi" || data.length === 0 || allSelectedRows.length === 0) {
      return [];
    }
    const currentDataIds = new Set(data.map((d) => String(d.id)));
    return allSelectedRows
      .filter((row) => currentDataIds.has(String(row.id)))
      .map((row) => String(row.id));
  }, [data, allSelectedRows, selectable]);

  const hasSelectionCap = typeof maxSelections === "number" && maxSelections > 0;
  const isAtSelectionCap = hasSelectionCap && allSelectedRows.length >= maxSelections;

  const handleIsRowSelectable = useCallback(
    (row) => {
      if (!hasSelectionCap) return true;
      const selectedIds = new Set(allSelectedRows.map((selected) => String(selected.id)));
      if (selectedIds.has(String(row.id))) return true;
      return allSelectedRows.length < maxSelections;
    },
    [hasSelectionCap, maxSelections, allSelectedRows]
  );

  // Handle search input change - only update local state, don't trigger search
  const handleSearchInput = (event) => {
    // ModusWcTextInput provides event.detail.target.value
    const value = event.detail?.target?.value || event.target?.value || "";
    setPendingSearch(value);
  };

  // Handle Enter key press to trigger search
  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter" && onSearch) {
      const value = event.detail?.target?.value || event.target?.value || "";
      onSearch(value);
    }
  };

  // Handle close button click
  const handleClose = () => {
    if (onClose) {
      onClose(pendingSearch);
    }
  };

  // Handle add selected button click
  const handleAddSelected = () => {
    if (onMultiRowSelect && allSelectedRows.length > 0) {
      onMultiRowSelect(allSelectedRows);
    }
  };

  const handleCustomPageChange = (event) => {
    const newPage = event.detail.newPage;
    if (onPageChange && newPage !== currentPage) {
      onPageChange(newPage);
    }
  };

  const handleSearchIconClick = (e) => {
    e.preventDefault();
    if (onSearch && pendingSearch) {
      onSearch(pendingSearch);
    }
  };

  // Focus on search input when component mounts
  useEffect(() => {
    setTimeout(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, 100);
  }, []);

  // Handle row click
  useEffect(() => {
    const tableElement = tableRef.current;
    if (tableElement && onRowSelect && selectable === "single") {
      const handleRowClick = (event) => {
        if (event.detail && event.detail.row) {
          onRowSelect(event.detail.row);
        }
      };

      tableElement.addEventListener("rowClick", handleRowClick);
      return () => {
        tableElement.removeEventListener("rowClick", handleRowClick);
      };
    }
  }, [onRowSelect, selectable, data]);

  const handleRowSelectionChange = useCallback((event) => {
    if (loadingRef.current || ignoreEventsRef.current) return;

    const selectedRowsData = event.detail.selectedRows || [];
    setAllSelectedRows((prevAllSelected) => {
      const newSelectedIds = selectedRowsData.map((row) => row.id);
      const currentData = dataRef.current;
      const currentPageIds = currentData.map((row) => row.id);

      const prevSelectedOnPage = getPreviouslySelectedOnPage(prevAllSelected, currentPageIds);
      const addedIds = calculateAddedIds(newSelectedIds, prevSelectedOnPage);
      const removedIds = calculateRemovedIds(newSelectedIds, prevSelectedOnPage);

      const prevSelectedIds = prevAllSelected.map((row) => String(row.id));

      const selectionCap = maxSelectionsRef.current;
      const hasSelectionCap = typeof selectionCap === "number" && selectionCap > 0;
      let updatedSelections = [...prevAllSelected];

      if (hasSelectionCap) {
        // Cap path: remove first so same-event swap can use freed slots
        updatedSelections = removeDeselections(updatedSelections, removedIds);
        addNewSelections(updatedSelections, addedIds, currentData, prevSelectedIds, selectionCap);
        return updatedSelections.slice(0, selectionCap);
      }

      // Uncapped path: identical to develop — no behavior change for other panels
      addNewSelections(updatedSelections, addedIds, currentData, prevSelectedIds, null);
      return removeDeselections(updatedSelections, removedIds);
    });
  }, []);

  // Handle row selection change for multi-select mode
  useEffect(() => {
    const tableElement = tableRef.current;
    if (!tableElement || selectable !== "multi" || data.length === 0) return;

    tableElement.addEventListener("rowSelectionChange", handleRowSelectionChange);

    return () => {
      tableElement.removeEventListener("rowSelectionChange", handleRowSelectionChange);
    };
  }, [selectable, data, handleRowSelectionChange]);

  // Re-enable event processing after data change settles
  useEffect(() => {
    let timeout;
    if (data.length > 0) {
      timeout = setTimeout(() => {
        ignoreEventsRef.current = false;
      }, 100);
    } else {
      ignoreEventsRef.current = false;
    }
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [data]);

  return (
    <div
      className={`split-panel-search-table ${customClass}${isAtSelectionCap ? " selection-capped" : ""}`}
      id={panelId}
      data-testid="split-panel-search-table"
    >
      {/* Header Section */}
      <div className="split-panel-header">
        <ModusWcTypography customClass="split-panel-header-title" size="p" weight="normal">
          {title}
        </ModusWcTypography>
        <div className="split-panel-search">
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
              className="split-panel-search-icon"
              onClick={handleSearchIconClick}
            />
          </ModusWcTextInput>
        </div>
      </div>

      {/* Body Section */}
      <div className="split-panel-body">
        <div className="split-panel-table-container">
          {loading ? (
            <div className="split-panel-loading">
              <ModusWcLoader
                size="xs"
                color="accent"
                variant="spinner"
                slot="icon"
                aria-label="Loading spinner"
              />
            </div>
          ) : error ? (
            <div className="split-panel-error">
              <ModusWcTypography size="sm" color="error">
                {error}
              </ModusWcTypography>
            </div>
          ) : data.length === 0 ? (
            <div
              className={`split-panel-no-results${noResultsTitle ? " split-panel-no-results-rich" : ""}`}
              data-testid="split-panel-no-results"
            >
              {noResultsTitle ? (
                <>
                  {noResultsIcon ? (
                    <ModusWcIcon
                      name={noResultsIcon}
                      size="lg"
                      variant="outlined"
                      decorative
                      className="split-panel-no-results-icon"
                    />
                  ) : null}
                  <ModusWcTypography
                    customClass="split-panel-no-results-title"
                    size="md"
                    weight="semibold"
                  >
                    {noResultsTitle}
                  </ModusWcTypography>
                  <ModusWcTypography customClass="split-panel-no-results-description" size="sm">
                    {typeof noResultsDescription === "function"
                      ? noResultsDescription(searchValue || pendingSearch || "")
                      : noResultsDescription || noResultsMessage}
                  </ModusWcTypography>
                </>
              ) : (
                <ModusWcTypography size="sm">{noResultsMessage}</ModusWcTypography>
              )}
            </div>
          ) : (
            <ModusWcTable
              ref={tableRef}
              columns={columns}
              data={data || []}
              density={density}
              hover={hover}
              zebra={zebra}
              sortable={true}
              selectable={selectable === "multi" ? "multi" : "none"}
              paginated={false}
              idColumn="id"
              selectedRowIds={selectable === "multi" ? currentPageSelectedIds : undefined}
              isRowSelectable={
                selectable === "multi" && hasSelectionCap ? handleIsRowSelectable : undefined
              }
            />
          )}
        </div>
      </div>

      {/* Footer Section */}
      <div className="split-panel-footer-wrapper">
        {/* Left: Showing entries info */}
        {paginated && data.length > 0 && totalItems > 0 ? (
          <div className="split-panel-pagination-info">
            <span>
              {`Showing `}
              <strong>{Math.min((currentPage - 1) * pageSize + 1, totalItems)}</strong>
              {` - `}
              <strong>{Math.min(currentPage * pageSize, totalItems)}</strong>
              {` / `}
              <strong>{totalItems}</strong>
            </span>
          </div>
        ) : (
          <div className="split-panel-pagination-info"></div>
        )}

        {/* Middle: Pagination controls */}
        {paginated && data.length > 0 && totalItems > 0 ? (
          <div className="split-panel-pagination-controls">
            <ModusWcPagination
              count={Math.ceil(totalItems / pageSize)}
              page={currentPage}
              size="sm"
              onPageChange={handleCustomPageChange}
              ariaLabel="Pagination navigation"
            />
          </div>
        ) : (
          <div className="split-panel-pagination-controls"></div>
        )}

        {/* Right: Action buttons */}
        <div className="split-panel-footer-buttons">
          {selectable === "multi" && onMultiRowSelect && (
            <ModusWcButton
              size="sm"
              color="primary"
              disabled={allSelectedRows.length === 0 || loading}
              ariaLabel={
                allSelectedRows.length > 0
                  ? `${addButtonText} ${allSelectedRows.length} items`
                  : addButtonText
              }
              onClick={handleAddSelected}
            >
              {addButtonText}
            </ModusWcButton>
          )}
          <ModusWcButton
            size="sm"
            color="tertiary"
            ariaLabel={cancelButtonText}
            onClick={handleClose}
          >
            {cancelButtonText}
          </ModusWcButton>
        </div>
      </div>
    </div>
  );
};

export default SplitPanelSearchTable;
