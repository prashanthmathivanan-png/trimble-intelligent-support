import { useCallback, useEffect, useMemo, useState } from "react";
import SplitPanelSearchTable from "../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable";
import { SupportProductsService } from "../../../../../services/ProductManagementServices/supportProductsService";
import {
  filterSupportProductRows,
  mapSupportProductsToRows,
  paginateRows,
} from "../../../../../services/DataMappers/SupportMappers/supportProductsMapper";

// Constants for configuration
const SEARCH_MIN_CHARS = 2;
const INITIAL_PAGE_SIZE = 12;

// Column definitions for the product table
const COLUMNS = [
  { id: "name", header: "Product Name", accessor: "name" },
  { id: "productFamilyLabel", header: "Product Family", accessor: "productFamilyLabel" },
];

/**
 * Format selected row for parent component.
 * @param {Object} row - Selected table row
 * @returns {Object} Formatted selection object
 */
const formatSelection = (row) => ({
  id: row.id,
  name: row.name,
  productNameLabel: row.productNameLabel,
  productNameValue: row.productNameValue,
  productFamilyLabel: row.productFamilyLabel,
  productFamilyValue: row.productFamilyValue,
  data: row,
});

/**
 * Product Name Panel Component
 * Provides a searchable, paginated panel for selecting a product by name.
 * Designed to render in a split panel layout, mirroring DistributionPartnerPanel.
 *
 * @param {Object} props
 * @param {Function} props.onClose - Callback when panel closes
 * @param {Function} props.onSelect - Callback when a product is selected
 * @param {string} props.searchValue - Initial search value from parent (optional)
 * @param {string} props.recordTypeId - Salesforce case record type id
 */
const ProductNamePanel = ({ onClose, onSelect, searchValue, recordTypeId }) => {
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchValue || "");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isCancelled = false;

    const loadProducts = async () => {
      if (!recordTypeId) {
        setAllRows([]);
        setError("Select Channel and Business Area first.");
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await SupportProductsService.getSupportProducts({
          recordType: recordTypeId,
        });
        if (isCancelled) {
          return;
        }
        setAllRows(mapSupportProductsToRows(response.items));
      } catch {
        if (isCancelled) {
          return;
        }
        setAllRows([]);
        setError("Failed to fetch products");
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isCancelled = true;
    };
  }, [recordTypeId]);

  const filteredRows = useMemo(() => {
    if (!searchTerm || searchTerm.trim().length < SEARCH_MIN_CHARS) {
      return allRows;
    }
    return filterSupportProductRows(allRows, searchTerm);
  }, [allRows, searchTerm]);

  const paginatedRows = useMemo(
    () => paginateRows(filteredRows, currentPage, INITIAL_PAGE_SIZE),
    [filteredRows, currentPage]
  );

  const handleSearch = useCallback((value) => {
    setSearchTerm(value || "");
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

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
      panelId="product-name-panel"
      title="Product Name"
      onClose={onClose}
      onSearch={handleSearch}
      onRowSelect={handleRowSelect}
      onPageChange={handlePageChange}
      columns={COLUMNS}
      data={paginatedRows}
      loading={loading}
      error={error}
      searchPlaceholder="Search"
      searchMinChars={SEARCH_MIN_CHARS}
      searchValue={searchTerm}
      noResultsMessage="No products found matching your search criteria."
      hover={true}
      paginated={true}
      currentPage={currentPage}
      pageSize={INITIAL_PAGE_SIZE}
      totalItems={filteredRows.length}
    />
  );
};

export default ProductNamePanel;
