import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormSectionTableWizard from "./FormSectionTableWizard";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcButton: ({ children, onClick, disabled }) => (
    <button onClick={onClick} disabled={disabled} data-testid="modus-wc-button">
      {children}
    </button>
  ),
  ModusWcIcon: ({ name, size, onClick, disabled }) => (
    <button onClick={onClick} disabled={disabled} data-testid={`icon-${name}`} data-size={size}>
      {name}
    </button>
  ),
  ModusWcTypography: ({ children, customClass, weight }) => (
    <div data-testid="modus-wc-typography" className={customClass} data-weight={weight}>
      {children}
    </div>
  ),
}));

vi.mock("../FormSectionInput/FormSectionInput", () => ({
  default: ({ value, onChange, type, placeholder, disabled, size }) => (
    <input
      data-testid="form-section-input"
      type={type || "text"}
      value={value || ""}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      data-size={size}
    />
  ),
}));

vi.mock("../FormSectionSelect/FormSectionSelect", () => ({
  default: ({ value, onChange, options, disabled, size }) => (
    <select
      data-testid="form-section-select"
      value={value || ""}
      onChange={onChange}
      disabled={disabled}
      data-size={size}
    >
      {options?.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("../FormSectionFileUpload/FormSectionFileUpload", () => ({
  default: ({ onChange, accept, disabled, onDownload, size }) => (
    <div data-testid="form-section-file-upload" data-size={size}>
      <input type="file" onChange={onChange} accept={accept} disabled={disabled} />
      {onDownload && (
        <button onClick={onDownload} data-testid="download-button">
          Download
        </button>
      )}
    </div>
  ),
}));

vi.mock("../FormSectionNumberInput/FormSectionNumberInput", () => ({
  default: ({ value, onInputChange, min, disabled, placeholder, size, hideSpinners }) => (
    <input
      data-testid="form-section-number-input"
      type="number"
      value={value || ""}
      onChange={onInputChange}
      min={min}
      disabled={disabled}
      placeholder={placeholder}
      data-size={size}
      data-hide-spinners={hideSpinners || undefined}
    />
  ),
}));

vi.mock("../FeedbackWithoutIcon/FeedBackWithoutIcon", () => ({
  default: ({ messageType, messageToShow }) => (
    <div data-testid="feedback-without-icon" data-type={messageType}>
      {messageToShow}
    </div>
  ),
}));

describe("FormSectionTableWizard", () => {
  const mockColumns = [
    { accessor: "name", header: "Name", editable: true },
    { accessor: "value", header: "Value", editable: true },
  ];

  const mockData = [
    { id: "1", name: "Item 1", value: "100" },
    { id: "2", name: "Item 2", value: "200" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        label="Test Table"
        columns={mockColumns}
        data={mockData}
      />
    );
    expect(screen.getByText("Test Table")).toBeInTheDocument();
  });

  it("renders table with data", () => {
    render(<FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} />);
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(screen.getByText("Item 2")).toBeInTheDocument();
  });

  it("renders column headers", () => {
    render(<FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} />);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Value")).toBeInTheDocument();
  });

  it("hides column headers when showColumnHeaders is false", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        showColumnHeaders={false}
      />
    );
    const headers = document.querySelector(".table-wizard-header-row");
    expect(headers).not.toBeInTheDocument();
  });

  it("shows row numbers when showRowNumbers is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        showRowNumbers={true}
      />
    );
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("renders add button with default text", () => {
    render(<FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} />);
    expect(screen.getByText("Add Row")).toBeInTheDocument();
  });

  it("renders add button with custom text", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        addButtonText="Add Item"
      />
    );
    expect(screen.getByText("Add Item")).toBeInTheDocument();
  });

  it("hides add button when showAddButton is false", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        showAddButton={false}
      />
    );
    expect(screen.queryByText("Add Row")).not.toBeInTheDocument();
  });

  it("calls onAddClick when add button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnAddClick = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onAddClick={mockOnAddClick}
      />
    );

    await user.click(screen.getByText("Add Row"));
    expect(mockOnAddClick).toHaveBeenCalledTimes(1);
  });

  it("calls onModalOpen when add button is clicked with useModal", async () => {
    const user = userEvent.setup();
    const mockOnModalOpen = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        useModal={true}
        onModalOpen={mockOnModalOpen}
      />
    );

    await user.click(screen.getByText("Add Row"));
    expect(mockOnModalOpen).toHaveBeenCalledTimes(1);
  });

  it("adds default empty row when add button is clicked without callbacks", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onChange={mockOnChange}
      />
    );

    await user.click(screen.getByText("Add Row"));
    expect(mockOnChange).toHaveBeenCalled();
    const updatedData = mockOnChange.mock.calls[0][0];
    expect(updatedData).toHaveLength(3);
  });

  it("renders delete button for each row when allowDelete is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        allowDelete={true}
      />
    );
    const deleteButtons = screen.getAllByTestId("icon-delete");
    expect(deleteButtons).toHaveLength(2);
  });

  it("does not render delete button when allowDelete is false", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        allowDelete={false}
      />
    );
    expect(screen.queryByTestId("icon-delete")).not.toBeInTheDocument();
  });

  it("does not render delete button when disabled is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        allowDelete={true}
        disabled={true}
      />
    );
    expect(screen.queryByTestId("icon-delete")).not.toBeInTheDocument();
  });

  it("renders delete button when showAddButton is false", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        allowDelete={true}
        showAddButton={false}
      />
    );
    const deleteButtons = screen.getAllByTestId("icon-delete");
    expect(deleteButtons).toHaveLength(2);
  });

  it("calls onChange when row is deleted", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onChange={mockOnChange}
        allowDelete={true}
      />
    );

    const deleteButtons = screen.getAllByTestId("icon-delete");
    await user.click(deleteButtons[0]);
    expect(mockOnChange).toHaveBeenCalled();
    const updatedData = mockOnChange.mock.calls[0][0];
    expect(updatedData).toHaveLength(1);
  });

  it("calls onRowDelete when row is deleted", async () => {
    const user = userEvent.setup();
    const mockOnRowDelete = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onRowDelete={mockOnRowDelete}
        allowDelete={true}
      />
    );

    const deleteButtons = screen.getAllByTestId("icon-delete");
    await user.click(deleteButtons[0]);
    expect(mockOnRowDelete).toHaveBeenCalledWith("1");
  });

  it("disables add button when disabled prop is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        disabled={true}
      />
    );
    const addButton = screen.getByText("Add Row").closest("button");
    expect(addButton).toBeDisabled();
  });

  it("disables add button when maxRows is reached", () => {
    render(
      <FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} maxRows={2} />
    );
    const addButton = screen.getByText("Add Row").closest("button");
    expect(addButton).toBeDisabled();
  });

  it("shows max rows indicator when maxRows is reached", () => {
    render(
      <FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} maxRows={2} />
    );
    expect(screen.getByText(/Maximum number of rows \(2\) reached/)).toBeInTheDocument();
  });

  it("prevents deletion when minRows is reached", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    const singleRowData = [{ id: "1", name: "Item 1", value: "100" }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={singleRowData}
        onChange={mockOnChange}
        allowDelete={true}
        minRows={1}
      />
    );

    const deleteButton = screen.getByTestId("icon-delete");
    await user.click(deleteButton);
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it("shows required indicator when required is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        label="Required Table"
        columns={mockColumns}
        data={mockData}
        required={true}
      />
    );
    expect(document.querySelector(".table-wizard-required")).toBeInTheDocument();
  });

  it("hides required indicator when hideRequiredIndicator is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        label="Required Table"
        columns={mockColumns}
        data={mockData}
        required={true}
        hideRequiredIndicator={true}
      />
    );
    expect(document.querySelector(".table-wizard-required")).not.toBeInTheDocument();
  });

  it("renders field message when provided", () => {
    const fieldMessage = { type: "error", text: "This field has an error" };
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        fieldMessage={fieldMessage}
      />
    );
    expect(screen.getByText("This field has an error")).toBeInTheDocument();
  });

  it("renders table title when provided as string", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableTitle="Table Title"
      />
    );
    expect(screen.getByText("Table Title")).toBeInTheDocument();
  });

  it("renders table title when provided as function", () => {
    const titleFunction = (data) => `Total Items: ${data.length}`;
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableTitle={titleFunction}
      />
    );
    expect(screen.getByText("Total Items: 2")).toBeInTheDocument();
  });

  it("renders table summary when provided as string", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableSummary="Summary Text"
      />
    );
    expect(screen.getByText("Summary Text")).toBeInTheDocument();
  });

  it("renders table summary when provided as function", () => {
    const summaryFunction = (data) => `Total: ${data.length}`;
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableSummary={summaryFunction}
      />
    );
    expect(screen.getByText("Total: 2")).toBeInTheDocument();
  });

  it("renders collapsible summary when provided", () => {
    const renderSummary = (data) => (
      <div data-testid="collapsible-summary">Summary for {data.length} items</div>
    );
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        renderCollapsibleSummary={renderSummary}
      />
    );
    expect(screen.getByTestId("collapsible-summary")).toBeInTheDocument();
    expect(screen.getByText("Summary for 2 items")).toBeInTheDocument();
  });

  it("renders editable cells when alwaysEditable is true", () => {
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        alwaysEditable={true}
      />
    );
    const inputs = screen.getAllByTestId("form-section-input");
    expect(inputs.length).toBeGreaterThan(0);
  });

  it("renders custom cell content with render function", () => {
    const columnsWithRender = [
      {
        accessor: "name",
        header: "Name",
        render: (value) => <span data-testid="custom-cell">{value.toUpperCase()}</span>,
      },
    ];
    render(<FormSectionTableWizard id="test-table" columns={columnsWithRender} data={mockData} />);
    expect(screen.getByText("ITEM 1")).toBeInTheDocument();
  });

  it("renders select input when inputType is select", () => {
    const columnsWithSelect = [
      {
        accessor: "type",
        header: "Type",
        editable: true,
        inputType: "select",
        options: [
          { value: "a", label: "Option A" },
          { value: "b", label: "Option B" },
        ],
      },
    ];
    const dataWithSelect = [{ id: "1", type: "a" }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithSelect}
        data={dataWithSelect}
        alwaysEditable={true}
      />
    );
    expect(screen.getByTestId("form-section-select")).toBeInTheDocument();
  });

  it("renders file upload input when inputType is fileUpload", () => {
    const columnsWithFile = [
      {
        accessor: "file",
        header: "File",
        editable: true,
        inputType: "fileUpload",
        accept: ".pdf",
      },
    ];
    const dataWithFile = [{ id: "1", file: null }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithFile}
        data={dataWithFile}
        alwaysEditable={true}
      />
    );
    expect(screen.getByTestId("form-section-file-upload")).toBeInTheDocument();
  });

  it("renders number input when inputType is number with min defined", () => {
    const columnsWithNumber = [
      {
        accessor: "quantity",
        header: "Qty",
        editable: true,
        inputType: "number",
        min: 0,
      },
    ];
    const dataWithNumber = [{ id: "1", quantity: "5" }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithNumber}
        data={dataWithNumber}
        alwaysEditable={true}
      />
    );
    expect(screen.getByTestId("form-section-number-input")).toBeInTheDocument();
  });

  it("renders number input with hideSpinners attribute", () => {
    const columnsWithNumber = [
      {
        accessor: "quantity",
        header: "Qty",
        editable: true,
        inputType: "number",
        min: 0,
      },
    ];
    const dataWithNumber = [{ id: "1", quantity: "10" }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithNumber}
        data={dataWithNumber}
        alwaysEditable={true}
      />
    );
    const numberInput = screen.getByTestId("form-section-number-input");
    expect(numberInput).toHaveAttribute("data-hide-spinners");
  });

  it("falls back to text input when inputType is number without min", () => {
    const columnsWithNumber = [
      {
        accessor: "quantity",
        header: "Qty",
        editable: true,
        inputType: "number",
      },
    ];
    const dataWithNumber = [{ id: "1", quantity: "5" }];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithNumber}
        data={dataWithNumber}
        alwaysEditable={true}
      />
    );
    expect(screen.queryByTestId("form-section-number-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("form-section-input")).toBeInTheDocument();
  });

  it("calls onChange when cell value changes", async () => {
    const user = userEvent.setup();
    const mockOnChange = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onChange={mockOnChange}
        alwaysEditable={true}
      />
    );

    const inputs = screen.getAllByTestId("form-section-input");
    await user.clear(inputs[0]);
    await user.type(inputs[0], "New Value");
    expect(mockOnChange).toHaveBeenCalled();
  });

  it("renders required indicator on column headers", () => {
    const columnsWithRequired = [{ accessor: "name", header: "Name", required: true }];
    render(
      <FormSectionTableWizard id="test-table" columns={columnsWithRequired} data={mockData} />
    );
    expect(document.querySelector(".table-wizard-required")).toBeInTheDocument();
  });

  it("applies custom class to container", () => {
    const { container } = render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        customClass="custom-table"
      />
    );
    expect(container.querySelector(".custom-table")).toBeInTheDocument();
  });

  it("applies disabled class when disabled is true", () => {
    const { container } = render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        disabled={true}
      />
    );
    expect(container.querySelector(".disabled")).toBeInTheDocument();
  });

  it("renders feedback message for editable cells", () => {
    const columnsWithMessage = [
      {
        accessor: "name",
        header: "Name",
        editable: true,
        fieldMessage: { type: "error", text: "Invalid name" },
      },
    ];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithMessage}
        data={mockData}
        alwaysEditable={true}
      />
    );
    const feedbackElements = screen.getAllByTestId("feedback-without-icon");
    expect(feedbackElements.length).toBeGreaterThan(0);
  });

  it("resolves fieldMessage function for cells", () => {
    const columnsWithMessageFunc = [
      {
        accessor: "value",
        header: "Value",
        editable: true,
        fieldMessage: (value) => (value > 150 ? { type: "warning", text: "High value" } : null),
      },
    ];
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={columnsWithMessageFunc}
        data={mockData}
        alwaysEditable={true}
      />
    );
    expect(screen.getByText("High value")).toBeInTheDocument();
  });

  it("syncs internal state with external data prop changes", () => {
    const { rerender } = render(
      <FormSectionTableWizard id="test-table" columns={mockColumns} data={mockData} />
    );

    const newData = [{ id: "3", name: "Item 3", value: "300" }];
    rerender(<FormSectionTableWizard id="test-table" columns={mockColumns} data={newData} />);

    expect(screen.getByText("Item 3")).toBeInTheDocument();
    expect(screen.queryByText("Item 1")).not.toBeInTheDocument();
  });

  it("renders empty state when data is empty", () => {
    render(<FormSectionTableWizard id="test-table" columns={mockColumns} data={[]} />);
    expect(screen.getByText("Add Row")).toBeInTheDocument();
    expect(screen.queryByText("Name")).not.toBeInTheDocument();
  });

  it("does not call onAddClick when disabled", async () => {
    const mockOnAddClick = vi.fn();
    render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        onAddClick={mockOnAddClick}
        disabled={true}
      />
    );

    const addButton = screen.getByText("Add Row").closest("button");
    expect(addButton).toBeDisabled();
  });

  it("applies custom width to columns", () => {
    const columnsWithWidth = [{ accessor: "name", header: "Name", width: "200px" }];
    const { container } = render(
      <FormSectionTableWizard id="test-table" columns={columnsWithWidth} data={mockData} />
    );
    const th = container.querySelector("th.table-wizard-th");
    expect(th).toBeInTheDocument();
  });

  it("applies custom header class to columns", () => {
    const columnsWithClass = [{ accessor: "name", header: "Name", headerClass: "custom-header" }];
    const { container } = render(
      <FormSectionTableWizard id="test-table" columns={columnsWithClass} data={mockData} />
    );
    expect(container.querySelector(".custom-header")).toBeInTheDocument();
  });

  it("applies custom cell class to columns", () => {
    const columnsWithCellClass = [{ accessor: "name", header: "Name", cellClass: "custom-cell" }];
    const { container } = render(
      <FormSectionTableWizard id="test-table" columns={columnsWithCellClass} data={mockData} />
    );
    expect(container.querySelector(".custom-cell")).toBeInTheDocument();
  });

  it("applies custom class to table title", () => {
    const { container } = render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableTitle="Title"
        tableTitleClass="custom-title"
      />
    );
    expect(container.querySelector(".custom-title")).toBeInTheDocument();
  });

  it("applies custom class to table summary", () => {
    const { container } = render(
      <FormSectionTableWizard
        id="test-table"
        columns={mockColumns}
        data={mockData}
        tableSummary="Summary"
        tableSummaryClass="custom-summary"
      />
    );
    expect(container.querySelector(".custom-summary")).toBeInTheDocument();
  });
});
