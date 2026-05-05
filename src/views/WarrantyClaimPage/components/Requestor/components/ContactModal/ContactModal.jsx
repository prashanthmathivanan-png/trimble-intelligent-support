import { useCallback } from "react";
import FormSectionSearchTableModal from "../../../../../../components/common/FormSectionSearchTableModal/FormSectionSearchTableModal";
import TechnicianManagementService from "../../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import useSearchTableModal from "../../../../../../hooks/SearchTableHook/useSearchTableModal";
import "./ContactModal.css";

// Constants for configuration
const SEARCH_MIN_CHARS = 2;
const INITIAL_PAGE_SIZE = 12;

// Column definitions for the contact table
const COLUMNS = [
  { id: "firstName", header: "First Name", accessor: "firstName" },
  { id: "lastName", header: "Last Name", accessor: "lastName" },
  { id: "email", header: "Email", accessor: "email" },
  { id: "phone", header: "Phone", accessor: "phone" },
];

/**
 * Transform API contact data to table row format
 * @param {Array} apiData - Raw API response data
 * @returns {Array} Formatted table rows
 */
const transformContactData = (apiData) => {
  return apiData.map((contact) => ({
    id: contact.id,
    firstName: contact.firstName || "N/A",
    lastName: contact.lastName || "N/A",
    email: contact.email || "N/A",
    phone: contact.phone || "N/A",
    accountId: contact.accountId,
  }));
};

/**
 * Format selected row for parent component
 * @param {Object} row - Selected table row
 * @returns {Object} Formatted selection object
 */
const formatSelection = (row) => ({
  id: row.id,
  firstName: row.firstName,
  lastName: row.lastName,
  fullName: `${row.firstName} ${row.lastName}`,
  email: row.email,
  phone: row.phone,
  accountId: row.accountId,
  data: row,
});

/**
 * Contact Modal Component
 * Provides a searchable, paginated modal for selecting contacts
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback when modal closes
 * @param {Function} props.onSelect - Callback when a contact is selected
 * @param {string} props.searchValue - Initial search value from parent (optional)
 */
const ContactModal = ({
  isOpen,
  onClose,
  onSelect,
  searchValue,
  accountId,
}) => {
  // Use the custom hook for modal state management
  const {
    searchTerm,
    data: contacts,
    loading,
    error,
    pagination,
    handleSearch,
    handlePageChange,
  } = useSearchTableModal({
    fetchFunction: TechnicianManagementService.getContacts,
    transformData: transformContactData,
    isOpen,
    searchValue,
    pageSize: INITIAL_PAGE_SIZE,
    searchMinChars: SEARCH_MIN_CHARS,
    errorMessage: "Failed to fetch contacts",
    filterParamName: "filter",
    additionalParams: { accountId: accountId },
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
      modalId="contact-modal"
      title="Contact"
      isOpen={isOpen}
      onClose={onClose}
      onSearch={handleSearch}
      onRowSelect={handleRowSelect}
      onPageChange={handlePageChange}
      columns={COLUMNS}
      data={contacts}
      loading={loading}
      error={error}
      searchPlaceholder="Search by name"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No contacts found matching your search criteria."
      hover={true}
      paginated={true}
      currentPage={pagination.currentPage}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
    />
  );
};

export default ContactModal;
