import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import PartsModal from "./PartsModal";

// Mock dependencies
vi.mock(
  "../../../../../../services/WarrantyClaimServices/PartsService/partsService",
  () => ({
    default: {
      searchParts: vi.fn().mockResolvedValue({
        serviceParts: [],
        totalCount: 0,
      }),
    },
  }),
);

vi.mock("../../../../../../hooks/SearchTableHook/useSearchTableModal", () => ({
  default: vi.fn(() => ({
    searchTerm: "",
    data: [],
    loading: false,
    error: null,
    pagination: {
      currentPage: 1,
      pageSize: 12,
      totalItems: 0,
    },
    handleSearch: vi.fn(),
    handlePageChange: vi.fn(),
  })),
}));

vi.mock(
  "../../../../../../components/common/FormSectionSearchTableModal/FormSectionSearchTableModal",
  () => ({
    default: vi.fn(({ title, isOpen, onClose, onMultiRowSelect, modalId }) => (
      <div data-testid="form-section-search-table-modal" data-is-open={isOpen}>
        <div data-testid="modal-title">{title}</div>
        <div data-testid="modal-id">{modalId}</div>
        <button onClick={onClose}>Close</button>
        <button onClick={() => onMultiRowSelect([])}>Select</button>
      </div>
    )),
  }),
);

describe("PartsModal", () => {
  const mockOnClose = vi.fn();
  const mockOnMultiSelect = vi.fn();

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    onMultiSelect: mockOnMultiSelect,
    productPartNumber: "TEST-PART-123",
    currentTableData: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<PartsModal {...defaultProps} />);
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toBeInTheDocument();
  });

  it("displays correct modal title", () => {
    render(<PartsModal {...defaultProps} />);
    expect(screen.getByTestId("modal-title")).toHaveTextContent(
      "Search and Select Parts",
    );
  });

  it("displays correct modal id", () => {
    render(<PartsModal {...defaultProps} />);
    expect(screen.getByTestId("modal-id")).toHaveTextContent(
      "parts-search-modal",
    );
  });

  it("passes isOpen prop correctly", () => {
    render(<PartsModal {...defaultProps} isOpen={true} />);
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toHaveAttribute("data-is-open", "true");
  });

  it("calls onClose when close button is clicked", () => {
    render(<PartsModal {...defaultProps} />);
    const closeButton = screen.getByText("Close");
    closeButton.click();
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("calls onMultiSelect when select button is clicked", () => {
    render(<PartsModal {...defaultProps} />);
    const selectButton = screen.getByText("Select");
    selectButton.click();
    expect(mockOnMultiSelect).toHaveBeenCalledWith([]);
  });

  it("handles searchValue prop", () => {
    render(<PartsModal {...defaultProps} searchValue="test search" />);
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toBeInTheDocument();
  });

  it("handles currentTableData prop", () => {
    const currentTableData = [
      { id: "1", partNumber: "PART-001" },
      { id: "2", partNumber: "PART-002" },
    ];
    render(
      <PartsModal {...defaultProps} currentTableData={currentTableData} />,
    );
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toBeInTheDocument();
  });

  it("handles missing productPartNumber", () => {
    render(<PartsModal {...defaultProps} productPartNumber={undefined} />);
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toBeInTheDocument();
  });

  it("handles modal closed state", () => {
    render(<PartsModal {...defaultProps} isOpen={false} />);
    expect(
      screen.getByTestId("form-section-search-table-modal"),
    ).toHaveAttribute("data-is-open", "false");
  });
});
