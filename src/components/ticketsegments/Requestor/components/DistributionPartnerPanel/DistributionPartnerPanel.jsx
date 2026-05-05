import { useCallback } from "react";
import SplitPanelSearchTable from "../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable";
import TechnicianManagementService from "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";

// Constants for configuration
const SEARCH_MIN_CHARS = 2;
const INITIAL_PAGE_SIZE = 12;

// Column definitions for the distribution partner table
const COLUMNS = [
  { id: "accountType", header: "Account Type", accessor: "accountType" },
  { id: "accountNumber", header: "Account ID #", accessor: "accountNumber" },
  { id: "name", header: "Name", accessor: "name" },
  {
    id: "billingAddress",
    header: "Billing Address",
    accessor: "billingAddressDisplay",
  },
  { id: "fchPartyId", header: "FCH Party ID", accessor: "fchPartyId" },
];

/**
 * Transform API partner data to table row format
 * @param {Array} apiData - Raw API response data
 * @returns {Array} Formatted table rows
 */
const transformPartnerData = (apiData) => {
  return apiData.map((partner) => {
    const address = partner.billingAddress;
    let formattedAddress = "N/A";

    if (address && typeof address === "object") {
      const addressParts = [
        address.street,
        address.city,
        address.state,
        address.postalCode,
        address.country,
      ].filter(Boolean);
      formattedAddress =
        addressParts.length > 0 ? addressParts.join(", ") : "N/A";
    }

    return {
      id: partner.fchPartyId,
      name: partner.name,
      accountNumber: partner.accountNumber || "N/A",
      accountType: partner.accountType || "N/A",
      billingAddress: partner.billingAddress,
      billingAddressDisplay: formattedAddress,
      fchPartyId: partner.fchPartyId,
    };
  });
};

/**
 * Format selected row for parent component
 * @param {Object} row - Selected table row
 * @returns {Object} Formatted selection object
 */
const formatSelection = (row) => ({
  id: row.id,
  name: row.name,
  data: row,
});

/**
 * Distribution Partner Panel Component
 * Provides a searchable, paginated panel for selecting distribution partners
 * Designed to render in a split panel layout
 *
 * @param {Object} props
 * @param {Function} props.onClose - Callback when panel closes
 * @param {Function} props.onSelect - Callback when a partner is selected
 * @param {string} props.searchValue - Initial search value from parent (optional)
 */
const DistributionPartnerPanel = ({ onClose, onSelect, searchValue }) => {
  // Use the custom hook for panel state management
  const {
    searchTerm,
    data: partners,
    loading,
    error,
    pagination,
    handleSearch,
    handlePageChange,
  } = useSearchTableModal({
    fetchFunction: TechnicianManagementService.getDistributorPartners,
    transformData: transformPartnerData,
    isOpen: true, // Always open since it's rendered in split panel
    searchValue,
    pageSize: INITIAL_PAGE_SIZE,
    searchMinChars: SEARCH_MIN_CHARS,
    filterParamName: "filter",
    errorMessage: "Failed to fetch distribution partners",
  });

  // Handle row selection
  const handleRowSelect = useCallback(
    (row) => {
      if (onSelect) {
        onSelect(formatSelection(row));
      }
    },
    [onSelect],
  );

  return (
    <SplitPanelSearchTable
      panelId="distribution-partner-panel"
      title="Distribution Partner"
      onClose={onClose}
      onSearch={handleSearch}
      onRowSelect={handleRowSelect}
      onPageChange={handlePageChange}
      columns={COLUMNS}
      data={partners}
      loading={loading}
      error={error}
      searchPlaceholder="Search"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No distribution partners found matching your search criteria."
      hover={true}
      paginated={true}
      currentPage={pagination.currentPage}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
    />
  );
};

export default DistributionPartnerPanel;
