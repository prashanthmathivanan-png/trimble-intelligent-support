import { ModusWcTable } from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionReadOnlyTable.css";

/**
 * Generic read-only data table for a form section — no add button, no
 * inline editing, no row delete. Use `FormSectionTableWizard` instead if
 * the table needs to support adding/editing/removing rows.
 *
 * Empty arrays still render the table shell (headers / zero rows). Hide the
 * field via the condition matrix when no visual cue should appear.
 *
 * @param {Object} props
 * @param {Array} props.columns - Modus table column definitions ({ id, header, accessor }).
 * @param {Array} props.data - Rows to display.
 * @param {String} props.idKey - Key on each row used as its unique id (defaults to "id").
 * @param {String} props.testId - data-testid for the wrapping container.
 * @param {String} props.ariaLabel - Accessible label for the table region.
 */
const FormSectionReadOnlyTable = ({ columns = [], data = [], idKey = "id", testId, ariaLabel }) => {
  const rows = Array.isArray(data) ? data : [];
  const tableData = rows.map((row, index) => ({
    id: row[idKey] || `row-${index}`,
    ...columns.reduce(
      (acc, column) => ({ ...acc, [column.accessor]: row[column.accessor] ?? "" }),
      {}
    ),
  }));

  return (
    <div className="form-section-readonly-table" data-testid={testId} aria-label={ariaLabel}>
      <ModusWcTable
        columns={columns}
        data={tableData}
        density="compact"
        hover={false}
        zebra={false}
        paginated={false}
        selectable="none"
      />
    </div>
  );
};

export default FormSectionReadOnlyTable;
