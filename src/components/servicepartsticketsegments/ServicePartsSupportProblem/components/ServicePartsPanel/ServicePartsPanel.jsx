import { useCallback, useMemo } from "react";
import SplitPanelSearchTable from "../../../../common/SplitPanelSearchTable/SplitPanelSearchTable";
import ServicePartsCatalogService from "../../../../../services/ServicePartsSupportServices/servicePartsCatalogService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";
import {
  servicePartsPanelColumns,
  transformServicePartsCatalogData,
} from "../../data/ServicePartsPanelTableConfig";
import { MAX_SERVICE_PARTS_SELECTION } from "../../utils/servicePartsSupportProblemUtils";

const SEARCH_MIN_CHARS = 0;
const INITIAL_PAGE_SIZE = 25;

/**
 * Add Parts panel for Service Parts Support (Figma: Add Parts side panel).
 * Searches the service-parts catalog and supports multi-select.
 */
const ServicePartsPanel = ({
  onClose,
  onMultiSelect,
  searchValue = "",
  currentSelectedParts = [],
  triggeredLoading = false,
}) => {
  const fetchFunction = ServicePartsCatalogService.searchCatalogParts;

  const {
    searchTerm,
    data: parts,
    loading,
    error,
    pagination,
    handleSearch,
    handlePageChange,
  } = useSearchTableModal({
    fetchFunction,
    transformData: transformServicePartsCatalogData,
    isOpen: true,
    searchValue,
    pageSize: INITIAL_PAGE_SIZE,
    searchMinChars: SEARCH_MIN_CHARS,
    errorMessage: "Failed to fetch service parts",
    filterParamName: "filter",
  });

  const initialSelectedRows = useMemo(
    () =>
      (currentSelectedParts || []).map((part) =>
        typeof part === "string"
          ? { id: part, partNumber: part }
          : {
              ...part,
              id: part.id || part.partNumber,
              partNumber: part.partNumber || part.id || "",
            }
      ),
    [currentSelectedParts]
  );

  const handleMultiRowSelect = useCallback(
    (selectedRows) => {
      onMultiSelect?.(selectedRows);
    },
    [onMultiSelect]
  );

  return (
    <SplitPanelSearchTable
      panelId="service-parts-support-add-parts-panel"
      title="Add Parts"
      onClose={onClose}
      onSearch={handleSearch}
      onMultiRowSelect={handleMultiRowSelect}
      onPageChange={handlePageChange}
      columns={servicePartsPanelColumns}
      data={parts}
      loading={triggeredLoading || loading}
      error={error}
      searchPlaceholder="Search"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No parts found matching your search criteria."
      noResultsTitle="No matching parts found"
      noResultsIcon="zoom_out"
      noResultsDescription={(term) => {
        const trimmed = String(term || "").trim();
        if (trimmed) {
          return `We couldn't find any service parts matching "${trimmed}".\nPlease verify the part number and try again.`;
        }
        return "We couldn't find any service parts.\nPlease verify the part number and try again.";
      }}
      selectable="multi"
      addButtonText="Add"
      cancelButtonText="Cancel"
      hover={true}
      paginated={true}
      currentPage={pagination.currentPage}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
      initialSelectedRows={initialSelectedRows}
      maxSelections={MAX_SERVICE_PARTS_SELECTION}
    />
  );
};

export default ServicePartsPanel;
