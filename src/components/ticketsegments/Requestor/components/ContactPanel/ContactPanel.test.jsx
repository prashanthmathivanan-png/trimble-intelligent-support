import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ContactPanel from "./ContactPanel";
import TechnicianManagementService from "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import useSearchTableModal from "../../../../../hooks/SearchTableHook/useSearchTableModal";

vi.mock(
  "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService",
);
vi.mock("../../../../../hooks/SearchTableHook/useSearchTableModal");
vi.mock(
  "../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable",
  () => ({
    default: (props) => (
      <div data-testid="split-panel-search-table">
        <div data-testid="panel-id">{props.panelId}</div>
        <div data-testid="title">{props.title}</div>
        <div data-testid="search-placeholder">{props.searchPlaceholder}</div>
        <div data-testid="search-min-chars">{props.searchMinChars}</div>
        <div data-testid="no-results-message">{props.noResultsMessage}</div>
        <button onClick={props.onClose}>Close</button>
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
      </div>
    ),
  }),
);

describe("ContactPanel", () => {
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
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
  });

  it("should display correct title", () => {
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("title")).toHaveTextContent("Contact");
  });

  it("should set panelId correctly", () => {
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("panel-id")).toHaveTextContent("contact-panel");
  });

  it("should set search placeholder", () => {
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("search-placeholder")).toHaveTextContent(
      "Search by name",
    );
  });

  it("should set search min chars to 2", () => {
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("search-min-chars")).toHaveTextContent("2");
  });

  it("should set no results message", () => {
    render(<ContactPanel accountId="ACC123" />);

    expect(screen.getByTestId("no-results-message")).toHaveTextContent(
      "No contacts found matching your search criteria.",
    );
  });

  it("should call onClose when close button clicked", () => {
    const mockOnClose = vi.fn();
    render(<ContactPanel accountId="ACC123" onClose={mockOnClose} />);

    const closeButton = screen.getByText("Close");
    closeButton.click();

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should call onSelect with formatted data when row selected", () => {
    const mockOnSelect = vi.fn();
    render(<ContactPanel accountId="ACC123" onSelect={mockOnSelect} />);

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

  it("should initialize useSearchTableModal with correct params", () => {
    render(<ContactPanel accountId="ACC123" searchValue="test" />);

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
      }),
    );
  });

  it("should pass accountId to useSearchTableModal", () => {
    render(<ContactPanel accountId="ACC456" />);

    expect(useSearchTableModal).toHaveBeenCalledWith(
      expect.objectContaining({
        additionalParams: { accountId: "ACC456" },
      }),
    );
  });
});
