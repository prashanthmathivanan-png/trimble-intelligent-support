import { useCallback, useMemo } from "react";
import FormSectionSearchTableModal from "../../../../../../components/common/FormSectionSearchTableModal/FormSectionSearchTableModal";
import PartsService from "../../../../../../services/WarrantyClaimServices/PartsService/partsService";
import useSearchTableModal from "../../../../../../hooks/SearchTableHook/useSearchTableModal";
import { partsModalColumns } from "../../data/ExpensesPartsTableConfig";
import "./PartsModal.css";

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
 * Parts Modal Component
 * Provides a searchable, paginated modal for selecting warranty parts
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback when modal closes
 * @param {Function} props.onMultiSelect - Callback when parts are selected (multi-select mode)
 * @param {string} props.searchValue - Initial search value from parent (optional)
 * @param {string} props.productPartNumber - Product part number (required for API)
 * @param {Array} props.currentTableData - Current parts already in the table (for pre-selection)
 */
const PartsModal = ({
  isOpen,
  onClose,
  onMultiSelect,
  searchValue,
  productPartNumber,
  currentTableData = [],
}) => {
  // Memoize additionalParams to prevent infinite re-renders
  const additionalParams = useMemo(
    () => ({
      productPartNumber,
    }),
    [productPartNumber],
  );

  // Use the custom hook for modal state management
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
    isOpen,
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
    <FormSectionSearchTableModal
      modalId="parts-search-modal"
      title="Search and Select Parts"
      isOpen={isOpen}
      onClose={onClose}
      onSearch={handleSearch}
      onMultiRowSelect={handleMultiRowSelect}
      onPageChange={handlePageChange}
      columns={partsModalColumns}
      data={parts}
      loading={loading}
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

export default PartsModal;
