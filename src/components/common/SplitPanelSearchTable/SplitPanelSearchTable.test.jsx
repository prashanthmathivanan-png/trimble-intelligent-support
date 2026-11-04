import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SplitPanelSearchTable from "./SplitPanelSearchTable";

const tableHostRef = vi.hoisted(() => {
  const listeners = {};
  const tableApi = {
    addEventListener: vi.fn((eventName, handler) => {
      listeners[eventName] = handler;
    }),
    removeEventListener: vi.fn((eventName, handler) => {
      if (listeners[eventName] === handler) {
        delete listeners[eventName];
      }
    }),
    dispatchEvent: (eventName, detail) => {
      listeners[eventName]?.({ detail });
    },
    clearListeners: () => {
      Object.keys(listeners).forEach((key) => {
        delete listeners[key];
      });
    },
  };
  return { current: tableApi };
});

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTextInput: ({ value, placeholder, onInput, onKeyDown, disabled, children }) => (
    <div data-testid="modus-wc-text-input">
      <input
        type="text"
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onInput?.({ detail: { target: { value: e.target.value } } })}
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
    <button data-testid={`icon-${name}`} onClick={onClick} data-size={size} className={className}>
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
  ModusWcTable: vi
    .fn()
    .mockImplementation(({ data, selectable, selectedRowIds, isRowSelectable, ref }) => {
      // Keep a stable host so selection listeners survive selectedRowIds re-renders.
      if (ref && typeof ref === "object") {
        ref.current = tableHostRef.current;
      }

      return (
        <div
          data-testid="modus-wc-table"
          data-selectable={selectable}
          data-selected-ids={selectedRowIds?.join(",")}
          data-has-row-selectable={typeof isRowSelectable === "function" ? "true" : "false"}
        >
          {data.map((row) => (
            <div
              key={row.id}
              data-testid={`table-row-${row.id}`}
              data-row-selectable={
                typeof isRowSelectable === "function" ? String(isRowSelectable(row)) : "true"
              }
            >
              {row.name}
            </div>
          ))}
        </div>
      );
    }),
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
    <div data-testid="modus-wc-pagination" data-count={count} data-page={page} data-size={size}>
      <button
        onClick={() => onPageChange?.({ detail: { newPage: page + 1 } })}
        data-testid="next-page"
      >
        Next
      </button>
    </div>
  ),
  ModusWcLoader: ({ size, color, variant }) => (
    <div data-testid="modus-wc-loader" data-size={size} data-color={color} data-variant={variant}>
      Loading...
    </div>
  ),
}));

const emitRowSelectionChange = (selectedRows) => {
  act(() => {
    tableHostRef.current?.dispatchEvent("rowSelectionChange", { selectedRows });
  });
};

