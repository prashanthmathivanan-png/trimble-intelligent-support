import { useCallback, useMemo } from "react";
import SplitPanelSearchTable from "../../../../common/SplitPanelSearchTable/SplitPanelSearchTable";
import PartsService from "../../../../../services/WarrantyClaimServices/PartsService/partsService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";
import { partsModalColumns } from "../../data/ExpensesPartsTableConfig";

// Constants for configuration
const SEARCH_MIN_CHARS = 2;
const INITIAL_PAGE_SIZE = 12;

/**
 * Transform API parts data to table row format
 * Maps new API structure to internal format
 * @param {Array} apiData - Raw API response data (serviceParts array)
 * @returns {Array} Formatted table rows
 */
const transformPartsData = (apiData) => {
  return apiData.map((part) => ({
    id: part.servicePartNumber,
    partNumber: part.servicePartNumber,
    partDescription: part.partDescription,
    businessArea: part.businessArea,
    globalBusinessArea: part.globalBusinessArea,
    partType: part.partType,
    partLabourHours: part.labourHours,
    serviceType: part.serviceType,
    servicePart: part.servicePart,
    accessory: part.accessory,
    partReturn: part.partReturn,
    isMultiPack: part.isMultiPack,
    multiPackQuantity: part.multiPackQuantity,
  }));
};

/**
 * Parts Panel Component
 * Provides a searchable, paginated panel for selecting warranty parts
 * Designed to render in a split panel layout
 *
 * @param {Object} props
 * @param {Function} props.onClose - Callback when panel closes
 * @param {Function} props.onMultiSelect - Callback when parts are selected (multi-select mode)
 * @param {string} props.searchValue - Initial search value from parent (optional)
 * @param {string} props.productPartNumber - Product part number (required for API)
 * @param {Array} props.currentTableData - Current parts already in the table (for pre-selection)
 */
const PartsPanel = ({
  onClose,
  onMultiSelect,
  searchValue,
  productPartNumber,
  currentTableData = [],
  triggeredLoading,
}) => {
  // Memoize additionalParams to prevent infinite re-renders
  const additionalParams = useMemo(
    () => ({
      productPartNumber,
    }),
    [productPartNumber],
  );

  // Use the custom hook for panel state management
  const {
    searchTerm,
    data: parts,
    loading,
    error,
    pagination,
    handleSearch,
    handlePageChange,
  } = useSearchTableModal({
    fetchFunction: PartsService.searchParts,
    transformData: transformPartsData,
    isOpen: true, // Always open since it's rendered in split panel
    searchValue,
    pageSize: INITIAL_PAGE_SIZE,
    searchMinChars: SEARCH_MIN_CHARS,
    errorMessage: "Failed to fetch service parts",
    filterParamName: "filter", // Parts API uses 'filter' instead of 'nameFilter'
    additionalParams,
  });

  // Handle multi-row selection
  const handleMultiRowSelect = useCallback(
    (selectedRows) => {
      if (onMultiSelect) {
        onMultiSelect(selectedRows);
      }
    },
    [onMultiSelect],
  );

  return (
    <SplitPanelSearchTable
      panelId="parts-search-panel"
      title="Search and Select Parts"
      onClose={onClose}
      onSearch={handleSearch}
      onMultiRowSelect={handleMultiRowSelect}
      onPageChange={handlePageChange}
      columns={partsModalColumns}
      data={parts}
      loading={triggeredLoading || loading}
      error={error}
      searchPlaceholder="Search"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No parts found matching your search criteria."
      selectable="multi"
      addButtonText="Add Selected Parts"
      cancelButtonText="Cancel"
      hover={true}
      paginated={true}
      currentPage={pagination.currentPage}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
      initialSelectedRows={currentTableData}
    />
  );
};

export default PartsPanel;
