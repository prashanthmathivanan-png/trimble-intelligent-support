import { useCallback } from "react";
import FormSectionSearchTableModal from "../../../../../../components/common/FormSectionSearchTableModal/FormSectionSearchTableModal";
import TechnicianManagementService from "../../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import useSearchTableModal from "../../../../../../hooks/SearchTableHook/useSearchTableModal";
import "./DistributionPartnerModal.css";

// Constants for configuration
const SEARCH_MIN_CHARS = 2;
const INITIAL_PAGE_SIZE = 12;

// Column definitions for the distribution partner table
const COLUMNS = [
  { id: "accountType", header: "Account Type", accessor: "accountType" },
  { id: "accountNumber", header: "Account ID #", accessor: "accountNumber" },
  { id: "name", header: "Name", accessor: "name" },
  {
    id: "primaryAddress",
    header: "Primary Address",
    accessor: "primaryAddressDisplay",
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
    const address = partner.primaryAddress;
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
      accountType: partner.type || "N/A",
      primaryAddress: partner.primaryAddress, // Keep original object
      primaryAddressDisplay: formattedAddress, // Formatted for table display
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
 * Distribution Partner Modal Component
 * Provides a searchable, paginated modal for selecting distribution partners
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback when modal closes
 * @param {Function} props.onSelect - Callback when a partner is selected
 * @param {string} props.searchValue - Initial search value from parent (optional)
 */
const DistributionPartnerModal = ({
  isOpen,
  onClose,
  onSelect,
  searchValue,
}) => {
  // Use the custom hook for modal state management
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
    isOpen,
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
    <FormSectionSearchTableModal
      modalId="distribution-partner-modal"
      title="Distribution Partner"
      isOpen={isOpen}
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

export default DistributionPartnerModal;
