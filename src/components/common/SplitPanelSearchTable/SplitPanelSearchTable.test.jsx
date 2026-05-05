import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SplitPanelSearchTable from "./SplitPanelSearchTable";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTextInput: ({
    value,
    placeholder,
    onInput,
    onKeyDown,
    disabled,
    children,
  }) => (
    <div data-testid="modus-wc-text-input">
      <input
        type="text"
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) =>
          onInput?.({ detail: { target: { value: e.target.value } } })
        }
        onKeyDown={(e) =>
          onKeyDown?.({
            key: e.key,
            detail: { target: { value: e.target.value } },
          })
        }
        disabled={disabled}
        data-testid="search-input"
      />
      {children}
    </div>
  ),
  ModusWcIcon: ({ name, onClick, size, className }) => (
    <button
      data-testid={`icon-${name}`}
      onClick={onClick}
      data-size={size}
      className={className}
    >
      {name}
    </button>
  ),
  ModusWcButton: ({ children, onClick, disabled, color, size }) => (
    <button
      data-testid="modus-wc-button"
      onClick={onClick}
      disabled={disabled}
      data-color={color}
      data-size={size}
    >
      {children}
    </button>
  ),
  ModusWcTable: ({ columns, data, selectable, selectedRowIds }) => (
    <div data-testid="modus-wc-table" data-selectable={selectable}>
      {data.map((row) => (
        <div key={row.id} data-testid={`table-row-${row.id}`}>
          {row.name}
        </div>
      ))}
    </div>
  ),
  ModusWcTypography: ({ children, size, weight, color, customClass }) => (
    <div
      data-testid="modus-wc-typography"
      data-size={size}
      data-weight={weight}
      data-color={color}
      className={customClass}
    >
      {children}
    </div>
  ),
  ModusWcPagination: ({ count, page, size, onPageChange }) => (
    <div
      data-testid="modus-wc-pagination"
      data-count={count}
      data-page={page}
      data-size={size}
    >
      <button
        onClick={() => onPageChange?.({ detail: { newPage: page + 1 } })}
        data-testid="next-page"
      >
        Next
      </button>
    </div>
  ),
  ModusWcLoader: ({ size, color, variant }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
    >
      Loading...
    </div>
  ),
}));

describe("SplitPanelSearchTable", () => {
  const mockColumns = [
    { accessor: "name", header: "Name" },
    { accessor: "value", header: "Value" },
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
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Test Panel")).toBeInTheDocument();
  });

  it("renders search input", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId("search-input")).toBeInTheDocument();
  });

  it("renders table with data", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(screen.getByText("Item 2")).toBeInTheDocument();
  });

  it("calls onSearch when Enter is pressed", async () => {
    const user = userEvent.setup();
    const mockOnSearch = vi.fn();
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onSearch={mockOnSearch}
        onClose={vi.fn()}
      />,
    );

    const searchInput = screen.getByTestId("search-input");
    await user.type(searchInput, "test query");
    await user.keyboard("{Enter}");
    expect(mockOnSearch).toHaveBeenCalled();
  });

  it("calls onSearch when search icon is clicked", async () => {
    const user = userEvent.setup();
    const mockOnSearch = vi.fn();
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onSearch={mockOnSearch}
        onClose={vi.fn()}
      />,
    );

    const searchInput = screen.getByTestId("search-input");
    await user.type(searchInput, "test query");

    const searchIcon = screen.getByTestId("icon-search");
    await user.click(searchIcon);
    expect(mockOnSearch).toHaveBeenCalled();
  });

  it("calls onClose when cancel button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={mockOnClose}
        cancelButtonText="Cancel"
      />,
    );

    const cancelButton = screen.getByText("Cancel");
    await user.click(cancelButton);
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("shows loading state", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={[]}
        loading={true}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId("modus-wc-loader")).toBeInTheDocument();
  });

  it("shows error message when error is provided", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={[]}
        error="An error occurred"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("An error occurred")).toBeInTheDocument();
  });

  it("shows no results message when data is empty", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={[]}
        noResultsMessage="No items found"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("No items found")).toBeInTheDocument();
  });

  it("renders pagination when paginated is true", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        paginated={true}
        totalItems={10}
        currentPage={1}
        pageSize={5}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId("modus-wc-pagination")).toBeInTheDocument();
  });

  it("calls onPageChange when page is changed", async () => {
    const user = userEvent.setup();
    const mockOnPageChange = vi.fn();
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        paginated={true}
        totalItems={10}
        currentPage={1}
        pageSize={5}
        onPageChange={mockOnPageChange}
        onClose={vi.fn()}
      />,
    );

    const nextButton = screen.getByTestId("next-page");
    await user.click(nextButton);
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });

  it("shows pagination info when paginated", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        paginated={true}
        totalItems={10}
        currentPage={1}
        pageSize={5}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Showing/)).toBeInTheDocument();
  });

  it("renders add selected button in multi-select mode", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        selectable="multi"
        onMultiRowSelect={vi.fn()}
        addButtonText="Add Selected"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Add Selected")).toBeInTheDocument();
  });

  it("disables add selected button when no rows are selected", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        selectable="multi"
        onMultiRowSelect={vi.fn()}
        addButtonText="Add Selected"
        onClose={vi.fn()}
      />,
    );
    const addButton = screen.getByText("Add Selected").closest("button");
    expect(addButton).toBeDisabled();
  });

  it("applies custom class to container", () => {
    const { container } = render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        customClass="custom-panel"
        onClose={vi.fn()}
      />,
    );
    expect(container.querySelector(".custom-panel")).toBeInTheDocument();
  });

  it("disables search input when loading", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        loading={true}
        onClose={vi.fn()}
      />,
    );
    const searchInput = screen.getByTestId("search-input");
    expect(searchInput).toBeDisabled();
  });

  it("renders custom search placeholder", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        searchPlaceholder="Search items"
        onClose={vi.fn()}
      />,
    );
    const searchInput = screen.getByTestId("search-input");
    expect(searchInput).toHaveAttribute(
      "placeholder",
      "Search items (Press Enter to search)",
    );
  });

  it("renders custom cancel button text", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        cancelButtonText="Close"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Close")).toBeInTheDocument();
  });

  it("passes searchValue to input", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        searchValue="initial value"
        onClose={vi.fn()}
      />,
    );
    const searchInput = screen.getByTestId("search-input");
    expect(searchInput).toHaveValue("initial value");
  });

  it("renders search icon", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId("icon-search")).toBeInTheDocument();
  });
});
