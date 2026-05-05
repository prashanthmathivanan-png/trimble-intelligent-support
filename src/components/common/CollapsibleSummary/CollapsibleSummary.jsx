import { useState } from "react";
import "./CollapsibleSummary.css";

/**
 * CollapsibleSummary Component
 * A reusable collapsible summary component that displays a total amount
 * and expands to show a detailed breakdown
 *
 * @param {Object} props
 * @param {string} props.totalLabel - Label for the total amount (e.g., "Total Amount")
 * @param {string|number} props.totalAmount - Total amount to display
 * @param {Function} props.renderDetails - Function that returns the detailed breakdown JSX
 * @param {boolean} props.defaultExpanded - Whether the summary is expanded by default
 * @param {string} props.customClass - Additional CSS classes
 */
const CollapsibleSummary = ({
  totalLabel = "Total Amount",
  totalAmount = "$0.00",
  renderDetails,
  defaultExpanded = false,
  customClass = "",
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={`collapsible-summary ${customClass}`}>
      {/* Summary Header - Always Visible */}
      <div className="collapsible-summary-header" onClick={toggleExpanded}>
        <div className="collapsible-summary-header-left">
          <span className="collapsible-summary-label">{totalLabel}</span>
          <svg
            className={`collapsible-summary-arrow ${isExpanded ? "expanded" : ""}`}
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="collapsible-summary-header-right">
          <span className="collapsible-summary-total">{totalAmount}</span>
        </div>
      </div>

      {/* Detailed Breakdown - Collapsible */}
      <div
        className={`collapsible-summary-content ${isExpanded ? "expanded" : ""}`}
      >
        <div className="collapsible-summary-details">
          {renderDetails && renderDetails()}
        </div>
      </div>
    </div>
  );
};

export default CollapsibleSummary;
