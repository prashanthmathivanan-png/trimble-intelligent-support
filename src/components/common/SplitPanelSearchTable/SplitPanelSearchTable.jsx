import {
  ModusWcTextInput,
  ModusWcIcon,
  ModusWcButton,
  ModusWcTable,
  ModusWcTypography,
  ModusWcPagination,
  ModusWcLoader,
} from "@trimble-oss/moduswebcomponents-react";
import { useEffect, useRef, useState, useMemo } from "react";
import "./SplitPanelSearchTable.css";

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
  searchMinChars = 2,
  searchValue = "",
  loading = false,
  error = null,
  noResultsMessage = "No results found matching your search criteria",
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
}) => {
  const searchInputRef = useRef(null);
  const tableRef = useRef(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [pendingSearch, setPendingSearch] = useState("");
  const [allSelectedRows, setAllSelectedRows] = useState(initialSelectedRows);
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
    if (
      selectable !== "multi" ||
      data.length === 0 ||
      allSelectedRows.length === 0
    ) {
      return [];
    }
    const currentDataIds = new Set(data.map((d) => String(d.id)));
    return allSelectedRows
      .filter((row) => currentDataIds.has(String(row.id)))
      .map((row) => String(row.id));
  }, [data, allSelectedRows, selectable]);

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

  // Handle row selection change for multi-select mode
  useEffect(() => {
    const tableElement = tableRef.current;
    if (tableElement && selectable === "multi" && data.length > 0) {
      const handleRowSelectionChange = (event) => {
        if (loadingRef.current || ignoreEventsRef.current) return;
        const selectedRowsData = event.detail.selectedRows || [];

        // Update current page selections
        setSelectedRows(selectedRowsData);

        // Update all selected rows across pages, avoiding duplicates
        setAllSelectedRows((prevAllSelected) => {
          // Get IDs of currently selected rows from the event
          const newSelectedIds = selectedRowsData.map((row) => row.id);

          // Get IDs of all currently selected rows (from previous state)
          const prevSelectedIds = prevAllSelected.map((row) => row.id);

          // Get current page IDs
          const currentData = dataRef.current;
          const currentPageIds = currentData.map((row) => row.id);

          // Find which rows on current page were previously selected
          const prevSelectedOnPage = prevAllSelected
            .filter((row) => currentPageIds.includes(row.id))
            .map((row) => row.id);

          // Find which rows from current page are newly selected or deselected
          const addedIds = newSelectedIds.filter(
            (id) => !prevSelectedOnPage.includes(id),
          );
          const removedIds = prevSelectedOnPage.filter(
            (id) => !newSelectedIds.includes(id),
          );

          // Start with all previous selections
          let updatedSelections = [...prevAllSelected];

          // Add newly selected rows
          addedIds.forEach((id) => {
            const rowData = currentData.find((row) => row.id === id);
            if (rowData && !prevSelectedIds.includes(id)) {
              updatedSelections.push(rowData);
            }
          });

          // Remove deselected rows
          updatedSelections = updatedSelections.filter(
            (row) => !removedIds.includes(row.id),
          );

          return updatedSelections;
        });
      };

      tableElement.addEventListener(
        "rowSelectionChange",
        handleRowSelectionChange,
      );

      return () => {
        tableElement.removeEventListener(
          "rowSelectionChange",
          handleRowSelectionChange,
        );
      };
    }
  }, [selectable, data]);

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
    <div className={`split-panel-search-table ${customClass}`} id={panelId}>
      {/* Header Section */}
      <div className="split-panel-header">
        <ModusWcTypography
          customClass="split-panel-header-title"
          size="p"
          weight="normal"
        >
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
              slot="icon"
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
            <div className="split-panel-no-results">
              <ModusWcTypography size="sm">
                {noResultsMessage}
              </ModusWcTypography>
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
              selectedRowIds={
                selectable === "multi" ? currentPageSelectedIds : undefined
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
              <strong>
                {Math.min((currentPage - 1) * pageSize + 1, totalItems)}
              </strong>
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
              ariaLabel={`${addButtonText} ${allSelectedRows.length} items`}
              onClick={handleAddSelected}
            >
              {addButtonText}{" "}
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
