import {
  ModusWcModal,
  ModusWcTextInput,
  ModusWcIcon,
  ModusWcButton,
  ModusWcTable,
  ModusWcTypography,
  ModusWcPagination,
  ModusWcLoader,
} from "@trimble-oss/moduswebcomponents-react";
import { useEffect, useRef, useState } from "react";
import "./FormSectionSearchTableModal.css";

/**
 * A reusable modal component with integrated search and table functionality.
 * Supports both single and multi-selection modes with accessibility features.
 * Includes server-side pagination and search capabilities.
 *
 * @param {Object} props Component props
 * @param {String} props.modalId Unique identifier for the modal
 * @param {String} props.title Modal title
 * @param {Boolean} props.isOpen Controls whether the modal is open or closed
 * @param {Function} props.onClose Callback when modal is closed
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
 * @param {String} props.position Modal position ('center', 'top', 'bottom')
 * @param {String} props.backdrop Backdrop behavior ('default' or 'static')
 * @param {Boolean} props.showClose Whether to show the close button
 * @param {Boolean} props.fullscreen Whether to show the modal in fullscreen
 * @param {Boolean} props.showFullscreenToggle Whether to show the fullscreen toggle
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
 * @returns {React.Component} FormSectionSearchTableModal component
 */
const FormSectionSearchTableModal = ({
  modalId = "search-table-modal",
  title = "",
  isOpen,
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
  position = "center",
  backdrop = "static",
  showClose = false,
  fullscreen = false,
  showFullscreenToggle = false,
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
  const modalRef = useRef(null);
  const searchInputRef = useRef(null);
  const tableRef = useRef(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [pendingSearch, setPendingSearch] = useState("");
  const [allSelectedRows, setAllSelectedRows] = useState(initialSelectedRows);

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

  // Handle modal close event
  const handleClose = () => {
    if (onClose) {
      onClose(pendingSearch);
    }
  };

  // Handle add selected button click
  const handleAddSelected = () => {
    if (onMultiRowSelect && allSelectedRows.length > 0) {
      // Don't clear selections here - let useEffect handle it when modal closes
      // This prevents button re-render during modal close
      onMultiRowSelect(allSelectedRows);
    }
  };

  const handleCustomPageChange = (event) => {
    const newPage = event.detail.newPage;
    if (onPageChange && newPage !== currentPage) {
      onPageChange(newPage);
    }
  };

  // Handle modal open/close and focus management
  useEffect(() => {
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
      if (isOpen) {
        modalElement.showModal();
        // Initialize with pre-selected rows when modal opens
        setSelectedRows([]);
        setAllSelectedRows(initialSelectedRows);

        // Focus on search input when modal opens
        setTimeout(() => {
          if (searchInputRef.current) {
            searchInputRef.current.focus();
          }
        }, 100);
      } else {
        // Close modal and clear selections after a small delay to prevent DOM conflicts
        modalElement.close();
        setTimeout(() => {
          setSelectedRows([]);
          setAllSelectedRows([]);
        }, 100);
      }
    }
  }, [isOpen, modalId]);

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
          const currentPageIds = data.map((row) => row.id);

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
            const rowData = data.find((row) => row.id === id);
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

  // Trigger row selection for rows that are in allSelectedRows
  useEffect(() => {
    const tableElement = tableRef.current;
    if (tableElement && data.length > 0 && allSelectedRows.length > 0) {
      setTimeout(() => {
        const allSelectedIds = allSelectedRows.map((row) => row.id);
        const tableBody =
          tableElement.shadowRoot?.querySelector("tbody") ||
          tableElement.querySelector("tbody");

        if (tableBody) {
          const rows = tableBody.querySelectorAll("tr");

          rows.forEach((row, index) => {
            const rowData = data[index];
            if (rowData && allSelectedIds.includes(rowData.id)) {
              // Check the checkbox to trigger selection
              const checkbox = row.querySelector(
                'modus-wc-checkbox input[type="checkbox"]',
              );
              if (checkbox && !checkbox.checked) {
                checkbox.click();
              }
            }
          });
        }
      }, 50);
    }
  }, [data, allSelectedRows]);

  return (
    <ModusWcModal
      ref={modalRef}
      modalId={modalId}
      position={position}
      showClose={showClose}
      backdrop={backdrop}
      fullscreen={fullscreen}
      showFullScreenToggle={showFullscreenToggle}
      customClass={customClass}
      onClose={handleClose}
      ariaLabel={title}
    >
      {title && (
        <div slot="header" className="form-section-search-table-modal-header">
          <ModusWcTypography size="lg" weight="semibold">
            {title}
          </ModusWcTypography>
          <div className="form-section-search-table-search">
            <ModusWcTextInput
              ref={searchInputRef}
              size="sm"
              value={searchValue || ""}
              placeholder={`${searchPlaceholder} (Press Enter to search)`}
              onInput={handleSearchInput}
              onKeyDown={handleSearchKeyDown}
              ariaLabel={searchPlaceholder}
              id={`${modalId}-search`}
              disabled={loading}
            >
              <ModusWcIcon
                name="search"
                slot="icon"
                size="xs"
                className="form-section-search-table-search-icon"
              />
            </ModusWcTextInput>
          </div>
        </div>
      )}
      <div slot="content" className="form-section-search-table-modal-body">
        <div className="form-section-search-table-container">
          {loading ? (
            <div className="form-section-search-table-loading">
              <ModusWcLoader
                size="xs"
                color="accent"
                variant="spinner"
                slot="icon"
                aria-label="Loading spinner"
              />
            </div>
          ) : (
            <>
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
              />
            </>
          )}
        </div>
      </div>
      <div
        slot="footer"
        className="form-section-search-table-modal-footer-wrapper"
      >
        {/* Left: Showing entries info */}
        {paginated && data.length > 0 && totalItems > 0 ? (
          <div className="form-section-search-table-pagination-info">
            <span>
              {`Showing ${Math.min((currentPage - 1) * pageSize + 1, totalItems)} to ${Math.min(currentPage * pageSize, totalItems)} out of ${totalItems} entries`}
            </span>
          </div>
        ) : (
          <div className="form-section-search-table-pagination-info"></div>
        )}

        {/* Middle: Pagination controls */}
        {paginated && data.length > 0 && totalItems > 0 ? (
          <div className="form-section-search-table-pagination-controls">
            <ModusWcPagination
              count={Math.ceil(totalItems / pageSize)}
              page={currentPage}
              size="sm"
              onPageChange={handleCustomPageChange}
              ariaLabel="Pagination navigation"
            />
          </div>
        ) : (
          <div className="form-section-search-table-pagination-controls"></div>
        )}

        {/* Right: Action buttons */}
        <div className="form-section-search-table-modal-footer-buttons">
          {selectable === "multi" && onMultiRowSelect && (
            <ModusWcButton
              size="sm"
              color="primary"
              disabled={allSelectedRows.length === 0}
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
      <div slot="footer" className="form-section-search-table-modal-footer" />
    </ModusWcModal>
  );
};

export default FormSectionSearchTableModal;
