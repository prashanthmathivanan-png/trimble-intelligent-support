import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PartsPanel from "./PartsPanel";
import PartsService from "../../../../../services/WarrantyClaimServices/PartsService/partsService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";

vi.mock(
  "../../../../../services/WarrantyClaimServices/PartsService/partsService",
);
vi.mock("../../../../../hooks/SearchTableHook/useSearchTableModal");
vi.mock(
  "../../../../common/SplitPanelSearchTable/SplitPanelSearchTable",
  () => ({
    default: (props) => (
      <div data-testid="split-panel-search-table">
        <div data-testid="panel-id">{props.panelId}</div>
        <div data-testid="title">{props.title}</div>
        <div data-testid="search-placeholder">{props.searchPlaceholder}</div>
        <div data-testid="search-min-chars">{props.searchMinChars}</div>
        <div data-testid="selectable">{props.selectable}</div>
        <div data-testid="add-button-text">{props.addButtonText}</div>
        <div data-testid="cancel-button-text">{props.cancelButtonText}</div>
        <div data-testid="loading">{props.loading ? "true" : "false"}</div>
        <div data-testid="paginated">{props.paginated ? "true" : "false"}</div>
        <button onClick={props.onClose}>Close</button>
        <button onClick={() => props.onMultiRowSelect([{ id: "1" }])}>
          Select
        </button>
      </div>
    ),
  }),
);

describe("PartsPanel", () => {
  const mockHandleSearch = vi.fn();
  const mockHandlePageChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    useSearchTableModal.mockReturnValue({
      searchTerm: "",
      data: [],
      loading: false,
      error: null,
      pagination: {
        currentPage: 1,
        pageSize: 12,
        totalItems: 0,
      },
      handleSearch: mockHandleSearch,
      handlePageChange: mockHandlePageChange,
    });
  });

  it("should render the component", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
  });

  it("should display correct title", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("title")).toHaveTextContent(
      "Search and Select Parts",
    );
  });

  it("should set panelId correctly", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("panel-id")).toHaveTextContent(
      "parts-search-panel",
    );
  });

  it("should set search placeholder", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("search-placeholder")).toHaveTextContent(
      "Search",
    );
  });

  it("should set search min chars to 2", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("search-min-chars")).toHaveTextContent("2");
  });

  it("should enable multi-select mode", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("selectable")).toHaveTextContent("multi");
  });

  it("should set add button text", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("add-button-text")).toHaveTextContent(
      "Add Selected Parts",
    );
  });

  it("should set cancel button text", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("cancel-button-text")).toHaveTextContent(
      "Cancel",
    );
  });

  it("should enable pagination", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("paginated")).toHaveTextContent("true");
  });

  it("should call onClose when close button clicked", () => {
    const mockOnClose = vi.fn();
    render(<PartsPanel productPartNumber="PN123" onClose={mockOnClose} />);

    const closeButton = screen.getByText("Close");
    closeButton.click();

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should call onMultiSelect when parts selected", () => {
    const mockOnMultiSelect = vi.fn();
    render(
      <PartsPanel
        productPartNumber="PN123"
        onMultiSelect={mockOnMultiSelect}
      />,
    );

    const selectButton = screen.getByText("Select");
    selectButton.click();

    expect(mockOnMultiSelect).toHaveBeenCalledWith([{ id: "1" }]);
  });

  it("should initialize useSearchTableModal with correct params", () => {
    render(
      <PartsPanel
        productPartNumber="PN123"
        searchValue="test"
        currentTableData={[{ id: "1" }]}
      />,
    );

    expect(useSearchTableModal).toHaveBeenCalledWith(
      expect.objectContaining({
        fetchFunction: PartsService.searchParts,
        isOpen: true,
        searchValue: "test",
        pageSize: 12,
        searchMinChars: 2,
        errorMessage: "Failed to fetch service parts",
        filterParamName: "filter",
        additionalParams: { productPartNumber: "PN123" },
      }),
    );
  });

  it("should show loading state from hook", () => {
    useSearchTableModal.mockReturnValue({
      searchTerm: "",
      data: [],
      loading: true,
      error: null,
      pagination: { currentPage: 1, pageSize: 12, totalItems: 0 },
      handleSearch: mockHandleSearch,
      handlePageChange: mockHandlePageChange,
    });

    render(<PartsPanel productPartNumber="PN123" />);

    expect(screen.getByTestId("loading")).toHaveTextContent("true");
  });

  it("should show loading state from triggeredLoading prop", () => {
    render(<PartsPanel productPartNumber="PN123" triggeredLoading={true} />);

    expect(screen.getByTestId("loading")).toHaveTextContent("true");
  });

  it("should combine loading states", () => {
    useSearchTableModal.mockReturnValue({
      searchTerm: "",
      data: [],
      loading: true,
      error: null,
      pagination: { currentPage: 1, pageSize: 12, totalItems: 0 },
      handleSearch: mockHandleSearch,
      handlePageChange: mockHandlePageChange,
    });

    render(<PartsPanel productPartNumber="PN123" triggeredLoading={true} />);

    expect(screen.getByTestId("loading")).toHaveTextContent("true");
  });

  it("should use default empty array for currentTableData", () => {
    render(<PartsPanel productPartNumber="PN123" />);

    expect(useSearchTableModal).toHaveBeenCalledWith(
      expect.objectContaining({
        additionalParams: { productPartNumber: "PN123" },
      }),
    );
  });

  it("should memoize additionalParams based on productPartNumber", () => {
    const { rerender } = render(<PartsPanel productPartNumber="PN123" />);

    const firstCall = useSearchTableModal.mock.calls[0][0];

    rerender(<PartsPanel productPartNumber="PN123" />);

    const secondCall = useSearchTableModal.mock.calls[1][0];

    expect(firstCall.additionalParams).toBe(secondCall.additionalParams);
  });

  it("should update additionalParams when productPartNumber changes", () => {
    const { rerender } = render(<PartsPanel productPartNumber="PN123" />);

    const firstCall = useSearchTableModal.mock.calls[0][0];

    rerender(<PartsPanel productPartNumber="PN456" />);

    const secondCall = useSearchTableModal.mock.calls[1][0];

    expect(firstCall.additionalParams).not.toBe(secondCall.additionalParams);
    expect(secondCall.additionalParams.productPartNumber).toBe("PN456");
  });
});
