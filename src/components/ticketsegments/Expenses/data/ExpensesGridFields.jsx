// Static field definitions - event handlers and dynamic data will be attached in the component
// Note: required status is controlled by condition matrix
export const expensesGridFields = [
  // Row 1 - Parts and Accessories Table
  {
    id: "partsTable",
    label: "Parts",
    type: "tablewizard",
    hideRequiredIndicator: true,
    fullWidth: true,
    addButtonText: "Add Parts",
    showAddButton: true,
    showRowNumbers: true,
    allowDelete: true,
    alwaysEditable: true, // Inline editing always enabled
    minRows: 0,
    maxRows: null,
    useModal: true,
    customClass: "expenses-parts-table",
  },
  // Row 2 - Other Charges Table
  {
    id: "chargesTable",
    label: "Other Expenses",
    type: "tablewizard",
    required: false,
    fullWidth: true,
    addButtonText: "Add Other Charges",
    showAddButton: true,
    showRowNumbers: true,
    allowDelete: true,
    alwaysEditable: true, // Inline editing always enabled
    minRows: 0,
    maxRows: 10,
    useModal: false,
    customClass: "expenses-charges-table",
  },
  // Row 3 - Labor Table
  {
    id: "laborTable",
    label: "Labour Expenses",
    type: "tablewizard",
    required: false,
    fullWidth: true,
    showAddButton: false,
    showRowNumbers: false,
    allowDelete: false,
    alwaysEditable: true,
    customClass: "expenses-labor-table",
  },
];
