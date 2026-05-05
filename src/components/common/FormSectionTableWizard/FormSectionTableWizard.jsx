import { useState, useRef, useEffect } from "react";
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcTypography,
} from "@trimble-oss/moduswebcomponents-react";
import FormSectionInput from "../FormSectionInput/FormSectionInput";
import FormSectionSelect from "../FormSectionSelect/FormSectionSelect";
import "./FormSectionTableWizard.css";
import FormSectionFileUpload from "../FormSectionFileUpload/FormSectionFileUpload";
import FeedBackWithoutIcon from "../FeedbackWithoutIcon/FeedBackWithoutIcon";

/**
 * A reusable table wizard component that displays rows with an "Add" button.
 * Supports both direct row addition and modal-based workflows.
 *
 * Features:
 * - Configurable columns with custom renderers
 * - Add button that integrates seamlessly with the table
 * - Optional modal workflow (e.g., search modal before adding)
 * - Row actions (edit, delete, custom actions)
 * - Inline editing support
 * - Validation support
 * - Optional table title row (full-width header)
 * - Optional summary row (full-width footer)
 *
 * @param {Object} props Component props
 * @param {String} props.id Unique identifier for the table
 * @param {String} props.label Label/title for the table section
 * @param {Array} props.columns Column definitions
 * @param {Array} props.data Table data (array of row objects)
 * @param {Function} props.onChange Callback when data changes
 * @param {Function} props.onAddClick Callback when add button is clicked
 * @param {Boolean} props.useModal Whether to use modal workflow (default: false)
 * @param {Function} props.onModalOpen Callback to open modal (if useModal is true)
 * @param {Function} props.onModalResult Callback to handle modal result
 * @param {String} props.addButtonText Text for the add button
 * @param {Boolean} props.showAddButton Whether to show the add button
 * @param {Boolean} props.disabled Whether the component is disabled
 * @param {Boolean} props.required Whether the field is required
 * @param {Boolean} props.hideRequiredIndicator Whether to hide the required indicator
 * @param {Object} props.fieldMessage Field message object with type and text
 * @param {String} props.customClass Additional CSS classes
 * @param {Boolean} props.showRowNumbers Whether to show row numbers
 * @param {Boolean} props.allowDelete Whether to show delete buttons
 * @param {Boolean} props.alwaysEditable Whether cells are always editable (inline editing without edit button)
 * @param {Function} props.onRowDelete Callback when a row is deleted
 * @param {Number} props.minRows Minimum number of rows to maintain
 * @param {Number} props.maxRows Maximum number of rows allowed
 * @param {String|Function} props.tableTitle Optional title that spans the entire table width (can be string or render function)
 * @param {String|Function} props.tableSummary Optional summary that spans the entire table width (can be string or render function)
 * @param {String} props.tableTitleClass Optional CSS class for the title row
 * @param {String} props.tableSummaryClass Optional CSS class for the summary row
 * @param {Boolean} props.showColumnHeaders Whether to show column headers (default: true)
 * @param {Function} props.renderCollapsibleSummary Optional function to render a collapsible summary below the add button
 * @param {Boolean} props.disableAddButton Whether to disable the add button
 * @returns {React.Component} FormSectionTableWizard component
 */
