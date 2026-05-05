import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import DistributionPartnerPanel from "./DistributionPartnerPanel";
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
              id: "DP123",
              name: "Partner Corp",
              accountNumber: "ACC456",
              accountType: "Distributor",
              billingAddress: {
                street: "123 Main St",
                city: "City",
                state: "State",
                postalCode: "12345",
                country: "Country",
              },
              billingAddressDisplay: "123 Main St, City, State, 12345, Country",
              fchPartyId: "DP123",
            })
          }
        >
          Select Row
        </button>
      </div>
    ),
  }),
);

describe("DistributionPartnerPanel", () => {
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
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
  });

  it("should display correct title", () => {
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("title")).toHaveTextContent(
      "Distribution Partner",
    );
  });

  it("should set panelId correctly", () => {
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("panel-id")).toHaveTextContent(
      "distribution-partner-panel",
    );
  });

  it("should set search placeholder", () => {
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("search-placeholder")).toHaveTextContent(
      "Search",
    );
  });

  it("should set search min chars to 2", () => {
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("search-min-chars")).toHaveTextContent("2");
  });

  it("should set no results message", () => {
    render(<DistributionPartnerPanel />);

    expect(screen.getByTestId("no-results-message")).toHaveTextContent(
      "No distribution partners found matching your search criteria.",
    );
  });

  it("should call onClose when close button clicked", () => {
    const mockOnClose = vi.fn();
    render(<DistributionPartnerPanel onClose={mockOnClose} />);

    const closeButton = screen.getByText("Close");
    closeButton.click();

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should call onSelect with formatted data when row selected", () => {
    const mockOnSelect = vi.fn();
    render(<DistributionPartnerPanel onSelect={mockOnSelect} />);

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

  it("should initialize useSearchTableModal with correct params", () => {
    render(<DistributionPartnerPanel searchValue="test" />);

    expect(useSearchTableModal).toHaveBeenCalledWith(
      expect.objectContaining({
        fetchFunction: TechnicianManagementService.getDistributorPartners,
        isOpen: true,
        searchValue: "test",
        pageSize: 12,
        searchMinChars: 2,
        errorMessage: "Failed to fetch distribution partners",
        filterParamName: "filter",
      }),
    );
  });

  it("should not pass additionalParams to useSearchTableModal", () => {
    render(<DistributionPartnerPanel />);

    const callArgs = useSearchTableModal.mock.calls[0][0];
    expect(callArgs.additionalParams).toBeUndefined();
  });
});
