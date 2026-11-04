// Static field definitions - event handlers and dynamic data will be attached in the component
// Note: required status is controlled by condition matrix
export const expensesGridFields = [
  // Row 0 - Field Service Job radio (visible only for Discretionary Reimbursement with configured hours)
  {
    id: "isFieldServiceJob",
    label: "Is this a Field Service Job?",
    type: "radio",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
    showWhen: false,
    fullWidth: false,
  },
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
    label: "Labor Expenses",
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
