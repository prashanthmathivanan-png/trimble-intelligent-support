import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import CasesTable from "./CasesTable.jsx";
import { BrowserRouter } from "react-router-dom";
import { NotificationProvider } from "../../../../providers/NotificationProvider";

// Define a mock navigate function
const mockNavigate = vi.fn();

// Mock the useDrafts hook
const mockUseDrafts = vi.fn();

// Mock dependencies
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("./hooks/useDrafts", () => ({
  useDrafts: () => mockUseDrafts(),
}));

// Mock data
const mockTableData = [
  {
    caseNumber: "12345",
    requestType: "Product Replacement",
    progress: 75,
    status: "Inprogress",
    serialNumber: "SN78901234",
    partNumber: "PN-X500-001",
    productDescription: "Wireless Headphones Model X-500",
    subject: "Defective right ear speaker",
    dateTime: "2023-08-15T14:30:45",
  },
  {
    caseNumber: "12346",
    requestType: "Software Update",
    progress: 50,
    status: "Open",
    serialNumber: "SN78901235",
    partNumber: "PN-Y300-002",
    productDescription: "Smartphone Model Y-300",
    subject: "Update to latest OS version",
    dateTime: "2023-08-16T10:15:30",
  },
];

describe("CasesTable Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();

    // Default mock implementation
    mockUseDrafts.mockReturnValue({
      tableData: mockTableData,
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
  });

  it("should render the cases table with action buttons", () => {
    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("Sort")).toBeInTheDocument();
  });

  it("should display loading state when data is being fetched", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: true,
      error: null,
      refresh: vi.fn(),
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    const loader = container.querySelector(".cases-table-loading");
    expect(loader).toBeInTheDocument();
  });

  it("should display error state when fetch fails", () => {
    const mockRefresh = vi.fn();
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: "Failed to fetch drafts",
      refresh: mockRefresh,
    });

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    expect(screen.getByText(/Oops, Could not load cases/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Please try again by refreshing the page/i),
    ).toBeInTheDocument();
  });

  it("should display error message in error container", () => {
    const mockRefresh = vi.fn();
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: "Failed to fetch drafts",
      refresh: mockRefresh,
    });

    render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    const errorContainer = document.querySelector(".cases-table-error");
    expect(errorContainer).toBeInTheDocument();
  });

  it("should render table with data when loaded successfully", () => {
    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // The table should be rendered (checking for the content class)
    const tableContent = container.querySelector(".cases-table-content");
    expect(tableContent).toBeInTheDocument();
  });

  it("should handle empty data gracefully", () => {
    mockUseDrafts.mockReturnValue({
      tableData: [],
      loading: false,
      error: null,
      refresh: vi.fn(),
    });

    const { container } = render(
      <BrowserRouter>
        <NotificationProvider>
          <CasesTable />
        </NotificationProvider>
      </BrowserRouter>,
    );

    // Should still render the table content
    const tableContent = container.querySelector(".cases-table-content");
    expect(tableContent).toBeInTheDocument();
  });
});
