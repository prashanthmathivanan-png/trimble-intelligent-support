import { useState } from "react";
import {
  ModusWcIcon,
  ModusWcButton,
  ModusWcTypography,
  ModusWcTextInput,
} from "@trimble-oss/moduswebcomponents-react";
import FilterDropdown from "../FilterDropdown/FilterDropdown";
import SortDropdown from "../SortDropdown/SortDropdown";
import ColumnsDropdown from "../ColumnsDropdown/ColumnsDropdown";
import "./TableActions.css";

const TableActions = ({
  columnsProps,
  onSearch,
  onFilter,
  onSort,
  initialSearchTerm = "",
  initialFilters,
  initialSortKey,
}) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [searchBoxOpen, setSearchBoxOpen] = useState(!!initialSearchTerm);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);

  const handleFilterClick = () => {
    setIsFilterOpen(!isFilterOpen);
  };

  const handleCloseFilter = () => {
    setIsFilterOpen(false);
  };

  const handleApplyFilters = (filters) => {
    onFilter(filters);
  };

  const handleSortClick = () => {
    setIsSortOpen(!isSortOpen);
  };

  const handleCloseSort = () => {
    setIsSortOpen(false);
  };

  const handleApplySort = (sortKey) => {
    onSort(sortKey);
  };

  const handleSearchBoxToggle = () => {
    setSearchBoxOpen(!searchBoxOpen);
  };

  const handleSearchClick = async () => {
    setSearchLoading(true);
    try {
      await onSearch(searchTerm);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchEnter = async (event) => {
    if (event.key === "Enter") {
      setSearchLoading(true);
      try {
        await onSearch(searchTerm);
      } finally {
        setSearchLoading(false);
      }
    }
  };

  return (
    <div className="table-actions-container">
      {searchBoxOpen ? (
        <div className="table-actions-search-box-wrapper">
          <ModusWcIcon name="search" size="xs" onClick={handleSearchClick} />
          <ModusWcTextInput
            size="md"
            color="tertiary"
            variant="borderless"
            className="table-actions-search-box"
            placeholder="Search"
            value={searchTerm}
            onInput={(event) => setSearchTerm(event.target.value)}
            onKeyDown={(event) => handleSearchEnter(event)}
            disabled={searchLoading}
          />
        </div>
      ) : (
        <ModusWcButton
          size="md"
          color="tertiary"
          variant="borderless"
          onClick={handleSearchBoxToggle}
        >
          <ModusWcIcon name="search" size="sm" />
        </ModusWcButton>
      )}
      <div className="filter-button-wrapper">
        <ModusWcButton size="md" color="tertiary" variant="borderless" onClick={handleFilterClick}>
          <ModusWcIcon name="filter" size="xs" />
          <ModusWcTypography size="md" weight="semibold" color="tertiary">
            Filter
          </ModusWcTypography>
        </ModusWcButton>
        <FilterDropdown
          isOpen={isFilterOpen}
          onClose={handleCloseFilter}
          onApplyFilters={handleApplyFilters}
          currentFilters={initialFilters}
        />
      </div>
      <div className="sort-button-wrapper">
        <ModusWcButton size="md" color="tertiary" variant="borderless" onClick={handleSortClick}>
          <ModusWcIcon name="unsorted_arrows" size="xs" />
          <ModusWcTypography size="md" weight="semibold" color="tertiary">
            Sort
          </ModusWcTypography>
        </ModusWcButton>
        <SortDropdown
          isOpen={isSortOpen}
          onClose={handleCloseSort}
          onApplySort={handleApplySort}
          currentSort={initialSortKey}
        />
      </div>
      {columnsProps && (
        <div className="columns-button-wrapper">
          <ModusWcButton
            size="md"
            color="tertiary"
            variant="borderless"
            onClick={() => setIsColumnsOpen(!isColumnsOpen)}
          >
            <ModusWcIcon name="settings" size="xs" />
            <ModusWcTypography size="md" weight="semibold" color="tertiary">
              Customize
            </ModusWcTypography>
          </ModusWcButton>
          <ColumnsDropdown
            {...columnsProps}
            isOpen={isColumnsOpen}
            onClose={() => setIsColumnsOpen(false)}
          />
        </div>
      )}
    </div>
  );
};

export default TableActions;
