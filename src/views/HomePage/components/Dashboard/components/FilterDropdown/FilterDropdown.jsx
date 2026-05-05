import { useState, useCallback, useEffect, useRef } from "react";
import "./FilterDropdown.css";
import { filterConfig, initialFilters } from "../../data/filterConfig";
import {
  ModusWcTypography,
  ModusWcCheckbox,
} from "@trimble-oss/moduswebcomponents-react";

const FilterDropdown = ({
  isOpen,
  onClose,
  onApplyFilters,
  currentFilters = initialFilters,
}) => {
  const [filters, setFilters] = useState(currentFilters);
  const lastAppliedFiltersRef = useRef(JSON.stringify(currentFilters));
  const isInitialMount = useRef(true);

  useEffect(() => {
    setFilters(currentFilters);
    lastAppliedFiltersRef.current = JSON.stringify(currentFilters);
  }, [currentFilters]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const currentFiltersStr = JSON.stringify(filters);
    const filtersChanged = currentFiltersStr !== lastAppliedFiltersRef.current;

    if (filtersChanged) {
      onApplyFilters(filters);
      lastAppliedFiltersRef.current = currentFiltersStr;
    }
  }, [filters]);

  const handleCheckboxChange = useCallback((category, key) => {
    setFilters((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: !prev[category][key],
      },
    }));
  }, []);

  if (!isOpen) return null;

  const FilterSection = ({
    title,
    options,
    selectedValues,
    onCheckboxChange,
  }) => (
    <div className="filter-section">
      <div className="filter-section-title">
        <ModusWcTypography size="lg" weight="semibold">
          {title}
        </ModusWcTypography>
      </div>
      <div className="filter-options">
        {options.map(({ key, label }) => (
          <FilterOption
            key={key}
            id={`filter-${key}`}
            label={label}
            checked={selectedValues[key]}
            onChange={() => onCheckboxChange(key)}
          />
        ))}
      </div>
    </div>
  );

  const FilterOption = ({ id, label, checked, onChange }) => (
    <div className="filter-option">
      <ModusWcCheckbox
        input-id={id}
        label={label}
        value={checked}
        onInputChange={onChange}
        size="xs"
      />
    </div>
  );

  return (
    <>
      <div className="filter-dropdown-overlay" onClick={onClose} />
      <div className="filter-dropdown">
        <div className="filter-dropdown-content">
          {Object.entries(filterConfig).map(([categoryKey, categoryConfig]) => (
            <FilterSection
              key={categoryKey}
              title={categoryConfig.title}
              options={categoryConfig.options}
              selectedValues={filters[categoryKey]}
              onCheckboxChange={(optionKey) =>
                handleCheckboxChange(categoryKey, optionKey)
              }
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default FilterDropdown;
