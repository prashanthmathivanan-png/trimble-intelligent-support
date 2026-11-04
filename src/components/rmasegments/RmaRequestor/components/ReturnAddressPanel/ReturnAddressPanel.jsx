import { useCallback, useMemo } from "react";
import SplitPanelSearchTable from "../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";
import ReturnAddressService from "../../../../../services/RmaServices/returnAddressService";

const SEARCH_MIN_CHARS = 0;
const INITIAL_PAGE_SIZE = 12;

const COLUMNS = [
  { id: "recipientName", header: "Recipient", accessor: "recipientName" },
  { id: "addressLine1", header: "Address", accessor: "addressLine1" },
  { id: "city", header: "City", accessor: "city" },
  { id: "state", header: "State", accessor: "state" },
  { id: "postalCode", header: "Postal Code", accessor: "postalCode" },
];

const transformAddressData = (apiData) =>
  (apiData || []).map((address) => ({
    id: address.addressId,
    recipientName: address.recipientName || "N/A",
    addressLine1: address.addressLine1 || "N/A",
    city: address.city || "N/A",
    state: address.state || "N/A",
    postalCode: address.postalCode || "N/A",
    data: address,
  }));

const formatSelection = (row) => ({
  id: row.id,
  name: row.recipientName,
  data: row.data,
});

const createFetchReturnAddresses =
  (accountId) =>
  async ({ filter = "", page = 1, limit = INITIAL_PAGE_SIZE }, { signal }) =>
    ReturnAddressService.getReturnAddresses(accountId, { filter, page, limit, signal });

const ReturnAddressPanel = ({ onClose, onSelect, searchValue, accountId }) => {
  const fetchReturnAddresses = useMemo(() => createFetchReturnAddresses(accountId), [accountId]);
  const {
    searchTerm,
    data: addresses,
    loading,
    error,
    pagination,
    handleSearch,
    handlePageChange,
  } = useSearchTableModal({
    fetchFunction: fetchReturnAddresses,
    transformData: transformAddressData,
    isOpen: true,
    searchValue,
    pageSize: INITIAL_PAGE_SIZE,
    filterParamName: "filter",
    errorMessage: "Failed to fetch return addresses",
  });

  const handleRowSelect = useCallback(
    (row) => {
      if (onSelect) {
        onSelect(formatSelection(row));
      }
    },
    [onSelect]
  );

  return (
    <SplitPanelSearchTable
      panelId="return-address-panel"
      title="Return Address"
      onClose={onClose}
      onSearch={handleSearch}
      onRowSelect={handleRowSelect}
      onPageChange={handlePageChange}
      columns={COLUMNS}
      data={addresses}
      loading={loading}
      error={error}
      searchPlaceholder="Search"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No return addresses found matching your search criteria."
      hover={true}
      paginated={true}
      currentPage={pagination.currentPage}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
    />
  );
};

export default ReturnAddressPanel;