const FormSectionTableWizard = ({
  id,
  label,
  columns = [],
  data = [],
  onChange,
  onAddClick,
  useModal = false,
  onModalOpen,
  onModalResult,
  addButtonText = "Add Row",
  showAddButton = true,
  disabled = false,
  required = false,
  hideRequiredIndicator = false,
  fieldMessage = null,
  customClass = "",
  showRowNumbers = true,
  allowDelete = true,
  alwaysEditable = false,
  onRowDelete,
  minRows = 0,
  maxRows = null,
  tableTitle = null,
  tableSummary = null,
  tableTitleClass = "",
  tableSummaryClass = "",
  showColumnHeaders = true,
  renderCollapsibleSummary = null,
  disableAddButton = false,
}) => {
  const [tableData, setTableData] = useState(data);
  const tableRef = useRef(null);

  // Sync internal state with external data prop
  useEffect(() => {
    setTableData(data);
  }, [data]);

  // Handle add button click
  const handleAddClick = () => {
    if (disabled) return;

    if (maxRows && tableData.length >= maxRows) {
      console.warn(`Maximum rows (${maxRows}) reached`);
      return;
    }

    if (useModal && onModalOpen) {
      // Open modal workflow
      onModalOpen();
    } else if (onAddClick) {
      // Direct add workflow
      onAddClick();
    } else {
      // Default: add empty row
      const newRow = columns.reduce((acc, col) => {
        acc[col.accessor] = col.defaultValue || "";
        return acc;
      }, {});
      newRow.id = `row-${Date.now()}-${Math.random()}`;

      const updatedData = [...tableData, newRow];
      setTableData(updatedData);
      if (onChange) onChange(updatedData);
    }
  };

  // Handle row deletion
  const handleRowDelete = (rowId) => {
    if (disabled) return;

    if (minRows && tableData.length <= minRows) {
      console.warn(`Minimum rows (${minRows}) required`);
      return;
    }

    const updatedData = tableData.filter((row) => row.id !== rowId);
    setTableData(updatedData);

    if (onChange) onChange(updatedData);
    if (onRowDelete) onRowDelete(rowId);
  };

  // Handle cell value change
  const handleCellChange = (rowId, accessor, value) => {
    const updatedData = tableData.map((row) =>
      row.id === rowId ? { ...row, [accessor]: value } : row,
    );
    setTableData(updatedData);
    if (onChange) onChange(updatedData);
  };

  // Render cell content based on column configuration
  const renderCell = (row, column, isLastColumn) => {
    const value = row[column.accessor];
    // If alwaysEditable is true, all editable columns are always in edit mode
    const isEditing = alwaysEditable ? column.editable : false;

    // Resolve fieldMessage if it's a function
    const fieldMessage =
      typeof column.fieldMessage === "function"
        ? column.fieldMessage(value, row)
        : column.fieldMessage;

    let cellContent;

    // Custom renderer
    if (column.render) {
      cellContent = column.render(value, row, {
        isEditing,
        onChange: (newValue) =>
          handleCellChange(row.id, column.accessor, newValue),
      });
    }
    // Editable cell
    else if (isEditing) {
      const hasFieldMessage = !!fieldMessage;
      let inputComponent;

      // Handle select inputs
      if (column.inputType === "select" && column.options) {
        inputComponent = (
          <FormSectionSelect
            label=""
            value={value || ""}
            onChange={(e) =>
              handleCellChange(row.id, column.accessor, e.target.value)
            }
            disabled={disabled}
            fieldMessage={fieldMessage}
            options={column.options}
            size="xs"
          />
        );
      } else if (column.inputType === "fileUpload") {
        inputComponent = (
          <FormSectionFileUpload
            label=""
            value={value || null}
            onChange={(e) =>
              handleCellChange(row.id, column.accessor, e.target.value)
            }
            accept={column.accept || ""}
            disabled={disabled}
            onDownload={
              column.onDownload
                ? () => column.onDownload(row, value)
                : undefined
            }
            size="xs"
          />
        );
      } else {
        // Handle regular inputs
        inputComponent = (
          <FormSectionInput
            type={column.inputType || "text"}
            label=""
            value={value ?? ""}
            onChange={(e) =>
              handleCellChange(row.id, column.accessor, e.target.value)
            }
            disabled={disabled}
            fieldMessage={fieldMessage}
            placeholder={column.placeholder || ""}
            size="xs"
          />
        );
      }

      cellContent = (
        <div
          className={`table-wizard-cell-content-field ${hasFieldMessage ? " table-wizard-cell-content-field-with-message" : ""}`}
        >
          {inputComponent}
          {hasFieldMessage && (
            <FeedBackWithoutIcon
              messageType={fieldMessage.type}
              messageToShow={fieldMessage.text}
            />
          )}
        </div>
      );
    } else {
      // Default: display value
      cellContent = (
        <ModusWcTypography
          key={`${id}-cell-${row.id}-${column.accessor}`}
          customClass="table-wizard-text-size"
        >
          <span className="table-wizard-cell-value">{value}</span>
        </ModusWcTypography>
      );
    }

    // If this is the last column and delete is allowed, wrap with actions
    if (isLastColumn && allowDelete) {
      return (
        <div className="table-wizard-cell-with-actions">
          <div className="table-wizard-cell-content">
            <ModusWcTypography
              key={`${id}-cell-${row.id}-${column.accessor}`}
              customClass="table-wizard-text-size"
            >
              {cellContent}
            </ModusWcTypography>
          </div>
          <div className="table-wizard-inline-actions">
            {renderRowActions(row)}
          </div>
        </div>
      );
    }

    return cellContent;
  };

  // Render action buttons for each row
  const renderRowActions = (row) => {
    if (!allowDelete) return null;

    return (
      <ModusWcIcon
        name="delete"
        size="sm"
        onClick={() => handleRowDelete(row.id)}
        disabled={disabled}
      />
    );
  };

  // Determine if add button should be disabled
  const isAddButtonDisabled =
    disabled || (maxRows && tableData.length >= maxRows) || disableAddButton;

  // Calculate colspan for full-width rows (title and summary)
  const getFullColspan = () => {
    let colspan = columns.length;
    if (showRowNumbers) colspan += 1;
    return colspan;
  };

  // Render table title content
  const renderTableTitle = () => {
    if (typeof tableTitle === "function") {
      return tableTitle(tableData);
    }
    return tableTitle;
  };

  // Render table summary content
  const renderTableSummary = () => {
    if (typeof tableSummary === "function") {
      return tableSummary(tableData);
    }
    return tableSummary;
  };

  return (
    <div
      className={`table-wizard-container ${customClass} ${disabled ? "disabled" : ""}`}
      ref={tableRef}
    >
      {/* Label */}
      {label && (
        <div className="table-wizard-label">
          <ModusWcTypography
            weight="semibold"
            customClass="table-wizard-text-size"
          >
            {label}
          </ModusWcTypography>
          {required && !hideRequiredIndicator && (
            <span className="table-wizard-required">*</span>
          )}
        </div>
      )}

      {/* Table */}
      <div className="table-wizard-wrapper">
        {tableData.length > 0 && (
          <div className="table-wizard-table-container">
            <table className="table-wizard-table">
              {/* Optional Table Title Row */}
              {tableTitle && (
                <thead className="table-wizard-title-section">
                  <tr className="table-wizard-title-row">
                    <th
                      colSpan={getFullColspan()}
                      className={`table-wizard-title-cell ${tableTitleClass}`}
                    >
                      <ModusWcTypography
                        key={`${id}-table-title`}
                        weight="semibold"
                        customClass="table-wizard-text-size"
                      >
                        {renderTableTitle()}
                      </ModusWcTypography>
                    </th>
                  </tr>
                </thead>
              )}

              {/* Column Headers */}
              {showColumnHeaders && (
                <thead className="table-wizard-thead">
                  <tr className="table-wizard-header-row">
                    {showRowNumbers && (
                      <th className="table-wizard-th table-wizard-row-number-header">
                        <ModusWcTypography
                          key={`${id}-header-row-number`}
                          customClass="table-wizard-text-size"
                        >
                          #
                        </ModusWcTypography>
                      </th>
                    )}
                    {columns.map((column) => (
                      <th
                        key={column.accessor}
                        className={`table-wizard-th ${column.headerClass || ""}`}
                        style={{ width: column.width }}
                      >
                        <ModusWcTypography
                          key={`${id}-header-${column.accessor}`}
                          customClass="table-wizard-text-size"
                        >
                          {column.header}
                          {column.required && !column.hideRequiredIndicator && (
                            <span className="table-wizard-required">*</span>
                          )}
                        </ModusWcTypography>
                      </th>
                    ))}
                  </tr>
                </thead>
              )}

              {/* Table Body */}
              <tbody className="table-wizard-tbody">
                {tableData.map((row, index) => (
                  <tr
                    key={row.id}
                    className={`table-wizard-row ${row.cellClass || ""}`}
                  >
                    {showRowNumbers && (
                      <td className="table-wizard-td table-wizard-row-number">
                        <ModusWcTypography
                          key={`${id}-row-${row.id}-number`}
                          customClass="table-wizard-text-size"
                        >
                          {index + 1}
                        </ModusWcTypography>
                      </td>
                    )}
                    {columns.map((column, colIndex) => (
                      <td
                        key={`${row.id}-${column.accessor}`}
                        className={`table-wizard-td ${column.cellClass || ""}`}
                        style={{ width: column.width }}
                      >
                        {renderCell(
                          row,
                          column,
                          colIndex === columns.length - 1,
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>

              {/* Optional Table Summary Row */}
              {tableSummary && (
                <tfoot className="table-wizard-summary-section">
                  <tr className="table-wizard-summary-row">
                    <td
                      colSpan={getFullColspan()}
                      className={`table-wizard-summary-cell ${tableSummaryClass}`}
                    >
                      {renderTableSummary()}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* Add Button */}
        {showAddButton && (
          <div
            className={`table-wizard-add-row ${data.length > 0 ? "has-data" : ""} ${renderCollapsibleSummary ? "with-summary" : ""}`}
          >
            <button
              type="button"
              className="table-wizard-add-btn"
              onClick={handleAddClick}
              disabled={isAddButtonDisabled}
              aria-label={addButtonText}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="table-wizard-add-icon"
              >
                <path
                  d="M8 3.33337V12.6667"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3.33301 8H12.6663"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="table-wizard-add-text">{addButtonText}</span>
            </button>
          </div>
        )}

        {/* Collapsible Summary - Appears below add button */}
        {renderCollapsibleSummary && data.length > 0 && (
          <div className="table-wizard-collapsible-summary">
            {renderCollapsibleSummary(tableData)}
          </div>
        )}
      </div>

      {/* Field Message */}
      {fieldMessage && fieldMessage.text && (
        <div
          className={`table-wizard-message table-wizard-message-${fieldMessage.type}`}
        >
          {fieldMessage.text}
        </div>
      )}

      {/* Max rows indicator */}
      {maxRows && tableData.length >= maxRows && (
        <div className="table-wizard-info">
          Maximum number of rows ({maxRows}) reached
        </div>
      )}
    </div>
  );
};

export default FormSectionTableWizard;
