import { useState } from "react";
import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./SortDropdown.css";

const sortOptions = [
  { key: "newest", label: "Newest First" },
  { key: "oldest", label: "Oldest First" },
];

const SortDropdown = ({
  isOpen,
  onClose,
  onApplySort,
  currentSort = "newest",
}) => {
  const [selectedSort, setSelectedSort] = useState(currentSort);

  const handleSortChange = (key) => {
    setSelectedSort(key);
    onApplySort(key);
    onClose();
  };

  if (!isOpen) return null;

  const SortOption = ({ label, onChange }) => (
    <div className="sort-option" onClick={onChange}>
      <ModusWcTypography size="md" weight="normal">
        {label}
      </ModusWcTypography>
    </div>
  );

  return (
    <>
      <div className="sort-dropdown-overlay" onClick={onClose} />
      <div className="sort-dropdown">
        <div className="sort-dropdown-content">
          <div className="sort-section">
            <div className="sort-options">
              {sortOptions.map(({ key, label }) => (
                <SortOption
                  key={key}
                  id={`sort-${key}`}
                  label={label}
                  onChange={() => handleSortChange(key)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SortDropdown;