const waitForSelectionEvents = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 120));
  });
};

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
    tableHostRef.current.clearListeners();
  });

  it("renders without crashing", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        onClose={vi.fn()}
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
    );
    const searchInput = screen.getByTestId("search-input");
    expect(searchInput).toHaveAttribute("placeholder", "Search items (Press Enter to search)");
  });

  it("renders custom cancel button text", () => {
    render(
      <SplitPanelSearchTable
        title="Test Panel"
        columns={mockColumns}
        data={mockData}
        cancelButtonText="Close"
        onClose={vi.fn()}
      />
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
      />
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
      />
    );
    expect(screen.getByTestId("icon-search")).toBeInTheDocument();
  });

  describe("Multi-select row selection", () => {
    const mockOnMultiRowSelect = vi.fn();

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("renders with multi-select mode enabled", () => {
      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={mockData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
        />
      );

      const table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selectable", "multi");
    });

    it("initializes with preselected rows", () => {
      const initialSelectedRows = [{ id: "1", name: "Item 1", value: "100" }];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={mockData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const addButton = screen.getByText("Add Selected").closest("button");
      expect(addButton).not.toBeDisabled();
    });

    it("correctly calculates currentPageSelectedIds with string IDs", () => {
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
      ];
      const initialSelectedRows = [testData[0]];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1");
    });

    it("correctly calculates currentPageSelectedIds with numeric IDs", () => {
      const testData = [
        { id: 1, name: "Item 1", value: "100" },
        { id: 2, name: "Item 2", value: "200" },
      ];
      const initialSelectedRows = [testData[0]];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1");
    });

    it("correctly calculates currentPageSelectedIds with mixed string and numeric IDs", () => {
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: 2, name: "Item 2", value: "200" },
      ];
      const initialSelectedRows = [testData[0], testData[1]];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1,2");
    });

    it("maintains selection when data changes (page navigation simulation)", () => {
      const page1Data = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
      ];

      const page2Data = [
        { id: "3", name: "Item 3", value: "300" },
        { id: "4", name: "Item 4", value: "400" },
      ];

      const initialSelectedRows = [page1Data[0]];

      const { rerender } = render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={page1Data}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      let table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1");

      rerender(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={page2Data}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "");

      rerender(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={page1Data}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1");
    });

    it("handles empty data with selected rows", () => {
      const initialSelectedRows = [{ id: "1", name: "Item 1", value: "100" }];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={[]}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const addButton = screen.getByText("Add Selected").closest("button");
      expect(addButton).not.toBeDisabled();
    });

    it("calls onMultiRowSelect with selected rows", async () => {
      const user = userEvent.setup();
      const initialSelectedRows = [{ id: "1", name: "Item 1", value: "100" }];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={mockData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const addButton = screen.getByText("Add Selected");
      await user.click(addButton);

      expect(mockOnMultiRowSelect).toHaveBeenCalledWith(initialSelectedRows);
    });

    it("disables add button when loading", () => {
      const initialSelectedRows = [{ id: "1", name: "Item 1", value: "100" }];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={mockData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
          loading={true}
        />
      );

      const addButton = screen.getByText("Add Selected").closest("button");
      expect(addButton).toBeDisabled();
    });

    it("normalizes IDs consistently for comparison", () => {
      const testData = [
        { id: 1, name: "Item 1", value: "100" },
        { id: 2, name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];
      const initialSelectedRows = [
        { id: "1", name: "Item 1", value: "100" },
        { id: 2, name: "Item 2", value: "200" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          initialSelectedRows={initialSelectedRows}
        />
      );

      const table = screen.getByTestId("modus-wc-table");
      expect(table).toHaveAttribute("data-selected-ids", "1,2");
    });

    it("uncapped multi-select accumulates and removes selections", async () => {
      const user = userEvent.setup();
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
        />
      );

      await waitForSelectionEvents();

      emitRowSelectionChange([testData[0], testData[1]]);
      emitRowSelectionChange([testData[1]]);

      await user.click(screen.getByText("Add Selected"));

      expect(mockOnMultiRowSelect).toHaveBeenCalledWith([testData[1]]);
    });

    it("blocks selecting past maxSelections", async () => {
      const user = userEvent.setup();
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          maxSelections={2}
          initialSelectedRows={[testData[0], testData[1]]}
        />
      );

      await waitForSelectionEvents();

      emitRowSelectionChange([testData[0], testData[1], testData[2]]);

      await user.click(screen.getByText("Add Selected"));

      expect(mockOnMultiRowSelect).toHaveBeenCalledWith([testData[0], testData[1]]);
    });

    it("allows same-event swap when at maxSelections", async () => {
      const user = userEvent.setup();
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          maxSelections={2}
          initialSelectedRows={[testData[0], testData[1]]}
        />
      );

      await waitForSelectionEvents();

      // Deselect item 1 and select item 3 in one event while already at the cap
      emitRowSelectionChange([testData[1], testData[2]]);

      await user.click(screen.getByText("Add Selected"));

      expect(mockOnMultiRowSelect).toHaveBeenCalledWith([testData[1], testData[2]]);
    });

    it("disables unselected rows via isRowSelectable when at maxSelections", async () => {
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          maxSelections={2}
          initialSelectedRows={[testData[0], testData[1]]}
        />
      );

      await waitForSelectionEvents();

      expect(screen.getByTestId("split-panel-search-table").className).toContain(
        "selection-capped"
      );
      expect(screen.getByTestId("modus-wc-table")).toHaveAttribute(
        "data-has-row-selectable",
        "true"
      );
      expect(screen.getByTestId("table-row-1")).toHaveAttribute("data-row-selectable", "true");
      expect(screen.getByTestId("table-row-2")).toHaveAttribute("data-row-selectable", "true");
      expect(screen.getByTestId("table-row-3")).toHaveAttribute("data-row-selectable", "false");
    });

    it("re-enables rows after deselecting below maxSelections", async () => {
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
        { id: "3", name: "Item 3", value: "300" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
          maxSelections={2}
          initialSelectedRows={[testData[0], testData[1]]}
        />
      );

      await waitForSelectionEvents();

      expect(screen.getByTestId("table-row-3")).toHaveAttribute("data-row-selectable", "false");

      emitRowSelectionChange([testData[0]]);

      await waitForSelectionEvents();

      expect(screen.getByTestId("split-panel-search-table").className).not.toContain(
        "selection-capped"
      );
      expect(screen.getByTestId("table-row-1")).toHaveAttribute("data-row-selectable", "true");
      expect(screen.getByTestId("table-row-2")).toHaveAttribute("data-row-selectable", "true");
      expect(screen.getByTestId("table-row-3")).toHaveAttribute("data-row-selectable", "true");
    });

    it("does not pass isRowSelectable when maxSelections is unset", async () => {
      const testData = [
        { id: "1", name: "Item 1", value: "100" },
        { id: "2", name: "Item 2", value: "200" },
      ];

      render(
        <SplitPanelSearchTable
          title="Test Panel"
          columns={mockColumns}
          data={testData}
          selectable="multi"
          onMultiRowSelect={mockOnMultiRowSelect}
          addButtonText="Add Selected"
          onClose={vi.fn()}
        />
      );

      await waitForSelectionEvents();

      expect(screen.getByTestId("modus-wc-table")).toHaveAttribute(
        "data-has-row-selectable",
        "false"
      );
      expect(screen.getByTestId("split-panel-search-table").className).not.toContain(
        "selection-capped"
      );
    });
  });
});
