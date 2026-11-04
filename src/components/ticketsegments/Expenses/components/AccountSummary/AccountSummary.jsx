import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import "./AccountSummary.css";

/**
 * AccountSummary Component
 * Displays a simple summary box with account totals
 *
 * @param {Object} props
 * @param {number} props.partsTotal - Total parts and accessories amount
 * @param {number} props.labourTotal - Total labour amount
 * @param {number} props.otherTotal - Total other expenses amount
 */
const AccountSummary = ({ partsTotal = 0, labourTotal = 0, otherTotal = 0, currency = "" }) => {
  const totalAmount = partsTotal + labourTotal + otherTotal;

  const formatCurrency = (value) => {
    const currencies = {
      AUD: "A$",
      BRL: "R$",
      CHF: "₣",
      CNY: "¥",
      EUR: "€",
      JPY: "¥",
      GBP: "£",
      INR: "₹",
      NZD: "NZ$",
      USD: "$",
      ZAR: "R",
    };
    const symbol = currencies[currency] || "";
    return `${symbol}${value.toFixed(2)}`;
  };

  const summaryItems = [
    { label: "Total Parts and Accessories Amount", value: partsTotal },
    { label: "Total Labor Amount", value: labourTotal },
    { label: "Total Other Amount", value: otherTotal },
    { label: "Total Amount", value: totalAmount, isTotal: true },
  ];

  return (
    <div className="expenses-account-summary">
      <ModusWcTypography
        key="account-summary-label"
        weight="semibold"
        customClass="table-wizard-text-size"
      >
        Total Expense Summary
      </ModusWcTypography>
      <div className="expenses-account-summary-box">
        {summaryItems.map(({ label, value, isTotal }) => (
          <div
            key={label}
            className={`expenses-summary-row${isTotal ? " expenses-summary-total" : ""}`}
          >
            <span>{label}</span>
            <span>{formatCurrency(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AccountSummary;
