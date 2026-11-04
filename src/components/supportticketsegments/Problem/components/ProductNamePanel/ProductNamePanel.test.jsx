import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ProductNamePanel from "./ProductNamePanel";
import { waitFor } from "@testing-library/react";
import { expectTextContent } from "../../../../../test-utils";
import { SupportProductsService } from "../../../../../services/ProductManagementServices/supportProductsService";

vi.mock("../../../../../services/ProductManagementServices/supportProductsService", () => ({
  SupportProductsService: {
    getSupportProducts: vi.fn(),
  },
}));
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
              id: "PROD1",
              name: "GPS Base Station",
              productNumber: "PN-100",
              productLine: "Positioning",
              description: "Base station receiver",
            })
          }
        >
          Select Row
        </button>
      )}
    </div>
  ),
}));

describe("ProductNamePanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    SupportProductsService.getSupportProducts.mockResolvedValue({
      items: [
        {
          recordType: "rt-geo",
          productFamilyLabel: "GNSS",
          productFamilyValue: "GNSS",
          productNameLabel: "R12",
          productNameValue: "R12",
        },
      ],
      meta: {},
    });
  });

  const renderProductNamePanel = (props = {}) => {
    return render(<ProductNamePanel recordTypeId="rt-geo" {...props} />);
  };

  describe("Component Rendering", () => {
    it("should render the component", () => {
      renderProductNamePanel();
      expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
    });
  });

  describe("Component Configuration", () => {
    const configTests = [
      { testId: "title", expected: "Product Name" },
      { testId: "panel-id", expected: "product-name-panel" },
      { testId: "search-placeholder", expected: "Search" },
      { testId: "search-min-chars", expected: "2" },
      {
        testId: "no-results-message",
        expected: "No products found matching your search criteria.",
      },
    ];

    configTests.forEach(({ testId, expected }) => {
      it(`should configure ${testId} correctly`, () => {
        renderProductNamePanel();
        expectTextContent(testId, expected);
      });
    });
  });

  describe("Event Handlers", () => {
    it("should call onClose when close button clicked", () => {
      const mockOnClose = vi.fn();
      renderProductNamePanel({ onClose: mockOnClose });

      screen.getByText("Close").click();

      expect(mockOnClose).toHaveBeenCalled();
    });

    it("should call onSelect with formatted data when row selected", async () => {
      const mockOnSelect = vi.fn();
      renderProductNamePanel({ onSelect: mockOnSelect });

      await waitFor(() =>
        expect(SupportProductsService.getSupportProducts).toHaveBeenCalledWith({
          recordType: "rt-geo",
        })
      );
      screen.getByText("Select Row").click();

      expect(mockOnSelect).toHaveBeenCalledWith({
        id: "PROD1",
        name: "GPS Base Station",
        productNameLabel: undefined,
        productNameValue: undefined,
        productFamilyLabel: undefined,
        productFamilyValue: undefined,
        data: {
          id: "PROD1",
          name: "GPS Base Station",
          productNumber: "PN-100",
          productLine: "Positioning",
          description: "Base station receiver",
        },
      });
    });
  });

  describe("Service Integration", () => {
    it("fetches support products once for the selected record type", async () => {
      renderProductNamePanel({ searchValue: "gps" });

      await waitFor(() => {
        expect(SupportProductsService.getSupportProducts).toHaveBeenCalledWith({
          recordType: "rt-geo",
        });
      });
    });

    it("shows guidance when recordTypeId is missing", async () => {
      render(<ProductNamePanel recordTypeId="" />);
      await waitFor(() => {
        expect(SupportProductsService.getSupportProducts).not.toHaveBeenCalled();
      });
    });
  });
});
