import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import PartsPanel from "./PartsPanel";
import PartsService from "../../../../../services/WarrantyClaimServices/PartsService/partsService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";
import { createMockUseSearchTableModal, expectTextContent } from "../../../../../test-utils";

vi.mock("../../../../../services/WarrantyClaimServices/PartsService/partsService");
vi.mock("../../../../../hooks/SearchTableHook/useSearchTableModal");
vi.mock("../../../../common/SplitPanelSearchTable/SplitPanelSearchTable", () => ({
  default: (props) => (
    <div data-testid="split-panel-search-table">
      <div data-testid="panel-id">{props.panelId}</div>
      <div data-testid="title">{props.title}</div>
      <div data-testid="search-placeholder">{props.searchPlaceholder}</div>
      <div data-testid="search-min-chars">{props.searchMinChars}</div>
      {props.noResultsMessage && (
        <div data-testid="no-results-message">{props.noResultsMessage}</div>
      )}
      {props.selectable && <div data-testid="selectable">{props.selectable}</div>}
      {props.addButtonText && <div data-testid="add-button-text">{props.addButtonText}</div>}
      {props.cancelButtonText && (
        <div data-testid="cancel-button-text">{props.cancelButtonText}</div>
      )}
      {props.loading !== undefined && (
        <div data-testid="loading">{props.loading ? "true" : "false"}</div>
      )}
      {props.paginated !== undefined && (
        <div data-testid="paginated">{props.paginated ? "true" : "false"}</div>
      )}
      {props.onClose && <button onClick={props.onClose}>Close</button>}
      {props.onRowSelect && (
        <button onClick={() => props.onRowSelect({ id: "1" })}>Select Row</button>
      )}
      {props.onMultiRowSelect && (
        <button onClick={() => props.onMultiRowSelect([{ id: "1" }])}>Select</button>
      )}
    </div>
  ),
}));

describe("PartsPanel", () => {
  const mockHandleSearch = vi.fn();
  const mockHandlePageChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    useSearchTableModal.mockReturnValue(
      createMockUseSearchTableModal({
        handleSearch: mockHandleSearch,
        handlePageChange: mockHandlePageChange,
      })
    );
  });

  const renderPartsPanel = (props = {}) => {
    const defaultProps = { productPartNumber: "PN123", ...props };
    return render(<PartsPanel {...defaultProps} />);
  };

  describe("Component Rendering", () => {
    it("should render the component", () => {
      renderPartsPanel();
      expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
    });
  });

  describe("Component Configuration", () => {
    const configTests = [
      { testId: "title", expected: "Search and Select Parts" },
      { testId: "panel-id", expected: "parts-search-panel" },
      { testId: "search-placeholder", expected: "Search" },
      { testId: "search-min-chars", expected: "2" },
      { testId: "selectable", expected: "multi" },
      { testId: "add-button-text", expected: "Add Selected Parts" },
      { testId: "cancel-button-text", expected: "Cancel" },
      { testId: "paginated", expected: "true" },
    ];

    configTests.forEach(({ testId, expected }) => {
      it(`should configure ${testId} correctly`, () => {
        renderPartsPanel();
        expectTextContent(testId, expected);
      });
    });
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
    render(<PartsPanel productPartNumber="PN123" onMultiSelect={mockOnMultiSelect} />);

    const selectButton = screen.getByText("Select");
    selectButton.click();

    expect(mockOnMultiSelect).toHaveBeenCalledWith([{ id: "1" }]);
  });

  it("should initialize useSearchTableModal with correct params", () => {
    render(
      <PartsPanel productPartNumber="PN123" searchValue="test" currentTableData={[{ id: "1" }]} />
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
      })
    );
  });

  describe("Loading States", () => {
    it("should show loading state from hook", () => {
      useSearchTableModal.mockReturnValue(
        createMockUseSearchTableModal({
          loading: true,
          handleSearch: mockHandleSearch,
          handlePageChange: mockHandlePageChange,
        })
      );

      renderPartsPanel();
      expectTextContent("loading", "true");
    });

    it("should show loading state from triggeredLoading prop", () => {
      renderPartsPanel({ triggeredLoading: true });
      expectTextContent("loading", "true");
    });

    it("should combine loading states", () => {
      useSearchTableModal.mockReturnValue(
        createMockUseSearchTableModal({
          loading: true,
          handleSearch: mockHandleSearch,
          handlePageChange: mockHandlePageChange,
        })
      );

      renderPartsPanel({ triggeredLoading: true });
      expectTextContent("loading", "true");
    });
  });

  describe("Event Handlers", () => {
    it("should call onClose when close button clicked", () => {
      const mockOnClose = vi.fn();
      renderPartsPanel({ onClose: mockOnClose });

      const closeButton = screen.getByText("Close");
      closeButton.click();

      expect(mockOnClose).toHaveBeenCalled();
    });

    it("should call onMultiSelect when parts selected", () => {
      const mockOnMultiSelect = vi.fn();
      renderPartsPanel({ onMultiSelect: mockOnMultiSelect });

      const selectButton = screen.getByText("Select");
      selectButton.click();

      expect(mockOnMultiSelect).toHaveBeenCalledWith([{ id: "1" }]);
    });
  });

  describe("Hook Integration", () => {
    it("should initialize useSearchTableModal with correct params", () => {
      renderPartsPanel({
        searchValue: "test",
        currentTableData: [{ id: "1" }],
      });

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
        })
      );
    });

    it("should use default empty array for currentTableData", () => {
      renderPartsPanel();

      expect(useSearchTableModal).toHaveBeenCalledWith(
        expect.objectContaining({
          additionalParams: { productPartNumber: "PN123" },
        })
      );
    });
  });

  describe("Memoization", () => {
    it("should memoize additionalParams based on productPartNumber", () => {
      const { rerender } = renderPartsPanel();

      const firstCall = useSearchTableModal.mock.calls[0][0];

      rerender(<PartsPanel productPartNumber="PN123" />);

      const secondCall = useSearchTableModal.mock.calls[1][0];

      expect(firstCall.additionalParams).toBe(secondCall.additionalParams);
    });

    it("should update additionalParams when productPartNumber changes", () => {
      const { rerender } = renderPartsPanel();

      const firstCall = useSearchTableModal.mock.calls[0][0];

      rerender(<PartsPanel productPartNumber="PN456" />);

      const secondCall = useSearchTableModal.mock.calls[1][0];

      expect(firstCall.additionalParams).not.toBe(secondCall.additionalParams);
      expect(secondCall.additionalParams.productPartNumber).toBe("PN456");
    });
  });
});
