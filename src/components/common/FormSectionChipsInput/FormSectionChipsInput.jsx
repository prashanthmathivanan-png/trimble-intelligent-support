import {
  ModusWcIcon,
  ModusWcChip,
} from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionChipsInput.css";

/**
 * Generic chips-in-input component for form fields.
 *
 * Renders a clickable input-like container that displays selected items as chips.
 * Clicking the container triggers `onIconClick` (e.g. to open a search panel).
 * Each chip can be removed via `onRemoveChip`.
 *
 * Field config props consumed:
 *  - field.id            - form value key (expects an array)
 *  - field.label         - field label text
 *  - field.required      - shows required asterisk
 *  - field.placeholder   - placeholder when no chips selected
 *  - field.chipLabelKey  - key on each item to use as chip label (default: first truthy of chipLabelKey, "label", "name", id)
 *  - field.onIconClick   - callback when the container is clicked
 *  - field.onRemoveChip  - callback(itemId) when a chip is removed
 */
const FormSectionChipsInput = ({
  field,
  fieldDisabled,
  formValues,
  fieldMessage,
}) => {
  const selectedItems = formValues[field.id] || [];
  const placeholder = field.placeholder || "";
  const chipLabelKey = field.chipLabelKey || "label";

  const getItemId = (item) => {
    if (typeof item === "string") return item;
    return item.id || item[chipLabelKey] || String(item);
  };

  const getItemLabel = (item) => {
    if (typeof item === "string") return item;
    return item[chipLabelKey] || item.label || item.name || item.id || "";
  };

  const handleContainerClick = (e) => {
    if (
      e.target.closest("modus-wc-chip") ||
      e.target.tagName?.toLowerCase() === "modus-wc-chip"
    )
      return;
    if (field.onIconClick && !fieldDisabled) {
      field.onIconClick();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && field.onIconClick && !fieldDisabled) {
      field.onIconClick();
    }
  };

  const handleChipRemove = (e, itemId) => {
    e.stopPropagation();
    if (field.onRemoveChip && !fieldDisabled) {
      field.onRemoveChip(itemId);
    }
  };

  return (
    <div
      className="chips-input-field"
      data-field-message-type={fieldMessage?.type}
    >
      {field.label && (
        <label className="chips-input-label">
          {field.label}
          {field.required && <span className="chips-input-required">*</span>}
        </label>
      )}

      <div
        className={`chips-input-container${fieldDisabled ? " disabled" : ""}`}
        onClick={handleContainerClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={fieldDisabled ? -1 : 0}
        aria-label={`${field.label || "Chips input"} search`}
      >
        <div className="chips-input-content">
          {selectedItems.length > 0 ? (
            selectedItems.map((item) => {
              const itemId = getItemId(item);
              const itemLabel = getItemLabel(item);

              return (
                <span
                  key={itemId}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <ModusWcChip
                    label={itemLabel}
                    size="sm"
                    variant="filled"
                    shape="rectangle"
                    show-remove={true}
                    disabled={fieldDisabled}
                    onChipRemove={(e) => handleChipRemove(e, itemId)}
                    aria-label={`${itemLabel}`}
                  />
                </span>
              );
            })
          ) : (
            <span className="chips-input-placeholder">{placeholder}</span>
          )}
        </div>

        <ModusWcIcon
          name="search"
          size="xs"
          className="chips-input-search-icon"
        />
      </div>
    </div>
  );
};

export default FormSectionChipsInput;
