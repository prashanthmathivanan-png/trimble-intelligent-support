import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import DistributionPartnerPanel from "./DistributionPartnerPanel";
import TechnicianManagementService from "../../../../../services/AccountManagementServices/technicianManagementService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";
import { createMockUseSearchTableModal, expectTextContent } from "../../../../../test-utils";

vi.mock("../../../../../services/AccountManagementServices/technicianManagementService");
vi.mock("../../../../../hooks/SearchTableHook/useSearchTableModal");
vi.mock("../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable", () => ({
  default: (props) => (
    <div data-testid="split-panel-search-table">
      <div data-testid="panel-id">{props.panelId}</div>
      <div data-testid="title">{props.title}</div>
      <div data-testid="search-placeholder">{props.searchPlaceholder}</div>
      <div data-testid="search-min-chars">{props.searchMinChars}</div>
      {props.noResultsMessage && (
        <div data-testid="no-results-message">{props.noResultsMessage}</div>
      )}
      {props.onClose && <button onClick={props.onClose}>Close</button>}
      {props.onRowSelect && (
        <button
          onClick={() =>
            props.onRowSelect({
              id: "DP123",
              name: "Partner Corp",
              accountNumber: "ACC456",
              accountType: "Distributor",
            })
          }
        >
          Select Row
        </button>
      )}
    </div>
  ),
}));

describe("DistributionPartnerPanel", () => {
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

  const renderDistributionPartnerPanel = (props = {}) => {
    return render(<DistributionPartnerPanel {...props} />);
  };

  describe("Component Rendering", () => {
    it("should render the component", () => {
      renderDistributionPartnerPanel();
      expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
    });
  });

  describe("Component Configuration", () => {
    const configTests = [
      { testId: "title", expected: "Distribution Partner" },
      { testId: "panel-id", expected: "distribution-partner-panel" },
      { testId: "search-placeholder", expected: "Search" },
      { testId: "search-min-chars", expected: "2" },
      {
        testId: "no-results-message",
        expected: "No distribution partners found matching your search criteria.",
      },
    ];

    configTests.forEach(({ testId, expected }) => {
      it(`should configure ${testId} correctly`, () => {
        renderDistributionPartnerPanel();
        expectTextContent(testId, expected);
      });
    });
  });

  describe("Event Handlers", () => {
    it("should call onClose when close button clicked", () => {
      const mockOnClose = vi.fn();
      renderDistributionPartnerPanel({ onClose: mockOnClose });

      const closeButton = screen.getByText("Close");
      closeButton.click();

      expect(mockOnClose).toHaveBeenCalled();
    });

    it("should call onSelect with formatted data when row selected", () => {
      const mockOnSelect = vi.fn();
      renderDistributionPartnerPanel({ onSelect: mockOnSelect });

      const selectButton = screen.getByText("Select Row");
      selectButton.click();

      expect(mockOnSelect).toHaveBeenCalledWith({
        id: "DP123",
        name: "Partner Corp",
        data: expect.objectContaining({
          id: "DP123",
          name: "Partner Corp",
        }),
      });
    });
  });

  describe("Hook Integration", () => {
    it("should initialize useSearchTableModal with correct params", () => {
      renderDistributionPartnerPanel({ searchValue: "test" });

      expect(useSearchTableModal).toHaveBeenCalledWith(
        expect.objectContaining({
          fetchFunction: TechnicianManagementService.getDistributorPartners,
          isOpen: true,
          searchValue: "test",
          pageSize: 12,
          searchMinChars: 2,
          errorMessage: "Failed to fetch distribution partners",
          filterParamName: "filter",
        })
      );
    });

    it("should not pass additionalParams to useSearchTableModal", () => {
      renderDistributionPartnerPanel();

      const callArgs = useSearchTableModal.mock.calls[0][0];
      expect(callArgs.additionalParams).toBeUndefined();
    });
  });
});
