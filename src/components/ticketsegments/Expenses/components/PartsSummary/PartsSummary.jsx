import CollapsibleSummary from "../../../../common/CollapsibleSummary/CollapsibleSummary";
import { calculatePartsTotals } from "../../utils/ExpensesUtils";
import "./PartsSummary.css";

/**
 * Format currency value
 * @param {number} value - Numeric value
 * @returns {string} Formatted currency string
 */
const formatCurrency = (value) => {
  return `${value.toFixed(2)}`;
};

/**
 * Format percentage value
 * @param {number} value - Numeric value
 * @returns {string} Formatted percentage string
 */
const formatPercentage = (value) => {
  return `${value.toFixed(2)}%`;
};

/**
 * Render value
 * @param {number} value - Numeric value
 * @param {string} label - Label
 * @returns {JSX.Element} Rendered value
 */
const renderValue = (value, label) => {
  return (
    <div className="parts-summary-table-value">
      <p>{label}</p>
      <p>{value}</p>
    </div>
  );
};

/**
 * PartsSummary Component
 * Renders a collapsible summary for parts table with detailed breakdown
 *
 * @param {Object} props
 * @param {Array} props.partsData - Array of parts from the table
 */
const PartsSummary = ({ partsData = [], reimbursementRate = 0 }) => {
  const totals = calculatePartsTotals(partsData, reimbursementRate);

  // Render the detailed breakdown as a 5-column table
  const renderDetails = () => {
    return (
      <div className="parts-summary-breakdown">
        <table className="parts-summary-table">
          <thead>
            <tr>
              <th>Discount</th>
              <th>Before Discount</th>
              <th>After Discount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                {renderValue(
                  formatCurrency(totals.partsDiscount),
                  "Parts Discount",
                )}
              </td>
              <td>
                {renderValue(
                  formatCurrency(totals.partsAndAccessoriesSubTotal),
                  "Parts and Accessories Sub Total",
                )}
              </td>
              <td>
                {renderValue(
                  formatCurrency(totals.partsSubTotal),
                  "Parts and Accessories Sub Total",
                )}
              </td>
            </tr>
            <tr>
              <td>
                {renderValue(
                  formatPercentage(totals.partsReimbursementRate),
                  "Parts Reimbursement",
                )}
              </td>
              <td></td>
              <td>
                {renderValue(
                  formatCurrency(totals.additionalReimbursement),
                  "Additional Reimbursement",
                )}
              </td>
            </tr>
            <tr>
              <td></td>
              <td></td>
              <td className="parts-summary-table-total-amount">
                {renderValue(
                  formatCurrency(totals.totalAmount),
                  "Total Amount",
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <CollapsibleSummary
      totalLabel="Total Amount"
      totalAmount={formatCurrency(totals.totalAmount)}
      renderDetails={renderDetails}
      defaultExpanded={false}
      customClass="parts-summary"
    />
  );
};

export default PartsSummary;
