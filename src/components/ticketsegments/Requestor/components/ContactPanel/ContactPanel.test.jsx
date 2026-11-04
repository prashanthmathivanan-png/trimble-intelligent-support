import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ContactPanel from "./ContactPanel";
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
              id: "1",
              firstName: "John",
              lastName: "Doe",
              email: "john@test.com",
              phone: "555-1234",
              accountId: "ACC123",
            })
          }
        >
          Select Row
        </button>
      )}
    </div>
  ),
}));

describe("ContactPanel", () => {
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

  const renderContactPanel = (props = {}) => {
    const defaultProps = { accountId: "ACC123", ...props };
    return render(<ContactPanel {...defaultProps} />);
  };

  describe("Component Rendering", () => {
    it("should render the component", () => {
      renderContactPanel();
      expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
    });
  });

  describe("Component Configuration", () => {
    const configTests = [
      { testId: "title", expected: "Contact" },
      { testId: "panel-id", expected: "contact-panel" },
      { testId: "search-placeholder", expected: "Search by name" },
      { testId: "search-min-chars", expected: "2" },
      {
        testId: "no-results-message",
        expected: "No contacts found matching your search criteria.",
      },
    ];

    configTests.forEach(({ testId, expected }) => {
      it(`should configure ${testId} correctly`, () => {
        renderContactPanel();
        expectTextContent(testId, expected);
      });
    });
  });

  describe("Event Handlers", () => {
    it("should call onClose when close button clicked", () => {
      const mockOnClose = vi.fn();
      renderContactPanel({ onClose: mockOnClose });

      const closeButton = screen.getByText("Close");
      closeButton.click();

      expect(mockOnClose).toHaveBeenCalled();
    });

    it("should call onSelect with formatted data when row selected", () => {
      const mockOnSelect = vi.fn();
      renderContactPanel({ onSelect: mockOnSelect });

      const selectButton = screen.getByText("Select Row");
      selectButton.click();

      expect(mockOnSelect).toHaveBeenCalledWith({
        id: "1",
        firstName: "John",
        lastName: "Doe",
        fullName: "John Doe",
        email: "john@test.com",
        phone: "555-1234",
        accountId: "ACC123",
        data: expect.objectContaining({
          id: "1",
          firstName: "John",
          lastName: "Doe",
        }),
      });
    });
  });

  describe("Hook Integration", () => {
    it("should initialize useSearchTableModal with correct params", () => {
      renderContactPanel({ searchValue: "test" });

      expect(useSearchTableModal).toHaveBeenCalledWith(
        expect.objectContaining({
          fetchFunction: TechnicianManagementService.getContacts,
          isOpen: true,
          searchValue: "test",
          pageSize: 12,
          searchMinChars: 2,
          errorMessage: "Failed to fetch contacts",
          filterParamName: "filter",
          additionalParams: { accountId: "ACC123" },
        })
      );
    });

    it("should pass accountId to useSearchTableModal", () => {
      renderContactPanel({ accountId: "ACC456" });

      expect(useSearchTableModal).toHaveBeenCalledWith(
        expect.objectContaining({
          additionalParams: { accountId: "ACC456" },
        })
      );
    });
  });
});
