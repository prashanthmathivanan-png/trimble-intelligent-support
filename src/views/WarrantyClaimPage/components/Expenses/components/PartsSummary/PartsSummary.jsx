import CollapsibleSummary from "../../../../../../components/common/CollapsibleSummary/CollapsibleSummary";
import "./PartsSummary.css";

/**
 * Calculate parts summary totals from table data
 * @param {Array} partsData - Array of parts from the table
 * @returns {Object} Calculated totals
 */
export const calculatePartsTotals = (partsData = []) => {
  // Calculate parts subtotal (excluding accessories)
  const partsSubTotal = partsData
    .filter((part) => part.accessory === "None" || !part.accessory)
    .reduce((sum, part) => {
      const quantity = parseFloat(part.quantity) || 1;
      const unitPrice = parseFloat(part.unitPrice) || 0;
      return sum + quantity * unitPrice;
    }, 0);

  // Calculate accessories subtotal
  const accessoriesSubTotal = partsData
    .filter((part) => part.accessory && part.accessory !== "None")
    .reduce((sum, part) => {
      const quantity = parseFloat(part.quantity) || 1;
      const unitPrice = parseFloat(part.unitPrice) || 0;
      return sum + quantity * unitPrice;
    }, 0);

  // Parts and Accessories Sub Total
  const partsAndAccessoriesSubTotal = partsSubTotal + accessoriesSubTotal;

  // Placeholder values for discount and reimbursement (can be calculated based on business logic)
  const partsDiscount = 0; // TODO: Implement discount logic
  const beforeDiscount = partsAndAccessoriesSubTotal;
  const afterDiscount = beforeDiscount - partsDiscount;
  const partsReimbursementRate = 0; // TODO: Implement reimbursement rate logic
  const additionalReimbursement = 0; // TODO: Implement additional reimbursement logic

  // Total Amount
  const totalAmount = afterDiscount;

  return {
    partsDiscount,
    beforeDiscount,
    afterDiscount,
    partsAndAccessoriesSubTotal,
    partsSubTotal,
    partsReimbursementRate,
    additionalReimbursement,
    accessoriesSubTotal,
    totalAmount,
  };
};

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
const PartsSummary = ({ partsData = [] }) => {
  const totals = calculatePartsTotals(partsData);

  // Render the detailed breakdown as a 5-column table
  const renderDetails = () => {
    return (
      <div className="parts-summary-breakdown">
        <table className="parts-summary-table">
          <thead>
            <tr>
              <th></th> {/* Column 1 - Empty */}
              <th></th> {/* Column 2 - Empty */}
              <th>Discount</th>
              <th>Before Discount</th>
              <th>After Discount</th>
            </tr>
          </thead>
          <tbody>
            {/* Row 1: Parts Discount / Parts and Accessories Sub Total / Parts SubTotal */}
            <tr>
              <td></td> {/* Column 1 - Empty */}
              <td></td> {/* Column 2 - Empty */}
              <td>
                {renderValue(
                  formatCurrency(totals.partsDiscount),
                  "Parts Discount:",
                )}
              </td>
              <td>
                {renderValue(
                  formatCurrency(totals.partsAndAccessoriesSubTotal),
                  "Parts and Accessories Sub Total:",
                )}
              </td>
              <td>
                {renderValue(
                  formatCurrency(totals.partsSubTotal),
                  "Parts SubTotal:",
                )}
              </td>
            </tr>

            {/* Row 2: Parts Reimbursement Rate / Additional / Additional Reimbursement */}
            <tr>
              <td></td> {/* Column 1 - Empty */}
              <td></td> {/* Column 2 - Empty */}
              <td>
                {renderValue(
                  formatPercentage(totals.partsReimbursementRate),
                  "Parts Reimbursement Rate:",
                )}
              </td>
              <td></td> {/* Column 3 - Empty */}
              <td>
                {renderValue(
                  formatPercentage(totals.additionalReimbursement),
                  "Additional:",
                )}
              </td>
            </tr>

            {/* Row 3: Empty / Empty / Accessories SubTotal */}
            <tr>
              <td></td> {/* Column 1 - Empty */}
              <td></td> {/* Column 2 - Empty */}
              <td></td> {/* Column 3 - Empty */}
              <td></td> {/* Column 4 - Empty */}
              <td>
                {renderValue(
                  formatPercentage(totals.additionalReimbursement),
                  "Additional Reimbursement:",
                )}
              </td>
            </tr>

            {/* Row 4: Accessories SubTotal */}
            <tr>
              <td></td> {/* Column 1 - Empty */}
              <td></td> {/* Column 2 - Empty */}
              <td></td> {/* Column 3 - Empty */}
              <td></td> {/* Column 4 - Empty */}
              <td>
                {renderValue(
                  formatCurrency(totals.accessoriesSubTotal),
                  "Accessories SubTotal:",
                )}
              </td>
            </tr>

            {/* Row 5: Total Amount */}
            <tr>
              <td></td> {/* Column 1 - Empty */}
              <td></td> {/* Column 2 - Empty */}
              <td></td> {/* Column 3 - Empty */}
              <td></td> {/* Column 4 - Empty */}
              <td>
                {renderValue(
                  formatCurrency(totals.totalAmount),
                  "Total Amount:",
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
